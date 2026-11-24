// Bricly Admin: Requests. One list for "Bricly, do this for us" (the shared store window.BR, see
// prototypes/shared/requests-store.js). For now customers only send two kinds of work: adding a new development,
// and bulk uploads for one (unit list, floor plans, renders). The work screen for one request is UI.requestWork
// (admin-request-work.js); Take it assigns the request and opens it there.
(function(){
const CS=window.CS,UI=window.CSUI,BR=window.BR,{esc,ago,can,acct,staffName}=CS;
const {chip,tbl,card,btn,bar}=UI;
const $=s=>document.querySelector(s);
const NEEDS=['new','reading','needs_us'];
const TABS=[['needs','Needs us',r=>NEEDS.includes(r.status)],['waiting','Waiting for customer',r=>r.status==='waiting_customer'],['with','With customer',r=>r.status==='with_customer'],['done','Done',r=>r.status==='done']];
const TONE={new:'info',reading:'info',needs_us:'warn',waiting_customer:'',with_customer:'info',done:'ok'};
const TYPES=[['newdev','New development'],['units','Import units'],['plans','Floor plans'],['renders','Renders and images']];

// ---------- one row shape ----------
// Contractors never see customer requests.
const ownOnly=()=>!can('queue')&&!can('requests.work')&&can('queue.own');
const unread=r=>(r.questions||[]).filter(q=>(q.answer||q.reply)&&!q.seen).length+(r.feedback||[]).filter(f=>!f.seen).length;
const aiOf=r=>r.status==='new'?{state:'waiting'}:r.status==='reading'?{state:'reading',pct:Math.round(r.work?.readPct||0)}:(r.files||[]).length?{state:'read'}:null;
const fromBR=r=>({id:r.id,kind:'br',type:r.type,title:r.title,ws:r.ws,wsName:acct(r.ws)?.name||r.wsName||r.ws,dev:r.dev?.id,status:r.status,
  statusLabel:BR.STATUS[r.status]||r.status,files:(r.files||[]).length,ai:aiOf(r),due:r.due,assignee:r.assignee,unread:unread(r),
  sub:`${r.source==='bricly'?`Started by ${r.by?.name||'Bricly'}`:`From ${r.by?.name||'the customer'}`} · ${ago(r.createdAt)}`,doneAt:r.doneAt,raw:r});
function all(){
  if(ownOnly())return [];
  return BR.all().filter(r=>BR.TYPES[r.type]?.steps.length).map(fromBR);
}
const needsUs=r=>NEEDS.includes(r.status);
const overdue=r=>needsUs(r)&&r.due<Date.now();
const endOfToday=()=>{const d=new Date();d.setHours(23,59,59,999);return d.getTime();};
const dueToday=r=>needsUs(r)&&!overdue(r)&&r.due<=endOfToday();
// Requests that need us come first, oldest due first. The clock is paused while the customer has it.
const byDue=(x,y)=>(needsUs(x)?0:1)-(needsUs(y)?0:1)||x.due-y.due;

// ---------- small pieces ----------
const sameDay=(a,b)=>a.toDateString()===b.toDateString();
function when(t){
  const d=new Date(t),now=new Date(),tm=d.toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'});
  if(sameDay(d,now))return `today ${tm}`;
  if(sameDay(d,new Date(now.getTime()+CS.D)))return `tomorrow ${tm}`;
  return d.toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short'});
}
function dueCell(r){
  if(r.status==='done')return `<span class="muted small">${r.doneAt?`Done ${new Date(r.doneAt).toLocaleDateString('en-GB',{day:'numeric',month:'short'})}`:'Done'}</span>`;
  if(r.status==='waiting_customer')return `<span class="due paused" title="The clock is paused while we wait for the customer">Paused</span>`;
  if(r.status==='with_customer')return `<span class="muted small">${r.raw.sentAt?`Sent ${ago(r.raw.sentAt)}`:'Sent'}</span>`;
  if(overdue(r)){const h=(Date.now()-r.due)/CS.H;return `<span class="due bad" title="Was due ${esc(when(r.due))}">Overdue ${h<24?Math.max(1,Math.round(h))+'h':Math.round(h/24)+' day'+(Math.round(h/24)>1?'s':'')}</span>`;}
  return `<span class="due ${dueToday(r)?'today':''}">Due ${esc(when(r.due))}</span>`;
}
const aiCell=r=>!r.ai?'<span class="muted">—</span>':r.ai.state==='reading'?`<div class="ai" title="Bricly AI is reading the files"><span class="small">Reading ${r.ai.pct}%</span>${bar(r.ai.pct)}</div>`:r.ai.state==='waiting'?'<span class="muted small">Not started</span>':chip('Read','ok');
const statusCell=r=>chip(r.statusLabel,TONE[r.status])+(r.unread?' '+chip(`${r.unread} new repl${r.unread>1?'ies':'y'}`,'warn'):'');
const canTake=r=>can('requests.work')&&r.status!=='done';
const whoCell=r=>r.assignee?esc(staffName(r.assignee)):canTake(r)?btn('Take it',`event.stopPropagation();CSUI.reqTake('${r.id}')`,{tone:'primary'}):'<span class="muted">Nobody yet</span>';
const icon=r=>`<span class="rq-ic t-${r.type}" title="${esc((TYPES.find(t=>t[0]===r.type)||[,''])[1])}">${UI.I[r.type]||UI.I.requests}</span>`;
const typeLabel=t=>(TYPES.find(x=>x[0]===t)||[t,t])[1];

function table(items,empty='Nothing here.'){
  return tbl(['Request','Workspace','#Files','AI','Status','Due','Who'],items.map(r=>`<tr class="click" data-req="${r.id}" onclick="CSUI.go('#/requests/${r.id}')">
    <td><div class="rq-t">${icon(r)}<div><a href="#/requests/${r.id}" onclick="event.stopPropagation()"><b>${esc(r.title)}</b></a><div class="muted small">${typeLabel(r.type)} · ${esc(r.sub)}</div></div></div></td>
    <td>${esc(r.wsName)}</td><td class="num">${r.files??'—'}</td><td>${aiCell(r)}</td><td>${statusCell(r)}</td><td>${dueCell(r)}</td><td>${whoCell(r)}</td></tr>`),empty);
}
const panelRow=r=>`<div class="rq-row" data-req="${r.id}">${icon(r)}<div class="rq-main"><a href="#/requests/${r.id}"><b>${esc(r.title)}</b></a>
  <div class="rq-meta"><span>${esc(r.wsName)}</span>${statusCell(r)}${dueCell(r)}</div></div><div class="rq-who">${whoCell(r)}</div></div>`;

// New developments created by a request show up on the workspace as a draft, so they can be opened from Developments.
function syncDevs(){
  BR.all().forEach(r=>{const a=acct(r.ws);if(r.type!=='newdev'||!a||!r.dev||a.devs.some(d=>d.id===r.dev.id))return;
    a.devs.push({id:r.dev.id,name:r.dev.name,state:'draft',band:'Up to 50',allowance:0,clearance:'outstanding',ref:'',revisions:0,fromRequest:r.id,ready:{units:false,prices:false,media:false,plans:false}});});
}
UI.req={all,needsUs,overdue,dueToday,byDue,table,panelRow,syncDevs,unreadFor:ws=>BR.forWs(ws).reduce((n,r)=>n+unread(r),0),when,dueCell};

// ---------- Requests page ----------
UI.reqPreset=o=>{Object.assign(UI.view.req,{tab:'needs',type:'all',ws:'all',mine:false,due:'all'},o);};
UI.reqSet=(k,v)=>{UI.view.req[k]=v;if(k==='tab')UI.view.req.due='all';UI.render();};
UI.screens.requests=(id,step)=>id?detail(id,step):list();
function list(){
  const v=UI.view.req,own=ownOnly();
  if(!TABS.some(t=>t[0]===v.tab))v.tab='needs';
  const base=all().filter(r=>(v.type==='all'||r.type===v.type)&&(v.ws==='all'||r.ws===v.ws)&&(!v.mine||r.assignee===CS.me));
  const counts=Object.fromEntries(TABS.map(([k,,f])=>[k,base.filter(f).length]));
  let rows=base.filter(TABS.find(t=>t[0]===v.tab)[2]);
  if(v.due==='today')rows=rows.filter(dueToday);else if(v.due==='overdue')rows=rows.filter(overdue);
  rows.sort(v.tab==='done'?(x,y)=>(y.doneAt||y.due)-(x.doneAt||x.due):byDue);
  const people=CS.staff.filter(s=>['founder','cs','platform'].includes(s.role)).map(s=>{const its=all().filter(r=>r.assignee===s.id&&r.status!=='done');return {s,n:its.length,over:its.filter(overdue).length};});
  const selStyle='style="padding:5px 8px;border:1px solid var(--line);border-radius:6px"';
  return `<div class="page-head"><div><h1>${own?'My work':'Requests'}</h1><p>${own?'Nothing is given to design contractors right now.':'Work customers send to Bricly, and work we start ourselves. Each one is due 1 working day after it arrives. The clock stops while we wait for the customer.'}</p></div>
    <span class="sp"></span>${can('requests.work')?btn('New request','CSUI.reqNew()',{tone:'primary',sm:false}):''}</div>
  <div class="row rq-filters" style="margin-bottom:12px">
    <div class="seg" role="group" aria-label="Request status">${TABS.filter(([k])=>!own||['needs','done'].includes(k)).map(([k,l])=>`<button class="${v.tab===k?'on':''}" aria-pressed="${v.tab===k}" data-tab="${k}" onclick="CSUI.reqSet('tab','${k}')">${l} <span class="n">${counts[k]}</span></button>`).join('')}</div>
    ${own?'':`<select aria-label="Type" ${selStyle} onchange="CSUI.reqSet('type',this.value)"><option value="all">All types</option>${TYPES.map(([k,l])=>`<option value="${k}" ${v.type===k?'selected':''}>${l}</option>`).join('')}</select>
    <select aria-label="Workspace" ${selStyle} onchange="CSUI.reqSet('ws',this.value)"><option value="all">All workspaces</option>${CS.accounts.map(a=>`<option value="${a.id}" ${v.ws===a.id?'selected':''}>${esc(a.name)}</option>`).join('')}</select>
    <label class="check"><input type="checkbox" ${v.mine?'checked':''} onchange="CSUI.reqSet('mine',this.checked)"><span>Mine</span></label>`}
    ${v.due!=='all'?`<button class="chip info rq-due" onclick="CSUI.reqSet('due','all')" aria-label="Clear the due filter">${v.due==='today'?'Due today':'Overdue'} ×</button>`:''}
  </div>
  <div class="card" style="margin-bottom:16px" id="rqList">${table(rows,own?'No work for you right now.':v.tab==='needs'?'Nothing needs us right now.':'Nothing here.')}</div>
  ${own?'':card('Who is busy',tbl(['Person','Role','#Open','#Overdue',''],people.map(l=>`<tr><td>${esc(l.s.name)}</td><td>${esc(l.s.skill||CS.ROLE_LABEL[l.s.role])}</td><td class="num">${l.n}</td><td class="num">${l.over}</td><td style="width:160px">${bar(Math.min(100,l.n*34),l.n>=3?'bad':l.n>=2?'warn':'')}</td></tr>`))+'<p class="muted small" style="margin-top:8px">When everyone has 3 or more open, pause new onboardings for the week.</p>')}`;
}
function detail(id,step){
  const r=BR.get(id);
  if(!r||ownOnly())return `<div class="crumb"><a href="#/requests">Requests</a></div><h1>Request not found</h1><p class="muted" style="margin-top:8px">It may have been removed. <a href="#/requests">Back to Requests</a></p>`;
  // Opening a request counts as seeing the customer's replies. Deferred so the store update doesn't re-render mid-render.
  if(unread(r))setTimeout(()=>BR.update(id,x=>{(x.questions||[]).forEach(q=>{if(q.answer||q.reply)q.seen=true;});(x.feedback||[]).forEach(f=>f.seen=true);}));
  if(UI.requestWork)return UI.requestWork(id,step);
  return `<div class="crumb"><a href="#/requests">Requests</a> / ${esc(r.id)}</div>
  <div class="page-head"><div><h1>${esc(r.title)}</h1><p>${esc(r.wsName)} · ${esc(BR.STATUS[r.status])} · ${dueCell(fromBR(r))}</p></div></div>
  ${card('Files',(r.files||[]).length?`<div class="list">${r.files.map(f=>`<div>${esc(f.name)}</div>`).join('')}</div>`:'<div class="empty">No files yet.</div>')}
  <p class="muted small" style="margin-top:12px">The work screen didn't load. Reload the page to try again.</p>`;
}
// ---------- Take it ----------
// Taking a request opens it at the first step that needs a look, from the Overview or the Requests list.
UI.reqTake=id=>{
  if(!can('requests.work'))return;
  const me=staffName(CS.me),r=BR.get(id);if(!r||r.assignee)return;
  BR.update(id,x=>{x.assignee=CS.me;x.history.push({at:Date.now(),who:me,text:`${me} took the request`});});
  if(acct(r.ws))CS.log({kind:'request',acct:r.ws,text:`Took ${r.id}: ${r.title}`,customerVisible:false});
  UI.toast(`You took ${r.title}`);UI.go(`#/requests/${id}`);
};

// ---------- New request / Add development ----------
const field=(label,inner,hint='')=>`<label class="field"><span>${label}</span>${inner}${hint?`<span class="muted small">${hint}</span>`:''}</label>`;
const slug=(a,n)=>{const b=n.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'development';
  const taken=id=>a.devs.some(d=>d.id===id)||BR.forWs(a.id).some(r=>r.dev?.id===id);let s=b,i=2;while(taken(s))s=`${b}-${i++}`;return s;};
UI.reqNew=(pre={})=>{
  if(!can('requests.work'))return;
  const ws=pre.ws||CS.accounts[0].id,type=pre.type||'newdev';
  UI.dialog(pre.type==='newdev'&&pre.ws?'Add development':'New request',`<p class="muted">Start the work yourself. When it's ready, send it to the customer to check and go live.</p>
    ${field('Workspace',`<select id="rqWs" onchange="CSUI.reqNewDev()">${CS.accounts.map(a=>`<option value="${a.id}" ${a.id===ws?'selected':''}>${esc(a.name)}</option>`).join('')}</select>`)}
    ${field('What needs doing',`<select id="rqType" onchange="CSUI.reqNewDev()">${TYPES.map(([k,l])=>`<option value="${k}" ${k===type?'selected':''}>${l}</option>`).join('')}</select>`)}
    <div id="rqDevF"></div>
    ${field('Note',`<textarea id="rqNote" placeholder="Optional. For example: Joseph is sending the price list on Friday."></textarea>`)}
    <p class="err" id="rqErr" role="alert"></p>`,
    `${btn('Cancel','CSUI.close()',{sm:false})}${btn('Create and open','CSUI.reqCreate()',{tone:'primary',sm:false})}`);
  UI.reqNewDev();
  if(pre.type==='newdev'&&pre.ws)$('#rqDevName')?.focus();
};
UI.reqNewDev=()=>{
  const a=acct(UI.val('rqWs')),t=UI.val('rqType');
  $('#rqDevF').innerHTML=t==='newdev'?field('Development name','<input id="rqDevName" autocomplete="off" placeholder="e.g. Vinci">','A new development, saved as a draft. Nothing goes live until the customer confirms.'):
    a.devs.length?field('Development',`<select id="rqDev">${a.devs.map(d=>`<option value="${d.id}">${esc(d.name)}${d.state==='draft'?' (draft)':''}</option>`).join('')}</select>`):
    '<div class="note warn">This workspace has no developments yet. Start a New development first.</div>';
};
UI.reqCreate=()=>{
  const a=acct(UI.val('rqWs')),type=UI.val('rqType'),note=UI.val('rqNote'),err=t=>{$('#rqErr').textContent=t;};
  let dev;
  if(type==='newdev'){const name=UI.val('rqDevName');if(!name)return err('Add the development name.');
    if(a.devs.some(d=>d.name.toLowerCase()===name.toLowerCase()))return err(`${a.name} already has a development called ${name}.`);
    dev={id:slug(a,name),name};}
  else{const d=a.devs.find(x=>x.id===UI.val('rqDev'));if(!d)return err('Pick a development.');dev={id:d.id,name:d.name};}
  const me=staffName(CS.me),T=BR.TYPES[type];
  const title=`${type==='renders'?'Renders':T.label} · ${dev.name}`;
  const r=BR.add({type,source:'bricly',status:'needs_us',ws:a.id,wsName:a.name,dev,title,note,assignee:CS.me,
    by:{name:me,email:'',role:'bricly'},steps:Object.fromEntries(T.steps.map(([k])=>[k,'todo'])),
    history:[{at:Date.now(),who:me,text:`${me} started this request${note?`: ${note}`:''}`}]});
  CS.log({kind:'request',acct:a.id,text:`Started ${r.id}: ${title}`,customerVisible:false});
  UI.close();UI.toast(`${title} created`);UI.go(`#/requests/${r.id}`);
};

// Another tab (or the customer app) changed a request: show it.
BR.subscribe(()=>UI.render());
})();
