const {test,expect}=require('@playwright/test');
// Bricly Admin: working a request (plan §4, §6, §7). prototypes/admin/admin-request-work.js
const URL='/prototypes/admin/Bricly_Control_Station.html';
async function load(page,hash){
  const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  await page.goto(URL+hash);await page.waitForFunction(()=>window.CS&&CS.booted&&window.BR&&CSUI.requestWork&&document.querySelector('#csBody h1'));
  return errors;
}
const step=(page,k)=>page.locator(`.rw-step[data-step="${k}"]`);
const main=page=>page.locator('.rw-main');
// Clears every problem on RQ-1042 the way support would, without the clicks.
const fixAll=page=>page.evaluate(()=>BR.update('RQ-1042',r=>{const w=r.work;
  r.files.forEach(f=>{if(f.kind==='unknown'){f.kind='ignore';f.by='Test';}});
  w.columns.forEach((c,i)=>w.colOk[i]={by:'Test'});
  w.units=w.units.filter((u,j)=>w.units.findIndex(x=>x.id===u.id)===j).map(u=>({...u,price:u.price||301000,status:u.status==='Reserved?'?'Reserved':u.status}));
  w.planTray.forEach(t=>w.planMatch[t.sug]={file:t.name,conf:1,ok:true});w.planTray=[];Object.values(w.planMatch).forEach(m=>m.ok=true);
  w.place['B-501']={level:'B-5',slot:'s0',how:'manual'};w.renders.forEach(x=>{if(!x.room)x.room=x.sug||'Living';});
  ['files','details','units','plans','renders'].forEach(k=>{r.steps[k]='checked';w.checkedAt[k]=Date.now()-60e3;});}));

