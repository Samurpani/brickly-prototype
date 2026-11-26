// Putting a unit on hold (FS-106 Unit state machine · Unit Hold Flows 1–5).
// A hold always belongs to an opportunity, whether it starts from the Units page, the opportunity
// Actions menu or Linked units. Every hold waits in Approvals; approval puts the unit on hold everywhere,
// rejection leaves it Available. Releasing is a reversal: only a sales manager can do it, with a reason,
// and the unit is then offered to the next request in line.
const UH_DAYS=14; // the longest a hold can be
let UH=null; // open dialog: {mode:'unit'|'link'|'join'|'opp', unitId, oppId, pick, q, step:1|2, days, offer, note}
const UH_PEEK={}; // per-unit preview panels: {refused} | {release} | {reject}
let uhReorder=false;

function uhMe(){return (typeof PERSONAS!=='undefined'&&PERSONAS[curPersona]?.name)||'Sam';}
function uhMgr(){return typeof apCanDecide==='function'?apCanDecide():curPersona!=='rep';}
function uhOrd(n){return n===1?'1st':n===2?'2nd':n===3?'3rd':n+'th';}
function uhDay(d){return `${d.getDate()} ${d.toLocaleString('en-GB',{month:'short'})}`;}
function uhStamp(){const d=new Date();return `${uhDay(d)}, ${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`;}
function uhUntil(days=UH_DAYS){const d=new Date();d.setDate(d.getDate()+days);return uhDay(d);}
function uhFirst(name){return String(name||'').split(' ')[0];}

// ---------- State, read from Approvals so the queue stays the single source of truth ----------
function uhLine(unitId){return typeof APPROVALS==='undefined'?[]:APPROVALS.filter(r=>!r.decided&&r.unit===unitId&&apUnitLine(r));}
function uhPending(unitId){return uhLine(unitId).filter(r=>r.type==='hold');}
// One numbering everywhere: the holder is 1st, then the waiting requests in order.
function uhPlace(r){
  if(!r||!r.unit) return 0;
  const line=uhLine(r.unit), i=line.indexOf(r), u=typeof UN==='function'?UN(r.unit):null;
  return i<0?0:i+1+(u&&uhHolder(u)?1:0);
}
function uhHeldReq(unitId){return typeof APPROVALS==='undefined'?null:APPROVALS.find(r=>r.decided==='approved'&&!r.released&&r.type==='hold'&&r.unit===unitId)||null;}
function uhHolder(u){
  if(!u||u.status!=='hold') return null;
  const r=uhHeldReq(u.id);
  if(r) return {buyer:r.buyer,opp:r.opp,rep:r.rep,until:(r.until||'').split(',')[0],req:r};
  // Holds that predate the queue: the active opportunity on the unit holds it.
  const o=OPPS.find(x=>x.units.includes(u.id)&&!['Closed Won','Lost'].includes(x.stage));
  if(!u.holdUntil) u.holdUntil=uhUntil(8);
  return {buyer:o?.lead||'a buyer',opp:o?.id||'',rep:o?.rep||'',until:u.holdUntil,req:null};
}
// Units waiting on a hold decision while still Available (the "Pending approval" filter).
function uhIsPending(u){return u.status==='available'&&uhPending(u.id).length>0;}
function uhPendingUnits(){return typeof UNITS==='undefined'?[]:UNITS.filter(uhIsPending);}
function uhLog(u,entry){u.holdLog=u.holdLog||[];u.holdLog.unshift({when:uhStamp(),...entry});}
function uhOppUnitState(o,x,unitId,i){
  if(typeof APPROVALS!=='undefined'){
    const open=APPROVALS.find(r=>!r.decided&&r.type==='hold'&&r.opp===o.id&&r.unit===unitId);
    if(open) return {s:'requested',r:open};
    const ok=APPROVALS.find(r=>r.decided==='approved'&&!r.released&&r.type==='hold'&&r.opp===o.id&&r.unit===unitId);
    if(ok) return {s:'held',r:ok};
  }
  if(x.hold&&x.hold.unit===unitId) return x.hold.state?{s:x.hold.state}:null;
  if(i===0&&!x.hold){const h=oppHoldState(o,x);if(h) return {s:h};}
  return null;
}

// ---------- Refresh every surface that shows the unit ----------
function uhRefresh(unitId){
  if(document.getElementById('p-properties')?.classList.contains('on')&&typeof renderUnits==='function') renderUnits();
  if(unitId&&typeof unPeekId!=='undefined'&&unPeekId===unitId&&document.getElementById('unPeek')?.classList.contains('open')) openUnPeek(unitId);
  if(document.getElementById('p-unit')?.classList.contains('on')&&typeof renderUnit==='function') renderUnit();
  if(typeof oppCur!=='undefined'&&oppCur&&document.getElementById('p-opp')?.classList.contains('on')) renderOpp();
  if(typeof pipeRenderAll==='function') pipeRenderAll();
  if(typeof apBadge==='function') apBadge();
  if(document.getElementById('p-approvals')?.classList.contains('on')&&typeof apRender==='function') apRender();
}

