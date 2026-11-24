// Captures the Bricly Admin Requests handoff screenshots from the admin prototype.
// Usage: NODE_PATH=<repo>/node_modules node docs/handoff/admin-requests/capture.cjs [base url]
// Without a base url it opens the prototype straight from disk.
const {chromium}=require('@playwright/test');
const path=require('node:path');
const fs=require('node:fs');
const ROOT=path.resolve(__dirname,'../../..');
const BASE=process.argv[2]||'file://'+ROOT;
const URL_=BASE+'/prototypes/admin/Bricly_Control_Station.html';
const IMG=path.join(__dirname,'img');
fs.mkdirSync(IMG,{recursive:true});
(async()=>{
  const b=await chromium.launch(),p=await b.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'});
  const errs=[];p.on('pageerror',e=>errs.push(e.message));
  const shot=async(n,full=false)=>{await p.waitForTimeout(300);await p.screenshot({path:path.join(IMG,n+'.png'),fullPage:full});};
  const go=async h=>{await p.goto(URL_+h);await p.waitForFunction(()=>window.CS&&CS.booted&&document.querySelector('#csBody h1'));};
  const toastGone=()=>p.evaluate(()=>document.querySelectorAll('.toast').forEach(t=>t.remove()));
  await go('#/overview');
  await p.evaluate(()=>{BR.reset();CSUI.render();});

  // A · Find and take a request
  await go('#/overview');await shot('a1-overview');
  await go('#/requests');await shot('a2-requests');
  await go('#/overview');
  await p.locator('#ovRequests [data-req="RQ-1042"]').getByRole('button',{name:'Take it'}).click();
  await shot('a3-taken');await toastGone();

  // B · New development (RQ-1042)
  await shot('b1-files');
  await go('#/requests/RQ-1042/details');await shot('b2-details');
  await go('#/requests/RQ-1042/units');await shot('b3-units');
  await go('#/requests/RQ-1042/plans');await shot('b4-plans');
  await p.getByRole('button',{name:'Place units on the level plan'}).click();
  await p.locator('[data-place="B-501"]').click();await shot('b5-levels');
  await p.evaluate(()=>CSUI.rwView('sub',''));
  await go('#/requests/RQ-1042/renders');await shot('b6-renders');
  await go('#/requests/RQ-1042/send');await shot('b7-send-blocked');
  await p.locator('.rw-head').getByRole('button',{name:'Ask the customer'}).click();
  await p.locator('#rwAskMsg').fill('A-302 has two floor plans. Which one is right?');await shot('b8-ask');
  await p.getByRole('button',{name:'Cancel'}).click();

  // C · Import units (RQ-1044): Take it, columns, changes, send
  await go('#/overview');
  await p.locator('#ovRequests [data-req="RQ-1044"]').getByRole('button',{name:'Take it'}).click();
  await toastGone();await shot('c1-changes');
  await go('#/requests/RQ-1044/columns');await shot('c2-columns');
  await p.getByRole('button',{name:/Accept everything AI is sure about/}).click();
  for(const i of [3,4])await p.locator(`tr[data-col="${i}"]`).getByRole('button',{name:'Confirm'}).click();
  await p.getByRole('button',{name:'Mark checked'}).click();
  for(const u of ['MT2201','MT2303','MT2404'])await p.locator(`tr[data-change="${u}"]`).getByRole('button',{name:'Keep Bricly'}).click();
  await toastGone();await shot('c3-changes-decided');
  await p.getByRole('button',{name:'Mark checked'}).click();
  await go('#/requests/RQ-1044/send');await toastGone();await shot('c4-send-ready');
  await p.getByRole('button',{name:'Send to customer'}).click();await toastGone();await shot('c5-sent');

  // D · Floor plans (RQ-1045): AI reading, then match and place
  await go('#/overview');
  await p.locator('#ovRequests [data-req="RQ-1045"]').getByRole('button',{name:'Take it'}).click();
  await toastGone();await shot('d1-reading');
  await p.getByText('Demo: finish reading').click();
  await go('#/requests/RQ-1045/match');await toastGone();await shot('d2-match');
  await go('#/requests/RQ-1045/levels');await shot('d3-levels');

  // E · Renders: same request type the customer sends. Reset RQ-1037 to "needs us" for the screenshot.
  await p.evaluate(()=>BR.update('RQ-1037',r=>{r.status='needs_us';r.assignee='sam';r.due=BR.dueFrom(Date.now());r.sections={};r.steps={files:'checked',tag:'look',send:'todo'};r.work={};}));
  await go('#/requests/RQ-1037/tag');await shot('e1-tag');

  // F · Waiting for the customer, and view-only roles
  await go('#/requests/RQ-1039');await shot('f1-waiting');
  await p.locator('#csWho').selectOption('luke');
  await go('#/requests/RQ-1042');await toastGone();await shot('f2-view-only');

  await p.evaluate(()=>BR.reset());
  await b.close();
  if(errs.length){console.error(errs);process.exit(1);}
  console.log('Saved to',IMG);
})();
