// Bricly Admin: the Platform Admin role and workspace setup.
// Platform Admins (and founders) create workspaces, edit their details, invite people into them and work requests.
// "Workspace" is the customer's Bricly space; it replaced "Account" so it isn't confused with user or financial accounts.
(function(){
const CS=window.CS,UI=window.CSUI,{esc,ago,can,acct,staffName}=CS;
const {chip,btn}=UI;
const $=s=>document.querySelector(s);

// ---------- role ----------
const labels={...CS.ROLE_LABEL};
Object.keys(CS.ROLE_LABEL).forEach(k=>delete CS.ROLE_LABEL[k]);
Object.assign(CS.ROLE_LABEL,{founder:labels.founder,platform:'Platform Admin'},labels);
CS.PERMS.platform=['team.add','workspaces','workspace.create','workspace.edit','workspace.invite','alerts','integrations','usage','platform','staff','requests.work'];
CS.ROLE_INFO={
  founder:'Everything, including adding founders and changing roles.',
  platform:'Creates workspaces, edits their details, invites people into them, works requests and adds people to the Bricly team.',
  cs:'Works requests, runs onboarding and alerts, and views workspaces as a customer.',
  eng:'Integrations, data fixes and releases. Approves big fixes and private files. Sees requests but can\'t work them.',
  contractor:'Only the design work given to them. Never sees customer data.',
  finance:'Invoices, allowances and activation payments.',
};
if(!CS.staff.some(s=>s.role==='platform'))CS.staff.splice(1,0,{id:'nadia',name:'Nadia Mizzi',role:'platform'});

const ROLES=[['owner','Owner'],['manager','Sales manager'],['rep','Sales rep'],['marketing','Marketing']];
const COUNTRIES=[['Malta','EUR','Europe/Malta'],['United Kingdom','GBP','Europe/London'],['United States','USD','America/New_York'],['Italy','EUR','Europe/Rome']];
const ACTIVATION=['Launch','Load + personalisation'],ONBOARDING=['€5,000','Waived (founding member)'];
const owners=()=>CS.staff.filter(s=>['founder','cs','platform'].includes(s.role));
const sel=(id,opts,v,attrs='')=>`<select id="${id}" ${attrs}>${opts.map(o=>{const [k,l]=Array.isArray(o)?o:[o,o];return `<option value="${esc(k)}" ${k===v?'selected':''}>${esc(l)}</option>`;}).join('')}</select>`;
const field=(label,inner,hint='')=>`<label class="field"><span>${label}</span>${inner}${hint?`<span class="muted small">${hint}</span>`:''}</label>`;
const inp=(id,v='',ph='',type='text')=>`<input id="${id}" type="${type}" value="${esc(v)}" placeholder="${esc(ph)}" autocomplete="off">`;
const emailOk=e=>/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);
const slug=n=>{const b=n.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'workspace';let s=b,i=2;while(acct(s))s=`${b}-${i++}`;return s;};
const err=(id,t)=>{$('#'+id).textContent=t;return false;};
const MONTH=()=>new Date().toLocaleDateString('en-GB',{month:'short',year:'numeric'});
const roleLabel=k=>(ROLES.find(r=>r[0]===k)||[k,k])[1];

function newSeat(a,name,email,role){
  return {id:CS.uid(a.id.slice(0,3)),name,email,role,invited:true,invitedAt:Date.now(),invitedBy:CS.me,active:false,lastLogin:null,acts7:0,actsPrev:0,wa7:0,calendarOk:true,waLinked:false};
}
function teamStep(a){const s=a.onboarding?.steps.find(x=>x.k==='team');if(s&&!s.done){s.done=true;s.days=0;}}

// ---------- hooks used by the Workspaces screens ----------
UI.wsListActions=()=>can('workspace.create')?`<span class="sp"></span>${btn('New workspace','CSUI.wsCreate()',{tone:'primary',sm:false})}`:'';
UI.wsActions=a=>`${can('workspace.edit')?btn('Edit workspace',`CSUI.wsEdit('${a.id}')`):''}${can('workspace.invite')?btn('Invite people',`CSUI.wsInvite('${a.id}')`):''}`;
UI.wsInviteBtn=a=>can('workspace.invite')?btn('Invite people',`CSUI.wsInvite('${a.id}')`):'';
UI.wsInviteActions=(a,s)=>`<div class="muted small">Invited ${ago(s.invitedAt)} by ${esc(staffName(s.invitedBy))}</div>${can('workspace.invite')?`<div class="row" style="margin-top:4px">${btn('Resend',`CSUI.wsResend('${a.id}','${s.id}')`)}${btn('Revoke',`CSUI.wsRevoke('${a.id}','${s.id}')`)}</div>`:''}`;

// ---------- create ----------
UI.wsCreate=()=>{
  if(!can('workspace.create'))return;
  const me=CS.current();
  UI.dialog('New workspace',`<p class="muted">A workspace is one customer's Bricly: their team, developments and buyers. The owner gets an email invitation to sign in.</p>
    ${field('Workspace name',inp('wsName','','e.g. Vinci Homes'))}
    ${field('Legal company name',inp('wsLegal','','Optional · used on invoices'))}
    <div class="grid g2" style="gap:12px">${field('Country',sel('wsCountry',COUNTRIES.map(c=>c[0]),'Malta','onchange="CSUI.wsCountry()"'))}${field('Currency',sel('wsCur',['EUR','GBP','USD'],'EUR'))}</div>
    ${field('Time zone',sel('wsTz',[...new Set(COUNTRIES.map(c=>c[2]))],'Europe/Malta'))}
    <div class="grid g2" style="gap:12px">${field('Activation package',sel('wsAct',ACTIVATION,'Launch'))}${field('Onboarding fee',sel('wsOnb',ONBOARDING,'€5,000'))}</div>
    ${field('Bricly owner',sel('wsOwner',owners().map(s=>[s.id,s.name]),owners().some(s=>s.id===me.id)?me.id:owners()[0].id),'The Bricly person responsible for this workspace')}
    <h3 style="margin:14px 0 6px;font-size:14px">Workspace owner</h3>
    <div class="grid g2" style="gap:12px">${field('Name',inp('wsOName','','e.g. Diane Abela'))}${field('Email',inp('wsOEmail','','name@company.com','email'))}</div>
    <p class="err" id="wsErr" role="alert"></p>`,
    `${btn('Cancel','CSUI.close()',{sm:false})}${btn('Create and send invitation','CSUI.wsCreateSave()',{tone:'primary',sm:false})}`);
};
UI.wsCountry=()=>{const c=COUNTRIES.find(x=>x[0]===UI.val('wsCountry'));if(c){$('#wsCur').value=c[1];$('#wsTz').value=c[2];}};
UI.wsCreateSave=()=>{
  const name=UI.val('wsName'),oName=UI.val('wsOName'),oEmail=UI.val('wsOEmail').toLowerCase();
  if(!name)return err('wsErr','Add a workspace name.');
  if(CS.accounts.some(a=>a.name.toLowerCase()===name.toLowerCase()))return err('wsErr',`A workspace called ${name} already exists.`);
  if(!oName)return err('wsErr','Add the workspace owner’s name.');
  if(!emailOk(oEmail))return err('wsErr','Enter a valid email for the workspace owner.');
  const id=slug(name);
  const a={id,name,legal:UI.val('wsLegal'),country:UI.val('wsCountry'),currency:UI.val('wsCur'),tz:UI.val('wsTz'),
    lifecycle:'onboarding',owner:UI.val('wsOwner'),renewalDays:365,arr:0,since:MONTH(),createdBy:CS.me,createdAt:Date.now(),
    contract:{activation:UI.val('wsAct'),onboarding:UI.val('wsOnb'),retainer:'—'},invoices:[],credits:{allowance:12000,used:0,forecast:0},
    seats:[],devs:[],units:[],extraActiveUnits:0,opps:[],
    integrations:{wa:{status:'not_connected'},email:{auth:'ok',bounce:0,complaint:0},forms:[]},
    leadsUnassigned:[],approvalsPending:[],dupContacts:0,optOutSends:[],drift:[],imports:[],jobs:[],
    onboarding:{startedDays:0,steps:[
      {k:'provisioned',label:'Workspace provisioned',done:true,days:0},
      {k:'team',label:'Team invited',done:false},
      {k:'units',label:'Units imported and reviewed',done:false},
      {k:'wa',label:'WhatsApp connected for reps',done:false},
      {k:'opps',label:'First real opportunities',done:false},
      {k:'gate',label:'Success gate: pipeline live',done:false},
    ]},
    notes:[]};
  a.seats.push(newSeat(a,oName,oEmail,'owner'));teamStep(a);
  CS.accounts.push(a);
  CS.log({kind:'workspace',acct:id,text:`Created workspace ${name} and invited ${oName} (${oEmail}) as owner`,customerVisible:false});
  CS.timeline&&CS.timeline(id,'note',`Workspace created. Invitation sent to ${oName}.`,staffName(CS.me));
  UI.close();UI.toast(`${name} created. Invitation sent to ${oEmail}.`);UI.go(`#/workspaces/${id}/team`);
};

// ---------- edit ----------
UI.wsEdit=id=>{
  const a=acct(id);if(!a||!can('workspace.edit'))return;
  UI.dialog(`Edit workspace · ${esc(a.name)}`,`
    ${field('Workspace name',inp('wsName',a.name))}
    ${field('Legal company name',inp('wsLegal',a.legal||'','Optional · used on invoices'))}
    <div class="grid g2" style="gap:12px">${field('Country',sel('wsCountry',COUNTRIES.map(c=>c[0]),a.country||'Malta','onchange="CSUI.wsCountry()"'))}${field('Currency',sel('wsCur',['EUR','GBP','USD'],a.currency||'EUR'))}</div>
    ${field('Time zone',sel('wsTz',[...new Set(COUNTRIES.map(c=>c[2]))],a.tz||'Europe/Malta'))}
    <div class="grid g2" style="gap:12px">${field('Activation package',sel('wsAct',ACTIVATION,a.contract.activation))}${field('Onboarding fee',sel('wsOnb',[...new Set([...ONBOARDING,a.contract.onboarding])],a.contract.onboarding))}</div>
    ${field('Bricly owner',sel('wsOwner',owners().map(s=>[s.id,s.name]),a.owner))}
    <p class="muted small">Change plans, invoices and allowances in Billing. The stage follows onboarding and renewals.</p>
    <p class="err" id="wsErr" role="alert"></p>`,
    `${btn('Cancel','CSUI.close()',{sm:false})}${btn('Save changes',`CSUI.wsEditSave('${id}')`,{tone:'primary',sm:false})}`);
};
UI.wsEditSave=id=>{
  const a=acct(id),name=UI.val('wsName');
  if(!name)return err('wsErr','Add a workspace name.');
  if(CS.accounts.some(x=>x.id!==id&&x.name.toLowerCase()===name.toLowerCase()))return err('wsErr',`A workspace called ${name} already exists.`);
  const next={name,legal:UI.val('wsLegal'),country:UI.val('wsCountry'),currency:UI.val('wsCur'),tz:UI.val('wsTz'),owner:UI.val('wsOwner')};
  const LBL={name:'Name',legal:'Legal name',country:'Country',currency:'Currency',tz:'Time zone',owner:'Bricly owner',activation:'Activation package',onboarding:'Onboarding fee'};
  const show=(k,v)=>k==='owner'?staffName(v):(v||'—');
  const changes=[];
  Object.entries(next).forEach(([k,v])=>{const was=a[k]||(k==='country'?'Malta':k==='currency'?'EUR':k==='tz'?'Europe/Malta':'');if(v!==was)changes.push(`${LBL[k]}: ${show(k,was)} → ${show(k,v)}`);a[k]=v;});
  [['activation','wsAct'],['onboarding','wsOnb']].forEach(([k,f])=>{const v=UI.val(f);if(v!==a.contract[k]){changes.push(`${LBL[k]}: ${a.contract[k]} → ${v}`);a.contract[k]=v;}});
  UI.close();
  if(!changes.length)return UI.toast('No changes');
  CS.log({kind:'workspace',acct:id,text:`Edited workspace ${name}`,changes,customerVisible:false});
  UI.toast('Workspace updated');UI.render();
};

// ---------- invite ----------
UI.wsInvite=id=>{
  const a=acct(id);if(!a||!can('workspace.invite'))return;
  const hasOwner=a.seats.some(s=>s.role==='owner'&&(s.active||s.invited));
  UI.dialog(`Invite people to ${esc(a.name)}`,`<p class="muted">They get an email to set a password and sign in. Their access follows the role; the workspace owner can fine-tune it later in Settings › Team.</p>
    <div class="grid g2" style="gap:12px">${field('Name',inp('wiName','','e.g. Ben Cassar'))}${field('Email',inp('wiEmail','','name@company.com','email'))}</div>
    ${field('Role',sel('wiRole',ROLES.filter(r=>r[0]!=='owner'||!hasOwner),hasOwner?'rep':'owner'),hasOwner?'This workspace already has an owner. The owner can hand over ownership from Settings › Team.':'')}
    <p class="err" id="wiErr" role="alert"></p>`,
    `${btn('Cancel','CSUI.close()',{sm:false})}${btn('Send invitation',`CSUI.wsInviteSave('${id}')`,{tone:'primary',sm:false})}`);
};
UI.wsInviteSave=id=>{
  const a=acct(id),name=UI.val('wiName'),email=UI.val('wiEmail').toLowerCase(),role=UI.val('wiRole');
  if(!name)return err('wiErr','Add their name.');
  if(!emailOk(email))return err('wiErr','Enter a valid email.');
  const dup=a.seats.find(s=>(s.email||'').toLowerCase()===email);
  if(dup)return err('wiErr',dup.invited?`${email} already has an invitation. Resend it from the Team tab.`:`${email} is already in this workspace.`);
  a.seats.push(newSeat(a,name,email,role));teamStep(a);
  CS.log({kind:'workspace',acct:id,text:`Invited ${name} (${email}) to ${a.name} as ${roleLabel(role).toLowerCase()}`,customerVisible:true});
  UI.close();UI.toast(`Invitation sent to ${email}`);
  if(!location.hash.endsWith('/team'))UI.go(`#/workspaces/${id}/team`);else UI.render();
};
UI.wsResend=(id,sid)=>{const a=acct(id),s=a.seats.find(x=>x.id===sid);s.invitedAt=Date.now();s.invitedBy=CS.me;
  CS.log({kind:'workspace',acct:id,text:`Resent the invitation to ${s.name} (${s.email})`,customerVisible:false});UI.toast(`Invitation resent to ${s.email}`);UI.render();};
UI.wsRevoke=(id,sid)=>{const a=acct(id),s=a.seats.find(x=>x.id===sid);
  UI.dialog('Revoke invitation',`<p>${esc(s.name)} won’t be able to use the link sent to ${esc(s.email)}. You can invite them again later.</p>`,
    `${btn('Cancel','CSUI.close()',{sm:false})}${btn('Revoke',`CSUI.wsRevokeGo('${id}','${sid}')`,{tone:'danger',sm:false})}`);};
UI.wsRevokeGo=(id,sid)=>{const a=acct(id),s=a.seats.find(x=>x.id===sid);a.seats=a.seats.filter(x=>x.id!==sid);
  CS.log({kind:'workspace',acct:id,text:`Revoked the invitation for ${s.name} (${s.email})`,customerVisible:false});UI.close();UI.toast('Invitation revoked');UI.render();};

// Bricly team: what each role can do, so the roles are explained where they are set.
const baseTeamRoles=UI.screens.team;
UI.screens.team=(...args)=>{
  const html=baseTeamRoles(...args);
  const roles=`<section class="card" style="margin-bottom:16px" id="cs-roles"><header><h2>Roles</h2></header>${UI.tbl(['Role','What they can do','People'],Object.entries(CS.ROLE_LABEL).map(([k,l])=>`<tr data-role="${k}"><td><b>${esc(l)}</b></td><td>${esc(CS.ROLE_INFO[k]||'')}</td><td>${CS.staff.filter(s=>s.role===k).map(s=>esc(s.name)).join(', ')||'<span class="muted">—</span>'}</td></tr>`))}</section>`;
  return html.replace('<div class="grid g2" style="margin-bottom:16px">',roles+'<div class="grid g2" style="margin-bottom:16px">');
};
// ---------- Bricly team: add people ----------
// Founders and Platform Admins can add people. Only founders can make someone a founder.
CS.staffInvites=CS.staffInvites||[];
const roleOpts=()=>Object.entries(CS.ROLE_LABEL).filter(([k])=>k!=='founder'||CS.current().role==='founder');
UI.teamAdd=()=>{
  if(!can('team.add'))return;
  UI.dialog('Add someone to the Bricly team',`<p class="muted">They get an email to sign in to Bricly Admin. Sign-in needs a second step.</p>
    <div class="grid g2" style="gap:12px">${field('Name',inp('tmName','','e.g. Kurt Spiteri'))}${field('Email',inp('tmEmail','','name@bricly.com','email'))}</div>
    ${field('Role',sel('tmRole',roleOpts(),'cs','onchange="CSUI.teamRoleHint()"'),`<span id="tmHint">${esc(CS.ROLE_INFO.cs)}</span>`)}
    <div id="tmSkillW" hidden>${field('What they do',inp('tmSkill','','e.g. Renders, Brand & brochure'))}</div>
    <p class="err" id="tmErr" role="alert"></p>`,
    `${btn('Cancel','CSUI.close()',{sm:false})}${btn('Send invitation','CSUI.teamAddSave()',{tone:'primary',sm:false})}`);
};
UI.teamRoleHint=()=>{const r=UI.val('tmRole');$('#tmHint').textContent=CS.ROLE_INFO[r]||'';$('#tmSkillW').hidden=r!=='contractor';};
UI.teamAddSave=()=>{
  const name=UI.val('tmName'),email=UI.val('tmEmail').toLowerCase(),role=UI.val('tmRole');
  if(!name)return err('tmErr','Add their name.');
  if(!emailOk(email))return err('tmErr','Enter a valid email.');
  if(role==='founder'&&CS.current().role!=='founder')return err('tmErr','Only founders can add a founder.');
  if(CS.staffInvites.some(i=>i.email===email))return err('tmErr',`${email} already has an invitation.`);
  if(CS.staff.some(s=>(s.email||'').toLowerCase()===email||s.name.toLowerCase()===name.toLowerCase()))return err('tmErr',`${name} is already on the Bricly team.`);
  CS.staffInvites.push({id:CS.uid('inv'),name,email,role,skill:role==='contractor'?UI.val('tmSkill'):'',at:Date.now(),by:CS.me});
  CS.log({kind:'security',text:`Invited ${name} (${email}) to the Bricly team as ${CS.ROLE_LABEL[role]}`});
  UI.close();UI.toast(`Invitation sent to ${email}`);UI.render();
};
UI.teamResend=id=>{const i=CS.staffInvites.find(x=>x.id===id);i.at=Date.now();i.by=CS.me;CS.log({kind:'security',text:`Resent the Bricly team invitation to ${i.name} (${i.email})`});UI.toast(`Invitation resent to ${i.email}`);UI.render();};
UI.teamRevoke=id=>{const i=CS.staffInvites.find(x=>x.id===id);CS.staffInvites=CS.staffInvites.filter(x=>x.id!==id);CS.log({kind:'security',text:`Revoked the Bricly team invitation for ${i.name} (${i.email})`});UI.toast('Invitation revoked');UI.render();};
// Prototype only: the invited person signs in, joins the team and appears in "Signed in as".
UI.teamJoin=id=>{const i=CS.staffInvites.find(x=>x.id===id);CS.staffInvites=CS.staffInvites.filter(x=>x.id!==id);
  CS.staff.push({id:CS.uid('st'),name:i.name,email:i.email,role:i.role,...(i.skill?{skill:i.skill}:{})});
  CS.log({kind:'security',text:`${i.name} accepted the invitation and joined as ${CS.ROLE_LABEL[i.role]}`});UI.toast(`${i.name} joined the Bricly team`);UI.render();};
const baseTeamPeople=UI.screens.team;
UI.screens.team=(...args)=>{
  let html=baseTeamPeople(...args);
  const at=html.indexOf('<h2>People</h2>');if(at<0)return html;
  if(can('team.add'))html=html.slice(0,at)+html.slice(at).replace('<span class="sp"></span>',`<span class="sp"></span>${btn('Add person','CSUI.teamAdd()',{tone:'primary'})}`);
  if(CS.staffInvites.length){
    const rows=CS.staffInvites.map(i=>`<tr data-invite="${i.id}"><td><b>${esc(i.name)}</b><div class="muted small">${esc(i.email)}</div></td><td>${esc(CS.ROLE_LABEL[i.role])}${i.skill?`<div class="muted small">${esc(i.skill)}</div>`:''}</td><td>${chip('Invited','info')}<div class="muted small">${ago(i.at)} by ${esc(staffName(i.by))}</div>${can('team.add')?`<div class="row" style="margin-top:4px">${btn('Resend',`CSUI.teamResend('${i.id}')`)}${btn('Revoke',`CSUI.teamRevoke('${i.id}')`)}${btn('Demo: they sign in',`CSUI.teamJoin('${i.id}')`)}</div>`:''}</td></tr>`);
    const end=html.indexOf('</section>',html.indexOf('<h2>People</h2>'));
    html=html.slice(0,end)+`<h3 style="margin:14px 0 6px;font-size:14px">Invited</h3>${UI.tbl(['Person','Role','Status'],rows)}`+html.slice(end);
  }
  return html;
};
UI.render();
})();