// ---------- Dialog: choose the opportunity (or unit) the hold is for ----------
// Step 1 picks who or what the hold is for. Step 2 is the hold itself: the user types how many days (1–14) and
// checks the offer price (the unit's price unless the buyer offered something else). Nothing is requested
// until they press Request hold on step 2. Adding a unit to an opportunity (mode 'link') has no step 2.
function uhOpen(mode,opts={}){
  UH={mode,unitId:opts.unitId||null,oppId:opts.oppId||null,pick:null,q:'',step:1,days:'',offer:null,note:''};
  if(mode==='opp'){
    const o=OPPS.find(x=>x.id===UH.oppId); if(!o) return;
    const ok=uhOppLinked(o).filter(r=>r.ok);
    const asked=opts.pick&&uhUnitSelectable(o,opts.pick);
    UH.pick=asked?opts.pick:ok[0]?.id||null;
    // "Put on hold" on one unit goes straight to the hold details for that unit.
    if(asked) UH.step=2;
  }
  let el=document.getElementById('uh-modal');
  if(!el){
    el=document.createElement('div');el.className='cr-modal uhx-modal';el.id='uh-modal';
    el.onclick=e=>{if(e.target===el)uhClose();};
    el.onkeydown=e=>{if(e.key==='Escape')uhClose();};
    document.body.appendChild(el);
  }
  uhRender();
  if(UH.step===2) document.getElementById('uh-days')?.focus();
  else el.querySelector('.uhx-search input')?.focus();
}
function uhClose(){document.getElementById('uh-modal')?.remove();UH=null;}
// Opportunity unit pickers (Add unit, Find another unit, the hold dialog): Available and On hold can be picked
// (a held unit joins the line), Reserved and Sold are shown but can't be picked (Opp Q-01, D-15).
function uhPickStatus(o,u){
  if(!u) return {ok:false,l:'Unknown',t:'neu'};
  if(u.status==='available') return {ok:true,l:'Available',t:'ok'};
  if(u.status==='hold'){
    const h=uhHolder(u);
    if(h&&o&&h.opp===o.id) return {ok:true,l:`On hold for ${uhFirst(o.lead)}`,t:'info'};
    const mine=o?uhLine(u.id).find(r=>r.opp===o.id):null;
    const n=mine?uhPlace(mine):uhLine(u.id).length+(h?1:0)+1;
    return {ok:true,l:mine?`On hold · you're ${uhOrd(n)} in line`:`On hold · you'd be ${uhOrd(n)} in line`,t:'warn'};
  }
  const st=UN_STATUS[u.status]||{l:u.status};
  return {ok:false,l:st.l,t:u.status==='sold'?'bad':'neu'};
}
function uhPickTag(st){return `<span class="uhp-tag t-${st.t}">${xesc(st.l)}</span>`;}
(function(){
  if(document.getElementById('uhp-css')) return;
  const c=document.createElement('style'); c.id='uhp-css';
  c.textContent=`.uhp-tag{display:inline-block;font-size:11.5px;line-height:16px;border-radius:999px;padding:1px 8px;white-space:nowrap;background:var(--surface-2,#f1efe9);color:var(--on-variant)}
.uhp-tag.t-ok{background:#e3f1e3;color:#2f6b2f}.uhp-tag.t-warn{background:#fbefd7;color:#8d6715}.uhp-tag.t-info{background:#e5eef8;color:#2f5a8a}.uhp-tag.t-bad{background:#fbe4e1;color:#a2342a}
#qaDrawer .opp-edit-options{display:flex;flex-direction:column;gap:1px}
#qaDrawer .opp-edit-options label{display:flex;align-items:center;gap:9px;min-height:36px;padding:5px 8px;border-radius:5px;cursor:pointer}
#qaDrawer .opp-edit-options label:hover{background:var(--sc-lowest)}
.opp-edit-options label.is-off{opacity:.55;cursor:not-allowed}.opp-edit-options label .uhp-tag{margin-left:auto}
.fd-item:disabled{opacity:.5;cursor:not-allowed}`;
  document.head.appendChild(c);
})();
function uhOppActive(o){return !['Closed Won','Lost'].includes(o.stage)&&!o.unassigned;}
function uhOppCandidates(){
  const id=UH.unitId, q=UH.q.trim().toLowerCase();
  return OPPS.filter(o=>uhOppActive(o)
    &&(UH.mode==='link'?!o.units.includes(id):!APPROVALS.some(r=>r.opp===o.id&&r.unit===id&&apUnitLine(r)&&(!r.decided||(r.decided==='approved'&&!r.released))))
    &&(!q||[o.lead,o.id,o.rep,o.stage,...o.devs].join(' ').toLowerCase().includes(q)))
    .sort((a,b)=>(b.units.includes(id)?1:0)-(a.units.includes(id)?1:0));
}
function uhUnitSelectable(o,unitId){
  const u=UN(unitId);
  return !!u&&uhPickStatus(o,u).ok&&!(uhHolder(u)?.opp===o.id)&&!uhOppUnitState(o,getExt(o),unitId,o.units.indexOf(unitId));
}
function uhOppLinked(o){
  return o.units.map(id=>{const u=UN(id);if(!u) return null;const st=uhOppUnitState(o,getExt(o),id,o.units.indexOf(id));return {id,u,st,ok:uhUnitSelectable(o,id)};}).filter(Boolean);
}
function uhOppOthers(o){
  const q=UH.q.trim().toLowerCase();
  const rank={available:0,hold:1,reserved:2,sold:3};
  const list=UNITS.filter(u=>u.status in rank&&!o.units.includes(u.id)
    &&(!q||[u.id,u.dev,u.type,DEV(u.dev).loc].join(' ').toLowerCase().includes(q)));
  const near=list.filter(u=>o.devs.includes(u.dev)), rest=list.filter(u=>!o.devs.includes(u.dev));
  return [...near.sort((a,b)=>rank[a.status]-rank[b.status]),...rest.sort((a,b)=>rank[a.status]-rank[b.status])].slice(0,q?8:5);
}
function uhOtherRowsHtml(o){
  return uhOppOthers(o).map(u=>{const st=uhPickStatus(o,u);return `<button type="button" class="uhx-row ${UH.pick===u.id?'on':''}" role="radio" aria-checked="${UH.pick===u.id}" ${st.ok?`onclick="uhPick('${u.id}')"`:'disabled'}>
      ${uhSwatch(u)}<span class="uhx-row-t"><b>${u.id} \u00b7 ${xesc(u.dev)} \u00b7 ${fmtK(u.price)}</b><span>${uhUnitLine(u)}</span></span>${uhPickTag(st)}${UH.pick===u.id?'<span class="uhx-chip">Will be linked</span>':''}<span class="uhx-radio" aria-hidden="true"></span></button>`;}).join('')||'<div class="uhx-empty">No units match.</div>';
}
function uhUnitLine(u){return `${u.type} \u00b7 ${unBedsLabel(u)} \u00b7 ${u.sqm} m\u00b2`;}
function uhSwatch(){return '<span class="uhx-sw" aria-hidden="true"></span>';}
function uhRender(){
  const el=document.getElementById('uh-modal'); if(!el||!UH) return;
  if(UH.step===2){el.innerHTML=uhDetailsHtml();uhDetailsSync();return;}
  const m=UH.mode, u=UH.unitId?UN(UH.unitId):null, o=UH.oppId?OPPS.find(x=>x.id===UH.oppId):null;
  const title=m==='link'?`Add ${u.id} to an opportunity`:m==='join'?`Join the line for ${u.id}`:m==='opp'?`Put a unit on hold for ${xesc(o.lead)}`:`Put ${u.id} on hold`;
  const holder=u?uhHolder(u):null, ahead=u?uhLine(u.id).length+(holder?1:0):0;
  const sub=m==='link'?'The unit joins the buyer\u2019s shortlist. Its status doesn\u2019t change.'
    :m==='join'?`${u.id} is ${holder?`on hold for ${xesc(holder.buyer)}`:'waiting on a hold request'}. Your request joins the line in request order and is offered to the buyer when it\u2019s their turn.`
    :m==='opp'?`${o.id} \u00b7 ${xesc(o.stage)} \u00b7 Rep: ${xesc(o.rep)}. Pick one of the linked units, or another unit to link. A unit on hold for someone else joins the line.`
    :'A hold must be linked to an opportunity. Choose the buyer it\u2019s for.';
  const cta=m==='link'?'Add to opportunity':'Next: hold details';
  el.innerHTML=`<div class="cr-modal-box uhx-box" role="dialog" aria-modal="true" aria-labelledby="uh-title">
    <div class="uhx-head"><div>${m==='link'?'':'<div class="uhx-step">Step 1 of 2 · '+(m==='opp'?'Choose the unit':'Choose the buyer')+'</div>'}<div class="uhx-title" id="uh-title">${title}</div><div class="uhx-sub">${sub}</div></div>
      <button type="button" class="uhx-x" aria-label="Close" onclick="uhClose()">\u00d7</button></div>
    ${u?`<div class="uhx-unit">${uhSwatch(u)}<b>${u.id}</b> \u00b7 ${xesc(u.dev)} \u2014 ${xesc(DEV(u.dev).loc)} \u00b7 ${xesc(u.type)}<span>${fmtK(u.price)}</span></div>`:''}
    <div id="uh-list">${m==='opp'?uhOppListHtml(o):uhSearchHtml('Search opportunities')+uhOppListHtml()}</div>
    <div class="uhx-foot"><button type="button" class="btn-ghost" onclick="uhClose()">Cancel</button>
      <button type="button" class="btn-primary" id="uh-submit" ${UH.pick?'':'disabled'} onclick="${m==='link'?'uhSubmit()':'uhNext()'}">${cta}</button></div>
  </div>`;
}
function uhSearchHtml(placeholder){
  return `<label class="uhx-search"><svg width="12" height="12" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.3" aria-hidden="true"><circle cx="6" cy="6" r="4.5"/><path d="M9.5 9.5L13 13"/></svg><input type="search" aria-label="${placeholder}" placeholder="${placeholder}" value="${xesc(UH.q)}" oninput="uhSetQ(this.value)"></label>`;
}
function uhOppListHtml(o){
  if(UH.mode==='opp'){
    const linked=uhOppLinked(o);
    const row=(u,chip,ok)=>`<button type="button" class="uhx-row ${UH.pick===u.id?'on':''}" role="radio" aria-checked="${UH.pick===u.id}" ${ok?`onclick="uhPick('${u.id}')"`:'disabled'}>
      ${uhSwatch(u)}<span class="uhx-row-t"><b>${u.id} \u00b7 ${xesc(u.dev)} \u00b7 ${fmtK(u.price)}</b><span>${uhUnitLine(u)}</span></span>${chip}<span class="uhx-radio" aria-hidden="true"></span></button>`;
    const linkedHtml=linked.map(({u,st,ok})=>{
      const chip=st?`<span class="pill ${st.s==='held'?'p-res':'p-hold'}">${HOLD_LABEL[st.s]}</span>`:uhPickTag(uhPickStatus(o,u));
      return row(u,chip,ok);
    }).join('')||'<div class="uhx-empty">No units linked yet. Pick an available unit below.</div>';
    const othersHtml=uhOtherRowsHtml(o);
    return `<div class="uhx-sec">Linked units</div>${linkedHtml}<div class="uhx-sec">Other units</div>${uhSearchHtml('Search by unit, development or location')}<div id="uh-others">${othersHtml}</div>`;
  }
  const list=uhOppCandidates();
  return `<div class="uhx-list" role="radiogroup" aria-label="Opportunities">${list.map(x=>`<button type="button" class="uhx-row ${UH.pick===x.id?'on':''}" role="radio" aria-checked="${UH.pick===x.id}" onclick="uhPick('${x.id}')">
      <span class="uhx-av">${initials(x.lead)}</span><span class="uhx-row-t"><b>${xesc(x.lead)}</b><span>${x.id} \u00b7 ${xesc(x.stage)} \u00b7 ${xesc(x.rep)}</span></span>
      ${x.units.includes(UH.unitId)?'<span class="uhx-chip">Linked</span>':''}<span class="uhx-radio" aria-hidden="true"></span></button>`).join('')||'<div class="uhx-empty">No opportunities match.</div>'}</div>`;
}
// The unit and opportunity the hold is for, once step 1 is done.
function uhTarget(){
  if(!UH||!UH.pick) return {u:null,o:null};
  return UH.mode==='opp'?{u:UN(UH.pick),o:OPPS.find(x=>x.id===UH.oppId)}:{u:UN(UH.unitId),o:OPPS.find(x=>x.id===UH.pick)};
}
function uhNext(){
  if(!UH||!UH.pick) return;
  const {u}=uhTarget();
  UH.step=2; if(UH.offer==null&&u) UH.offer=u.price;
  uhRender(); document.getElementById('uh-days')?.focus();
}
function uhBack(){if(!UH) return;UH.step=1;uhRender();}
function uhDaysOk(v){const n=Number(v);return String(v).trim()!==''&&Number.isInteger(n)&&n>=1&&n<=UH_DAYS;}
function uhDetailsHtml(){
  const {u,o}=uhTarget(); if(!u||!o) return '';
  if(UH.offer==null) UH.offer=u.price;
  const holder=uhHolder(u), ahead=uhLine(u.id).filter(r=>r.opp!==o.id).length+(holder?1:0);
  const linked=o.units.includes(u.id);
  return `<div class="cr-modal-box uhx-box uhx-box-2" role="dialog" aria-modal="true" aria-labelledby="uh-title">
    <div class="uhx-head"><div><div class="uhx-step">Step 2 of 2 · Hold details</div><div class="uhx-title" id="uh-title">Put ${u.id} on hold for ${xesc(o.lead)}</div>
      <div class="uhx-sub">Fill in how long to hold it and the price. A sales manager approves it before the unit goes on hold.</div></div>
      <button type="button" class="uhx-x" aria-label="Close" onclick="uhClose()">\u00d7</button></div>
    <div class="uhx-for">
      <div><span>Unit</span><b>${uhSwatch(u)}${u.id} \u00b7 ${xesc(u.dev)}</b><em>${uhUnitLine(u)}${linked?'':' \u00b7 will be linked'}</em></div>
      <div><span>Opportunity</span><b><span class="uhx-av sm">${initials(o.lead)}</span>${xesc(o.lead)}</b><em>${o.id} \u00b7 ${xesc(o.stage)} \u00b7 ${xesc(o.rep)}</em></div>
    </div>
    <div class="uhx-fields">
      <div class="uhx-field">
        <label for="uh-days">How many days? <i>Required</i></label>
        <div class="uhx-days"><input id="uh-days" type="number" min="1" max="${UH_DAYS}" step="1" inputmode="numeric" placeholder="1 to ${UH_DAYS}" value="${xesc(UH.days)}" aria-describedby="uh-days-help" oninput="uhSetDays(this.value)"><span class="uhx-days-l">days</span>
          <div class="uhx-quick" role="group" aria-label="Quick pick">${[3,7,14].map(n=>`<button type="button" class="uhx-q" onclick="uhSetDays(${n},true)">${n} days</button>`).join('')}</div></div>
        <div class="uhx-help" id="uh-days-help"></div>
      </div>
      <div class="uhx-field">
        <label for="uh-offer">Offer price</label>
        <input id="uh-offer" aria-describedby="uh-offer-help" value="${UH.offer??''}" oninput="uhSetOffer(this.value)">
        <div class="uhx-help" id="uh-offer-help"></div>
      </div>
      <div class="uhx-field">
        <label for="uh-note">Note to the manager <i>Optional</i></label>
        <textarea id="uh-note" rows="2" placeholder="For example: second viewing with his partner on Tuesday." oninput="UH.note=this.value">${xesc(UH.note)}</textarea>
      </div>
    </div>
    <div class="uhx-sum">
      ${ahead?`<div><span>Place in line</span><b>${uhOrd(ahead+1)}, behind ${ahead} ${ahead===1?'request':'requests'}</b></div>`:''}
      <div><span>Approval</span><b>${ahead?'When it\u2019s this buyer\u2019s turn, the request goes to a sales manager.':'Sent to a sales manager. The unit stays Available until approved.'}</b></div>
    </div>
    <div class="uhx-foot"><button type="button" class="btn-ghost uhx-back" onclick="uhBack()">${UH.mode==='opp'?'\u2039 Change unit':'\u2039 Back'}</button><span class="uhx-sp"></span>
      <button type="button" class="btn-ghost" onclick="uhClose()">Cancel</button>
      <button type="button" class="btn-primary" id="uh-submit" disabled onclick="uhSubmit()">${ahead?'Join the line':'Request hold'}</button></div>
  </div>`;
}
// Live checks on step 2: the until date, the price difference and the submit button.
function uhDetailsSync(){
  if(!UH||UH.step!==2) return;
  const {u}=uhTarget(), raw=String(UH.days).trim(), ok=uhDaysOk(UH.days), n=Number(UH.days);
  const help=document.getElementById('uh-days-help'), dIn=document.getElementById('uh-days');
  if(help){
    help.textContent=ok?`Held until ${uhUntil(n)}, 18:00 once approved.`:raw===''?`Type the number of days. Up to ${UH_DAYS}.`:`Enter a whole number from 1 to ${UH_DAYS}. ${UH_DAYS} days is the most.`;
    help.classList.toggle('bad',raw!==''&&!ok);
  }
  dIn?.classList.toggle('bad',raw!==''&&!ok);
  document.querySelectorAll('#uh-modal .uhx-q').forEach(b=>b.classList.toggle('on',ok&&b.textContent===`${n} days`));
  const offer=Number(UH.offer)||0, oh=document.getElementById('uh-offer-help');
  if(oh&&u){
    const diff=u.price-offer;
    oh.innerHTML=!offer?'Add the price the buyer offered.':diff===0?`Same as the list price (${fmtEur(u.price)}). Change it if the buyer offered a different price.`
      :`${fmtEur(Math.abs(diff))} ${diff>0?'below':'above'} the list price of ${fmtEur(u.price)}. <button type="button" class="uhx-link" onclick="uhResetOffer()">Use the list price</button>`;
    oh.classList.toggle('warn',!!offer&&diff>0);
  }
  const sub=document.getElementById('uh-submit'); if(sub) sub.disabled=!(ok&&offer>0);
}
function uhSetDays(v,fromQuick){
  if(!UH) return; UH.days=String(v);
  if(fromQuick){const el=document.getElementById('uh-days');if(el) el.value=v;}
  uhDetailsSync();
}
function uhSetOffer(v){if(!UH) return;UH.offer=Number(String(v).replace(/[^\d]/g,''))||0;uhDetailsSync();}
function uhResetOffer(){const {u}=uhTarget();if(!u) return;UH.offer=u.price;const el=document.getElementById('uh-offer');if(el) el.value=u.price;uhDetailsSync();}
function uhSetQ(v){
  UH.q=v;
  if(UH.mode==='opp'){const o=OPPS.find(x=>x.id===UH.oppId);document.getElementById('uh-others').innerHTML=uhOtherRowsHtml(o);return;}
  document.querySelector('#uh-list .uhx-list').outerHTML=uhOppListHtml();
}
function uhPick(id){
  if(UH.pick!==id) UH.offer=null;
  UH.pick=id;
  const q=UH.q;uhRender();
  const input=document.querySelector(UH.mode==='opp'?'#uh-others':'#uh-list .uhx-search input');
  if(q&&UH.mode!=='opp') input?.focus();
}
function uhSubmit(){
  if(!UH||!UH.pick) return;
  const {mode,pick}=UH;
  if(mode==='link'){const o=OPPS.find(x=>x.id===pick), unitId=UH.unitId;uhClose();uhLink(o,unitId);return;}
  if(UH.step!==2||!uhDaysOk(UH.days)||!(Number(UH.offer)>0)) return;
  const terms={days:Number(UH.days),offer:Number(UH.offer),note:String(UH.note||'').trim()};
  const {u,o}=uhTarget();
  uhClose();
  uhFile(o,u.id,mode==='join',terms);
}

