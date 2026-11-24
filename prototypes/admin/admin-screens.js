// Bricly Admin UI: shell, router, shared components, dialogs, and the
// Overview, Workspaces, workspace page and Alerts screens.
// More screens register on CSUI.screens in admin-screens-ops.js and admin-requests.js.
(function(){
const CS=window.CS,{esc,eur,ago,inDays,pct,can,acct,staffName,seatName,devName}=CS;
const UI=window.CSUI={screens:{},view:{alerts:{status:'active',sev:'all',acct:'all',mine:false},tl:'all',req:{tab:'needs',type:'all',ws:'all',mine:false,due:'all'}}};
const $=s=>document.querySelector(s);

// ---------- icons ----------
const ic=p=>`<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
const I={
  mission:ic('<circle cx="8" cy="8" r="6"/><circle cx="8" cy="8" r="2.5"/><path d="M8 1v2M8 13v2M1 8h2M13 8h2"/>'),
  workspaces:ic('<rect x="2" y="3" width="12" height="11" rx="1"/><path d="M5 3V2h6v1M2 7h12"/>'),
  alerts:ic('<path d="M8 2a4 4 0 0 1 4 4v3l1.5 2.5h-11L4 9V6a4 4 0 0 1 4-4zM6.5 13.5a1.5 1.5 0 0 0 3 0"/>'),
  integrations:ic('<path d="M6 10l4-4M5 7L3.5 8.5a2.5 2.5 0 0 0 3.5 3.5L8.5 10.5M11 9l1.5-1.5A2.5 2.5 0 0 0 9 4L7.5 5.5"/>'),
  doctor:ic('<path d="M2 8h3l1.5-3 3 6L11 8h3"/>'),
  queue:ic('<path d="M3 4h10M3 8h10M3 12h6"/>'),
  support:ic('<circle cx="8" cy="6" r="3"/><path d="M2.5 14a5.5 5.5 0 0 1 11 0"/>'),
  usage:ic('<path d="M3 13V8M8 13V3M13 13V6"/>'),
  commercial:ic('<path d="M10.5 5.5A3 3 0 1 0 10.5 10.5M4 7h5M4 9h5"/>'),
  platform:ic('<rect x="2" y="2.5" width="12" height="4" rx="1"/><rect x="2" y="9.5" width="12" height="4" rx="1"/><path d="M5 4.5h.01M5 11.5h.01"/>'),
  compliance:ic('<path d="M8 1.5l5 2v4c0 3-2.2 5.5-5 7-2.8-1.5-5-4-5-7v-4z"/><path d="M5.8 8l1.6 1.6L10.5 6.5"/>'),
  staff:ic('<circle cx="6" cy="6" r="2.5"/><path d="M1.5 13.5a4.5 4.5 0 0 1 9 0M11 4.5a2 2 0 0 1 0 4M12.5 13.5a4 4 0 0 0-1.5-3"/>'),
  search:ic('<circle cx="7" cy="7" r="4.5"/><path d="M10.5 10.5L14 14"/>'),
  slack:ic('<path d="M6 2v7M10 7v7M2 10h7M7 6h7"/>'),
  x:ic('<path d="M4 4l8 8M12 4l-8 8"/>'),
  requests:ic('<path d="M2 9l2-6h8l2 6v4H2z"/><path d="M2 9h3.5l1 1.5h3l1-1.5H14"/>'),
  newdev:ic('<rect x="3" y="2" width="10" height="12" rx="1"/><path d="M6 5h1M9 5h1M6 8h1M9 8h1M7 14v-3h2v3"/>'),
  units:ic('<rect x="2" y="3" width="12" height="10" rx="1"/><path d="M2 7h12M2 10h12M6 3v10"/>'),
  plans:ic('<rect x="2" y="2" width="12" height="12" rx="1"/><path d="M2 8h6v6M8 2v4M11 8h3"/>'),
  renders:ic('<rect x="2" y="3" width="12" height="10" rx="1"/><circle cx="6" cy="6.5" r="1.2"/><path d="M2 12l4-3.5 3 2.5 2-1.5 3 2.5"/>'),
  design:ic('<path d="M10.5 2.5l3 3L6 13H3v-3z"/>'),
};
Object.assign(I,{overview:I.mission,checks:I.doctor,billing:I.commercial,system:I.platform,privacy:I.compliance,team:I.staff});
UI.I=I;

// ---------- small components ----------
const chip=(t,tone='')=>`<span class="chip ${tone}">${esc(t)}</span>`;
const sev=s=>`<span class="sev ${s}" title="${esc(CS.SEV_LABEL[s]||s)}">${esc(CS.SEV_LABEL[s]||s)}</span>`;
const LIFE={contracted:['Contracted','neu'],provisioning:['Provisioning','info'],onboarding:['Onboarding','info'],live:['Live','ok'],renewal:['Renewal','warn'],risk:['At risk','bad'],churned:['Churned','neu']};
const life=k=>chip(...(LIFE[k]||[k,'']));
const STATUS={open:['Open','bad'],ack:['Acknowledged','warn'],snoozed:['Snoozed','neu'],resolved:['Resolved','ok']};
const alertStatus=st=>chip(...STATUS[st.status]);
const bar=(v,tone='')=>`<div class="bar" role="img" aria-label="${v}%"><i class="${tone}" style="width:${Math.min(100,v)}%"></i></div>`;
const spark=vals=>{if(vals.length<2)return '';const w=64,h=20,mx=Math.max(...vals)+2,mn=Math.min(...vals)-2;const pts=vals.map((v,i)=>`${(i/(vals.length-1)*w).toFixed(1)},${(h-(v-mn)/(mx-mn)*h).toFixed(1)}`).join(' ');return `<svg class="spark" width="${w}" height="${h}" aria-hidden="true"><polyline points="${pts}" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>`;};
const tbl=(heads,rows,empty='Nothing here.')=>rows.length?`<table class="tbl"><thead><tr>${heads.map(h=>`<th${h.startsWith('#')?' class="num"':''}>${esc(h.replace(/^#/,''))}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table>`:`<div class="empty">${esc(empty)}</div>`;
const card=(title,body,extra='')=>`<section class="card"><header><h2>${title}</h2><span class="sp"></span>${extra}</header>${body}</section>`;
const btn=(label,on,{tone='',dis=false,title='',sm=true}={})=>`<button class="btn ${tone} ${sm?'sm':''}" ${dis?'disabled':''} ${title?`title="${esc(title)}"`:''} onclick="${on}">${label}</button>`;
const js=v=>esc(JSON.stringify(v));
const healthOf=a=>CS.health(a);
const healthChip=a=>{const h=healthOf(a);return h.mode==='activation'?`<span class="hc"><span class="dot ${h.color}"></span>Activation ${h.pct}%</span>`:`<span class="hc"><span class="dot ${h.color}"></span>${h.score} ${h.color}${h.override?' (override)':''}</span>`;};
Object.assign(UI,{chip,sev,life,alertStatus,bar,spark,tbl,card,btn,js,healthChip,LIFE});

// ---------- toast and dialog ----------
let toastT;
UI.toast=(msg,undoId)=>{
  document.querySelector('.toast')?.remove();clearTimeout(toastT);
  const t=document.createElement('div');t.className='toast';t.setAttribute('role','status');
  t.innerHTML=`<span>${esc(msg)}</span>${undoId?`<button onclick="CSUI.undo('${undoId}')">Undo</button>`:''}`;
  document.body.appendChild(t);toastT=setTimeout(()=>t.remove(),6000);
};
UI.undo=id=>{CS.undoEntry(id);document.querySelector('.toast')?.remove();UI.toast('Undone and logged');UI.render();};
UI.dialog=(title,body,actions)=>{
  let d=$('#csDlg');if(!d){d=document.createElement('dialog');d.id='csDlg';d.className='cs-dlg';document.body.appendChild(d);}
  d.innerHTML=`<form method="dialog" onsubmit="return false"><div class="dlg-h"><h2 id="csDlgT">${title}</h2><button type="button" class="btn ghost sm" aria-label="Close" onclick="CSUI.close()">${I.x}</button></div><div class="dlg-b">${body}</div><div class="dlg-f">${actions}</div></form>`;
  d.setAttribute('aria-labelledby','csDlgT');
  if(!d.open)d.showModal();
  d.querySelector('.dlg-b input,.dlg-b select,.dlg-b textarea')?.focus();
};
UI.close=()=>$('#csDlg')?.close();
UI.val=id=>($('#'+id)?.value||'').trim();

// ---------- navigation ----------
// Strings are group headers. Each item: [route, label, permission]. Permission keys keep their old internal names.
const NAV=[
  'Daily work',['overview','Overview','alerts'],['requests','Requests','requests'],['workspaces','Workspaces','workspaces'],
  'Problems',['alerts','Alerts','alerts'],['checks','Data checks','doctor'],['integrations','Integrations','integrations'],['support','View as customer','support'],
  'Business',['usage','Usage','usage'],['billing','Billing','commercial'],
  'Settings',['system','System','platform'],['privacy','Privacy','compliance'],['team','Bricly team','staff'],
];
const navItem=k=>NAV.find(x=>Array.isArray(x)&&x[0]===k);
const allowed=k=>{const n=navItem(k);if(!n)return false;return n[2]==='requests'?(can('queue')||can('queue.own')||can('requests.work')||can('workspaces')):can(n[2]);};
UI.allowed=allowed;
// Old routes from before the plain names still open the right page, and the address bar is corrected.
const ALIAS={mission:'overview',queue:'requests',doctor:'checks',commercial:'billing',platform:'system',compliance:'privacy',staff:'team',accounts:'workspaces'};
const TAB_ALIAS={concierge:'requests',timeline:'history'};
const ID_ALIAS={'FQ-320':'RQ-1042'};
const route=()=>{
  const p=(location.hash.replace(/^#\/?/,'')||'').split('/').map(decodeURIComponent).filter(Boolean);let moved=false;
  if(ALIAS[p[0]]){p[0]=ALIAS[p[0]];moved=true;}
  if(p[0]==='workspaces'&&TAB_ALIAS[p[2]]){p[2]=TAB_ALIAS[p[2]];moved=true;}
  if(p[0]==='requests'&&ID_ALIAS[p[1]]){p[1]=ID_ALIAS[p[1]];moved=true;}
  if(moved)history.replaceState(null,'','#/'+p.map(encodeURIComponent).join('/'));
  return p;
};
UI.go=h=>{if(location.hash===h)UI.render();else location.hash=h;};

function navCounts(){
  const open=CS.alerts.filter(a=>a.state.status==='open');
  return {alerts:[open.length,open.some(a=>a.sev==='P1')],requests:[UI.req?UI.req.all().filter(UI.req.needsUs).length:0,false],
    support:[CS.sensitive.filter(r=>r.status==='pending').length+CS.pendingOps.filter(r=>r.status==='pending').length,false]};
}

UI.render=()=>{
  CS.evaluate();
  UI.req&&UI.req.syncDevs();
  let [screen,...args]=route();
  if(!screen||!allowed(screen)){const first=NAV.find(n=>Array.isArray(n)&&allowed(n[0]));screen=first[0];args=[];if(location.hash!=='#/'+screen)history.replaceState(null,'','#/'+screen);}
  const counts=navCounts(),m=CS.me;
  const groups=[];NAV.forEach(n=>typeof n==='string'?groups.push([n,[]]):groups[groups.length-1][1].push(n));
  $('#csNav').innerHTML=groups.map(([g,items])=>{const vis=items.filter(n=>allowed(n[0]));if(!vis.length)return '';
    return `<div class="grp">${g}</div>`+vis.map(([k,label])=>{const c=counts[k];
    return `<a href="#/${k}" class="${k===screen?'on':''}" ${k===screen?'aria-current="page"':''}>${I[k]}<span>${label}</span>${c&&c[0]?`<span class="n ${c[1]?'bad':''}">${c[0]}</span>`:''}</a>`;}).join('');}).join('');
  $('#csWho').innerHTML=CS.staff.map(s=>`<option value="${s.id}" ${s.id===m?'selected':''}>${esc(s.name)} · ${esc(CS.ROLE_LABEL[s.role])}</option>`).join('');
  const on=CS.oncall[0].staff;
  $('#csOncall').innerHTML=`${I.slack}<span>On call: <b>${on?esc(staffName(on)):'not set'}</b></span>`;
  renderBanner();
  const fn=UI.screens[screen];
  $('#csBody').innerHTML=fn?fn(...args):'<div class="empty">Not found.</div>';
  $('#csBody').dataset.screen=screen;
  document.title=`${$('#csBody h1')?.textContent||'Bricly Admin'} · Bricly Admin`;
};
function renderBanner(){
  const s=CS.sessions.find(x=>x.staff===CS.me&&!x.endedAt&&x.end>Date.now());
  const b=$('#csBanner');
  if(!s){b.hidden=true;b.innerHTML='';return;}
  const a=acct(s.acct),left=Math.max(0,Math.round((s.end-Date.now())/60e3));
  b.hidden=false;
  b.innerHTML=`<span>You are ${s.level==='L2'?'acting':'viewing'} as <b>${esc(seatName(a,s.asUser))}</b> in <a href="#/workspaces/${a.id}/pipeline">${esc(a.name)}</a> · ${s.level==='L2'?'Make changes':'View only'} · ${left} min left · Reason: ${esc(s.reason)}</span><span class="sp"></span>${btn('End session',`CSUI.endSession('${s.id}')`)}`;
}
UI.endSession=id=>{CS.endSession(id);UI.toast('Session ended and logged');UI.render();};
setInterval(()=>{const b=$('#csBanner');const had=!b.hidden;renderBanner();if(had&&b.hidden)UI.render();},30e3);

UI.switchStaff=id=>{CS.me=id;UI.toast(`Signed in as ${staffName(id)} (${CS.ROLE_LABEL[CS.staff.find(s=>s.id===id).role]})`);UI.render();};
UI.search=q=>{
  const box=$('#csSearchRes');q=q.trim().toLowerCase();
  if(!q){box.hidden=true;return;}
  const hits=[];
  CS.accounts.forEach(a=>{
    if(a.name.toLowerCase().includes(q))hits.push([`#/workspaces/${a.id}`,a.name,'Workspace']);
    a.devs.forEach(d=>d.name.toLowerCase().includes(q)&&hits.push([`#/workspaces/${a.id}/developments`,d.name,a.name]));
    a.seats.forEach(s=>s.name.toLowerCase().includes(q)&&hits.push([`#/workspaces/${a.id}/team`,s.name,`${a.name} · ${s.role}`]));
    a.opps.forEach(o=>o.id.toLowerCase().includes(q)&&hits.push([`#/workspaces/${a.id}/pipeline`,o.id,a.name]));
    a.units.forEach(u=>u.id.toLowerCase().includes(q.replace(/^#?/,'#'))&&hits.push([`#/workspaces/${a.id}/data`,u.id,a.name]));
  });
  if(window.BR&&(can('queue')||can('requests.work')))BR.all().forEach(r=>(r.id.toLowerCase().includes(q)||r.title.toLowerCase().includes(q))&&hits.push([`#/requests/${r.id}`,r.title,`Request · ${r.wsName}`]));
  box.hidden=false;
  box.innerHTML=hits.slice(0,8).map(([h,t,s])=>`<a href="${h}" onclick="CSUI.clearSearch()"><span>${esc(t)}</span><span class="muted small">${esc(s)}</span></a>`).join('')||'<div class="empty">No matches</div>';
};
UI.clearSearch=()=>{$('#csSearch').value='';$('#csSearchRes').hidden=true;};

// ---------- shared alert rendering ----------
const acctName=id=>id?acct(id).name:'Platform';
UI.alertRow=(al,{showAcct=true}={})=>{
  const st=al.state;
  return `<div class="al" data-alert="${esc(al.key)}">${sev(al.sev)}<a class="t" href="#/alerts/${encodeURIComponent(al.key)}">${esc(al.title)}</a><span>${alertStatus(st)}</span>
    <div class="d">${esc(al.detail)}</div>
    <div class="m">${showAcct?`<a href="${al.acct?`#/workspaces/${al.acct}`:'#/system'}">${esc(acctName(al.acct))}</a> ·`:''} first seen ${ago(st.firstSeen)} · ${st.assignee?'assigned to '+esc(staffName(st.assignee)):'unassigned'}${st.status==='snoozed'?` · snoozed: ${esc(st.reason)}`:''}</div></div>`;
};

// ---------- repair operation flow ----------
UI.opFlow=(opId,acctId,target)=>{
  const a=acct(acctId),op=CS.OPS[opId];
  const param=op.param==='rep'?a.seats.filter(s=>s.active&&['rep','manager'].includes(s.role)):null;
  const p=param?{rep:param[0].id}:{};
  const plan=op.plan(a,target,p);
  const may=can('ops.request');
  const body=`<p class="muted">${esc(a.name)}${target&&target!==acctId?' · '+esc(target):''}</p>
    ${param?`<label class="field"><span>Reassign to</span><select id="opRep" onchange="CSUI.opPreview('${opId}','${acctId}','${esc(target)}')">${param.map(s=>`<option value="${s.id}">${esc(s.name)} (${s.role})</option>`).join('')}</select></label>`:''}
    <div><h3>What will change</h3><ul class="changes" id="opChanges">${plan.changes.map(c=>`<li>${esc(c)}</li>`).join('')}</ul></div>
    ${op.p1?`<div class="note warn">This is a big change. A second person (a Founder or Engineer, not you) must approve it before it runs.</div>`:''}
    ${op.consent?`<label class="check"><input type="checkbox" id="opConsent"><span>The workspace owner agreed to this change (record where in the reason).</span></label>`:''}
    <label class="field"><span>Reason</span><textarea id="opReason" placeholder="Why this repair is needed"></textarea></label>
    <label class="field"><span>Ticket or alert</span><input id="opTicket" placeholder="e.g. #1190 or the alert title"></label>
    <p class="err" id="opErr" role="alert"></p>
    ${may?'':'<div class="note">Your role can\'t run fixes.</div>'}
    <p class="muted small">Bricly logs this in the team log and in the customer's own activity log.</p>`;
  UI.dialog(esc(op.label),body,`${btn('Cancel','CSUI.close()',{sm:false})}${btn(op.p1?'Request approval':'Run repair',`CSUI.opSubmit('${opId}','${acctId}','${esc(target)}')`,{tone:'primary',dis:!may,sm:false})}`);
};
UI.opPreview=(opId,acctId,target)=>{const a=acct(acctId);const plan=CS.OPS[opId].plan(a,target,{rep:UI.val('opRep')});$('#opChanges').innerHTML=plan.changes.map(c=>`<li>${esc(c)}</li>`).join('');};
UI.opSubmit=(opId,acctId,target)=>{
  const op=CS.OPS[opId],reason=UI.val('opReason'),ticket=UI.val('opTicket');
  const err=m=>{$('#opErr').textContent=m;};
  if(!reason)return err('Add a reason.');
  if(!ticket)return err('Add a ticket or alert reference.');
  if(op.consent&&!$('#opConsent').checked)return err('Confirm the workspace owner agreed.');
  const params=op.param==='rep'?{rep:UI.val('opRep')}:{};
  UI.close();
  if(op.p1){CS.requestOp(opId,acctId,target,params,reason,ticket);UI.toast(`Approval requested from a Founder or Engineer`);UI.render();return;}
  const e=CS.runOp(opId,acctId,target,params,{reason,ticket});
  UI.toast(`${op.label} done and logged`,e.id);UI.render();
};

// ---------- Overview ----------
UI.screens.overview=()=>{
  const R=UI.req,all=R.all(),open=all.filter(r=>r.status!=='done').sort(R.byDue);
  const needs=all.filter(R.needsUs),today=needs.filter(R.dueToday),over=needs.filter(R.overdue);
  const urgent=CS.alerts.filter(a=>a.sev==='P1'&&a.state.status==='open');
  const pend=CS.pendingOps.filter(r=>r.status==='pending'),sens=CS.sensitive.filter(r=>r.status==='pending');
  const sorted=[...CS.accounts].sort((x,y)=>attention(y)-attention(x));
  const incidents=CS.incidents.filter(i=>i.status==='open');
  const stat=(n,label,href,on,tone='')=>`<a class="card stat click ${n&&tone?tone:''}" href="${href}" onclick="${on}" data-stat="${esc(label)}"><b>${n}</b><span>${esc(label)}</span></a>`;
  return `<div class="page-head"><div><h1>Overview</h1><p>What needs us today, and how each workspace is doing.</p></div></div>
  ${incidents.map(i=>`<div class="note bad" style="margin-bottom:16px"><b>Something is down:</b> ${esc(i.title)} · ${i.affected.length} workspaces affected · <a href="#/system">Open System</a></div>`).join('')}
  ${pend.length||sens.length?`<div class="note warn" style="margin-bottom:16px">${pend.length?`${pend.length} fix${pend.length>1?'es':''} waiting for a second person to approve. `:''}${sens.length?`${sens.length} request${sens.length>1?'s':''} for private files waiting. `:''}<a href="#/support">Review</a></div>`:''}
  <div class="grid g4 ov-strip" style="margin-bottom:20px">
    ${stat(needs.length,'Requests waiting for us','#/requests',"CSUI.reqPreset({})")}
    ${stat(today.length,'Due today','#/requests',"CSUI.reqPreset({due:'today'})",'warn')}
    ${stat(over.length,'Overdue','#/requests',"CSUI.reqPreset({due:'overdue'})",'bad')}
    ${stat(urgent.length,'Urgent alerts','#/alerts',"CSUI.view.alerts.sev='P1';CSUI.view.alerts.status='active'",'bad')}
  </div>
  <div class="stack ov-stack">
    ${card(`Requests <span class="muted small">${open.length} open</span>`,`<div class="rq-panel" id="ovRequests">${open.slice(0,6).map(R.panelRow).join('')||'<div class="empty">No open requests.</div>'}${open.length>6?`<a class="small rq-more" href="#/requests" onclick="CSUI.reqPreset({})">${open.length-6} more ›</a>`:''}</div>`,`<a href="#/requests" class="small" onclick="CSUI.reqPreset({})">All requests ›</a>`)}
    <div class="grid g2 ov-minor">
      <a class="ov-alerts ${urgent.length?'bad':''}" href="#/alerts" onclick="CSUI.view.alerts.sev='P1';CSUI.view.alerts.status='active'">${I.alerts}<span>${urgent.length?`${urgent.length} urgent alert${urgent.length>1?'s':''}`:'No urgent alerts'}</span><span class="sp"></span>›</a>
      <details class="card ov-slack"><summary>${I.slack}<span>Slack · #bricly-alerts</span><span class="sp"></span><span class="muted small">On call: ${esc(CS.oncall[0].staff?staffName(CS.oncall[0].staff):'not set')}</span></summary>
        <div class="slack" style="margin-top:10px">${CS.slack.slice(0,4).map(m=>`<div>${esc(m.text).replace(/^(@\S+( \(no on-call set\))?)/,'<b>$1</b>')}<div class="muted small">${ago(m.at)}</div></div>`).join('')||'<div class="empty">No posts.</div>'}</div></details>
    </div>
    ${card('Workspaces',`<div class="fleet fleet-rows">${sorted.map(tile).join('')}</div>`,`<a href="#/workspaces" class="small">All workspaces</a>`)}
  </div>`;
};
function attention(a){const al=CS.alerts.filter(x=>x.acct===a.id&&x.state.status!=='resolved');return al.filter(x=>x.sev==='P1').length*100+al.filter(x=>x.sev==='P2').length*10+al.length+(healthOf(a).mode==='health'?(100-healthOf(a).score)/10:0);}
function tile(a){
  const h=healthOf(a),al=CS.alerts.filter(x=>x.acct===a.id&&['open','ack'].includes(x.state.status));
  const p1=al.filter(x=>x.sev==='P1').length,rq=UI.req.all().filter(r=>r.ws===a.id&&r.status!=='done').length,unread=UI.req.unreadFor(a.id);
  const badge=(k,n,label,tone='')=>n?`<span class="badge ${tone}" data-badge="${k}">${label}</span>`:'';
  return `<a class="tile ${h.color}" href="#/workspaces/${a.id}" data-acct="${a.id}">
    <div class="row tile-name"><b>${esc(a.name)}</b>${life(a.lifecycle)}</div><div class="tile-health">
    ${h.mode==='activation'?`<div class="row"><span class="score">${h.pct}%</span><span class="muted small">Activation · day ${h.day} of ${h.target}</span></div>${bar(h.pct,h.color==='Amber'?'warn':'')}`:
    `<div class="row"><span class="score">${h.score}</span><span class="muted">${h.color}</span><span class="sp"></span><span class="muted small">${h.trend>0?'▲':h.trend<0?'▼':'—'} ${Math.abs(h.trend)}</span></div>`}</div>
    <div class="badges">${badge('requests',rq,`${rq} request${rq>1?'s':''}`,'info')}${badge('replies',unread,`${unread} new repl${unread>1?'ies':'y'}`,'warn')}${badge('alerts',al.length,`${al.length} alert${al.length>1?'s':''}${p1?` · ${p1} urgent`:''}`,p1?'bad':'')}${rq||unread||al.length?'':'<span class="muted small">All clear</span>'}</div><span class="tile-go" aria-hidden="true">›</span></a>`;
}

// ---------- Workspaces ----------
UI.screens.workspaces=(id,tab,...rest)=>id?account360(id,tab||'overview',...rest):accountsList();
function accountsList(){
  const rows=CS.accounts.map(a=>{const h=healthOf(a),al=CS.alerts.filter(x=>x.acct===a.id&&x.state.status!=='resolved');
    return `<tr class="click" onclick="CSUI.go('#/workspaces/${a.id}')"><td><a href="#/workspaces/${a.id}">${esc(a.name)}</a><div class="muted small">Customer since ${esc(a.since)}</div></td><td>${life(a.lifecycle)}</td><td>${healthChip(a)}</td>
    <td>${a.devs.map(d=>esc(d.name)+(d.state==='draft'?' <span class="muted">(draft)</span>':'')).join('<br>')}</td><td class="num">${CS.activeUnits(a)} / ${CS.allowance(a)||'—'}</td>
    <td class="num">${al.filter(x=>x.sev==='P1').length?sev('P1')+' ':''}${al.length}</td><td class="num">${UI.req.all().filter(r=>r.ws===a.id&&r.status!=='done').length||'—'}</td><td class="num">${eur(a.arr)}</td><td>${a.renewalDays}d</td><td>${esc(staffName(a.owner))}</td></tr>`;});
  return `<div class="page-head"><div><h1>Workspaces</h1><p>Every customer. Open one to see everything about it.</p></div>${UI.wsListActions?UI.wsListActions():''}</div>
  <div class="card">${tbl(['Workspace','Stage','Health','Developments','#Active units','#Alerts','#Requests','#Yearly revenue','Renews in','Bricly owner'],rows)}</div>`;
}

const TABS=[['overview','Overview'],['developments','Developments'],['requests','Requests'],['team','People'],['integrations','Integrations'],['data','Data checks'],['pipeline','Pipeline'],['commercial','Billing'],['history','History']];
function account360(id,tab,...rest){
  const a=acct(id);if(!a)return '<div class="empty">Workspace not found.</div>';
  if(tab==='developments'&&rest[0])return UI.devView?UI.devView(a.id,rest[0],rest[1]):`<div class="crumb"><a href="#/workspaces">Workspaces</a> / <a href="#/workspaces/${a.id}/developments">${esc(a.name)}</a></div><h1>${esc(devName(a,rest[0]))}</h1><p class="muted" style="margin-top:8px">The development view is loading. Try again in a moment.</p>`;
  const h=healthOf(a),al=CS.alerts.filter(x=>x.acct===a.id&&x.state.status!=='resolved');
  const sess=CS.activeSession(a.id);
  const counts={data:CS.doctor(a).found.length,overview:al.length,requests:UI.req.all().filter(r=>r.ws===a.id&&r.status!=='done').length};
  const head=`<div class="crumb"><a href="#/workspaces">Workspaces</a> / ${esc(a.name)}</div>
  <div class="page-head"><div><div class="row"><h1>${esc(a.name)}</h1>${life(a.lifecycle)}${CS.paused[a.id]?chip('WhatsApp paused','bad'):''}${CS.restrictions[a.id]?chip('Restricted: '+CS.restrictions[a.id].what,'bad'):''}</div>
    <p>${healthChip(a)} · ${eur(a.arr)} a year · Renews in ${a.renewalDays} days · Bricly owner ${can('owner.set')?`<select aria-label="Bricly owner" onchange="CSUI.setOwner('${a.id}',this.value)">${CS.staff.filter(s=>['founder','cs'].includes(s.role)).map(s=>`<option value="${s.id}" ${s.id===a.owner?'selected':''}>${esc(s.name)}</option>`).join('')}</select>`:esc(staffName(a.owner))}
    ${sess?' · '+chip(`You are viewing as a customer: ${Math.round((sess.end-Date.now())/60e3)} min left`,'warn'):''}</p></div><span class="sp"></span>
    <div class="row">${UI.wsActions?UI.wsActions(a):''}${can('support.l1')?btn('View as customer',`CSUI.sessionDialog('${a.id}')`,{tone:'primary'}):''}${btn('Download diagnostics',`CSUI.exportDiag('${a.id}')`)}${can('platform.act')?btn(CS.paused[a.id]?'Resume WhatsApp':'Pause WhatsApp',`CSUI.togglePause('${a.id}')`,{tone:CS.paused[a.id]?'':'danger'}):''}</div></div>
  <nav class="tabs" aria-label="Workspace sections">${TABS.map(([k,l])=>`<a href="#/workspaces/${a.id}/${k}" class="${k===tab?'on':''}" ${k===tab?'aria-current="page"':''}>${l}${counts[k]?`<span class="n">${counts[k]}</span>`:''}</a>`).join('')}</nav>`;
  const fn=T[tab]||T.overview;
  return head+fn(a,h,al);
}
UI.setOwner=(id,staff)=>{const a=acct(id);const prev=a.owner;a.owner=staff;CS.log({kind:'workspace',acct:id,text:`Bricly owner changed from ${staffName(prev)} to ${staffName(staff)}`,customerVisible:false});UI.toast('Bricly owner updated');UI.render();};
UI.exportDiag=id=>{CS.log({kind:'export',acct:id,text:'Downloaded diagnostics (no personal data)',customerVisible:false});UI.toast('Diagnostics downloaded (no personal data)');UI.render();};
UI.togglePause=id=>{
  const on=!CS.paused[id];
  UI.dialog(on?'Pause WhatsApp':'Resume WhatsApp',`<p>${on?'Stops every WhatsApp message this workspace sends, automatic or from a rep. Messages coming in, and rep commands, keep working.':'WhatsApp messages start sending again.'}</p><label class="field"><span>Reason</span><textarea id="pzReason"></textarea></label><p class="err" id="pzErr" role="alert"></p>`,
    `${btn('Cancel','CSUI.close()',{sm:false})}${btn(on?'Pause':'Resume',`CSUI.doPause('${id}',${on})`,{tone:on?'danger':'primary',sm:false})}`);
};
UI.doPause=(id,on)=>{const r=UI.val('pzReason');if(!r){$('#pzErr').textContent='Add a reason.';return;}
  if(on)CS.paused[id]={by:CS.me,at:Date.now(),reason:r};else delete CS.paused[id];
  CS.log({kind:'platform',acct:id,text:`${on?'Paused':'Resumed'} outbound WhatsApp`,reason:r});UI.close();UI.toast(on?'WhatsApp paused':'WhatsApp resumed');UI.render();};

const T={};
T.overview=(a,h,al)=>{
  const healthCard=h.mode==='activation'?card('Activation tracker',`<div class="row" style="margin-bottom:8px"><b>Day ${h.day} of ${h.target}</b><span class="muted">· ${h.done} of ${h.total} steps</span><span class="sp"></span>${chip(h.color==='Green'?'On track':'Behind',h.color==='Green'?'ok':'warn')}</div>${bar(h.pct,h.color==='Green'?'':'warn')}
    <div class="steps" style="margin-top:12px">${h.steps.map((s,i)=>`<div><span class="ic ${s.done?'done':s.waitingDays>=5?'stuck':''}">${s.done?'✓':i+1}</span><div><div>${esc(s.label)}</div><div class="muted small">${s.done?`Done ${s.days}d ago`:s.waitingDays?`Waiting ${s.waitingDays} days${s.req?` · <a href="#/requests/${s.req}">${s.req}</a>`:''}`:s.req?`<a href="#/requests/${s.req}">${s.req}</a>`:'Not started'}</div></div>${!s.done&&can('alerts.act')?`<span class="sp"></span>${btn('Mark done',`CSUI.stepDone('${a.id}','${s.k}')`)}`:''}</div>`).join('')}</div>
    <p class="muted small" style="margin-top:8px">The health score starts once the workspace is live.</p>`):
    card('Workspace health',`<div class="health"><div class="ring ${h.color}" style="--v:${h.score}" role="img" aria-label="Health ${h.score} of 100"><b>${h.score}</b></div><div><div class="row"><b>${h.color}</b><span class="muted">${h.trend>0?'▲':h.trend<0?'▼':'—'} ${Math.abs(h.trend)} vs last week</span>${spark(h.hist)}</div>
      ${h.override?`<div class="note warn small" style="margin-top:6px">Score set by hand by ${esc(staffName(h.override.by))}: ${esc(h.override.reason)}. Computed score is ${h.computed}. Expires ${CS.inDays(Math.round((h.override.until-Date.now())/CS.D))}.</div>`:''}
      <div class="muted small" style="margin-top:6px">What pulls it down</div><ol style="margin:4px 0 0;padding-left:18px">${h.drivers.map(d=>`<li>${esc(d.text)}</li>`).join('')||'<li>Nothing pulling the score down</li>'}</ol></div></div>
      <div style="margin-top:14px">${h.pillars.map(p=>`<div class="pillar"><span>${p.label} <span class="muted small">${p.w}%</span></span>${bar(p.score,p.score<50?'bad':p.score<75?'warn':'')}<b class="num">${p.score}</b></div>`).join('')}</div>`,
      can('alerts.act')?(h.override?btn('Clear hand-set score',`CSUI.clearOverride('${a.id}')`):btn('Set score by hand',`CSUI.overrideDialog('${a.id}')`)):'');
  const notes=a.notes.slice().sort((x,y)=>y.at-x.at);
  return `<div class="grid g-main"><div class="stack">${healthCard}
    ${card(`Open alerts (${al.length})`,al.map(x=>UI.alertRow(x,{showAcct:false})).join('')||'<div class="empty">No open alerts.</div>')}</div>
    <div class="stack">
      ${card('Facts',`<dl class="kv"><dt>Developments</dt><dd>${a.devs.map(d=>esc(d.name)).join(', ')}</dd><dt>Active units</dt><dd>${CS.allowance(a)?`${CS.activeUnits(a)} of ${CS.allowance(a)} allowed`:'No active development yet'}</dd><dt>Seats</dt><dd>${a.seats.filter(s=>s.active).length} active</dd><dt>Activation</dt><dd>${esc(a.contract.activation)}</dd><dt>Retainer</dt><dd>${esc(a.contract.retainer)}</dd><dt>AI credits</dt><dd>${pct(a.credits.used,a.credits.allowance)}% used</dd></dl>`)}
      ${card('Notes',`${can('notes')||can('alerts.act')?`<div class="row" style="margin-bottom:8px"><input id="noteIn" class="sp" style="flex:1;padding:6px 8px;border:1px solid var(--line);border-radius:6px" placeholder="Add a note for the team" aria-label="New note">${btn('Add',`CSUI.addNote('${a.id}')`)}</div>`:''}<div class="list">${notes.map(n=>`<div><div>${esc(n.text)}</div><div class="muted small">${esc(staffName(n.by))} · ${ago(n.at)}</div></div>`).join('')}</div>`)}
    </div></div>`;
};
UI.stepDone=(id,k)=>{const a=acct(id),s=a.onboarding.steps.find(x=>x.k===k);s.done=true;s.days=0;delete s.waitingDays;CS.log({kind:'onboarding',acct:id,text:`Onboarding step done: ${s.label}`,customerVisible:false});
  if(a.onboarding.steps.every(x=>x.done)){a.lifecycle='live';CS.log({kind:'onboarding',acct:id,text:'Workspace activated: success gate passed',customerVisible:false});}
  UI.toast('Step marked done');UI.render();};
UI.addNote=id=>{const t=UI.val('noteIn');if(!t)return;const a=acct(id);a.notes.push({by:CS.me,at:Date.now(),text:t});CS.timeline(id,'note',t,staffName(CS.me));UI.render();};
UI.overrideDialog=id=>UI.dialog('Set the health score by hand',`<p class="muted">The calculated score stays visible next to yours.</p><label class="field"><span>Score (0–100)</span><input id="ovScore" type="number" min="0" max="100"></label><label class="field"><span>Reason</span><textarea id="ovReason" placeholder="What you know that the numbers don't show"></textarea></label><label class="field"><span>Expires after</span><select id="ovDays"><option value="7">7 days</option><option value="14" selected>14 days</option><option value="30">30 days</option></select></label><p class="err" id="ovErr" role="alert"></p>`,
  `${btn('Cancel','CSUI.close()',{sm:false})}${btn('Save override',`CSUI.saveOverride('${id}')`,{tone:'primary',sm:false})}`);
UI.saveOverride=id=>{const s=Number(UI.val('ovScore')),r=UI.val('ovReason');if(UI.val('ovScore')===''||s<0||s>100)return $('#ovErr').textContent='Enter a score from 0 to 100.';if(!r)return $('#ovErr').textContent='Add a reason.';
  CS.overrides[id]={score:s,reason:r,by:CS.me,until:Date.now()+Number(UI.val('ovDays'))*CS.D};CS.log({kind:'workspace',acct:id,text:`Health score overridden to ${s}`,reason:r,customerVisible:false});UI.close();UI.toast('Override saved');UI.render();};
UI.clearOverride=id=>{delete CS.overrides[id];CS.log({kind:'workspace',acct:id,text:'Health score override cleared',customerVisible:false});UI.render();};

const CLEAR={paid:['Paid','ok'],covered:['Covered by contract','info'],outstanding:['Not paid','bad']};
T.developments=a=>{
  const n=CS.activeUnits(a),cap=CS.allowance(a);
  const rows=a.devs.map(d=>{const units=a.units.filter(u=>u.dev===d.id);const ready=Object.entries(d.ready).map(([k,v])=>`<span class="${v?'':'muted'}">${v?'✓':'○'} ${({units:'Units reviewed',prices:'Prices',media:'Media',plans:'Level plans'})[k]}</span>`).join('<br>');
    const open=UI.req.all().filter(r=>r.ws===a.id&&r.dev===d.id&&r.status!=='done');
    return `<tr data-dev="${d.id}"><td><a href="#/workspaces/${a.id}/developments/${d.id}"><b>${esc(d.name)}</b></a><div class="muted small">${units.length} sample units tracked</div></td><td>${open.length?`<a class="badge info" data-badge="requests" href="#/workspaces/${a.id}/requests">${open.length} open</a>`:'<span class="muted">None</span>'}</td><td>${chip(d.state==='active'?'Active':d.state==='draft'?'Draft':d.state,d.state==='active'?'ok':'')}</td><td>${esc(d.band)}</td><td class="num">${d.allowance||'—'}</td>
    <td>${chip(...CLEAR[d.clearance])}<div class="muted small">${esc(d.ref||'No reference')}</div></td><td class="small">${ready}</td><td>${d.revisions?`${d.revisions} change waiting to publish, ${d.revisionDays}d`:'<span class="muted">None</span>'}</td>
    <td>${can('clearance.set')?btn('Set payment',`CSUI.clearanceDialog('${a.id}','${d.id}')`):''} ${can('commercial.act')?btn('Allowance',`CSUI.allowanceDialog('${a.id}','${d.id}')`):''}</td></tr>`;});
  return `<div class="stack">${card('Active units',`<div class="row" style="margin-bottom:6px"><b>${n} of ${cap||0}</b><span class="muted">available, on hold and reserved units on live developments</span><span class="sp"></span>${cap?chip(pct(n,cap)+'%',n>=cap?'bad':n>=cap*.9?'warn':'ok'):''}</div>${bar(pct(n,cap||1),n>=cap?'bad':n>=cap*.9?'warn':'')}`)}
  ${card('Developments',tbl(['Development','Requests','State','Size','#Allowance','Activation payment','Ready','Unpublished changes',''],rows,'No developments yet.'),can('requests.work')?btn('Add development',`CSUI.reqNew({ws:'${a.id}',type:'newdev'})`,{tone:'primary'}):'')}
  <p class="muted small">Bricly marks the activation payment. The owner can't do it themselves. Turning a development on stays the owner's job in Bricly.</p></div>`;
};
UI.clearanceDialog=(id,devId)=>{const d=acct(id).devs.find(x=>x.id===devId);
  UI.dialog(`Activation payment · ${esc(d.name)}`,`<fieldset style="border:0;padding:0;margin:0;display:flex;flex-direction:column;gap:8px"><legend class="sr">Clearance</legend>${Object.entries(CLEAR).map(([k,[l]])=>`<label class="check"><input type="radio" name="clr" value="${k}" ${d.clearance===k?'checked':''}><span>${l}</span></label>`).join('')}</fieldset>
  <label class="field"><span>Reference</span><input id="clrRef" value="${esc(d.ref)}" placeholder="Invoice ID or contract clause"></label><p class="err" id="clrErr" role="alert"></p>`,
  `${btn('Cancel','CSUI.close()',{sm:false})}${btn('Save',`CSUI.saveClearance('${id}','${devId}')`,{tone:'primary',sm:false})}`);};
UI.saveClearance=(id,devId)=>{const a=acct(id),d=a.devs.find(x=>x.id===devId),v=document.querySelector('input[name=clr]:checked')?.value,ref=UI.val('clrRef');
  if(v!=='outstanding'&&!ref)return $('#clrErr').textContent='Add the invoice ID or contract clause.';
  d.clearance=v;d.ref=v==='outstanding'?'':ref;
  CS.log({kind:'commercial',acct:id,text:`Set the activation payment for ${d.name}: ${CLEAR[v][0]}`,reason:ref||'—'});UI.close();UI.toast(v==='outstanding'?'Marked as not paid':`Cleared. ${a.seats.find(s=>s.role==='owner').name} can now activate ${d.name}.`);UI.render();};
UI.allowanceDialog=(id,devId)=>{const d=acct(id).devs.find(x=>x.id===devId);
  UI.dialog(`Allowance · ${esc(d.name)}`,`<label class="field"><span>Size</span><select id="alBand">${['Up to 50','51–150','151–300'].map(b=>`<option ${b===d.band?'selected':''}>${b}</option>`).join('')}</select></label><label class="field"><span>Active units allowed</span><input id="alN" type="number" min="0" value="${d.allowance}"></label><label class="field"><span>Reason</span><textarea id="alReason" placeholder="e.g. Band upgrade agreed at renewal"></textarea></label><p class="err" id="alErr" role="alert"></p>`,
  `${btn('Cancel','CSUI.close()',{sm:false})}${btn('Save',`CSUI.saveAllowance('${id}','${devId}')`,{tone:'primary',sm:false})}`);};
UI.saveAllowance=(id,devId)=>{const d=acct(id).devs.find(x=>x.id===devId),r=UI.val('alReason');if(!r)return $('#alErr').textContent='Add a reason.';
  const prev=`${d.band}, ${d.allowance}`;d.band=UI.val('alBand');d.allowance=Number(UI.val('alN'))||0;CS.log({kind:'commercial',acct:id,text:`Changed ${d.name} entitlement from ${prev} to ${d.band}, ${d.allowance} units`,reason:r});UI.close();UI.toast('Entitlement updated');UI.render();};

T.team=a=>{
  const reps=a.seats.filter(s=>s.role==='rep'&&s.active),activeReps=reps.filter(s=>s.acts7>0&&s.lastLogin<7);
  const rows=a.seats.map(s=>{const d=s.actsPrev?Math.round((s.acts7-s.actsPrev)/s.actsPrev*100):0;const myOpps=a.opps.filter(o=>o.rep===s.id&&o.stage!=='closed_won');
    return `<tr data-seat="${s.id}"><td><b>${esc(s.name)}</b>${s.email?`<div class="muted small">${esc(s.email)}</div>`:''}</td><td>${esc(s.role)}</td><td>${s.invited?chip('Invited','info'):s.active?chip('Active','ok'):chip('Deactivated','')}</td><td>${s.invited?`<span class="muted">Not signed in yet</span>${UI.wsInviteActions?UI.wsInviteActions(a,s):''}`:s.lastLogin===0?'Today':s.lastLogin+'d ago'}</td>
    <td class="num">${s.acts7} <span class="small" style="color:${d<-30?'var(--bad)':'var(--muted)'}">${s.actsPrev?(d>0?'+':'')+d+'%':''}</span></td><td class="num">${s.wa7}</td><td class="num">${myOpps.length}</td><td class="num">${myOpps.filter(o=>o.lastAct>=14).length}</td>
    <td>${s.waLinked?chip('Linked','ok'):chip('Not linked','warn')}</td><td>${s.calendarOk?chip('OK','ok'):chip('Token expired','bad')}</td></tr>`;});
  return `<div class="stack"><div class="grid g4">
    <div class="card stat"><b>${activeReps.length}/${reps.length}</b><span>Reps active this week</span></div>
    <div class="card stat"><b>${a.seats.reduce((s,x)=>s+x.acts7,0)}</b><span>Activities logged in 7 days</span></div>
    <div class="card stat"><b>${a.seats.reduce((s,x)=>s+x.wa7,0)}</b><span>WhatsApp commands in 7 days</span></div>
    <div class="card stat"><b>${pct(a.opps.filter(o=>o.stage!=='closed_won'&&o.next).length,a.opps.filter(o=>o.stage!=='closed_won').length)}%</b><span>Deals with a next step</span></div></div>
    ${card('People and activity',tbl(['Person','Role','Status','Last signed in','#Activities 7d','#WhatsApp commands','#Open deals','#Untouched 14d+','WhatsApp','Calendar'],rows),UI.wsInviteBtn?UI.wsInviteBtn(a):'')}
    <p class="muted small">If reps don't log their work, the data is wrong. Activity counts the most in the health score.</p></div>`;
};

T.integrations=a=>UI.integrationCards(a);

T.data=a=>{
  const doc=CS.doctor(a);
  const groups=[...new Set(CS.CHECKS.map(c=>c.group))];
  const findings=groups.map(g=>{const f=doc.found.filter(x=>x.group===g);const checks=CS.CHECKS.filter(c=>c.group===g);
    return `<h3 style="margin:14px 0 6px">${esc(g)} <span class="muted small">${checks.length-new Set(f.map(x=>x.check)).size} of ${checks.length} checks pass</span></h3>${f.length?tbl(['Urgency','Check','What we found',''],f.map(x=>`<tr data-check="${x.check}"><td>${sev(x.sev)}</td><td>${esc(x.label)}</td><td>${esc(x.detail)}</td><td>${x.op?btn(esc(CS.OPS[x.op].label),`CSUI.opFlow('${x.op}','${a.id}','${esc(x.target)}')`,{dis:!can('ops.request')}):'<span class="muted small">Follow the steps</span>'}</td></tr>`)):'<div class="muted small">All checks pass.</div>'}`;}).join('');
  const imps=a.imports.map(i=>`<tr><td class="mono">${i.id}</td><td>${esc(i.type)}</td><td>${chip(i.status==='attention'?'Needs attention':i.status==='undone'?'Undone':'Applied',i.status==='attention'?'warn':i.status==='undone'?'':'ok')}</td><td class="num">${i.rows}</td><td class="num">${i.created}</td><td class="num">${i.matched}</td><td class="num">${i.failed}</td><td>${i.days}d ago · ${esc(i.by)}</td><td>${i.days<=7?`For ${7-i.days} more days`:'<span class="muted">No longer</span>'}</td></tr>`);
  const jobs=a.jobs.map(j=>`<tr><td class="mono">${j.id}</td><td>${esc(j.kind)}</td><td>${esc(j.target)}</td><td>${chip(j.state==='dead'?'Failed':'Done',j.state==='dead'?'bad':'ok')}</td><td class="num">${j.tries}</td><td>${esc(j.error)}</td><td>${j.state==='dead'?btn('Retry',`CSUI.opFlow('retry_job','${a.id}','${j.id}')`,{dis:!can('ops.request')}):''}</td></tr>`);
  return `<div class="stack">${card(`Data checks · score ${doc.score}`,findings,`<span class="muted small">Checked every 15 minutes and after each import</span>`)}
    ${card('Imports',tbl(['Import','Type','Status','#Rows','#Created','#Matched','#Failed','When','Customer can undo'],imps,'No imports yet.'))}
    ${card('Background jobs',tbl(['Job','What','For','State','#Tries','Last error',''],jobs,'No failed jobs.'))}</div>`;
};

T.pipeline=a=>{
  const s=CS.activeSession(a.id);
  const stages=Object.keys(CS.STAGE_LABEL).map(k=>[k,a.opps.filter(o=>o.stage===k).length]).filter(x=>x[1]);
  const rows=a.opps.map(o=>{const b=CS.buyers[o.id]||['Unknown','+356 0000 0000'];
    return `<tr data-opp="${o.id}"><td class="mono">${o.id}</td><td>${esc(CS.STAGE_LABEL[o.stage])}</td><td>${o.units.map(esc).join(', ')||'—'}</td><td>${esc(seatName(a,o.rep))}</td><td>${o.lastAct}d ago</td><td>${o.next?'✓':'<span style="color:var(--bad)">None</span>'}</td>
    <td>${s?esc(b[0]):`<span class="muted" title="Open a support session to see personal data">${esc(CS.mask(b[0]))}</span>`}</td><td class="mono">${s?esc(b[1]):esc(CS.maskPhone(b[1]))}</td>
    <td><div class="row">${s&&s.level==='L2'?btn('Add note',`CSUI.sessionNote('${a.id}','${o.id}')`):''}${btn('KYC files',`CSUI.kyc('${a.id}','${o.id}')`)}${btn('Message buyer','',{dis:true,title:'Bricly staff can never message a buyer. A rep must send it.'})}</div></td></tr>`;});
  return `<div class="stack">${s?'':'<div class="note">Names and phone numbers are hidden. Use View as customer (with a reason) to see them. The customer sees this in their activity log.</div>'}
  <div class="grid g4">${[['Leads in 7 days',a.integrations.forms.reduce((t,f)=>t+f.subs7,0)],['Leads with no rep',a.leadsUnassigned.length],['Approvals waiting',a.approvalsPending.length],['Holds ending within 7 days',a.units.filter(u=>u.status==='hold'&&u.holdDays>=0&&u.holdDays<=7).length]].map(([l,v])=>`<div class="card stat"><b>${v}</b><span>${l}</span></div>`).join('')}</div>
  ${card('Deals by stage',`<div class="row">${stages.map(([k,n])=>chip(`${CS.STAGE_LABEL[k]} · ${n}`,'info')).join('')||'<span class="muted">No deals yet.</span>'}</div>`)}
  ${card('Deals',tbl(['Deal','Stage','Units','Rep','Last activity','Next step','Buyer','Phone',''],rows,'No deals yet.'))}</div>`;
};
UI.kyc=(id,opp)=>{
  const ok=CS.sensitive.find(r=>r.acct===id&&r.what===`KYC files for ${opp}`&&r.status==='approved'&&r.requestedBy===CS.me);
  if(ok){CS.log({kind:'sensitive',acct:id,text:`Downloaded KYC files for ${opp}`,reason:ok.reason});UI.toast('KYC files downloaded and logged');UI.render();return;}
  const pend=CS.sensitive.find(r=>r.acct===id&&r.what===`KYC files for ${opp}`&&r.status==='pending'&&r.requestedBy===CS.me);
  if(pend){UI.toast('Waiting for a second approver');return;}
  UI.dialog('Request KYC files',`<p>ID and anti-money-laundering files need a second person to approve (a Founder or Engineer, not you), every time.</p><label class="field"><span>Reason</span><textarea id="sdReason"></textarea></label><p class="err" id="sdErr" role="alert"></p>`,
    `${btn('Cancel','CSUI.close()',{sm:false})}${btn('Request approval',`CSUI.reqKyc('${id}','${opp}')`,{tone:'primary',sm:false})}`);
};
UI.reqKyc=(id,opp)=>{const r=UI.val('sdReason');if(!r)return $('#sdErr').textContent='Add a reason.';CS.requestSensitive(id,`KYC files for ${opp}`,r);UI.close();UI.toast('Approval requested');UI.render();};
UI.sessionNote=(id,opp)=>UI.dialog(`Add note to ${opp}`,`<p class="muted">The customer sees this as "Bricly support (${esc(CS.current().name)}) on behalf of ${esc(seatName(acct(id),CS.activeSession(id).asUser))}".</p><label class="field"><span>Note</span><textarea id="snText"></textarea></label>`,
  `${btn('Cancel','CSUI.close()',{sm:false})}${btn('Add note',`CSUI.saveSessionNote('${id}','${opp}')`,{tone:'primary',sm:false})}`);
UI.saveSessionNote=(id,opp)=>{const t=UI.val('snText');if(!t)return;const s=CS.activeSession(id);CS.log({kind:'session',acct:id,text:`Added a note to ${opp} on behalf of ${seatName(acct(id),s.asUser)}`,reason:s.reason});UI.close();UI.toast('Note added and attributed');UI.render();};

T.requests=a=>{
  const R=UI.req,items=R.all().filter(r=>r.ws===a.id).sort(R.byDue),open=items.filter(r=>r.status!=='done');
  return `<div class="stack"><div class="grid g3"><div class="card stat"><b>${open.length}</b><span>Open requests</span></div><div class="card stat"><b>${items.length-open.length}</b><span>Done</span></div><div class="card stat"><b>${a.credits.used.toLocaleString()}</b><span>AI credits used of ${a.credits.allowance.toLocaleString()}</span></div></div>
  ${card('Requests',R.table(items,'No requests yet.'),`${can('requests.work')?btn('New request',`CSUI.reqNew({ws:'${a.id}'})`,{tone:'primary'}):''}<a class="small" href="#/requests" onclick="CSUI.reqPreset({ws:'${a.id}'})">All requests</a>`)}</div>`;
};
T.commercial=a=>UI.commercialPanel(a);
T.history=a=>{
  const K={staff:'Bricly team',customer:'Customer',alert:'Alert',import:'Import',note:'Note',billing:'Billing'};
  const f=UI.view.tl,items=(a.timeline||[]).filter(t=>f==='all'||t.kind===f);
  return `<div class="card"><div class="seg" role="group" aria-label="Filter history" style="margin-bottom:12px">${[['all','All'],...Object.entries(K)].map(([k,l])=>`<button class="${f===k?'on':''}" aria-pressed="${f===k}" onclick="CSUI.view.tl='${k}';CSUI.render()">${l}</button>`).join('')}</div>
  <div class="tl">${items.map(t=>`<div><span class="muted small">${ago(t.at)}</span><span class="dot ${t.kind==='alert'?'bad':t.kind==='staff'?'warn':t.kind==='customer'?'ok':'neu'}" style="margin-top:6px"></span><div><div>${esc(t.text)}</div><div class="k">${K[t.kind]||t.kind}${t.who?' · '+esc(t.who):''}</div></div></div>`).join('')||'<div class="empty">Nothing yet.</div>'}</div></div>`;
};

// ---------- Alerts ----------
UI.screens.alerts=key=>key?alertDetail(key):alertsList();
function alertsList(){
  const v=UI.view.alerts;
  const all=[...CS.alerts,...CS.resolvedAlerts.map(r=>({key:r.key,state:r.state,sev:'—',title:r.key.split(':')[0].replace(/_/g,' '),acct:CS.acct(r.key.split(':')[1])?r.key.split(':')[1]:null,detail:r.state.resolvedBy==='auto'?'The problem cleared.':esc(r.state.note||'Resolved by the Bricly team.'),rule:r.key.split(':')[0]}))];
  const list=all.filter(a=>(v.status==='active'?['open','ack'].includes(a.state.status):a.state.status===v.status)&&(v.sev==='all'||a.sev===v.sev)&&(v.acct==='all'||a.acct===v.acct)&&(!v.mine||a.state.assignee===CS.me));
  const seg=(k,opts)=>`<div class="seg" role="group">${opts.map(([val,l])=>`<button class="${v[k]===val?'on':''}" aria-pressed="${v[k]===val}" onclick="CSUI.view.alerts.${k}='${val}';CSUI.render()">${l}</button>`).join('')}</div>`;
  const n=s=>CS.alerts.filter(a=>s==='active'?['open','ack'].includes(a.state.status):a.state.status===s).length;
  return `<div class="page-head"><div><h1>Alerts</h1><p>Problems we spotted, each with steps to fix. An alert closes by itself when the problem clears. Urgent ones also go to #bricly-alerts in Slack.</p></div></div>
  <div class="row" style="margin-bottom:12px">${seg('status',[['active',`Active (${n('active')})`],['snoozed',`Snoozed (${n('snoozed')})`],['resolved',`Resolved (${CS.resolvedAlerts.length})`]])}
  ${seg('sev',[['all','All'],['P1','Urgent'],['P2','Today'],['P3','This week']])}
  <select aria-label="Workspace" onchange="CSUI.view.alerts.acct=this.value;CSUI.render()" style="padding:5px 8px;border:1px solid var(--line);border-radius:6px"><option value="all">All workspaces</option>${CS.accounts.map(a=>`<option value="${a.id}" ${v.acct===a.id?'selected':''}>${esc(a.name)}</option>`).join('')}</select>
  <label class="check"><input type="checkbox" ${v.mine?'checked':''} onchange="CSUI.view.alerts.mine=this.checked;CSUI.render()"><span>Assigned to me</span></label></div>
  <div class="card" id="alertList">${list.map(al=>al.sev==='—'?`<div class="al">${chip('Resolved','ok')}<b>${esc(al.title)}</b><span class="muted small">${ago(al.state.resolvedAt)}</span><div class="d">${al.detail}</div><div class="m">${esc(al.acct?acct(al.acct).name:'Platform')}</div></div>`:UI.alertRow(al)).join('')||'<div class="empty">No alerts match.</div>'}</div>
  ${card('How urgent',`<dl class="kv"><dt>${sev('P1')}</dt><dd>Money, data or privacy is being harmed right now. Slack tags whoever is on call. Pick it up within 15 minutes.</dd><dt>${sev('P2')}</dt><dd>Something a customer needs is broken. Fix it today.</dd><dt>${sev('P3')}</dt><dd>Getting worse, or a risk. Look at it in the weekly review.</dd></dl>`)}`;
}
function alertDetail(key){
  const al=CS.alerts.find(a=>a.key===key);
  if(!al){const st=CS.alertState[key];return `<div class="crumb"><a href="#/alerts">Alerts</a></div><h1>Alert resolved</h1><p class="muted" style="margin:8px 0 16px">${st?.resolvedBy==='auto'?'The problem cleared, so the alert closed itself.':'This alert is resolved.'}</p>${st?card('History',`<div class="list">${st.history.map(h=>`<div>${esc(h.text)} <span class="muted small">· ${ago(h.at)}${h.by?' · '+esc(staffName(h.by)):''}</span></div>`).join('')}</div>`):''}`;}
  const st=al.state,steps=CS.PLAYBOOKS[al.rule]||[],ticks=CS.playbookTicks[key]||[];
  const act=can('alerts.act');
  return `<div class="crumb"><a href="#/alerts">Alerts</a> / ${esc(al.acct?acct(al.acct).name:'Platform')}</div>
  <div class="page-head"><div><div class="row">${sev(al.sev)}<h1>${esc(al.title)}</h1>${alertStatus(st)}</div><p>${esc(al.detail)}</p></div></div>
  <div class="grid g-main"><div class="stack">
    ${card('Steps to fix',`<div class="steps">${steps.map((s,i)=>`<label class="check" style="padding:6px 0"><input type="checkbox" ${ticks.includes(i)?'checked':''} ${act?'':'disabled'} onchange="CSUI.tick('${esc(key)}',${i},this.checked)"><span>${esc(s)}</span></label>`).join('')}</div>
      ${al.op?`<div style="margin-top:12px">${btn(esc(CS.OPS[al.op].label),`CSUI.opFlow('${al.op}','${al.acct}','${esc(al.target)}')`,{tone:'primary',dis:!can('ops.request'),sm:false})}</div>`:''}`)}
    ${card('History',`<div class="list"><div>First seen <span class="muted small">· ${ago(st.firstSeen)}</span></div>${st.history.map(h=>`<div>${esc(h.text)} <span class="muted small">· ${ago(h.at)}${h.by?' · '+esc(staffName(h.by)):''}</span></div>`).join('')}</div>`)}
  </div><div class="stack">
    ${card('Actions',act?`<div class="stack">
      <div class="row">${st.status==='open'?btn('Acknowledge',`CSUI.alertAct('${esc(key)}','ack')`,{tone:'primary',sm:false}):''}${btn('Snooze',`CSUI.snoozeDialog('${esc(key)}')`,{sm:false})}${btn('Resolve',`CSUI.resolveDialog('${esc(key)}')`,{sm:false})}</div>
      <label class="field"><span>Assignee</span><select onchange="CSUI.assign('${esc(key)}',this.value)"><option value="">Unassigned</option>${CS.staff.filter(s=>!['contractor','finance'].includes(s.role)).map(s=>`<option value="${s.id}" ${st.assignee===s.id?'selected':''}>${esc(s.name)}</option>`).join('')}</select></label></div>`:'<p class="muted">Your role can see alerts but not act on them.</p>')}
    ${card('Where to look',`<p><a href="${al.link||'#/workspaces/'+al.acct}">Open the page with the problem</a></p>`)}
  </div></div>`;
}
const hist=(key,text)=>CS.alertState[key].history.push({at:Date.now(),text,by:CS.me});
UI.tick=(key,i,on)=>{const t=CS.playbookTicks[key]=CS.playbookTicks[key]||[];if(on)t.push(i);else t.splice(t.indexOf(i),1);hist(key,`${on?'Ticked':'Unticked'} step ${i+1}`);};
UI.alertAct=(key,what)=>{const st=CS.alertState[key];if(what==='ack'){st.status='ack';if(!st.assignee)st.assignee=CS.me;hist(key,'Acknowledged');}UI.toast('Alert acknowledged');UI.render();};
UI.assign=(key,id)=>{CS.alertState[key].assignee=id||null;hist(key,id?`Assigned to ${staffName(id)}`:'Unassigned');UI.render();};
UI.snoozeDialog=key=>UI.dialog('Snooze alert',`<label class="field"><span>For</span><select id="snH"><option value="4">4 hours</option><option value="24" selected>1 day</option><option value="72">3 days</option><option value="168">1 week</option></select></label><label class="field"><span>Reason</span><textarea id="snReason" placeholder="Required. Why is it OK to wait?"></textarea></label><p class="err" id="snErr" role="alert"></p>`,
  `${btn('Cancel','CSUI.close()',{sm:false})}${btn('Snooze',`CSUI.snooze('${esc(key)}')`,{tone:'primary',sm:false})}`);
UI.snooze=key=>{const r=UI.val('snReason');if(!r)return $('#snErr').textContent='Add a reason.';const st=CS.alertState[key],hrs=Number(UI.val('snH'));st.status='snoozed';st.until=Date.now()+hrs*CS.H;st.reason=r;hist(key,`Snoozed for ${hrs}h: ${r}`);UI.close();UI.toast('Alert snoozed');UI.render();};
UI.resolveDialog=key=>UI.dialog('Resolve alert',`<p class="muted">If the problem is still there, the alert opens again on the next check.</p><label class="field"><span>Resolution note</span><textarea id="rsNote"></textarea></label><p class="err" id="rsErr" role="alert"></p>`,
  `${btn('Cancel','CSUI.close()',{sm:false})}${btn('Resolve',`CSUI.resolve('${esc(key)}')`,{tone:'primary',sm:false})}`);
UI.resolve=key=>{const n=UI.val('rsNote');if(!n)return $('#rsErr').textContent='Add a note.';const st=CS.alertState[key];st.status='resolved';st.note=n;st.resolvedAt=Date.now();st.resolvedBy=CS.me;hist(key,`Resolved: ${n}`);UI.close();
  // Re-evaluate so a still-true condition reopens immediately
  CS.evaluate();const again=CS.alerts.find(a=>a.key===key);UI.toast(again?'Resolved, but the problem is still there, so it reopened':'Alert resolved');UI.render();};

// ---------- boot ----------
window.addEventListener('hashchange',UI.render);
window.addEventListener('DOMContentLoaded',()=>{
  $('#csWho').addEventListener('change',e=>UI.switchStaff(e.target.value));
  $('#csSearch').addEventListener('input',e=>UI.search(e.target.value));
  $('#csSearch').addEventListener('keydown',e=>{if(e.key==='Escape')UI.clearSearch();if(e.key==='Enter'){const f=$('#csSearchRes a');if(f){location.hash=f.getAttribute('href');UI.clearSearch();}}});
  document.addEventListener('click',e=>{if(!e.target.closest('.cs-search'))$('#csSearchRes').hidden=true;});
  UI.render();
});
})();
