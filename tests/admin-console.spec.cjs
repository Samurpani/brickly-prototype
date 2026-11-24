const {test,expect}=require('@playwright/test');
const URL='/prototypes/admin/Bricly_Control_Station.html';
async function load(page,hash='#/overview'){
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(URL+hash);await page.waitForFunction(()=>window.CS&&CS.booted&&document.querySelector('#csBody h1'));
  return errors;
}
const as=(page,id)=>page.locator('#csWho').selectOption(id);
const alertKey='double_sale:vella:#CM9802';

test('Overview shows the workspaces, open requests, urgent alerts and the Slack on-call feed',async({page})=>{
  const errors=await load(page);
  await expect(page.locator('.tile')).toHaveCount(6);
  await expect(page.locator('.tile[data-acct="sliema"]')).toHaveClass(/Red/);
  await expect(page.locator('.tile[data-acct="onyx"]')).toContainText('Activation');
  await expect(page.locator('#ovRequests [data-req="RQ-1042"]')).toContainText('New development · Vinci');
  await expect(page.locator('.ov-alerts')).toContainText('3 urgent alerts');
  await expect(page.locator('.slack')).toContainText('@Sam Urgent');
  await expect(page.locator('#csBanner')).toBeHidden();
  expect(errors).toEqual([]);
});

test('A P1-class repair needs a second approver, then auto-resolves its alert and can be undone',async({page})=>{
  const errors=await load(page,'#/alerts/'+encodeURIComponent(alertKey));
  await page.getByRole('button',{name:'Resolve unit conflict'}).click();
  const dlg=page.locator('#csDlg');
  await expect(dlg).toContainText('Move OPP-1014 back to Negotiating');
  await dlg.getByRole('button',{name:'Request approval'}).click();
  await expect(dlg.locator('#opErr')).toHaveText('Add a reason.');
  await dlg.getByLabel('Reason').fill('Two deals on the same unit');
  await dlg.getByLabel('Ticket or alert').fill('#1201');
  await dlg.getByRole('button',{name:'Request approval'}).click();
  // Still open: nothing runs until someone else approves
  expect(await page.evaluate(k=>CS.alerts.some(a=>a.key===k),alertKey)).toBe(true);
  await page.goto(URL+'#/support');
  const row=page.locator('[data-pending]');
  await expect(row).toContainText('Needs someone else');
  await as(page,'luke');
  await row.getByRole('button',{name:'Approve and run'}).click();
  expect(await page.evaluate(k=>CS.alerts.some(a=>a.key===k),alertKey)).toBe(false);
  expect(await page.evaluate(k=>CS.alertState[k].resolvedBy,alertKey)).toBe('auto');
  await page.goto(URL+'#/team');
  const entry=page.locator('[data-log]').filter({hasText:'Resolve unit conflict'}).first();
  await expect(entry).toContainText('Sam Urpani');
  await expect(entry).toContainText('Luke Farrugia');
  expect(await page.evaluate(()=>CS.customerAudit.vella[0].what)).toContain('Resolve unit conflict');
  await entry.getByRole('button',{name:'Undo'}).click();
  expect(await page.evaluate(k=>CS.alerts.some(a=>a.key===k),alertKey)).toBe(true);
  expect(errors).toEqual([]);
});

test('A normal repair runs straight away and the toast offers undo',async({page})=>{
  await load(page,'#/workspaces/vella/data');
  await page.locator('tr[data-check="expired_hold"]').getByRole('button',{name:'Release expired hold'}).click();
  const dlg=page.locator('#csDlg');
  await dlg.getByLabel('Reason').fill('Buyer confirmed no longer interested');
  await dlg.getByLabel('Ticket or alert').fill('Alert: hold expired');
  await dlg.getByRole('button',{name:'Run repair'}).click();
  await expect(page.locator('tr[data-check="expired_hold"]')).toHaveCount(0);
  await page.locator('.toast').getByRole('button',{name:'Undo'}).click();
  await expect(page.locator('tr[data-check="expired_hold"]')).toHaveCount(1);
});