// ---------- Actions ----------
function uhLinkUnit(o,u){
  if(o.units.includes(u.id)) return false;
  o.units.push(u.id);
  if(!o.devs.includes(u.dev)) o.devs.push(u.dev);
  return true;
}
function uhLink(o,unitId){
  const u=UN(unitId); if(!o||!u) return;
  uhLinkUnit(o,u);
  getExt(o).comms.unshift({ch:'sys',t:'Just now',text:`${u.id} (${u.dev}) added to the shortlist by ${uhMe()}`});
  uhRefresh(unitId);
  showToast(`${u.id} added to ${o.lead}\u2019s shortlist \u00b7 its status hasn\u2019t changed`);
}
// terms: {days (1–14), offer (€), note}. Without terms (older callers) the hold is the longest allowed at the list price.
function uhFile(o,unitId,join=false,terms={}){
  const u=UN(unitId), me=uhMe(); if(!o||!u) return;
  const ahead=uhLine(unitId).length+(uhHolder(u)?1:0);
  const linked=!uhLinkUnit(o,u);
  const r=apFile(o,unitId,'hold');
  const days=Math.min(UH_DAYS,Math.max(1,Math.round(terms.days||UH_DAYS)));
  if(!r.requestedBy) Object.assign(r,{days,until:`${uhUntil(days)}, 18:00`,offer:terms.offer||u.price,ask:u.price,note:terms.note||r.note||'',requestedBy:me,filedAt:uhStamp()});
  const x=getExt(o);
  if(!x.hold||x.hold.state!=='held') x.hold={unit:unitId,state:'requested'};
  x.blocker=`Hold on ${unitId} \u2014 ${r.id} waiting in Approvals`;
  if(tlIdx(o,x)<1) x.tl=1;
  x.comms.unshift({ch:'sys',tone:'warn',t:'Just now',text:`Hold requested on ${unitId} by ${me}${linked?'':' (unit linked)'}. Sent to Approvals.`});
  uhLog(u,join||ahead?{t:`Joined the line \u00b7 ${uhOrd(ahead+1)}`,who:`${me} \u00b7 for ${o.lead}`,req:r.id}:{t:'Hold requested',who:`${me} \u00b7 for ${o.lead}`,req:r.id});
  delete UH_PEEK[unitId];
  uhRefresh(unitId);
  showToast(ahead
    ?`Joined the line \u00b7 ${o.lead} is ${uhOrd(ahead+1)} for ${unitId}. ${uhFirst(o.rep)} is notified when it\u2019s their turn.`
    :`Hold requested for ${r.days} days at ${fmtEur(r.offer)} \u00b7 Sent to Approvals. ${unitId} stays Available until a sales manager approves the hold for ${o.lead}.`);
}
function uhHoldFromPeek(unitId){uhOpen('unit',{unitId});}
function uhLinkFromPeek(unitId){uhOpen('link',{unitId});}
function uhJoin(unitId){uhOpen('join',{unitId});}
// Opportunity entry points: Actions menu, Linked units row, Assist and the timeline.
function uhOpenForOpp(oppId,unitId){uhOpen('opp',{oppId,pick:unitId});}
function uhReserve(oppId,unitId){
  const o=OPPS.find(x=>x.id===oppId); if(!o) return;
  if(typeof oppCur!=='undefined'&&oppCur?.id===oppId&&typeof otDepositOpen==='function'){otDepositOpen();return;}
  showToast(`Open ${o.lead}\u2019s opportunity to reserve ${unitId}`);
}