test('RQ-1042 opens with the steps down the left and their states',async({page})=>{
  const errors=await load(page,'#/requests/RQ-1042');
  await expect(page.locator('#csBody h1')).toHaveText('New development · Vinci');
  await expect(page.locator('.rw-cnote')).toContainText('Prices are in the Excel');
  await expect(page.locator('.rw-step')).toHaveText([/Files/,/Details/,/Units/,/Floor plans/,/Renders/,/Check and send/]);
  await expect(step(page,'files')).toContainText('Needs a look');
  await expect(step(page,'details')).toContainText('AI done');
  await expect(step(page,'send')).toContainText('To do');
  await expect(step(page,'files')).toHaveAttribute('aria-current','step');
  // Files sorted by kind with AI confidence; the unsure one is flagged and fixable.
  await expect(main(page).locator('tr[data-file]').first()).toContainText('Vinci availability Nov 2026.xlsx');
  await expect(main(page).locator('.ai-mark').first()).toBeVisible();
  await main(page).getByRole('button',{name:'Preview'}).first().click();
  await expect(page.locator('.rw-drawer')).toContainText('Availability list');
  await page.getByRole('button',{name:'Close preview'}).click();
  await page.getByRole('button',{name:'Take it'}).click();
  await expect(page.locator('.rw-who')).toContainText('Sam Urpani');
  await page.getByLabel('What IMG_2231.HEIC is').selectOption('ignore');
  await page.getByRole('button',{name:'Mark checked'}).click();
  await expect(step(page,'files')).toContainText('Checked');
  await expect(page).toHaveURL(/#\/requests\/RQ-1042\/details$/);
  expect(errors).toEqual([]);
});

test('Units: accept what AI is sure about, confirm the rest, fix flagged units',async({page})=>{
  const errors=await load(page,'#/requests/RQ-1042/units');
  await page.getByRole('button',{name:'Accept everything AI is sure about (6)'}).click();
  await expect(page.getByRole('button',{name:/Accept everything/})).toHaveCount(0);
  await expect(page.locator('tr[data-col] .chip.ok',{hasText:'Confirmed'})).toHaveCount(6);
  await page.locator('tr[data-col="6"]').getByRole('button',{name:'Confirm'}).click();
  await page.getByLabel('Bricly field for Notes').selectOption('Don’t import');
  await expect(main(page).locator('.rw-iss')).not.toContainText('column');
  // Flagged filter: no price, odd status, duplicate.
  await expect(page.locator('tr[data-unit]')).toHaveCount(3);
  await page.getByLabel('price for A-202').fill('301000');await page.getByLabel('price for A-202').press('Tab');
  await expect(main(page).locator('.rw-iss')).not.toContainText('no price');
  await page.getByLabel('Status for A-403').selectOption('Reserved');
  await page.locator('tr[data-unit="B-203"]').getByRole('button',{name:'Remove'}).click();
  await expect(page.locator('tr[data-unit]')).toHaveCount(0);
  await expect(page.getByRole('button',{name:'Mark checked'})).toBeEnabled();
  await page.getByRole('button',{name:/^All \(/}).click();
  await expect(page.locator('tr[data-unit]')).toHaveCount(42);
  await page.getByRole('button',{name:'Add unit'}).click();
  await page.fill('#nuId','C-501');await page.fill('#nuBlock','C');await page.fill('#nuFloor','5');await page.fill('#nuPrice','720000');
  await page.locator('#nuType').selectOption('Penthouse');
  await page.locator('#csDlg').getByRole('button',{name:'Add unit'}).click();
  await expect(page.locator('tr[data-unit="C-501"]')).toContainText('Added');
  expect(await page.evaluate(()=>BR.get('RQ-1042').work.units.find(u=>u.id==='A-202').price)).toBe(301000);
  expect(errors).toEqual([]);
});

test('Floor plans: assign an unmatched file and place a unit on the level plan',async({page})=>{
  const errors=await load(page,'#/requests/RQ-1042/plans');
  await expect(page.locator('.rw-tray h2')).toHaveText('Not matched (3)');
  await page.locator('[data-tray="T1"]').getByRole('button',{name:'Preview'}).click();
  await expect(page.locator('.rw-drawer')).toContainText('Suggested unit');
  await page.getByRole('button',{name:'Close preview'}).click();
  await page.locator('[data-tray="T1"]').getByRole('button',{name:'Assign'}).click();
  await expect(page.locator('.rw-tray h2')).toHaveText('Not matched (2)');
  await page.getByRole('button',{name:/^All \(/}).click();
  await expect(page.locator('tr[data-plan="B-302"]')).toContainText('Vinci B 3rd floor type 2.pdf');
  await page.locator('tr[data-plan="A-302"]').getByRole('button',{name:'Confirm'}).click();
  await expect(page.locator('tr[data-plan="A-302"]')).toContainText('Set by');
  await page.getByRole('button',{name:'Place units on the level plan'}).click();
  await page.getByLabel('Level plan').selectOption('B-5');
  await expect(page.locator('[data-place="B-501"]')).toContainText('Not placed');
  await page.locator('[data-place="B-501"]').click();
  await page.locator('.rw-slot[data-slot="PH"]').click();
  await expect(page.locator('[data-place="B-501"]')).toContainText('Placed by Sam Urpani');
  await expect(main(page).locator('.rw-iss')).not.toContainText('level plan');
  expect(errors).toEqual([]);
});

test('Renders: a render with no room needs one; cover and order',async({page})=>{
  const errors=await load(page,'#/requests/RQ-1042/renders');
  await page.getByRole('button',{name:'Needs a room (6)'}).click();
  const first=page.locator('.rw-r').first();
  await expect(first.locator('select').first()).toHaveClass(/rw-bad/);
  await first.getByRole('combobox',{name:/^Room/}).selectOption('Kitchen');
  await expect(page.getByRole('button',{name:'Needs a room (5)'})).toBeVisible();
  await page.getByRole('button',{name:/^All \(18\)/}).click();
  await page.locator('.rw-r').nth(2).getByRole('button',{name:'Make cover'}).click();
  await expect(page.locator('.rw-r.cover')).toHaveCount(1);
  await expect(page.locator('.rw-r').nth(2)).toHaveClass(/cover/);
  await page.locator('.rw-r').nth(2).getByTitle('Move earlier').click();
  await expect(page.locator('.rw-r').nth(1)).toHaveClass(/cover/);
  expect(errors).toEqual([]);
});

test('Check and send is blocked until the checklist passes, then sends to the customer',async({page})=>{
  const errors=await load(page,'#/requests/RQ-1042/send');
  const send=page.getByRole('button',{name:'Send to customer'});
  await expect(send).toBeDisabled();
  await expect(page.locator('.rw-ck.bad')).not.toHaveCount(0);
  await expect(page.locator('.rw-ck.bad').first()).toContainText('Fix');
  await page.getByRole('tab',{name:'One unit'}).click();
  await expect(page.locator('.rw-pv')).toHaveAttribute('data-preview','unit');
  await page.getByRole('tab',{name:'Present'}).click();
  await expect(page.locator('.pv-present')).toContainText('Vinci');
  await fixAll(page);
  await expect(page.locator('.rw-ck.bad')).toHaveCount(0);
  await expect(send).toBeEnabled();
  await page.fill('#rwNote','A-202 had no price. We used the price list.');
  await send.click();
  await expect(page.locator('#csBody .chip',{hasText:'With customer'})).toBeVisible();
  const r=await page.evaluate(()=>{const r=BR.get('RQ-1042');return {status:r.status,sections:r.sections,send:r.steps.send,sent:!!r.sentAt,last:r.history.at(-1).text,log:CS.staffLog[0].text};});
  expect(r.status).toBe('with_customer');
  expect(r.sections).toEqual({details:'pending',units:'pending',plans:'pending',renders:'pending'});
  expect(r.send).toBe('checked');expect(r.sent).toBe(true);
  expect(r.last).toContain('A-202 had no price');
  expect(r.log).toContain('sent to Joseph Vella');
  await expect(page.locator('.rw-sent')).toContainText('Sent to Joseph Vella');
  expect(errors).toEqual([]);
});

test('Ask the customer sets Waiting for customer and shows their reply',async({page})=>{
  const errors=await load(page,'#/requests/RQ-1042/units');
  await page.getByRole('button',{name:'Ask the customer'}).click();
  await page.locator('#csDlg').getByRole('button',{name:'Send question'}).click();
  await expect(page.locator('#rwAskErr')).toHaveText('Write a message first.');
  await page.locator('#rwAskSec').selectOption('units');
  await page.fill('#rwAskMsg','A-202 has no price. Should it be price on request?');
  await page.locator('#csDlg').getByRole('button',{name:'Send question'}).click();
  await expect(page.locator('#csBody .chip',{hasText:'Waiting for customer'})).toBeVisible();
  await expect(page.locator('.rw-talk')).toContainText('A-202 has no price');
  const q=await page.evaluate(()=>BR.get('RQ-1042').questions[0]);
  expect(q.section).toBe('units');expect(q.by).toBe('Sam Urpani');
  await page.evaluate(()=>BR.update('RQ-1042',r=>{r.questions[0].answer={at:Date.now(),by:'Joseph Vella',text:'Yes, €301,000.'};r.status='needs_us';}));
  await expect(page.locator('.rw-a')).toContainText('Yes, €301,000.');
  expect(errors).toEqual([]);
});

test('Customer flags one section: only that section is sent again',async({page})=>{
  const errors=await load(page,'#/requests/RQ-1042/send');
  await fixAll(page);
  await page.evaluate(()=>BR.update('RQ-1042',r=>{r.status='needs_us';r.sentAt=Date.now()-3e5;r.steps.send='checked';
    r.sections={details:'ok',units:'wrong',plans:'ok',renders:'ok'};r.feedback=[{section:'units',text:'A-202 should be €301,000 and B-105 is sold.',at:Date.now()-1000,by:'Joseph Vella'}];}));
  await expect(step(page,'units')).toHaveClass(/flag/);
  await expect(step(page,'units')).toContainText('Customer flagged');
  await expect(step(page,'details')).not.toHaveClass(/flag/);
  await expect(page.locator('[data-feedback="units"]')).toContainText('B-105 is sold');
  const again=page.getByRole('button',{name:'Send again'});
  await expect(again).toBeDisabled();
  await expect(page.locator('.rw-ck.bad')).toContainText('Customer feedback on Units looked at');
  await page.locator('.rw-ck.bad a',{hasText:'Fix'}).click();
  await expect(page).toHaveURL(/\/units$/);
  await expect(page.locator('[data-feedback="units"]')).toBeVisible();
  await page.getByRole('button',{name:'Mark checked'}).click();
  await page.goto(URL+'#/requests/RQ-1042/send');
  await expect(again).toBeEnabled();
  await again.click();
  const r=await page.evaluate(()=>{const r=BR.get('RQ-1042');return {status:r.status,sections:r.sections,last:r.history.at(-1).text};});
  expect(r.status).toBe('with_customer');
  expect(r.sections).toEqual({details:'ok',units:'pending',plans:'ok',renders:'ok'});
  expect(r.last).toContain('Sent again');
  expect(errors).toEqual([]);
});

test('RQ-1045: Bricly AI is reading, then the floor plans flow',async({page})=>{
  const errors=await load(page,'#/requests/RQ-1045');
  await expect(page.locator('.rw-reading')).toContainText('Bricly AI is reading these files');
  await expect(page.locator('.rw-reading')).toContainText('58%');
  await expect(page.locator('.rw-step')).toHaveText([/Files/,/Match to units/,/Place on level plans/,/Check and send/]);
  await page.getByText('Demo: finish reading').click();
  await expect(page.locator('#csBody .chip',{hasText:'Needs us'})).toBeVisible();
  await page.goto(URL+'#/requests/RQ-1045/match');
  await expect(main(page).locator('.rw-iss')).toContainText('2 matches to confirm');
  await page.locator('tr[data-plan="XF04"]').getByRole('button',{name:'Confirm'}).click();
  await page.locator('tr[data-plan="XF08"]').getByRole('button',{name:'Confirm'}).click();
  await page.getByRole('button',{name:'Mark checked'}).click();
  await expect(page).toHaveURL(/\/levels$/);
  await page.locator('[data-place="XF12"]').click();
  await page.locator('.rw-slot[data-slot="XF12"]').click();
  await page.getByRole('button',{name:'Mark checked'}).click();
  await page.goto(URL+'#/requests/RQ-1045/send');
  await expect(page.getByRole('button',{name:'Send to customer'})).toBeDisabled();
  await page.goto(URL+'#/requests/RQ-1045/files');await page.getByRole('button',{name:'Mark checked'}).click();
  await page.goto(URL+'#/requests/RQ-1045/send');
  await page.getByRole('button',{name:'Send to customer'}).click();
  expect(await page.evaluate(()=>BR.get('RQ-1045').sections)).toEqual({plans:'pending'});
  expect(errors).toEqual([]);
});

test('Import units: protected units need a decision',async({page})=>{
  const errors=await load(page,'#/requests/RQ-1044/changes');
  await expect(page.locator('tr[data-change]')).toHaveCount(3);
  await expect(page.getByRole('button',{name:'Mark checked'})).toBeDisabled();
  for(const u of ['MT2201','MT2303'])await page.locator(`tr[data-change="${u}"]`).getByRole('button',{name:'Keep Bricly'}).click();
  await page.locator('tr[data-change="MT2404"]').getByRole('button',{name:'Use the list'}).click();
  await expect(page.getByRole('button',{name:'Mark checked'})).toBeEnabled();
  await page.getByRole('tab',{name:/Changed/}).click();
  await expect(page.locator('tr[data-change]')).toHaveCount(41);
  expect(errors).toEqual([]);
});

test('Staff without requests.work see it read-only',async({page})=>{
  const errors=await load(page,'#/requests/RQ-1042/units');
  await page.locator('#csWho').selectOption('luke');
  await page.goto(URL+'#/requests/RQ-1042/units');
  await expect(page.locator('.rw-ro')).toContainText('View only');
  await expect(page.getByRole('button',{name:'Mark checked'})).toHaveCount(0);
  await expect(page.getByRole('button',{name:'Take it'})).toHaveCount(0);
  await expect(page.getByRole('button',{name:'Ask the customer'})).toHaveCount(0);
  await expect(page.getByRole('button',{name:/Accept everything/})).toHaveCount(0);
  await expect(page.locator('tr[data-unit] input')).toHaveCount(0);
  await page.goto(URL+'#/requests/RQ-1042/send');
  await expect(page.getByRole('button',{name:'Send to customer'})).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('Support adds a development themselves: upload, AI sorts, add details and units',async({page})=>{
  const errors=await load(page,'#/requests');
  const id=await page.evaluate(()=>BR.add({type:'newdev',source:'bricly',status:'needs_us',ws:'vella',wsName:'Vella Developments',dev:{id:'portomaso',name:'Portomaso Point'},title:'New development · Portomaso Point',
    assignee:'sam',by:{name:'Sam Urpani',role:'bricly'},steps:{files:'todo',details:'todo',units:'todo',plans:'todo',renders:'todo',send:'todo'}}).id);
  await page.goto(URL+`#/requests/${id}`);
  await expect(page.locator('.rw-drop')).toContainText('No files yet');
  await page.getByRole('button',{name:'Choose files'}).click();
  await page.locator('#csDlg').getByRole('button',{name:'Upload'}).click();
  await expect(page.locator('tr[data-file]')).toHaveCount(5);
  await expect(step(page,'units')).toContainText('Needs a look');
  await page.goto(URL+`#/requests/${id}/details`);
  await expect(page.locator('[data-detail="name"] input')).toHaveValue('Portomaso Point');
  await page.locator('[data-detail="location"] input').fill('St Julian’s');await page.locator('[data-detail="location"] input').press('Tab');
  await page.locator('[data-detail="completion"] input').fill('Q3 2028');await page.locator('[data-detail="completion"] input').press('Tab');
  await page.getByRole('button',{name:'Mark checked'}).click();
  await expect(step(page,'details')).toContainText('Checked');
  await page.goto(URL+`#/requests/${id}/units`);
  await page.getByRole('button',{name:/^All \(/}).click();
  await expect(page.locator('tr[data-unit]')).toHaveCount(24);
  await page.goto(URL+`#/requests/${id}/send`);
  await expect(page.locator('.rw-ck.bad')).not.toHaveCount(0);
  await expect(page.locator('.rw-sh p')).toContainText('Joseph Vella');
  expect(errors).toEqual([]);
});

test('Development view: read-only tabs from the latest request',async({page})=>{
  const errors=await load(page,'#/workspaces/sliema/developments/lalex');
  await expect(page.locator('#csBody h1')).toHaveText('La Lex');
  await expect(page.locator('nav.tabs a')).toHaveText(['Overview','Units','Floor plans','Renders','Requests1']);
  await page.getByRole('link',{name:'Renders'}).click();
  await expect(page.locator('.rw-grid .rw-r')).toHaveCount(14);
  await expect(page.locator('#csBody')).toContainText('From RQ-1037');
  await page.getByRole('link',{name:/^Requests/}).last().click();
  await expect(page.locator('tr[data-req="RQ-1037"]')).toContainText('With customer');
  await page.goto(URL+'#/workspaces/vella/developments/vinci/units');
  await expect(page.locator('#csBody')).toContainText('RQ-1042 is setting them up');
  await fixAll(page);
  await page.evaluate(()=>BR.update('RQ-1042',r=>{r.status='with_customer';r.sentAt=Date.now();}));
  await expect(page.locator('tr[data-unit]')).toHaveCount(42);
  await page.getByRole('link',{name:'Floor plans'}).click();
  await expect(page.locator('.rw-ro-slot').first()).toBeVisible();
  await expect(page.locator('input:not([type=search]), .btn:has-text("Mark checked")')).toHaveCount(0);
  if(await page.evaluate(()=>!!CSUI.sessionDialog))await expect(page.getByRole('button',{name:'View as customer'})).toBeVisible();
  expect(errors).toEqual([]);
});