test('Personal data stays masked until a support session with a reason is opened',async({page})=>{
  await load(page,'#/workspaces/vella/pipeline');
  const row=page.locator('tr[data-opp="OPP-1001"]');
  await expect(row).not.toContainText('Mike Gatt');
  await expect(row.getByRole('button',{name:'Message buyer'})).toBeDisabled();
  await page.getByRole('button',{name:'View as customer'}).click();
  const dlg=page.locator('#csDlg');
  await dlg.getByRole('button',{name:'Open session'}).click();
  await expect(dlg.locator('#ssErr')).toContainText('Add a reason');
  await dlg.getByLabel('Reason').fill('#1210 reservation stuck');
  await dlg.getByRole('button',{name:'Open session'}).click();
  await expect(page.locator('#csBanner')).toContainText('viewing as');
  await expect(row).toContainText('Mike Gatt');
  expect(await page.evaluate(()=>CS.customerAudit.vella[0].what)).toContain('view-only session');
  // KYC files need someone else's approval even inside a session
  await row.getByRole('button',{name:'KYC files'}).click();
  await page.locator('#csDlg').getByLabel('Reason').fill('Bank asked for proof of funds');
  await page.locator('#csDlg').getByRole('button',{name:'Request approval'}).click();
  expect(await page.evaluate(()=>CS.sensitive[0].status)).toBe('pending');
  await page.locator('#csBanner').getByRole('button',{name:'End session'}).click();
  await expect(page.locator('#csBanner')).toBeHidden();
  await expect(row).not.toContainText('Mike Gatt');
});

test('Roles: contractors only see their work, finance clears activation, only founders restrict',async({page})=>{
  await load(page);
  await as(page,'mira');
  await expect(page).toHaveURL(/#\/requests$/);
  await expect(page.locator('h1')).toHaveText('My work');
  await expect(page.locator('#csNav a')).toHaveCount(1);
  await expect(page.locator('#rqList tr[data-req]')).toHaveCount(0);

  await as(page,'paul');
  await page.goto(URL+'#/workspaces/vella/developments');
  expect(await page.evaluate(()=>CS.alerts.some(a=>a.key==='activation_blocked:vella:tarxien'))).toBe(true);
  await page.locator('tr[data-dev="tarxien"]').getByRole('button',{name:'Set payment'}).click();
  await page.locator('#csDlg input[value="paid"]').check();
  await page.locator('#csDlg').getByLabel('Reference').fill('INV-2099');
  await page.locator('#csDlg').getByRole('button',{name:'Save'}).click();
  await expect(page.locator('tr[data-dev="tarxien"]')).toContainText('Paid');
  expect(await page.evaluate(()=>CS.alerts.some(a=>a.key==='activation_blocked:vella:tarxien'))).toBe(false);
  await page.goto(URL+'#/workspaces/vella/commercial');
  await expect(page.getByRole('button',{name:'Restrict workspace'})).toBeDisabled();

  await as(page,'anna');
  await page.goto(URL+'#/system');
  await expect(page.getByRole('button',{name:'Declare incident'})).toHaveCount(0);
});

test('Snoozing needs a reason, and resolving a still-true alert reopens it',async({page})=>{
  const key='form_silent:sliema:f4';
  await load(page,'#/alerts/'+encodeURIComponent(key));
  await page.getByRole('button',{name:'Snooze'}).click();
  await page.locator('#csDlg').getByRole('button',{name:'Snooze'}).click();
  await expect(page.locator('#snErr')).toHaveText('Add a reason.');
  await page.locator('#csDlg').getByLabel('Reason').fill('Customer paused ads this week');
  await page.locator('#csDlg').getByRole('button',{name:'Snooze'}).click();
  expect(await page.evaluate(k=>CS.alertState[k].status,key)).toBe('snoozed');
  await page.getByRole('button',{name:'Resolve'}).click();
  await page.locator('#csDlg').getByLabel('Resolution note').fill('Looked fine to me');
  await page.locator('#csDlg').getByRole('button',{name:'Resolve'}).click();
  await expect(page.locator('.toast')).toContainText('reopened');
  expect(await page.evaluate(k=>CS.alertState[k].status,key)).toBe('open');
});

test('A stuck onboarding step links to the request it is waiting on',async({page})=>{
  await load(page,'#/workspaces/onyx/overview');
  const al=await page.evaluate(()=>CS.alerts.filter(a=>a.acct==='onyx').map(a=>[a.rule,a.link]));
  expect(al).toEqual([['onboarding_stuck','#/requests/RQ-1039']]);
  const tracker=page.locator('.card').filter({hasText:'Activation tracker'});
  await tracker.getByRole('link',{name:'RQ-1039'}).click();
  await expect(page).toHaveURL(/#\/requests\/RQ-1039$/);
  await expect(page.locator('#csBody h1')).toHaveText('New development · Onyx Rise');
});