// Manager decisions from the unit preview reuse the Approvals queue rules (first in line, reasons, undo).
function uhApprove(reqId){if(uhMgr()) apApprove(reqId);}
function uhRejectOpen(unitId,reqId){UH_PEEK[unitId]={reject:reqId};openUnPeek(unitId);document.querySelector('#unPeek .uhx-reject')?.scrollIntoView({block:'nearest'});}
function uhReject(unitId,reqId){
  if(!document.querySelector('#apRsn .on')){showToast('Choose a reason');return;}
  delete UH_PEEK[unitId];
  apReject(reqId);
}
function uhReleaseOpen(unitId){
  UH_PEEK[unitId]=uhMgr()?{release:true}:{refused:true};
  openUnPeek(unitId);
  const box=document.querySelector('#unPeek .uhx-release, #unPeek .uhx-refused');
  box?.scrollIntoView({block:'nearest'});
  document.getElementById('uh-release-reason')?.focus();
}
function uhCancelPanel(unitId){delete UH_PEEK[unitId];openUnPeek(unitId);}
function uhRelease(unitId){
  const u=UN(unitId), field=document.getElementById('uh-release-reason'), reason=field?.value.trim();
  if(!u||!uhMgr()) return;
  if(!reason){showToast('Add a reason to release the hold');field?.focus();return;}
  const h=uhHolder(u), me=uhMe();
  if(h?.req) h.req.released={by:me,reason,at:uhStamp()};
  u.status='available';
  const holderOpp=h?.opp?OPPS.find(x=>x.id===h.opp):null;
  if(holderOpp){
    const x=getExt(holderOpp);
    x.hold={unit:unitId,state:null,released:true};
    x.comms.unshift({ch:'sys',tone:'bad',t:'Just now',text:`Hold on ${unitId} released by ${me} \u00b7 \u201c${reason}\u201d`});
  }
  uhLog(u,{t:'On hold \u2192 Available',who:`${me} \u00b7 released from ${h?.buyer||'the buyer'}`,quote:reason});
  const line=uhLine(unitId), next=line[0];
  delete UH_PEEK[unitId];
  if(next){
    next.offered=true;
    uhLog(u,{t:'Offered to next in line',who:`System \u00b7 ${next.buyer} \u00b7 ${AP_TYPES[next.type].l.toLowerCase()} request sent to Approvals`});
    const no=next.opp?OPPS.find(x=>x.id===next.opp):null;
    if(no) getExt(no).comms.unshift({ch:'sys',tone:'warn',t:'Just now',text:`${unitId} is back on the market and offered to ${next.buyer}, next in line. ${next.id} is first in Approvals.`});
    uhRefresh(unitId);
    const more=line.length-1;
    showToast(`${unitId} offered to ${next.buyer} \u00b7 ${uhFirst(next.buyer)} was next in line. ${uhFirst(next.rep)} has been notified, and the request is first in Approvals.${more?` ${more} more moved up in the line.`:''}`);
    return;
  }
  uhRefresh(unitId);
  showToast(`${unitId} is Available again \u00b7 the reason is in its history${holderOpp?` and on ${holderOpp.lead}\u2019s opportunity`:''}`);
}
// Managers can change the order of requests waiting behind the hold.
function uhToggleReorder(unitId){uhReorder=!uhReorder;UH_MOVE=null;uhRefresh(unitId);}
// FS-508: only a manager reorders; every move needs a reason, is logged on the unit and tells the affected rep.
let UH_MOVE=null; // {unitId, reqId, dir}
function uhMove(unitId,reqId,dir){
  if(!uhMgr()) return;
  const line=uhLine(unitId), i=line.findIndex(r=>r.id===reqId), j=i+dir;
  if(i<0||j<0||j>=line.length) return;
  UH_MOVE={unitId,reqId,dir};uhRefresh(unitId);
  setTimeout(()=>document.querySelector('.uhx-move-reason textarea')?.focus(),0);
}
function uhMoveCancel(unitId){UH_MOVE=null;uhRefresh(unitId);}
function uhMoveConfirm(btn,unitId){
  const m=UH_MOVE; if(!m||!uhMgr()) return;
  const box=btn.closest('.uhx-move-reason'), reason=box?.querySelector('textarea')?.value.trim();
  if(!reason){box?.querySelector('.uhx-move-err')?.removeAttribute('hidden');box?.querySelector('textarea')?.focus();return;}
  const line=uhLine(unitId), i=line.findIndex(r=>r.id===m.reqId), j=i+m.dir;
  if(i<0||j<0||j>=line.length){uhMoveCancel(unitId);return;}
  const moved=line[i], other=line[j];
  const a=APPROVALS.indexOf(moved), b=APPROVALS.indexOf(other);
  [APPROVALS[a],APPROVALS[b]]=[APPROVALS[b],APPROVALS[a]];
  uhLog(UN(unitId),{t:`Line reordered \u00b7 ${moved.buyer} moved ${m.dir<0?'up':'down'} to ${uhOrd(uhPlace(moved))}`,who:uhMe(),quote:reason});
  [moved,other].forEach(r=>{const o=r.opp&&OPPS.find(x=>x.id===r.opp);if(o)getExt(o).comms.unshift({ch:'sys',tone:'warn',t:'Just now',text:`${uhMe()} reordered the line on ${unitId}. ${r.buyer} is now ${uhOrd(uhPlace(r))}. Reason: ${reason}`});});
  UH_MOVE=null;
  showToast(`${moved.buyer} is now ${uhOrd(uhPlace(moved))} on ${unitId}. ${uhFirst(moved.rep)} and ${uhFirst(other.rep)} have been notified.`);
  uhRefresh(unitId);
}

