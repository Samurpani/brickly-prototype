// Bricly Admin: working a request (plan §4, §6, §7). One screen, steps down the left, built from the customer's own
// v3 screens (setup wizard, import "Match columns", floor plans, level plans, render tags, dev page, unit page, Present).
// Data lives on the shared request (window.BR, prototypes/shared/requests-store.js) under r.work and r.steps, so the
// customer's tab sees what we send. Everything we derive (unit plans, placements, renders) is built deterministically.
(function(){
const CS=window.CS,UI=window.CSUI;if(!CS||!UI)return;
const {esc,ago}=CS,{chip,tbl,card,btn,bar}=UI;
const B=()=>window.BR;
const A='../v3/assets/present/',PLAN=A+'miami/plan.png';
const V=UI.view.rw=UI.view.rw||{id:null,uf:'flagged',pf:'look',rf:'all',cf:'protected',drawer:null,pv:'dev',pvUnit:null,level:null,pick:null,sub:null,dvLevel:null};

// ---------- who can work ----------
const mayWork=()=>Object.values(CS.PERMS).some(p=>p.includes('requests.work'))?CS.can('requests.work'):['founder','cs','platform'].includes(CS.current().role);
const OPEN=['new','needs_us','waiting_customer'];
const canEdit=r=>mayWork()&&OPEN.includes(r.status);
const me=()=>CS.current().name;
// Who checks it on the customer side: whoever sent it, or the workspace owner when Bricly started it.
const cust=r=>r.source==='bricly'?(CS.acct(r.ws)?.seats.find(x=>x.role==='owner')?.name||'the customer'):(r.by?.name||'the customer');

// ---------- labels ----------
const KIND={availability:'Availability list',pricelist:'Price list',plans:'Floor plans',levels:'Level plans',renders:'Renders',brochure:'Brochure',spec:'Specification',unknown:'Not sure',ignore:'Not needed'};
const KIND_ORDER=Object.keys(KIND);
const STEP_STATE={ai:['AI done','info'],look:['Needs a look','warn'],checked:['Checked','ok'],todo:['To do','']};
const RSTATUS={new:'info',reading:'info',needs_us:'warn',waiting_customer:'',with_customer:'info',done:'ok'};
const STATUSES=['Available','On hold','Reserved','Sold'];
const ROOMS=['Exterior','Living','Kitchen','Bedroom','Bathroom','Terrace','Pool and amenities','View'];
const TARGETS=['Unit reference','Block','Floor','Unit type','Bedrooms','Internal area · m²','Listing price','Status','Don’t import'];
const SEC_STEPS={details:['details'],units:['units','columns','changes'],plans:['plans','match','levels'],renders:['renders','tag']};
const secOf=k=>Object.keys(SEC_STEPS).find(s=>SEC_STEPS[s].includes(k));
const ai=(t='Filled by Bricly AI')=>`<span class="ai-mark" title="${esc(t)}">AI</span>`;
const conf=c=>c==null?'':chip(Math.round(c*100)+'%',c>=0.9?'ok':c>=0.7?'warn':'bad');
const day=t=>new Date(t).toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short'});
const eur=n=>n?'€'+Math.round(n).toLocaleString('en-GB'):'';
const plural=(n,w,ws=w+'s')=>`${n} ${n===1?w:ws}`;
const statusChip=r=>chip(B().STATUS[r.status]||r.status,RSTATUS[r.status]||'');
const late=r=>OPEN.includes(r.status)&&r.status!=='waiting_customer'&&r.due<Date.now();
const dueChip=r=>!OPEN.concat('reading').includes(r.status)?'':chip('Due '+day(r.due),late(r)?'bad':'');
const who=r=>r.assignee?CS.staffName(r.assignee):'Nobody yet';
const isReading=r=>r.status==='reading'||(r.status==='new'&&r.files.length&&r.source!=='bricly');
const hash=s=>[...String(s)].reduce((h,c)=>(h*31+c.charCodeAt(0))>>>0,7);

// ---------- deterministic work data ----------
const POOL=[['hero/viewline.jpg','Exterior'],['dev-verdala.jpg','Exterior'],['dev-dolphin.jpg','Exterior'],['cine-pool.jpg','Pool and amenities'],['miami/r-living.jpg','Living'],['miami/r-kitchen.jpg','Kitchen'],
  ['miami/r-terrace.jpg','Terrace'],['miami/r-bath.jpg','Bathroom'],['interior.jpg','Bedroom'],['miami/r-dining.jpg','Living'],['cine-lobby.jpg','Pool and amenities'],['render-oak.jpg','Living'],
  ['miami/r-living-modern.jpg','Living'],['miami/r-kitchen2.jpg','Kitchen'],['render-slate.jpg','Kitchen'],['render-stone.jpg','Bathroom'],['cover-lounge.jpg','Living'],['miami/r-detail.jpg','Bedroom'],
  ['gym.jpg','Pool and amenities'],['hero/lillian.jpg','Exterior'],['hero/orchards.jpg','Exterior'],['miami/hero-living.jpg','Living'],['pool.jpg','Pool and amenities'],['skyline.jpg','View']];
const uniq=units=>units.filter((u,i)=>units.findIndex(x=>x.id===u.id)===i);
const fileCount=(r,k)=>r.files.filter(f=>f.kind===k).reduce((n,f)=>n+(f.count||1),0);
const has=(r,k)=>r.files.some(f=>f.kind===k);
function genUnits(r){
  const out=[],types=[['1 bed',1,68,285000],['2 bed',2,96,365000],['2 bed',2,102,379000],['3 bed',3,128,465000]];
  for(let fl=1;fl<=6;fl++)for(let n=1;n<=4;n++){const [t,b,m2,p]=fl===6&&n===1?['Penthouse',3,165,690000]:types[n-1];out.push({id:`A-${fl}0${n}`,block:'A',floor:fl,type:t,beds:b,m2,price:p+fl*5000,status:'Available',conf:0.96});}
  out[6].price=null;out[6].conf=0.45;out[13].status='Sold?';out[13].conf=0.6;
  return out;
}
function genColumns(r){
  if(r.type==='units')return [['Ref','Unit reference',0.99],['Floor','Floor',0.97],['Price Dec','Listing price',0.96],['Avail','Status',0.88],['Comments','Don’t import',0.7]];
  return [['Unit','Unit reference',0.99],['Floor','Floor',0.95],['Type','Unit type',0.93],['Size','Internal area · m²',0.9],['Price','Listing price',0.94],['Availability','Status',0.78]];
}
function genPlans(r,units){
  const m={},list=uniq(units),vinci=r.id==='RQ-1042';
  const skip=vinci?['B-302','C-203','B-501']:[];
  const shaky=vinci?{'A-302':['A-302 (old).pdf',0.74],'C-402':['C 4 02 v2.pdf',0.71]}:{};
  list.forEach((u,i)=>{if(skip.includes(u.id))return;
    const file=r.type==='plans'?(r.files.find(f=>f.name.startsWith(u.id))?.name||u.id+'.pdf'):`${u.id}.pdf`;
    const sh=shaky[u.id]||(!vinci&&(i===3||(r.type==='plans'&&i===7))?[file,0.66]:null);
    m[u.id]=sh?{file:sh[0],conf:sh[1],ok:false}:{file,conf:0.95+(hash(u.id)%4)/100,ok:true};});
  const tray=vinci?[{id:'T1',name:'Vinci B 3rd floor type 2.pdf',sug:'B-302',conf:0.74},{id:'T2',name:'Plan_0193 scan.pdf',sug:'C-203',conf:0.41},{id:'T3',name:'Penthouse B final v4.pdf',sug:'B-501',conf:0.83}]:[];
  return {m,tray};
}
const slotLabel=u=>u.type==='Penthouse'?'PH':u.block?u.id.split('-').pop():u.id;
function levelsOf(r){
  const units=uniq(r.work.units||[]),map=new Map();
  units.forEach(u=>{const k=`${u.block||''}-${u.floor||0}`;if(!map.has(k))map.set(k,{id:k,n:u.block?`Block ${u.block} · ${u.floor?'Floor '+u.floor:'Ground floor'}`:'Site plan',units:[]});map.get(k).units.push(u);});
  return [...map.values()].map(l=>({...l,slots:l.units.map((u,i)=>({id:'s'+i,label:slotLabel(u)}))}));
}
function genPlace(r){
  const p={};levelsOf(r).forEach(l=>l.units.forEach((u,i)=>{if(!(r.id==='RQ-1042'&&u.id==='B-501')&&!(r.type==='plans'&&i===l.units.length-1))p[u.id]={level:l.id,slot:'s'+i,how:'auto'};}));
  return p;
}
function genRenders(r,n,tagged){
  return Array.from({length:n},(_,i)=>{const [img,room]=POOL[i%POOL.length],t=i<tagged;
    return {id:'R'+(i+1),name:t?`${(r.dev?.name||'Render').replace(/\s+/g,'_')}_${room.split(' ')[0].toLowerCase()}_${String(i+1).padStart(2,'0')}.jpg`:`IMG_${4410+i}.jpg`,img:A+img,
      room:t?room:'',ai:t,conf:t?0.9+(i%10)/100:null,sug:t?null:room,type:i%6===3&&room!=='Exterior'?'Penthouse':'All types',unit:'',cover:i===0};});
}
function genChanges(r){
  const c=r.work.changes||{added:1,changed:6,removed:0,protected:1},rows=[];
  const ref=(i)=>`MT${String(300+Math.floor(i/4)*100+(i%4)+1).padStart(4,'0')}`;
  for(let i=0;i<c.added;i++)rows.push({unit:`MT25${String(i+1).padStart(2,'0')}`,kind:'added',text:`New unit · ${['2 bed','3 bed'][i%2]} · ${eur(520000+i*45000)}`});
  for(let i=0;i<c.changed;i++){const was=310000+i*7000;rows.push({unit:ref(i),kind:'changed',text:`Price ${eur(was)} → ${eur(Math.round(was*1.03/1000)*1000)}`});}
  for(let i=0;i<c.removed;i++)rows.push({unit:`MT19${String(i+1).padStart(2,'0')}`,kind:'removed',text:'Not in the new list'});
  const prot=[['MT2201','Sold in Bricly (OPP-2003)','Available at €498,000'],['MT2303','On hold in Bricly (OPP-2006)','Sold'],['MT2404','Reserved in Bricly (OPP-2008)','Sold']];
  for(let i=0;i<c.protected;i++){const [u,now,list]=prot[i%3];rows.push({unit:u,kind:'protected',text:`${now}. The list says ${list}.`});}
  return rows;
}
const DETAIL_SEED={'RQ-1039':{location:'Triq it-Torri, Sliema',type:'Single block',homes:'Apartments, penthouses',completion:'Q2 2028',launch:'Not launched yet'}};
function ensure(r){
  const w=r.work=r.work||{},T=B().TYPES[r.type];if(!T)return r;
  T.steps.forEach(([k])=>{if(!r.steps[k])r.steps[k]='todo';});
  w.colOk=w.colOk||{};w.checkedAt=w.checkedAt||{};w.decide=w.decide||{};
  if(isReading(r))return r;
  if(r.type==='newdev'){
    w.details=w.details||{name:r.dev?.name||'',...(DETAIL_SEED[r.id]||{})};
    w.detailsAi=w.detailsAi||(r.id==='RQ-1042'?{plan:1,amenities:1,completion:1}:{});
    w.units=w.units||[];
    if(has(r,'availability')&&!w.units.length&&!w.unitsGen){w.units=genUnits(r);w.unitsGen=1;}
    if((w.units.length||has(r,'availability'))&&!(w.columns&&w.columns.length))w.columns=genColumns(r);
  }
  if(r.type==='units'){w.columns=w.columns&&w.columns.length?w.columns:genColumns(r);if(!w.rows)w.rows=genChanges(r);}
  if(r.type==='plans'&&!w.units)w.units=r.files.map(f=>({id:f.name.split(' ')[0],block:'',floor:0,type:'Farmhouse'}));
  if((r.type==='plans'||has(r,'plans'))&&w.units?.length&&!w.planMatch){const g=genPlans(r,w.units);w.planMatch=g.m;w.planTray=g.tray;}
  if((r.type==='plans'||has(r,'levels'))&&w.units?.length&&!w.place)w.place=genPlace(r);
  if((r.type==='renders'||has(r,'renders'))&&!w.renders){const n=Math.min(24,w.rendersTotal||fileCount(r,'renders'));
    const done=r.steps.tag==='checked'||r.steps.renders==='checked';w.renders=genRenders(r,n,w.rendersTagged??(done?n:Math.round(n*0.7)));}
  return r;
}
function sync(r){const w=r.work;
  if(w.planMatch){w.plansTotal=uniq(w.units||[]).length;w.plansMatched=uniq(w.units||[]).filter(u=>w.planMatch[u.id]).length;}
  if(w.renders){w.rendersTotal=w.renders.length;w.rendersTagged=w.renders.filter(x=>x.room).length;}
}
const get=id=>{const r=B()?.get(id);return r?ensure(r):null;};
const upd=(id,fn,hist)=>B().update(id,r=>{ensure(r);fn(r);sync(r);if(hist)r.history.push({at:Date.now(),who:me(),text:hist});});

// ---------- problems per step ----------
function unitFlags(units,u,i){const f=[];if(!u.price)f.push(['No price','bad']);if(!STATUSES.includes(u.status))f.push(['Odd status','warn']);if(units.findIndex(x=>x.id===u.id)!==i)f.push(['Duplicate','warn']);return f;}
const placed=(r,u)=>!!r.work.place?.[u.id];
function issues(r,k){
  const w=r.work,out=[];
  if(k==='files'){const n=r.files.filter(f=>f.kind==='unknown').length;if(n)out.push(`${plural(n,'file')} with no type`);if(!r.files.length)out.push('No files yet');}
  if(k==='details'){[['name','Name'],['location','Location'],['completion','Completion']].forEach(([f,l])=>{if(!w.details?.[f])out.push(`${l} is empty`);});}
  if(k==='columns'||(k==='units'&&w.columns)){const n=(w.columns||[]).filter((c,i)=>!w.colOk[i]).length;if(n)out.push(`${plural(n,'column')} to confirm`);}
  if(k==='units'){const us=w.units||[];if(!us.length)out.push('No units yet');
    const fl=us.map((u,i)=>unitFlags(us,u,i)).flat();[['No price','with no price'],['Odd status','with an odd status'],['Duplicate','duplicated']].forEach(([f,t])=>{const n=fl.filter(x=>x[0]===f).length;if(n)out.push(`${plural(n,'unit')} ${t}`);});}
  if((k==='plans'||k==='match')&&w.planMatch){const us=uniq(w.units||[]),no=us.filter(u=>!w.planMatch[u.id]).length,shaky=Object.values(w.planMatch).filter(m=>!m.ok).length;
    if(no)out.push(`${plural(no,'unit')} with no floor plan`);if(shaky)out.push(`${plural(shaky,'match','matches')} to confirm`);}
  if((k==='plans'&&w.place)||k==='levels'){const n=uniq(w.units||[]).filter(u=>!placed(r,u)).length;if(n)out.push(`${plural(n,'unit')} not placed on a level plan`);}
  if((k==='renders'||k==='tag')&&w.renders){const n=w.renders.filter(x=>!x.room).length;if(n)out.push(`${plural(n,'render')} with no room`);if(w.renders.length&&!w.renders.some(x=>x.cover))out.push('No cover picked');}
  if(k==='changes'){const n=(w.rows||[]).filter(x=>x.kind==='protected'&&!w.decide[x.unit]).length;if(n)out.push(`${plural(n,'protected unit')} to decide`);}
  return out;
}
const flagged=r=>Object.keys(r.sections||{}).filter(s=>r.sections[s]==='wrong');
const lastFeedback=(r,s)=>(r.feedback||[]).filter(f=>f.section===s).sort((a,b)=>b.at-a.at)[0];
const reviewed=(r,s)=>{const fb=lastFeedback(r,s);return SEC_STEPS[s].filter(k=>r.steps[k]).every(k=>r.work.checkedAt[k]&&(!fb||r.work.checkedAt[k]>fb.at));};
function checklist(r){
  const w=r.work,T=B().TYPES[r.type],work=T.steps.map(s=>s[0]).filter(k=>k!=='send'),items=[];
  const add=(label,ok,step,why)=>items.push({label,ok,step,why});
  const iss=k=>issues(r,k);
  if(r.type==='newdev'){
    add('Setup details filled in',!iss('details').length,'details',iss('details').join(', '));
    const us=w.units||[],fl=us.map((u,i)=>unitFlags(us,u,i));
    add('Every unit has a price and a status',us.length&&!fl.flat().some(f=>f[0]!=='Duplicate'),'units',us.length?iss('units').filter(t=>!/duplicat|column/.test(t)).join(', '):'No units yet');
    add('No duplicate units',!fl.flat().some(f=>f[0]==='Duplicate'),'units',iss('units').filter(t=>/duplicat/.test(t)).join(', '));
    add('Every column confirmed',!(w.columns||[]).some((c,i)=>!w.colOk[i]),'units',iss('columns').join(', '));
    add('Every unit has a floor plan',!!w.planMatch&&!iss('plans').some(t=>/floor plan|confirm/.test(t)),'plans',w.planMatch?iss('plans').filter(t=>/floor plan|confirm/.test(t)).join(', '):'No floor plans yet');
    if(w.place)add('Units placed on the level plans',!iss('plans').some(t=>/level/.test(t)),'plans',iss('plans').filter(t=>/level/.test(t)).join(', '));
    add('Every render tagged with a room, cover picked',!!w.renders&&!iss('renders').length,'renders',w.renders?iss('renders').join(', '):'No renders yet');
  }
  if(r.type==='units'){add('Every column confirmed',!iss('columns').length,'columns',iss('columns').join(', '));add('Sold and reserved units decided',!iss('changes').length,'changes',iss('changes').join(', '));}
  if(r.type==='plans'){add('Every plan matched to a unit',!iss('match').length,'match',iss('match').join(', '));add('Units placed on the level plans',!iss('levels').length,'levels',iss('levels').join(', '));}
  if(r.type==='renders')add('Every render tagged with a room, cover picked',!iss('tag').length,'tag',iss('tag').join(', '));
  const left=work.filter(k=>r.steps[k]!=='checked');
  add('Every step marked checked',!left.length,left[0],left.length?`Not checked yet: ${left.map(k=>T.steps.find(s=>s[0]===k)[1]).join(', ')}`:'');
  flagged(r).forEach(s=>add(`Customer feedback on ${B().SECTION[s]} looked at`,reviewed(r,s),SEC_STEPS[s].find(k=>r.steps[k]),`Mark ${B().SECTION[s]} checked again after fixing it`));
  return items;
}

// ---------- screen ----------
UI.requestWork=(id,step)=>{
  if(!B())return '<div class="empty">Requests aren’t loaded.</div>';
  const r=get(id);if(!r)return `<div class="empty">Request not found. <a href="#/requests">Back to Requests</a></div>`;
  if(V.id!==id){V.id=id;V.drawer=null;V.pick=null;V.sub=null;V.level=null;V.pvUnit=null;}
  const T=B().TYPES[r.type];
  if(!T||!T.steps.length)return head(r)+`<div class="card"><p>This kind of request isn’t supported yet.</p></div>`;
  const flags=flagged(r);
  const firstLook=T.steps.find(([k])=>flags.includes(secOf(k)))||T.steps.find(([k])=>r.steps[k]==='look')||T.steps[0];
  const cur=T.steps.find(s=>s[0]===step)||firstLook;
  const rail=T.steps.map(([k,l],i)=>{const st=isReading(r)?['Reading','info']:STEP_STATE[stState(r,k)]||STEP_STATE.todo,fl=flags.includes(secOf(k)),n=k==='send'?0:issues(r,k).length;
    return `<a href="#/requests/${r.id}/${k}" class="rw-step ${k===cur[0]?'on':''} ${fl?'flag':''}" data-step="${k}" ${k===cur[0]?'aria-current="step"':''}><span class="ic ${stState(r,k)==='checked'?'done':''}">${stState(r,k)==='checked'?'✓':i+1}</span>
      <span class="t"><b>${l}</b><span class="row">${chip(...st)}${fl?chip('Customer flagged','bad'):''}${n&&!isReading(r)?`<span class="muted small">${n} to fix</span>`:''}</span></span></a>`;}).join('');
  const main=isReading(r)?reading(r):(STEPS[cur[0]]||(()=>''))(r,cur);
  return `${head(r)}<div class="rw">
    <aside class="rw-rail"><nav aria-label="Steps">${rail}</nav>${talk(r)}</aside>
    <div class="rw-main" data-work-step="${cur[0]}">${banner(r,cur[0])}${main}</div></div>${drawer(r)}`;
};
function head(r){
  const a=CS.acct(r.ws),work=mayWork();
  return `<div class="crumb"><a href="#/requests">Requests</a> / ${esc(r.id)}</div>
  <div class="page-head rw-head"><div><div class="row"><h1>${esc(r.title)}</h1>${statusChip(r)}${dueChip(r)}</div>
    <p>${a?`<a href="#/workspaces/${r.ws}">${esc(r.wsName||a.name)}</a>`:esc(r.wsName||r.ws)} · ${r.source==='bricly'?`Started by Bricly${r.by?.name?' ('+esc(r.by.name)+')':''}`:`From ${esc(cust(r))}`} · ${ago(r.createdAt)} · ${plural(r.files.length,'file')}</p></div><span class="sp"></span>
    <div class="row"><span class="rw-who">On it: <b>${esc(who(r))}</b></span>${work&&r.assignee!==CS.me&&OPEN.concat('reading').includes(r.status)?btn('Take it',`CSUI.rwTake('${r.id}')`):''}
    ${work&&OPEN.concat('reading').includes(r.status)?btn('Ask the customer',`CSUI.rwAsk('${r.id}')`,{sm:false}):''}</div></div>
  ${r.note?`<div class="note rw-cnote"><b>${esc(r.source==='bricly'?'Note':(r.by?.name||'Customer'))}:</b> “${esc(r.note)}”</div>`:''}
  ${work?'':`<div class="note warn rw-ro">View only. Requests can be worked by CS / Ops, Platform Admin and Founder.</div>`}`;
}
function banner(r,k){
  const fb=(r.feedback||[]).filter(f=>r.sections?.[f.section]==='wrong'&&(k==='send'||secOf(k)===f.section));
  let h=fb.map(f=>`<div class="note bad rw-fb" data-feedback="${f.section}"><b>${esc(f.by||'Customer')} said ${esc(B().SECTION[f.section])} is wrong</b> · ${ago(f.at)}<div>“${esc(f.text)}”</div></div>`).join('');
  if(r.status==='waiting_customer')h+=`<div class="note">Waiting for ${esc(cust(r))} to reply. The clock is paused. You can keep working.</div>`;
  if(r.status==='with_customer')h+=`<div class="note rw-sent">Sent to ${esc(cust(r))} ${ago(r.sentAt)} to check. ${Object.entries(r.sections||{}).map(([s,v])=>`${B().SECTION[s]}: ${v==='pending'?'waiting':v==='ok'?'looks right':'wrong'}`).join(' · ')}</div>`;
  if(r.status==='done')h+=`<div class="note rw-sent">Done. ${esc(cust(r))} confirmed it ${r.doneAt?ago(r.doneAt):''} and it’s live.</div>`;
  return h;
}
function reading(r){
  const p=r.work.readPct||0;
  return `<div class="card rw-reading"><div class="row"><b>Bricly AI is reading these files</b><span class="sp"></span><span class="muted">${p}%</span></div><div style="margin:10px 0">${bar(p)}</div>
  <p class="muted">It sorts the files, matches them to units and flags anything unclear. You can start once it’s done.</p>
  ${tbl(['File','What it is'],r.files.map((f,i)=>`<tr><td>${esc(f.name)}</td><td>${i/r.files.length*100<p?esc(KIND[f.kind]||f.kind):'<span class="muted">Reading…</span>'}</td></tr>`))}
  <p class="small" style="margin-top:10px"><a href="javascript:void 0" onclick="CSUI.rwFinishRead('${r.id}')">Demo: finish reading</a></p></div>`;
}
function talk(r){
  const q=(r.questions||[]).slice().reverse();
  const hist=r.history.slice().reverse().slice(0,6);
  return `${q.length?`<section class="card rw-talk"><header><h2>Questions</h2></header><div class="list">${q.map(x=>`<div class="rw-q"><div class="muted small">${esc(x.by||'Bricly')} asked ${ago(x.at)}${x.section?` · ${esc(B().SECTION[x.section]||'')}`:''}</div><div>${esc(x.text)}</div>
    ${x.answer?`<div class="rw-a"><div class="muted small">${esc(x.answer.by||cust(r))} replied ${ago(x.answer.at)}</div><div>${esc(x.answer.text)}</div>${(x.answer.files||[]).map(f=>`<div class="small">📎 ${esc(f.name||f)}</div>`).join('')}</div>`:'<div class="muted small">No reply yet</div>'}</div>`).join('')}</div></section>`:''}
  <section class="card rw-hist"><header><h2>History</h2></header><div class="list">${hist.map(h=>`<div><div>${esc(h.text)}</div><div class="muted small">${esc(h.who)} · ${ago(h.at)}</div></div>`).join('')}</div></section>`;
}
function stepHead(r,[k,l],sub,extra=''){
  const iss=issues(r,k),ed=canEdit(r),st=stState(r,k);
  return `<div class="rw-sh"><div><h2>${l}</h2><p class="muted">${sub}</p>${iss.length?`<div class="row rw-iss">${iss.map(t=>chip(t,'warn')).join('')}</div>`:''}</div><span class="sp"></span>${extra}
    ${k==='send'?'':st==='checked'?chip('Checked','ok'):ed?btn('Mark checked',`CSUI.rwMark('${r.id}','${k}')`,{tone:'primary',sm:false,dis:!!iss.length,title:iss.length?'Fix these first: '+iss.join(', '):''}):''}</div>`;
}
// A section the customer flagged needs a look again until its steps are re-checked after the feedback.
const stState=(r,k)=>{if(k==='send'&&flagged(r).length&&r.status!=='with_customer')return 'todo';const s=secOf(k);return s&&r.sections?.[s]==='wrong'&&!(r.work.checkedAt[k]>(lastFeedback(r,s)?.at||0))?'look':r.steps[k];};
const NOTE_PH={newdev:'For example: A-202 had no price. We used the price list.',units:'For example: We kept MT2201 as sold.',plans:'For example: XF12 is new in revision C, so we placed it by hand.',renders:'For example: We made the pool render the cover.'};
const STEPS={};

// 1 · Files
STEPS.files=(r,s)=>{
  const ed=canEdit(r),files=r.files.slice().sort((a,b)=>KIND_ORDER.indexOf(a.kind)-KIND_ORDER.indexOf(b.kind));
  const rows=files.map(f=>`<tr data-file="${f.id}" class="${f.kind==='unknown'?'rw-flag':''}"><td><b>${esc(f.name)}</b><div class="muted small">${f.rows?f.rows+' rows':f.pages?f.pages+' pages':f.count?f.count+' files':''}</div></td>
    <td><div class="row"><select aria-label="What ${esc(f.name)} is" ${ed?'':'disabled'} onchange="CSUI.rwKind('${r.id}','${f.id}',this.value)">${KIND_ORDER.map(k=>`<option value="${k}" ${k===f.kind?'selected':''}>${KIND[k]}</option>`).join('')}</select>${f.by?`<span class="muted small">Set by ${esc(f.by)}</span>`:`${ai('Sorted by Bricly AI')}${conf(f.conf)}`}</div></td>
    <td><div class="row">${btn('Preview',`CSUI.rwOpen('file','${f.id}')`)}${btn('Download',`CSUI.rwDownload('${r.id}','${f.id}')`)}</div></td></tr>`);
  const drop=!r.files.length?`<div class="rw-drop"><b>No files yet</b><p class="muted">Upload what the customer sent you by email, or anything you have. Bricly AI sorts them straight away.</p>${ed?btn('Choose files',`CSUI.rwUpload('${r.id}')`,{tone:'primary',sm:false}):''}</div>`:'';
  return stepHead(r,s,r.source==='bricly'?'Files for this development, sorted by Bricly AI. Fix the type if it’s wrong.':'Everything the customer sent, sorted by Bricly AI. Fix the type if it’s wrong.',ed?`<div class="row">${btn('Ask for missing files',`CSUI.rwAsk('${r.id}','missing')`)}${r.files.length?btn('Upload more files',`CSUI.rwUpload('${r.id}')`):''}</div>`:'')+
    (drop||`<div class="card">${tbl(['File','What it is',''],rows)}</div>`);
};

// 2 · Details (the setup wizard questions)
const DETAILS=[['name','Name','What’s the development called?',1],['location','Location','Where is it?',1],['type','Project type','What type of project is it? Blocks?'],['homes','Homes','What kind of homes?'],['tier','Tier','How would you position the project?'],
  ['build','Build stage','Where is construction?'],['completion','Completion','When do you expect completion?',1],['launch','Selling yet?','Are you selling yet, or when do you launch?'],['plan','Payment terms','Payment terms'],['amenities','Project features','What are the project’s standout features?']];
STEPS.details=(r,s)=>{
  const d=r.work.details||{},ed=canEdit(r),aiK=r.work.detailsAi||{};
  return stepHead(r,s,r.source==='bricly'?'Answer the setup questions for the customer. They check them before going live.':'The customer’s setup answers. Change anything that’s wrong.')+
  `<div class="card"><div class="rw-form">${DETAILS.map(([k,l,q,req])=>`<label class="field rw-det" data-detail="${k}"><span>${l}${req?' <span class="muted small">required</span>':''}${aiK[k]?' '+ai('Read from the files by Bricly AI'):''}</span>
    <input value="${esc(d[k]||'')}" placeholder="${esc(q)}" ${ed?'':'disabled'} class="${req&&!d[k]?'rw-bad':''}" onchange="CSUI.rwDetail('${r.id}','${k}',this.value)"></label>`).join('')}</div></div>`;
};

// 3 · Units (newdev) and Columns (import units)
function columnsCard(r){
  const w=r.work,ed=canEdit(r),cols=w.columns||[];
  if(!cols.length)return '';
  const sure=cols.filter((c,i)=>c[2]>=0.9&&!w.colOk[i]).length,left=cols.filter((c,i)=>!w.colOk[i]).length;
  const src=r.files.find(f=>f.kind==='availability');
  const rows=cols.map(([from,to,c],i)=>`<tr data-col="${i}" class="${w.colOk[i]||c>=0.9?'':'rw-flag'}"><td><b>${esc(from)}</b></td><td>→</td><td><select aria-label="Bricly field for ${esc(from)}" ${ed?'':'disabled'} onchange="CSUI.rwCol('${r.id}',${i},this.value)">${TARGETS.map(t=>`<option ${t===to?'selected':''}>${t}</option>`).join('')}</select></td>
    <td><div class="row">${w.colOk[i]?.by?`<span class="muted small">Set by ${esc(w.colOk[i].by)}</span>`:`${ai()}${conf(c)}`}</div></td><td>${w.colOk[i]?chip('Confirmed','ok'):ed?btn('Confirm',`CSUI.rwColOk('${r.id}',${i})`):''}</td></tr>`);
  return card('Match columns',`<p class="muted" style="margin-bottom:8px">${src?`From ${esc(src.name)}. `:''}Each column in the list goes to a Bricly field. ${left?`${left} still to confirm.`:'All confirmed.'}</p>${tbl(['Column in the file','','Bricly field','Bricly AI',''],rows)}`,
    ed&&sure?btn(`Accept everything AI is sure about (${sure})`,`CSUI.rwColSure('${r.id}')`,{tone:'primary'}):'');
}
STEPS.columns=(r,s)=>stepHead(r,s,'Bricly AI matched the columns in the customer’s list. Accept the sure ones, then check the rest one by one.')+columnsCard(r);
STEPS.units=(r,s)=>{
  const w=r.work,ed=canEdit(r),us=w.units||[];
  const fl=us.map((u,i)=>unitFlags(us,u,i)),nFl=fl.filter(f=>f.length).length,f=V.uf==='all'?'all':'flagged';
  const idx=us.map((u,i)=>i).filter(i=>f==='all'||fl[i].length);
  const types=[...new Set(['1 bed','2 bed','3 bed','Penthouse',...us.map(u=>u.type)])];
  const cell=(i,k,v,type='text',w='')=>ed?`<input class="rw-in ${w}" type="${type}" value="${esc(v??'')}" aria-label="${k} for ${esc(us[i].id)}" onchange="CSUI.rwUnitSet('${r.id}',${i},'${k}',this.value)">`:esc(v??'');
  const rows=idx.map(i=>{const u=us[i],fx=fl[i];return `<tr data-unit="${esc(u.id)}" data-row="${i}" class="${fx.length?'rw-flag':''}"><td>${cell(i,'id',u.id,'text','w-id')}</td><td>${cell(i,'block',u.block,'text','w-xs')}</td><td>${cell(i,'floor',u.floor,'number','w-xs')}</td>
    <td>${ed?`<select class="rw-in" aria-label="Type for ${esc(u.id)}" onchange="CSUI.rwUnitSet('${r.id}',${i},'type',this.value)">${types.map(t=>`<option ${t===u.type?'selected':''}>${esc(t)}</option>`).join('')}</select>`:esc(u.type)}</td>
    <td class="num">${cell(i,'m2',u.m2,'number','w-sm')}</td><td class="num">${ed?cell(i,'price',u.price,'number','w-md'+(!u.price?' rw-bad':'')):eur(u.price)}</td>
    <td>${ed?`<select class="rw-in ${STATUSES.includes(u.status)?'':'rw-bad'}" aria-label="Status for ${esc(u.id)}" onchange="CSUI.rwUnitSet('${r.id}',${i},'status',this.value)">${(STATUSES.includes(u.status)?STATUSES:[u.status,...STATUSES]).map(t=>`<option ${t===u.status?'selected':''}>${esc(t)}</option>`).join('')}</select>`:esc(u.status)}</td>
    <td><span class="row rw-nw">${u.src==='edit'?'<span class="muted small">Edited</span>':u.src==='manual'?'<span class="muted small">Added</span>':`${ai('Imported by Bricly AI')}${u.conf<0.9?conf(u.conf):''}`}</span></td>
    <td>${fx.map(x=>chip(...x)).join(' ')||chip('OK','ok')}</td><td>${ed&&fx.some(x=>x[0]==='Duplicate')?btn('Remove',`CSUI.rwUnitDel('${r.id}',${i})`,{tone:'danger'}):''}</td></tr>`;});
  const seg=`<div class="seg" role="group" aria-label="Units shown">${[['flagged',`Flagged (${nFl})`],['all',`All (${us.length})`]].map(([k,l])=>`<button class="${f===k?'on':''}" aria-pressed="${f===k}" onclick="CSUI.rwView('uf','${k}')">${l}</button>`).join('')}</div>`;
  return stepHead(r,s,us.length?'Check the column matches, then fix flagged units. Edit any value in the table.':'No unit list yet. Upload one in Files, or add the units here.')+columnsCard(r)+
  `<div style="margin-top:16px">${card(`Units (${uniq(us).length})`,tbl(['Unit','Block','Floor','Type','#m²','#Price €','Status','Source','Flags',''],rows,us.length?'No flagged units.':'No units yet.'),`<div class="row">${seg}${ed?btn('Add unit',`CSUI.rwUnitAdd('${r.id}')`):''}</div>`)}</div>`;
};

// Import units · Changes
STEPS.changes=(r,s)=>{
  const w=r.work,ed=canEdit(r),rows=w.rows||[],K={added:'New',changed:'Changed',removed:'Removed',protected:'Protected'};
  const cnt=k=>rows.filter(x=>x.kind===k).length,f=V.cf in K?V.cf:'protected';
  const list=rows.filter(x=>x.kind===f).map(x=>`<tr data-change="${esc(x.unit)}" class="${x.kind==='protected'&&!w.decide[x.unit]?'rw-flag':''}"><td class="mono">${esc(x.unit)}</td><td>${esc(x.text)}</td>
    <td>${x.kind==='protected'?`<div class="seg" role="group" aria-label="Decision for ${esc(x.unit)}">${[['keep','Keep Bricly'],['apply','Use the list']].map(([k,l])=>`<button class="${w.decide[x.unit]===k?'on':''}" ${ed?'':'disabled'} aria-pressed="${w.decide[x.unit]===k}" onclick="CSUI.rwDecide('${r.id}','${x.unit}','${k}')">${l}</button>`).join('')}</div>`:ai('Found by Bricly AI')}</td></tr>`);
  return stepHead(r,s,'What the new list changes. Sold, reserved and on-hold units are protected: decide whether to keep what Bricly has or use the list.')+
  `<div class="card"><div class="tabs rw-tabs" role="tablist">${Object.entries(K).map(([k,l])=>`<a href="javascript:void 0" role="tab" aria-selected="${k===f}" class="${k===f?'on':''}" onclick="CSUI.rwView('cf','${k}')">${l}<span class="n">${cnt(k)}</span></a>`).join('')}</div>
  <div class="rw-scroll">${tbl(['Unit','Change',''],list,`No ${K[f].toLowerCase()} units.`)}</div></div>`;
};

// 4 · Floor plans / Match to units
STEPS.plans=STEPS.match=(r,s)=>{
  const w=r.work,ed=canEdit(r);
  if(V.sub==='levels'&&r.type==='newdev')return levelsView(r,s,true);
  if(!w.planMatch)return stepHead(r,s,'No floor plans yet.')+`<div class="rw-drop"><b>No floor plans</b><p class="muted">Upload the plans in Files${r.type==='newdev'&&!(w.units||[]).length?', and add the units first':''}.</p></div>`;
  const us=uniq(w.units||[]),m=w.planMatch,free=us.filter(u=>!m[u.id]);
  const look=us.filter(u=>!m[u.id]||!m[u.id].ok),f=V.pf==='all'||!look.length?'all':'look';
  const rows=(f==='all'?us:look).map(u=>{const x=m[u.id];return `<tr data-plan="${esc(u.id)}" class="${!x||!x.ok?'rw-flag':''}"><td class="mono">${esc(u.id)}</td><td>${esc(u.type||'')}</td>
    <td>${x?`${esc(x.file)}`:'<span class="muted">No plan</span>'}</td><td><div class="row">${x?(x.by?`<span class="muted small">Set by ${esc(x.by)}</span>`:`${ai('Matched by Bricly AI')}${conf(x.conf)}`):''}</div></td>
    <td><div class="row">${x?btn('Preview',`CSUI.rwOpen('plan','${u.id}')`):''}${x&&!x.ok&&ed?btn('Confirm',`CSUI.rwPlanOk('${r.id}','${u.id}')`,{tone:'primary'}):''}</div></td></tr>`;});
  const tray=(w.planTray||[]).map(t=>`<div class="rw-tray-i" data-tray="${t.id}"><div class="rw-thumb"><img src="${PLAN}" alt=""></div><div class="sp"><b>${esc(t.name)}</b><div class="muted small">${t.sug?`Bricly AI suggests ${esc(t.sug)} ${conf(t.conf)}`:'No suggestion'}</div></div>
    ${ed?`<select aria-label="Unit for ${esc(t.name)}" id="tray-${t.id}"><option value="">Pick a unit</option>${free.map(u=>`<option ${u.id===t.sug?'selected':''}>${esc(u.id)}</option>`).join('')}</select>${btn('Assign',`CSUI.rwTrayAssign('${r.id}','${t.id}')`,{tone:'primary'})}`:''}${btn('Preview',`CSUI.rwOpen('tray','${t.id}')`)}</div>`).join('');
  const seg=`<div class="seg" role="group" aria-label="Plans shown">${[['look',`Needs a look (${look.length})`],['all',`All (${us.length})`]].map(([k,l])=>`<button class="${f===k?'on':''}" aria-pressed="${f===k}" onclick="CSUI.rwView('pf','${k}')">${l}</button>`).join('')}</div>`;
  return stepHead(r,s,`Bricly AI matched plans to units by file name and the unit list. ${us.length-free.length} of ${us.length} units have a plan.`,r.type==='newdev'&&w.place?btn('Place units on the level plan',`CSUI.rwView('sub','levels')`,{sm:false}):'')+
  ((w.planTray||[]).length?`<div class="card rw-tray" style="margin-bottom:16px"><header><h2>Not matched (${w.planTray.length})</h2><span class="sp"></span><span class="muted small">Pick a unit for each file</span></header>${tray}</div>`:'')+
  card('Plans by unit',tbl(['Unit','Type','Plan file','Bricly AI',''],rows,'Nothing needs a look.'),seg);
};

// Level plans: click a unit, then its outline (copied from v3 level-plans placement, simplified)
function levelsView(r,s,back){
  const w=r.work,ed=canEdit(r),L=levelsOf(r);
  if(!L.length)return stepHead(r,s,'No units yet.');
  const l=L.find(x=>x.id===V.level)||L.find(x=>x.units.some(u=>!placed(r,u)))||L[0];
  const at=sl=>Object.entries(w.place||{}).find(([,p])=>p.level===l.id&&p.slot===sl.id)?.[0];
  const cols=Math.min(l.slots.length,6),rows=Math.ceil(l.slots.length/cols),sw=800/cols,sh=Math.min(300,320/rows);
  const svg=`<svg viewBox="0 0 880 ${rows*sh+80}" class="rw-lv" role="group" aria-label="${esc(l.n)}"><rect class="frame" x="30" y="30" width="820" height="${rows*sh+20}" rx="4"/>${l.slots.map((sl,i)=>{const x=40+(i%cols)*sw,y=40+Math.floor(i/cols)*sh,u=at(sl),act=ed&&V.pick?`CSUI.rwSlot('${r.id}','${l.id}','${sl.id}')`:'';
    return `<g class="rw-slot ${u?'on':'free'} ${V.pick&&u===V.pick?'focus':''} ${act?'pick':''}" data-slot="${sl.label}" ${act?`role="button" tabindex="0" aria-label="Outline ${esc(sl.label)}" onclick="${act}"`:''}><rect x="${x+4}" y="${y+4}" width="${sw-8}" height="${sh-8}" rx="3"/><text x="${x+sw/2}" y="${y+sh/2-2}" text-anchor="middle">${esc(sl.label)}</text><text class="sub" x="${x+sw/2}" y="${y+sh/2+16}" text-anchor="middle">${u?esc(u):'Free'}</text></g>`;}).join('')}</svg>`;
  const list=l.units.map(u=>{const p=w.place?.[u.id];return `<button class="rw-pu ${V.pick===u.id?'on':''} ${p?'':'bad'}" data-place="${esc(u.id)}" ${ed?'':'disabled'} onclick="CSUI.rwView('pick','${u.id}')"><b>${esc(u.id)}</b><span class="muted small">${p?(p.how==='auto'?'Placed by Bricly AI':'Placed by '+esc(p.by||'you')):'Not placed'}</span></button>`;}).join('');
  const total=uniq(w.units||[]),done=total.filter(u=>placed(r,u)).length;
  return stepHead(r,s,`Where each unit sits on the level plan. ${done} of ${total.length} placed. Click a unit, then click its outline.`,back?btn('‹ Back to plans',`CSUI.rwView('sub','')`):'')+
  `<div class="card"><div class="row" style="margin-bottom:10px"><label class="row small">Level plan <select aria-label="Level plan" onchange="CSUI.rwView('level',this.value)">${L.map(x=>`<option value="${x.id}" ${x.id===l.id?'selected':''}>${esc(x.n)}${x.units.some(u=>!placed(r,u))?' · needs a look':''}</option>`).join('')}</select></label>
  <span class="muted small">${esc(r.files.find(f=>f.kind==='levels')?.name||'Site plan')}</span></div>
  <div class="rw-lvw"><div class="rw-pus">${list}</div><div>${svg}${V.pick?`<p class="muted small">Now click the outline for <b>${esc(V.pick)}</b>.</p>`:''}</div></div></div>`;
}
STEPS.levels=(r,s)=>levelsView(r,s,false);

// 5 · Renders / Tag
STEPS.renders=STEPS.tag=(r,s)=>{
  const w=r.work,ed=canEdit(r);
  if(!w.renders)return stepHead(r,s,'No renders yet.')+`<div class="rw-drop"><b>No renders</b><p class="muted">Upload them in Files.</p></div>`;
  const types=['All types',...new Set((r.type==='newdev'?(w.units||[]).map(u=>u.type):['1 bed','2 bed','3 bed','Penthouse']))];
  const units=uniq(w.units||[]).map(u=>u.id);
  const need=w.renders.filter(x=>!x.room).length,f=V.rf==='room'&&need?'room':'all';
  const sel=(x,k,opts,label,ph)=>`<label class="rw-mini"><span>${label}</span><select ${ed?'':'disabled'} class="${k==='room'&&!x.room?'rw-bad':''}" aria-label="${label} for ${esc(x.name)}" onchange="CSUI.rwRender('${r.id}','${x.id}','${k}',this.value)">${ph!=null?`<option value="">${ph}</option>`:''}${opts.map(o=>`<option ${o===x[k]?'selected':''}>${esc(o)}</option>`).join('')}</select></label>`;
  const list=w.renders.map((x,i)=>({x,i})).filter(({x})=>f==='all'||!x.room);
  const grid=list.map(({x,i})=>`<div class="rw-r ${x.room?'':'rw-flag'} ${x.cover?'cover':''}" data-render="${x.id}"><button class="rw-img" onclick="CSUI.rwOpen('render','${x.id}')" aria-label="Preview ${esc(x.name)}"><img src="${x.img}" alt="" loading="lazy">${x.cover?'<span class="rw-cov">Cover</span>':''}<span class="rw-n">${i+1}</span></button>
    <div class="rw-rb"><div class="small rw-fn" title="${esc(x.name)}">${esc(x.name)}</div>
    ${sel(x,'room',ROOMS,'Room · required','Pick a room')}${x.ai&&x.room?`<div class="row small">${ai('Tagged by Bricly AI')}${conf(x.conf)}</div>`:!x.room&&x.sug?`<div class="small muted">Looks like ${esc(x.sug)}${ed?` · <a href="javascript:void 0" onclick="CSUI.rwRender('${r.id}','${x.id}','room','${esc(x.sug)}')">Use it</a>`:''}</div>`:''}
    ${sel(x,'type',types,'Unit type · default')}${sel(x,'unit',units,'Specific unit · optional','Any unit')}
    ${ed?`<div class="row rw-rbtn">${x.cover?'':btn('Make cover',`CSUI.rwCover('${r.id}','${x.id}')`)}${btn('←',`CSUI.rwMove('${r.id}','${x.id}',-1)`,{dis:i===0,title:'Move earlier'})}${btn('→',`CSUI.rwMove('${r.id}','${x.id}',1)`,{dis:i===w.renders.length-1,title:'Move later'})}</div>`:''}</div></div>`).join('');
  const seg=`<div class="seg" role="group" aria-label="Renders shown">${[['room',`Needs a room (${need})`],['all',`All (${w.renders.length})`]].map(([k,l])=>`<button class="${f===k?'on':''}" aria-pressed="${f===k}" onclick="CSUI.rwView('rf','${k}')">${l}</button>`).join('')}</div>`;
  return stepHead(r,s,'Every render needs a room. Unit type defaults to all types; pick a specific unit only when it shows one unit. The order here is the gallery order.')+card(`Renders (${w.renders.length})`,`<div class="rw-grid">${grid||'<div class="empty">Every render has a room.</div>'}</div>`,seg);
};

// 6 · Check and send
STEPS.send=(r,s)=>{
  const items=checklist(r),ok=items.every(i=>i.ok),ed=canEdit(r),fl=flagged(r),again=fl.length>0;
  const T=B().TYPES[r.type];
  const list=items.map(i=>`<div class="rw-ck ${i.ok?'ok':'bad'}" data-check="${esc(i.label)}"><span class="ic">${i.ok?'✓':'!'}</span><div class="sp"><div>${esc(i.label)}</div>${i.ok?'':`<div class="small">${esc(i.why||'')}${i.step?` · <a href="#/requests/${r.id}/${i.step}">Fix</a>`:''}</div>`}</div></div>`).join('');
  const secs=(again?fl:T.sections).map(x=>B().SECTION[x]).join(', ');
  return stepHead(r,s,again?`The customer flagged ${secs}. Fix it, then send just that back.`:`Bricly checks everything automatically. When it all passes, send it to ${esc(cust(r))} to check${r.type==='newdev'?' and go live':''}.`)+
  `<div class="grid rw-send"><div class="stack">${card('Checklist',`<div class="rw-cks">${list}</div>`,ok?chip('All good','ok'):chip(`${items.filter(i=>!i.ok).length} to fix`,'warn'))}
    ${ed?card(again?'Send again':'Send to customer',`<p class="muted small">${esc(cust(r))}${r.manager?` and ${esc(r.manager.name)} get`:' gets'} a notification and an email. They check ${esc(secs)} and ${r.type==='newdev'?'go live':'apply the changes'}.</p>
      <label class="field" style="margin-top:10px"><span>Note to the customer <span class="muted small">optional</span></span><textarea id="rwNote" placeholder="${esc(NOTE_PH[r.type]||'')}">${esc(r.work.sendNote||'')}</textarea></label>
      ${ok?'':`<p class="err" role="note" style="margin-top:8px">Fix the checklist first: ${esc(items.filter(i=>!i.ok).map(i=>i.label).join(', '))}.</p>`}
      <div class="row" style="margin-top:10px">${btn(again?'Send again':'Send to customer',`CSUI.rwSend('${r.id}')`,{tone:'primary',sm:false,dis:!ok,title:ok?'':'Fix the checklist first'})}</div>`):''}</div>
    ${card('Preview as the customer sees it',preview(r))}</div>`;
};
function preview(r){
  const w=r.work,us=uniq(w.units||[]),rs=w.renders||[],cover=rs.find(x=>x.cover)||rs[0],d=w.details||{};
  const tabs=r.type==='newdev'?[['dev','Development page'],['units','Units'],['unit','One unit'],['present','Present']]:r.type==='units'?[['changes','Changes']]:r.type==='plans'?[['unit','One unit']]:[['gallery','Gallery']];
  const t=tabs.some(x=>x[0]===V.pv)?V.pv:tabs[0][0],name=d.name||r.dev?.name||'Development';
  const prices=us.map(u=>u.price).filter(Boolean);
  let body='';
  if(t==='dev')body=`<div class="pv-dev"><div class="pv-hero" style="${cover?`background-image:url('${cover.img}')`:''}"><span>${esc(name)}</span></div>
    <div class="pv-facts"><div><b>${esc(d.location||'Location')}</b><span>Location</span></div><div><b>${us.length||'—'}</b><span>Units</span></div><div><b>${prices.length?'From '+eur(Math.min(...prices)):'—'}</b><span>Prices</span></div><div><b>${esc(d.completion||'—')}</b><span>Completion</span></div></div>
    <div class="pv-strip">${rs.slice(0,6).map(x=>`<img src="${x.img}" alt="">`).join('')}</div></div>`;
  if(t==='gallery')body=`<p class="muted small" style="margin-bottom:8px">The development gallery in this order. Interiors also show on the units they’re tagged for.</p><div class="pv-gal">${rs.map((x,i)=>`<figure class="${x.cover?'cover':''}"><img src="${x.img}" alt=""><figcaption>${i+1}. ${esc(x.room||'No room')}${x.unit?' · '+esc(x.unit):x.type!=='All types'?' · '+esc(x.type):''}</figcaption></figure>`).join('')}</div>`;
  if(t==='units')body=`<div class="rw-scroll">${tbl(['Unit','Type','#m²','#Price','Status'],us.map(u=>`<tr><td>${esc(u.id)}</td><td>${esc(u.type)}</td><td class="num">${u.m2||''}</td><td class="num">${u.price?eur(u.price):'<span class="muted">Price on request</span>'}</td><td>${esc(u.status)}</td></tr>`),'No units yet.')}</div>`;
  if(t==='unit'){const u=us.find(x=>x.id===V.pvUnit)||us[0];
    const mine=u?rs.filter(x=>x.room&&x.room!=='Exterior'&&(x.unit?x.unit===u.id:x.type==='All types'||x.type===u.type)).slice(0,4):[];
    body=u?`<div class="row" style="margin-bottom:8px"><select aria-label="Unit to preview" onchange="CSUI.rwView('pvUnit',this.value)">${us.map(x=>`<option ${x.id===u.id?'selected':''}>${esc(x.id)}</option>`).join('')}</select><span class="muted small">${esc(u.type||'')}${u.m2?' · '+u.m2+' m²':''}${u.price?' · '+eur(u.price):''}</span></div>
      <div class="pv-unit"><div class="pv-plan">${w.planMatch?.[u.id]?`<img src="${PLAN}" alt="Floor plan for ${esc(u.id)}"><div class="small muted">${esc(w.planMatch[u.id].file)}</div>`:'<div class="empty">No floor plan</div>'}</div>
      <div class="pv-rs">${mine.map(x=>`<figure><img src="${x.img}" alt=""><figcaption>${esc(x.room)}</figcaption></figure>`).join('')||'<div class="empty">No renders for this unit</div>'}</div></div>`:'<div class="empty">No units yet.</div>';}
  if(t==='present')body=`<div class="pv-present" style="${cover?`background-image:url('${cover.img}')`:''}"><div><small>${esc(d.location||'')}</small><h3>${esc(name)}</h3><p>${us.length} residences · completion ${esc(d.completion||'tbc')}</p><span class="pv-cta">Explore residences</span></div></div>`;
  if(t==='changes'){const rows=(w.rows||[]).filter(x=>x.kind!=='protected'||w.decide[x.unit]==='apply');body=`<p class="muted small" style="margin-bottom:6px">The customer sees ${rows.length} changes and taps Apply changes.</p><div class="rw-scroll">${tbl(['Unit','Change'],rows.map(x=>`<tr><td>${esc(x.unit)}</td><td>${esc(x.text)}</td></tr>`))}</div>`;}
  return `<div class="tabs rw-tabs" role="tablist" aria-label="Preview">${tabs.map(([k,l])=>`<a href="javascript:void 0" role="tab" aria-selected="${k===t}" class="${k===t?'on':''}" onclick="CSUI.rwView('pv','${k}')">${l}</a>`).join('')}</div><div class="rw-pv" data-preview="${t}">${body}</div>`;
}

// ---------- preview drawer ----------
function drawer(r){
  const d=V.drawer;if(!d)return '';
  const w=r.work;let title='',body='';
  if(d.k==='file'){const f=r.files.find(x=>x.id===d.id);if(!f)return '';title=f.name;
    const stand={availability:()=>tbl(['Unit','Type','m²','Price €','Status'],(w.units||genUnits(r)).slice(0,8).map(u=>`<tr><td>${esc(u.id)}</td><td>${esc(u.type)}</td><td>${u.m2||''}</td><td>${u.price||''}</td><td>${esc(u.status)}</td></tr>`)),
      plans:()=>`<img class="rw-pimg" src="${PLAN}" alt="">`,levels:()=>`<img class="rw-pimg" src="${PLAN}" alt="">`,
      renders:()=>`<div class="rw-dgrid">${POOL.slice(0,6).map(p=>`<img src="${A+p[0]}" alt="">`).join('')}</div>`,unknown:()=>`<img class="rw-pimg" src="${A}cliffs.jpg" alt="">`};
    body=`<div class="rw-stand">${(stand[f.kind]||(()=>`<div class="rw-page"><b>${esc(f.name.replace(/\.\w+$/,''))}</b>${'<i></i>'.repeat(9)}</div>`))()}</div>
      <dl class="kv"><dt>What it is</dt><dd>${esc(KIND[f.kind])} ${f.by?'':ai()+' '+conf(f.conf)}</dd><dt>Contains</dt><dd>${f.rows?f.rows+' rows':f.pages?f.pages+' pages':f.count?f.count+' files':'One file'}</dd></dl>
      <div class="row">${btn('Download',`CSUI.rwDownload('${r.id}','${f.id}')`,{sm:false})}</div>`;}
  if(d.k==='plan'||d.k==='tray'){const t=d.k==='tray'?w.planTray.find(x=>x.id===d.id):null,uid=t?t.sug:d.id,u=uniq(w.units||[]).find(x=>x.id===uid),m=t?null:w.planMatch[uid];
    title=t?t.name:`${uid} · floor plan`;
    body=`<div class="rw-side"><figure><img class="rw-pimg" src="${PLAN}" alt="Plan file"><figcaption>${esc(t?t.name:m?.file||'')}</figcaption></figure>
      <div>${u?`<dl class="kv"><dt>${t?'Suggested unit':'Unit'}</dt><dd>${esc(u.id)}</dd><dt>Type</dt><dd>${esc(u.type||'')}</dd>${u.m2?`<dt>Size</dt><dd>${u.m2} m²</dd>`:''}${u.floor!=null?`<dt>Floor</dt><dd>${u.floor}</dd>`:''}<dt>Match</dt><dd>${conf(t?t.conf:m?.conf)}</dd></dl>`:'<p class="muted">No suggested unit.</p>'}</div></div>`;}
  if(d.k==='render'){const x=(w.renders||[]).find(y=>y.id===d.id);if(!x)return '';title=x.name;body=`<img class="rw-pimg" src="${x.img}" alt=""><dl class="kv"><dt>Room</dt><dd>${esc(x.room||'Not set')}</dd><dt>Unit type</dt><dd>${esc(x.type)}</dd><dt>Unit</dt><dd>${esc(x.unit||'Any')}</dd></dl>`;}
  return `<aside class="rw-drawer" role="dialog" aria-label="Preview ${esc(title)}"><div class="dlg-h"><h2>${esc(title)}</h2><button type="button" class="btn ghost sm" aria-label="Close preview" onclick="CSUI.rwView('drawer',null)">${UI.I.x}</button></div><div class="rw-db">${body}</div></aside>`;
}

// ---------- actions ----------
const ok=id=>{const r=get(id);return r&&canEdit(r)?r:null;};
const log=(r,text,vis=false)=>CS.acct(r.ws)?CS.log({kind:'request',acct:r.ws,text:`${r.id} ${r.title}: ${text}`,customerVisible:vis}):CS.log({kind:'request',text:`${r.id}: ${text}`});
UI.rwView=(k,v)=>{V[k]=v;if(k==='sub'||k==='level')V.pick=null;UI.render();};
UI.rwOpen=(k,id)=>{V.drawer={k,id};UI.render();};
UI.rwTake=id=>{const r=get(id);if(!r||!mayWork())return;upd(id,x=>x.assignee=CS.me,`${me()} took it`);log(r,'taken');UI.toast('It’s yours');};
UI.rwMark=(id,k)=>{const r=ok(id);if(!r||issues(r,k).length)return;const l=B().TYPES[r.type].steps.find(s=>s[0]===k)[1];
  upd(id,x=>{x.steps[k]='checked';x.work.checkedAt[k]=Date.now();if(!x.assignee)x.assignee=CS.me;},`Checked ${l}`);UI.toast(`${l} checked`);
  const st=B().TYPES[r.type].steps,i=st.findIndex(s=>s[0]===k),next=[...st.slice(i+1),...st.slice(0,i)].find(([s])=>r.steps[s]!=='checked');if(next)UI.go(`#/requests/${id}/${next[0]}`);};
UI.rwKind=(id,fid,v)=>{if(!ok(id))return;upd(id,r=>{const f=r.files.find(x=>x.id===fid);f.kind=v;f.conf=1;f.by=me();});};
UI.rwDownload=(id,fid)=>{const f=get(id)?.files.find(x=>x.id===fid);if(f)UI.toast(`Downloading ${f.name}`);};
UI.rwDetail=(id,k,v)=>{if(!ok(id))return;upd(id,r=>{r.work.details[k]=v.trim();delete r.work.detailsAi[k];});};
UI.rwColSure=id=>{if(!ok(id))return;let n=0;upd(id,r=>r.work.columns.forEach((c,i)=>{if(c[2]>=0.9&&!r.work.colOk[i]){r.work.colOk[i]={ai:1};n++;}}),'Accepted the columns Bricly AI was sure about');UI.toast(`${plural(n,'column')} accepted`);};
UI.rwCol=(id,i,v)=>{if(!ok(id))return;upd(id,r=>{r.work.columns[i][1]=v;r.work.colOk[i]={by:me()};});};
UI.rwColOk=(id,i)=>{if(!ok(id))return;upd(id,r=>{r.work.colOk[i]={by:me()};});};
UI.rwUnitSet=(id,i,k,v)=>{if(!ok(id))return;upd(id,r=>{const u=r.work.units[i];const was=u[k];u[k]=['price','m2','floor'].includes(k)?(v===''?null:Number(v)):v.trim();u.src=u.src==='manual'?'manual':'edit';
  if(k==='id'&&r.work.planMatch&&r.work.planMatch[was]&&!r.work.planMatch[u[k]]){r.work.planMatch[u[k]]=r.work.planMatch[was];delete r.work.planMatch[was];}});};
UI.rwUnitDel=(id,i)=>{if(!ok(id))return;const u=get(id).work.units[i];upd(id,r=>r.work.units.splice(i,1),`Removed a duplicate row for ${u.id}`);UI.toast(`Duplicate ${u.id} removed`);};
UI.rwUnitAdd=id=>{if(!ok(id))return;
  UI.dialog('Add unit',`<div class="grid g2" style="gap:12px">${[['nuId','Unit','e.g. A-104'],['nuBlock','Block','A'],['nuFloor','Floor','1','number'],['nuM2','Internal area m²','96','number'],['nuPrice','Price €','365000','number']].map(([i,l,p,t])=>`<label class="field"><span>${l}</span><input id="${i}" type="${t||'text'}" placeholder="${p}"></label>`).join('')}
    <label class="field"><span>Type</span><select id="nuType">${['1 bed','2 bed','3 bed','Penthouse','Studio','Maisonette'].map(t=>`<option>${t}</option>`).join('')}</select></label>
    <label class="field"><span>Status</span><select id="nuStatus">${STATUSES.map(t=>`<option>${t}</option>`).join('')}</select></label></div><p class="err" id="nuErr" role="alert"></p>`,
    `${btn('Cancel','CSUI.close()',{sm:false})}${btn('Add unit',`CSUI.rwUnitAddGo('${id}')`,{tone:'primary',sm:false})}`);};
UI.rwUnitAddGo=id=>{const r=ok(id);if(!r)return;const uid=UI.val('nuId');
  if(!uid){document.getElementById('nuErr').textContent='Add the unit reference.';return;}
  if(r.work.units.some(u=>u.id===uid)){document.getElementById('nuErr').textContent=`${uid} is already in the list.`;return;}
  const n=k=>UI.val(k)===''?null:Number(UI.val(k)),t=UI.val('nuType');
  upd(id,x=>x.work.units.push({id:uid,block:UI.val('nuBlock'),floor:n('nuFloor')??0,type:t,beds:t==='Studio'?0:t==='Penthouse'?3:+t[0]||2,m2:n('nuM2'),price:n('nuPrice'),status:UI.val('nuStatus'),src:'manual'}),`Added unit ${uid}`);
  UI.close();UI.toast(`${uid} added`);};
UI.rwPlanOk=(id,uid)=>{if(!ok(id))return;upd(id,r=>{r.work.planMatch[uid].ok=true;r.work.planMatch[uid].by=me();});};
UI.rwTrayAssign=(id,tid)=>{if(!ok(id))return;const uid=UI.val('tray-'+tid);if(!uid){UI.toast('Pick a unit first');return;}
  const t=get(id).work.planTray.find(x=>x.id===tid);
  upd(id,r=>{r.work.planMatch[uid]={file:t.name,conf:1,ok:true,by:me()};r.work.planTray=r.work.planTray.filter(x=>x.id!==tid);},`Matched ${t.name} to ${uid}`);
  if(V.drawer?.id===tid)V.drawer=null;UI.toast(`${t.name} is now ${uid}’s plan`);};
UI.rwSlot=(id,lv,sl)=>{const uid=V.pick;if(!ok(id)||!uid)return;
  upd(id,r=>{const p=r.work.place=r.work.place||{};Object.keys(p).forEach(k=>{if(p[k].level===lv&&p[k].slot===sl&&k!==uid)delete p[k];});p[uid]={level:lv,slot:sl,how:'manual',by:me()};},`Placed ${uid} on the level plan`);
  V.pick=null;UI.toast(`${uid} placed`);UI.render();};
UI.rwRender=(id,rid,k,v)=>{if(!ok(id))return;upd(id,r=>{const x=r.work.renders.find(y=>y.id===rid);x[k]=v;if(k==='room'){x.ai=false;x.conf=null;}});};
UI.rwCover=(id,rid)=>{if(!ok(id))return;upd(id,r=>r.work.renders.forEach(x=>x.cover=x.id===rid),'Picked a new cover image');};
UI.rwMove=(id,rid,d)=>{if(!ok(id))return;upd(id,r=>{const a=r.work.renders,i=a.findIndex(x=>x.id===rid),j=i+d;if(j<0||j>=a.length)return;[a[i],a[j]]=[a[j],a[i]];});};
UI.rwDecide=(id,unit,d)=>{if(!ok(id))return;upd(id,r=>r.work.decide[unit]=d,`${unit}: ${d==='keep'?'keep what Bricly has':'use the new list'}`);};
UI.rwFinishRead=id=>{const r=get(id);if(!r||!mayWork())return;
  upd(id,x=>{x.status='needs_us';x.work.readPct=100;ensure(x);const T=B().TYPES[x.type];T.steps.forEach(([k],i)=>{if(k!=='send')x.steps[k]=i===0?'ai':issues(x,k).length?'look':'ai';});
    x.history.push({at:Date.now(),who:'Bricly AI',text:`Read ${plural(x.files.length,'file')}. ${T.steps.filter(([k])=>k!=='send').reduce((n,[k])=>n+issues(x,k).length,0)} things need a look.`});});
  UI.toast('Bricly AI finished reading');};
UI.rwSend=id=>{const r=ok(id);if(!r)return;if(!checklist(r).every(i=>i.ok)){UI.toast('Fix the checklist first');return;}
  const note=UI.val('rwNote'),fl=flagged(r),secs=fl.length?fl:B().TYPES[r.type].sections,names=secs.map(s=>B().SECTION[s]).join(', ');
  upd(id,x=>{x.status='with_customer';x.sentAt=Date.now();x.sections=x.sections||{};secs.forEach(s=>x.sections[s]='pending');x.steps.send='checked';x.work.sendNote=note;if(!x.assignee)x.assignee=CS.me;},
    `${fl.length?'Sent again':'Sent'} to the customer to check (${names})${note?`: “${note}”`:''}`);
  log(r,`${fl.length?'sent again':'sent'} to ${cust(r)} to check (${names})`,true);
  UI.toast(`Sent to ${cust(r)} to check`);};
const SAMPLE=[['availability list.xlsx','availability',0.97,{rows:24}],['price list.pdf','pricelist',0.91,{pages:2}],['floor plans.zip','plans',0.95,{count:24}],['level plans.pdf','levels',0.9,{pages:6}],['renders.zip','renders',0.96,{count:10}],['brochure.pdf','brochure',0.92,{pages:16}],['site photo.HEIC','unknown',0.35]];
UI.rwUpload=id=>{const r=ok(id);if(!r)return;
  UI.dialog('Upload files',`<p class="muted">Prototype: pick sample files. Bricly AI sorts them as soon as they’re added.</p><div class="stack">${SAMPLE.map(([n],i)=>`<label class="check"><input type="checkbox" name="rwUp" value="${i}" ${i<5&&!r.files.length?'checked':''}><span>${esc((r.dev?.name||'Development')+' '+n)}</span></label>`).join('')}</div><p class="err" id="upErr" role="alert"></p>`,
    `${btn('Cancel','CSUI.close()',{sm:false})}${btn('Upload',`CSUI.rwUploadGo('${id}')`,{tone:'primary',sm:false})}`);};
UI.rwUploadGo=id=>{if(!ok(id))return;const picks=[...document.querySelectorAll('input[name=rwUp]:checked')].map(x=>SAMPLE[+x.value]);
  if(!picks.length){document.getElementById('upErr').textContent='Pick at least one file.';return;}
  upd(id,r=>{const n0=r.files.length;picks.forEach(([n,k,c,x],i)=>r.files.push({id:`F${r.id.slice(3)}-${n0+i+1}`,name:`${r.dev?.name||'Development'} ${n}`,kind:k,conf:c,...x}));
    if(r.status==='new')r.status='needs_us';ensure(r);sync(r);
    const w=r.work,data={files:1,details:1,units:(w.units||[]).length,columns:w.columns,changes:w.rows,plans:w.planMatch,match:w.planMatch,levels:w.place,renders:w.renders,tag:w.renders};
    B().TYPES[r.type].steps.forEach(([k])=>{if(k!=='send'&&r.steps[k]==='todo'&&data[k])r.steps[k]=issues(r,k).length?'look':'ai';});
    r.history.push({at:Date.now(),who:'Bricly AI',text:`Sorted ${plural(picks.length,'file')}`});},`Uploaded ${plural(picks.length,'file')}`);
  UI.close();UI.toast(`${plural(picks.length,'file')} added and sorted`);if(!/\/files$/.test(location.hash))UI.go(`#/requests/${id}/files`);};
const SEC_LABEL=r=>[['','Anything'],['missing','Missing files'],...B().TYPES[r.type].sections.map(s=>[s,B().SECTION[s]])];
UI.rwAsk=(id,sec='')=>{const r=get(id);if(!r||!mayWork())return;
  const pre=sec==='missing'?`Could you send ${r.type==='newdev'?['availability','plans','renders'].filter(k=>!has(r,k)).map(k=>KIND[k].toLowerCase()).join(', ')||'the files we’re missing':'the missing files'}?`:'';
  UI.dialog(`Ask ${esc(cust(r))}`,`<p class="muted">They get it in Bricly and by email. The request waits for their reply and the clock pauses.</p>
    <label class="field"><span>About</span><select id="rwAskSec">${SEC_LABEL(r).map(([k,l])=>`<option value="${k}" ${k===sec?'selected':''}>${l}</option>`).join('')}</select></label>
    <label class="field"><span>Message</span><textarea id="rwAskMsg" placeholder="For example: A-202 has no price. Should it be price on request?">${esc(pre)}</textarea></label><p class="err" id="rwAskErr" role="alert"></p>`,
    `${btn('Cancel','CSUI.close()',{sm:false})}${btn('Send question',`CSUI.rwAskGo('${id}')`,{tone:'primary',sm:false})}`);};
UI.rwAskGo=id=>{const r=get(id);if(!r||!mayWork())return;const t=UI.val('rwAskMsg'),s=UI.val('rwAskSec');
  if(!t){document.getElementById('rwAskErr').textContent='Write a message first.';return;}
  upd(id,x=>{x.questions.push({at:Date.now(),by:me(),text:t,...(s&&s!=='missing'?{section:s}:{})});x.status='waiting_customer';if(!x.assignee)x.assignee=CS.me;},`Asked the customer: “${t}”`);
  log(r,`asked ${cust(r)} a question`,true);UI.close();UI.toast(`Question sent to ${cust(r)}`);};

// ---------- development view (read-only) ----------
const DV_TABS=[['overview','Overview'],['units','Units'],['plans','Floor plans'],['renders','Renders'],['requests','Requests']];
UI.devView=(wsId,devId,tab='overview')=>{
  const a=CS.acct(wsId),d=a?.devs.find(x=>x.id===devId);
  const reqs=B()?B().forDev(wsId,devId).map(ensure):[];
  if(!a||(!d&&!reqs.length))return `<div class="empty">Development not found. <a href="#/workspaces/${esc(wsId)}/developments">Back</a></div>`;
  const live=reqs.filter(r=>['done','with_customer'].includes(r.status)).sort((x,y)=>(y.sentAt||0)-(x.sentAt||0));
  const pick=k=>live.find(r=>r.work?.[k]&&(r.work[k].length??Object.keys(r.work[k]).length));
  const ur=pick('units'),rr=pick('renders'),pr=pick('planMatch');
  const name=d?.name||reqs[0]?.dev?.name||devId,t=DV_TABS.some(x=>x[0]===tab)?tab:'overview';
  const units=ur?uniq(ur.work.units).map(u=>({id:u.id,type:u.type,m2:u.m2,price:u.price,status:u.status})):a.units.filter(u=>u.dev===devId).map(u=>({id:u.id,type:'',m2:null,price:u.price,status:u.status[0].toUpperCase()+u.status.slice(1)}));
  const open=reqs.find(r=>!['done','with_customer'].includes(r.status));
  const src=r=>r?`<p class="muted small" style="margin-bottom:8px">From <a href="#/requests/${r.id}">${esc(r.id)}</a>, ${r.status==='done'?`confirmed ${ago(r.doneAt||r.sentAt)}`:`sent to the customer ${ago(r.sentAt)}`}.</p>`:'';
  const T={};
  T.overview=()=>{const dd=ur?.work.details||{},prices=units.map(u=>u.price).filter(Boolean),cover=rr?.work.renders.find(x=>x.cover);
    return `<div class="grid g-main"><div class="stack">${card('Details',`${cover?`<div class="pv-hero sm" style="background-image:url('${cover.img}')"></div>`:''}<dl class="kv">${[['Location',dd.location],['Project type',dd.type],['Completion',dd.completion],['Payment terms',dd.plan],['Features',dd.amenities]].filter(x=>x[1]).map(([k,v])=>`<dt>${k}</dt><dd>${esc(v)}</dd>`).join('')}
      <dt>State</dt><dd>${d?chip(d.state==='active'?'Live':'Draft',d.state==='active'?'ok':''):'—'}</dd><dt>Units</dt><dd>${units.length||'None yet'}</dd>${prices.length?`<dt>Prices</dt><dd>${eur(Math.min(...prices))} to ${eur(Math.max(...prices))}</dd>`:''}${d?`<dt>Size band</dt><dd>${esc(d.band)}</dd>`:''}</dl>`)}</div>
      <div class="stack">${open?`<div class="note warn">${esc(open.title)} is ${esc(B().STATUS[open.status].toLowerCase())}. <a href="#/requests/${open.id}">Open it</a></div>`:''}${live[0]?.status==='with_customer'?`<div class="note rw-sent">Sent to ${esc(cust(live[0]))} to check ${ago(live[0].sentAt)} (<a href="#/requests/${live[0].id}">${esc(live[0].id)}</a>). Not live until they confirm.</div>`:''}${card('Readiness',d?Object.entries(d.ready||{}).map(([k,v])=>`<div>${v?'✓':'○'} ${({units:'Units reviewed',prices:'Prices',media:'Media',plans:'Level plans'})[k]}</div>`).join(''):'<span class="muted">—</span>')}</div></div>`;};
  T.units=()=>card(`Units (${units.length})`,src(ur)+tbl(['Unit','Type','#m²','#Price','Status'],units.map(u=>`<tr data-unit="${esc(u.id)}"><td class="mono">${esc(u.id)}</td><td>${esc(u.type||'—')}</td><td class="num">${u.m2||''}</td><td class="num">${u.price?eur(u.price):'<span class="muted">None</span>'}</td><td>${esc(u.status)}</td></tr>`),open?`No units yet. ${open.id} is setting them up.`:'No units yet.'));
  T.plans=()=>{if(!pr)return card('Floor plans','<div class="empty">No floor plans from Bricly yet.</div>');
    const us=uniq(pr.work.units),L=levelsOf(pr),l=L.find(x=>x.id===V.dvLevel)||L[0];
    const lv=l?`<div class="row" style="margin-bottom:8px"><select aria-label="Level plan" onchange="CSUI.rwView('dvLevel',this.value)">${L.map(x=>`<option value="${x.id}" ${x.id===l.id?'selected':''}>${esc(x.n)}</option>`).join('')}</select></div>
      <div class="rw-lvw ro">${l.slots.map(sl=>{const u=Object.entries(pr.work.place||{}).find(([,p])=>p.level===l.id&&p.slot===sl.id)?.[0];return `<div class="rw-ro-slot ${u?'':'free'}"><b>${esc(sl.label)}</b><span>${esc(u||'Free')}</span></div>`;}).join('')}</div>`:'';
    return `<div class="grid g2">${card('Plans by unit',src(pr)+`<div class="rw-scroll">${tbl(['Unit','Plan file'],us.map(u=>`<tr><td class="mono">${esc(u.id)}</td><td>${esc(pr.work.planMatch[u.id]?.file||'—')}</td></tr>`))}</div>`)}${card('Level plans',lv||'<div class="empty">No level plans.</div>')}</div>`;};
  T.renders=()=>card(`Renders (${rr?.work.renders.length||0})`,rr?src(rr)+`<div class="rw-grid ro">${rr.work.renders.map(x=>`<div class="rw-r ${x.cover?'cover':''}"><div class="rw-img"><img src="${x.img}" alt="" loading="lazy">${x.cover?'<span class="rw-cov">Cover</span>':''}</div><div class="rw-rb small"><b>${esc(x.room||'No room')}</b><div class="muted">${esc(x.unit||x.type)}</div></div></div>`).join('')}</div>`:'<div class="empty">No renders from Bricly yet.</div>');
  T.requests=()=>card('Requests',tbl(['Request','Status','Started','Sent','Done'],reqs.map(r=>`<tr class="click" data-req="${r.id}" onclick="CSUI.go('#/requests/${r.id}')"><td><a href="#/requests/${r.id}">${esc(r.title)}</a><div class="muted small">${esc(r.id)}</div></td><td>${statusChip(r)}</td><td>${ago(r.createdAt)}</td><td>${r.sentAt?ago(r.sentAt):'—'}</td><td>${r.doneAt?ago(r.doneAt):'—'}</td></tr>`),'No requests for this development yet.'));
  return `<div class="crumb"><a href="#/workspaces">Workspaces</a> / <a href="#/workspaces/${a.id}/developments">${esc(a.name)}</a> / ${esc(name)}</div>
  <div class="page-head"><div><div class="row"><h1>${esc(name)}</h1>${d?chip(d.state==='active'?'Live':'Draft',d.state==='active'?'ok':''):''}</div><p>View only. Changes go through a request.</p></div><span class="sp"></span>
    ${UI.sessionDialog&&CS.can('support.l1')?btn('View as customer',`CSUI.sessionDialog('${a.id}')`,{sm:false}):''}</div>
  <nav class="tabs" aria-label="Development sections">${DV_TABS.map(([k,l])=>`<a href="#/workspaces/${a.id}/developments/${devId}/${k}" class="${k===t?'on':''}" ${k===t?'aria-current="page"':''}>${l}${k==='requests'&&reqs.length?`<span class="n">${reqs.length}</span>`:''}</a>`).join('')}</nav>${T[t]()}`;
};

// Re-render when a request changes here or in the customer's tab.
const onRoute=()=>/^#\/requests\/[^/]+|^#\/workspaces\/[^/]+\/developments\/[^/]+/.test(location.hash);
const sub=()=>{if(window.BR&&!sub.done){sub.done=1;B().subscribe(()=>{if(onRoute())UI.render();});}};
sub();window.addEventListener('load',sub);
})();
