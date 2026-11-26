// Captures the Holds and Approvals handoff screenshots from the v3 prototype.
// Usage: NODE_PATH=<repo>/node_modules node docs/handoff/holds-approvals/capture.cjs [base url]
// Without a base url it opens the prototype straight from disk.
const {chromium}=require('@playwright/test');
const path=require('node:path');
const fs=require('node:fs');
const ROOT=path.resolve(__dirname,'../../..');
const BASE=process.argv[2]||'file://'+ROOT;
const URL_=BASE+'/prototypes/v3/Bricly_OS_Prototype_v3.html';
const IMG=path.join(__dirname,'img');
fs.mkdirSync(IMG,{recursive:true});
(async()=>{
  const b=await chromium.launch(),p=await b.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'});
  const errs=[];p.on('pageerror',e=>errs.push(e.message));
  const fresh=async(persona='owner')=>{await p.goto(URL_);await p.waitForTimeout(700);
    await p.addStyleTag({content:'#briclyToast,.toast{display:none!important}*{transition:none!important;animation:none!important}'});
    await p.evaluate(x=>{curPersona=x;},persona);};
  const shot=async(n,sel)=>{await p.waitForTimeout(350);
    if(sel){await p.locator(sel).first().screenshot({path:path.join(IMG,n+'.png')});return;}
    await p.screenshot({path:path.join(IMG,n+'.png')});};
  const run=fn=>p.evaluate(fn);

  // A · Request a hold
  await fresh();
  await run(()=>{openOpp('OPP-1004');document.getElementById('opp-units-card')?.scrollIntoView({block:'center'});});
  await shot('a1-linked-units','#opp-units-card');
  await run(()=>oppHoldRequest('#CM2702'));await shot('a2-details-empty');
  await p.locator('#uh-days').fill('20');await shot('a3-days-error');
  await p.locator('#uh-days').fill('');await p.getByRole('button',{name:'7 days'}).click();
  await p.locator('#uh-offer').fill('440000');
  await p.locator('#uh-note').fill('Buyer offered 440k after the second viewing.');
  await shot('a4-details-filled');
  await p.locator('#uh-submit').click();
  await run(()=>{const o=OPPS.find(x=>x.id==='OPP-1004');renderOpp();document.getElementById('opp-units-card')?.scrollIntoView({block:'center'});});
  await shot('a5-requested','#opp-units-card');
  await fresh();
  await run(()=>{go('properties');uhUnitHold('#CM9822');});await shot('a6-step1-buyer');
  await run(()=>{uhPick('OPP-1001');uhNext();});await shot('a7-step2-join');

  // B · Approvals
  await fresh('manager');
  await run(()=>{go('approvals');apSel='REQ-1041';apRender();});await shot('b1-approvals-hold');
  await shot('b2-chips','.apq-d-head');
  await run(()=>{apSel='REQ-1042';apRender();});await shot('b3-approvals-waiting');
  await run(()=>apGoSource('REQ-1042'));await shot('b4-whatsapp-source');

  // C · Approve from the opportunity
  await fresh('manager');
  await run(()=>{go('approvals');apSel='REQ-1041';apRender();apGoOpp('OPP-1004','REQ-1041');});await shot('c1-opp-bar');
  await shot('c2-opp-bar-close','.apq-oppbar');
  await run(()=>openUnPeek('#CM9822'));await shot('c3-view-line');
  await run(()=>{closeUnPeek();apApproveFromOpp('REQ-1041');});await shot('c4-approved');
  await run(()=>openOpp('OPP-1033'));await shot('c5-blocked','.apq-oppbar');

  await b.close();
  if(errs.length){console.error(errs);process.exit(1);}
  console.log('Saved to',IMG);
})();