// ---------- Unit preview sections ----------
function uhOppLabel(u){
  const h=uhHolder(u); if(h) return 'Opportunity: '+xesc(h.buyer);
  const w=uhLine(u.id)[0]; if(w) return 'Opportunity: '+xesc(w.buyer);
  const deals=typeof unDealsFor==='function'?unDealsFor(u.id):[];
  return deals.length===1?'Opportunity: '+xesc(deals[0].lead):deals.length?`${deals.length} opportunities`:'No opportunity';
}
function uhPeekTags(u){
  const h=uhHolder(u), line=uhLine(u.id), offered=line[0]?.offered;
  const inLine=h?line.length:offered?line.length-1:0;
  return `${inLine>0?`<span class="uhx-inline">${inLine} in line</span>`:''}<span class="uhx-opp">${uhOppLabel(u)}</span>`;
}
function uhBanner(u){
  const h=uhHolder(u), line=uhLine(u.id), first=line[0], mgr=uhMgr();
  if(h) return `<div class="uhx-banner bad">On hold for ${xesc(h.buyer)}${h.opp?` (${h.opp})`:''} until ${xesc(h.until)}. It\u2019s released to Available automatically if it isn\u2019t reserved by then.</div>`;
  if(u.status!=='available'||!first) return '';
  const acts=mgr&&first.type==='hold'&&!UH_PEEK[u.id]?.reject?`<div class="uhx-banner-acts"><button type="button" class="btn-primary" onclick="uhApprove('${first.id}')">Approve hold</button><button type="button" class="btn-ghost" onclick="uhRejectOpen('${u.id}','${first.id}')">Reject</button></div>`:'';
  if(first.offered) return `<div class="uhx-banner warn">Back on the market and offered to ${xesc(first.buyer)}, who was next in line. The ${AP_TYPES[first.type].l.toLowerCase()} request is first in Approvals.${acts}</div>`;
  if(first.type!=='hold') return '';
  const by=xesc(first.requestedBy||first.rep);
  return mgr?`<div class="uhx-banner warn">Hold requested by ${by} for ${xesc(first.buyer)}. Review it in Approvals.${acts}</div>`
    :`<div class="uhx-banner warn">Hold requested by ${by} for ${xesc(first.buyer)}. Waiting in Approvals. The unit stays Available until then.</div>`;
}
function uhPriority(u){
  const h=uhHolder(u), line=uhLine(u.id);
  if(!h&&!line[0]?.offered&&line.length<2) return '';
  const mgr=uhMgr(), rows=[];
  if(h) rows.push({n:h.buyer,s:`${h.opp?h.opp+' \u00b7 ':''}Rep: ${h.rep||'\u2014'}`,chip:`<span class="uhx-chip bad">Holding until ${xesc(h.until)}</span>`});
  line.forEach((r,i)=>rows.push({n:r.buyer,s:`${r.opp?r.opp+' \u00b7 ':''}Rep: ${r.rep}`,id:r.id,i,
    chip:r.offered?'<span class="uhx-chip warn">Offered \u00b7 awaiting approval</span>':!h&&i===0?'<span class="uhx-chip warn">First \u00b7 awaiting approval</span>':`<span class="uhx-chip">Waiting since ${xesc(r.filedAt||'today '+r.filed)}</span>`}));
  const canMove=mgr&&uhReorder&&line.length>1;
  return `<div class="uhx-prio"><div class="uhx-prio-h"><b>Priority list</b><span>Ordered by request time${mgr&&line.length>1?` \u00b7 <button type="button" class="uhx-link" onclick="uhToggleReorder('${u.id}')">${uhReorder?'Done':'Reorder'}</button>`:''}</span></div>
    ${rows.map((r,k)=>`<div class="uhx-prio-row"><span class="uhx-n">${k+1}</span><span class="uhx-row-t"><b>${xesc(r.n)}</b><span>${xesc(r.s)}</span></span>${r.chip}
      ${canMove&&r.id?`<span class="uhx-move"><button type="button" aria-label="Move ${xesc(r.n)} up" ${r.i===0?'disabled':''} onclick="uhMove('${u.id}','${r.id}',-1)">\u2191</button><button type="button" aria-label="Move ${xesc(r.n)} down" ${r.i===line.length-1?'disabled':''} onclick="uhMove('${u.id}','${r.id}',1)">\u2193</button></span>`:''}</div>`).join('')}
    ${UH_MOVE&&UH_MOVE.unitId===u.id&&mgr?uhMoveReasonHtml(u,line):''}
    <div class="uhx-prio-note">${h||line[0]?.offered?'If the hold ends or a reservation falls through, the unit is offered to the next in line and their rep is notified.':'The first request is decided in Approvals. If it is rejected, the next buyer moves up and their rep is notified.'}${mgr?'':' Only a sales manager can change the order.'}</div></div>`;
}
function uhMoveReasonHtml(u,line){
  const r=line.find(x=>x.id===UH_MOVE.reqId); if(!r) return '';
  const to=uhPlace(r)+UH_MOVE.dir;
  return `<div class="uhx-card uhx-move-reason"><b>Move ${xesc(r.buyer)} ${UH_MOVE.dir<0?'up':'down'} to ${uhOrd(to)}</b>
    <label>Reason (required, saved to the unit history and sent to both reps)</label><textarea rows="2" placeholder="e.g. Deposit ready today, agreed with the director"></textarea>
    <div class="uhx-move-err" hidden style="color:var(--error);font-size:12px">Add a reason to reorder the line.</div>
    <div class="uhx-card-acts"><button type="button" class="btn-ghost" onclick="uhMoveCancel('${u.id}')">Cancel</button><button type="button" class="btn-primary" onclick="uhMoveConfirm(this,'${u.id}')">Move</button></div></div>`;
}
function uhPanel(u){
  const p=UH_PEEK[u.id]; if(!p) return '';
  if(p.refused) return `<div class="uhx-banner bad uhx-refused" role="alert">Refused. Releasing a hold is a reversal. Only a sales manager can release it, with a reason.</div>`;
  if(p.release&&uhMgr()) return `<div class="uhx-card uhx-release"><b>Release hold on ${u.id}</b>
    <label for="uh-release-reason">Reason (required, saved to the unit history)</label>
    <textarea id="uh-release-reason" rows="3"></textarea>
    <div class="uhx-card-acts"><button type="button" class="btn-ghost" onclick="uhCancelPanel('${u.id}')">Cancel</button><button type="button" class="btn-primary" onclick="uhRelease('${u.id}')">Release to Available</button></div></div>`;
  if(p.reject&&uhMgr()){
    const r=APPROVALS.find(q=>q.id===p.reject); if(!r||r.decided) return '';
    return `<div class="uhx-card uhx-reject"><b>Reject the hold for ${xesc(r.buyer)}</b>
      <label>Reason</label><div class="chk-row" id="apRsn">${AP_REASONS.map(l=>`<button type="button" class="fm-opt" onclick="qaPick(this)">${l}</button>`).join('')}</div>
      <label for="apRsnNote">Note to ${xesc(uhFirst(r.requestedBy||r.rep))} (optional)</label><textarea id="apRsnNote" rows="2"></textarea>
      <div class="uhx-card-acts"><button type="button" class="btn-ghost" onclick="uhCancelPanel('${u.id}')">Cancel</button><button type="button" class="btn-primary" onclick="uhReject('${u.id}','${r.id}')">Reject request</button></div></div>`;
  }
  return '';
}
function uhPeekSections(u){return uhBanner(u)+uhPriority(u)+uhPanel(u);}
function uhHistoryHtml(u){
  const log=u.holdLog||[];
  return `<div class="uhx-hist"><div class="uhx-hist-h">History</div>${log.length?log.map(e=>`<div class="uhx-hist-row"><b>${xesc(e.t)}</b><span>${xesc(e.who)} \u00b7 ${xesc(e.when)}</span>${e.quote?`<q>${xesc(e.quote)}</q>`:''}</div>`).join(''):'<div class="uhx-hist-empty">No status changes yet.</div>'}</div>`;
}
function uhPeekFoot(u){
  const st=UN_STATUS[u.status], mgr=uhMgr(), line=uhLine(u.id);
  if(u.status==='hold') return `<button class="btn-ghost" onclick="uhJoin('${u.id}')">Join the line</button><button class="btn-ghost" onclick="uhReleaseOpen('${u.id}')">Release hold</button>`;
  if(u.status!=='available') return `<button class="btn-ghost" onclick="openUnit('${u.id}')">Open unit</button><button class="btn-primary" disabled style="opacity:.4;cursor:default">${st.l}</button>`;
  if(line.length){
    return mgr?`<button class="btn-primary" onclick="uhReview('${line[0].id}')">Review in Approvals</button><button class="btn-ghost" onclick="uhJoin('${u.id}')">Join the line</button>`
      :`<button class="btn-ghost" onclick="uhLinkFromPeek('${u.id}')">Add to opportunity</button><button class="btn-primary" disabled>Hold requested</button><button class="btn-ghost" onclick="uhJoin('${u.id}')">Join the line</button>`;
  }
  return `<button class="btn-ghost" onclick="openUnit('${u.id}')">Open unit</button><button class="btn-ghost" onclick="uhLinkFromPeek('${u.id}')">Add to opportunity</button><button class="btn-primary" onclick="uhHoldFromPeek('${u.id}')">Put on hold</button>`;
}
function uhReview(reqId){closeUnPeek();apTab='open';apType='all';apSel=reqId;go('approvals');apRender();}

// ---------- Unit page: same flow as the opportunity page (choose the opportunity → request waits in Approvals) ----------
function uhUnitHold(unitId){uhOpen('unit',{unitId});}
function uhUnitPageBtns(u){
  const line=uhLine(u.id), mgr=uhMgr();
  if(u.status==='hold') return `<button type="button" class="btn-ghost" onclick="uhJoin('${u.id}')">Join the line</button><button type="button" class="btn-ghost" onclick="uhReleaseOpen('${u.id}')">Release hold</button>`;
  if(u.status!=='available') return '';
  if(line.length) return mgr
    ?`<button type="button" class="btn-ghost" onclick="uhJoin('${u.id}')">Join the line</button><button type="button" class="btn-ghost" onclick="uhReview('${line[0].id}')">Review hold request</button>`
    :`<button type="button" class="btn-ghost" onclick="uhJoin('${u.id}')">Join the line</button><button type="button" class="btn-ghost" disabled>Hold requested</button>`;
  return `<button type="button" class="btn-ghost" onclick="uhUnitHold('${u.id}')">Put on hold</button>`;
}
function uhUnitPageMenuItem(u){
  if(u.status!=='available'||uhLine(u.id).length) return '';
  return `<button onclick="unAct('uhUnitHold','${u.id}')"><svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.3" aria-hidden="true"><rect x="3" y="6" width="8" height="6" rx="1"/><path d="M5 6V4.5a2 2 0 014 0V6"/></svg>Put on hold</button>`;
}

// ---------- Units page: pending tag, banner and filter ----------
function uhIntTag(u){return uhIsPending(u)?'<span class="un-int uhx-req">Hold requested</span>':'';}
function uhUnitsBanner(){
  if(!uhMgr()) return '';
  const units=uhPendingUnits(); if(!units.length) return '';
  const parts=units.map(u=>`${u.id} for ${xesc(uhPending(u.id)[0].buyer)}`);
  const text=parts.length===1?parts[0]:parts.length===2?parts.join(' and '):`${parts.slice(0,2).join(', ')} and ${parts.length-2} more`;
  return `<div class="uhx-units-banner" role="status"><span>${units.length} hold request${units.length>1?'s':''} waiting for your approval: ${text}.</span><button type="button" class="uhx-link" onclick="uhReviewUnits()">Review</button></div>`;
}
function uhReviewUnits(){
  const units=uhPendingUnits();
  if(units.length===1){openUnPeek(units[0].id);return;}
  unState.tab='pending';renderUnits();
}
// Unit page: same banner and line as the preview, plus the shared history.
function uhUnitPageHtml(u){return uhBanner(u).replace(/<div class="uhx-banner-acts">[\s\S]*?<\/div>/,'')+uhPriority(u);}

// ---------- Keep the unit history in step with Approvals decisions (including Undo) ----------
(function(){
  const commit=apCommitDecision, capture=apCaptureState, restore=apRestoreState, finish=apFinishDecision;
  apCommitDecision=function(r){
    const before=apUnit(r.unit)?.status;
    commit.apply(this,arguments);
    const u=apUnit(r.unit); if(!u||!apUnitLine(r)) return;
    u.holdLog=(u.holdLog||[]).filter(e=>!(e.req===r.id&&e.decision));
    delete r.offered;
    const who=`${r.by} \u00b7 for ${r.buyer} \u00b7 requested by ${r.requestedBy||r.rep}`;
    const o=r.opp&&OPPS.find(x=>x.id===r.opp);
    if(r.decided==='approved'&&o&&uhLinkUnit(o,u)) getExt(o).comms.splice(1,0,{ch:'sys',t:'Just now',text:`${u.id} (${u.dev}) linked so the hold and the shortlist stay in step`});
    if(r.decided==='approved') uhLog(u,{t:`${UN_STATUS[before]?.l||'Available'} \u2192 ${UN_STATUS[u.status].l}`,who,req:r.id,decision:true});
    else if(r.decided==='rejected') uhLog(u,{t:`${AP_TYPES[r.type].l} request rejected`,who,req:r.id,decision:true,quote:r.reason});
  };
  apCaptureState=function(r){const s=capture.apply(this,arguments),u=apUnit(r.unit);s.uhLog=u?JSON.parse(JSON.stringify(u.holdLog||[])):null;return s;};
  apRestoreState=function(r,state){restore.apply(this,arguments);const u=apUnit(r.unit);if(u&&state.uhLog) u.holdLog=state.uhLog;};
  apFinishDecision=function(r){finish.apply(this,arguments);if(r.unit){delete UH_PEEK[r.unit];uhRefresh(r.unit);}};
  const undo=apUndoDecision;
  apUndoDecision=function(){const id=AP_UNDO?.id,r=id&&APPROVALS.find(q=>q.id===id);undo.apply(this,arguments);if(r?.unit) uhRefresh(r.unit);};
})();

// Details tab and quick view: the Units picker shows each unit's status; Reserved and Sold can't be added.
(function(){
  const picker=window.oppDtPicker, choose=window.oppDtChoose;
  if(typeof picker!=='function'||typeof choose!=='function') return;
  window.oppDtPicker=function(o,field,label,options,value,multi){
    if(field!=='units') return picker.apply(this,arguments);
    const sel=value||[], off=[];
    const opts=options.map(op=>{const st=uhPickStatus(o,UN(op.value));if(!st.ok&&!sel.includes(op.value))off.push(op.value);return {...op,label:`${op.label} · ${st.l}`};});
    let h=picker.call(this,o,field,label,opts,value,multi);
    off.forEach(id=>{h=h.replace(new RegExp(`(<button type="button" class="fd-item[^"]*")(?= onclick="[^"]*${id.replace(/[#.]/g,'\\$&')}&quot;)`),'$1 disabled aria-disabled="true"');});
    return h;
  };
  window.oppDtChoose=function(id,field,value){
    if(field==='units'){const o=OPPS.find(r=>r.id===id),u=UN(value);if(o&&u&&!o.units.includes(value)&&!uhPickStatus(o,u).ok){showToast(`${value} is ${UN_STATUS[u.status].l.toLowerCase()}. It can’t be added.`);return;}}
    return choose.apply(this,arguments);
  };
})();
