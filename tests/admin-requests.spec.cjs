// Bricly Admin: plain names, the Overview and the Requests list (docs/bricly-admin-requests-plan.md §1–3, §6).
const {test,expect}=require('@playwright/test');
const URL='/prototypes/admin/Bricly_Control_Station.html';
async function load(page,hash='#/overview'){
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(URL+hash);await page.waitForFunction(()=>window.CS&&CS.booted&&window.BR&&document.querySelector('#csBody h1'));
  return errors;
}
const as=(page,id)=>page.locator('#csWho').selectOption(id);

test('Plain names: Bricly Admin, grouped menu, renamed pages and workspace tabs',async({page})=>{
  const errors=await load(page);
  await expect(page).toHaveTitle('Overview · Bricly Admin');
  await expect(page.locator('.cs-brand')).toContainText('Admin');
  await expect(page.locator('#csNav .grp')).toHaveText(['Daily work','Problems','Business','Settings']);
  await expect(page.locator('#csNav a span:first-of-type')).toHaveText(['Overview','Requests','Workspaces','Alerts','Data checks','Integrations','View as customer','Usage','Billing','System','Privacy','Bricly team']);
  await page.goto(URL+'#/workspaces/vella');
  await expect(page.locator('.tabs a')).toHaveText([/^Overview/,'Developments',/^Requests\s*1$/,'People','Integrations',/^Data checks/,'Pipeline','Billing','History']);
  await page.goto(URL+'#/alerts/'+encodeURIComponent('double_sale:vella:#CM9802'));
  await expect(page.locator('.card h2',{hasText:'Steps to fix'})).toBeVisible();
  await expect(page.locator('#csBody .sev').first()).toHaveText('Urgent');
  await expect(page.locator('#csBody')).not.toContainText('Playbook');
  expect(errors).toEqual([]);
});

test('Old routes still open the renamed pages',async({page})=>{
  await load(page,'#/mission');
  await expect(page).toHaveURL(/#\/overview$/);
  for(const [from,to,h1] of [['#/doctor','#/checks','Data checks'],['#/commercial','#/billing','Billing'],['#/compliance','#/privacy','Privacy'],['#/staff','#/team','Bricly team'],['#/queue','#/requests','Requests']]){
    await page.goto(URL+from);
    await expect(page).toHaveURL(new RegExp(to.replace(/\//g,'\\/')+'$'));
    await expect(page.locator('#csBody h1')).toHaveText(h1);
  }
  await page.goto(URL+'#/workspaces/vella/concierge');
  await expect(page).toHaveURL(/#\/workspaces\/vella\/requests$/);
  await page.goto(URL+'#/workspaces/vella/timeline');
  await expect(page).toHaveURL(/#\/workspaces\/vella\/history$/);
});

test('Overview: four counts, a Requests panel, and request, reply and alert badges on each workspace',async({page})=>{
  const errors=await load(page);
  const stat=l=>page.locator(`[data-stat="${l}"] b`);
  const n=await page.evaluate(()=>CSUI.req.all().filter(CSUI.req.needsUs).length);
  await expect(stat('Requests waiting for us')).toHaveText(String(n));
  await expect(stat('Overdue')).toHaveText('0');
  await expect(stat('Urgent alerts')).toHaveText('3');
  await expect(page.locator('#csNav a[href="#/requests"] .n')).toHaveText(String(n));
  // Requests panel: open requests, soonest due first, with Take it when nobody has it
  // Only customer work: new developments and bulk uploads (units, floor plans, renders). No design work.
  const types=await page.evaluate(()=>[...new Set(CSUI.req.all().map(r=>r.type))].sort());
  expect(types).toEqual(['newdev','plans','renders','units']);
  await expect(page.locator('#ovRequests [data-req^="FQ-"]')).toHaveCount(0);
  const vinci=page.locator('#ovRequests [data-req="RQ-1042"]');
  await expect(vinci).toContainText('Vella Developments');
  await expect(vinci).toContainText('Needs us');
  await expect(vinci).toContainText(/Due (today|tomorrow) \d\d:\d\d|Due \w{3} \d+ \w{3}/);
  await expect(vinci.getByRole('button',{name:'Take it'})).toBeVisible();
  await expect(page.locator('#ovRequests [data-req="RQ-1031"]')).toHaveCount(0);
  // Tile badges
  const vella=page.locator('.tile[data-acct="vella"]');
  await expect(vella.locator('[data-badge="requests"]')).toHaveText('1 request');
  await expect(vella.locator('[data-badge="alerts"]')).toContainText('urgent');
  await expect(vella.locator('[data-badge="replies"]')).toHaveCount(0);
  // A customer answers our question: the workspace shows a new reply until someone opens the request
  await page.evaluate(()=>BR.update('RQ-1039',r=>{r.questions[0].answer='Here is the Excel.';}));
  await expect(page.locator('.tile[data-acct="onyx"] [data-badge="replies"]')).toHaveText('1 new reply');
  await page.locator('.tile[data-acct="onyx"]').click();
  await expect(page).toHaveURL(/#\/workspaces\/onyx$/);
  await page.goto(URL+'#/requests/RQ-1039');
  await expect.poll(()=>page.evaluate(()=>BR.get('RQ-1039').questions[0].seen)).toBe(true);
  await page.goto(URL+'#/overview');
  await expect(page.locator('.tile[data-acct="onyx"] [data-badge="replies"]')).toHaveCount(0);
  // Strip links
  await page.locator('[data-stat="Overdue"]').click();
  await expect(page).toHaveURL(/#\/requests$/);
  await expect(page.locator('#rqList tr[data-req]')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('Requests: tabs with counts, type, workspace and Mine filters, row opens the request',async({page})=>{
  const errors=await load(page,'#/requests');
  const tab=k=>page.locator(`.seg button[data-tab="${k}"]`);
  await expect(tab('needs')).toContainText('Needs us');
  await expect(tab('waiting')).toHaveText('Waiting for customer 1');
  await expect(tab('with')).toHaveText('With customer 1');
  await expect(tab('done')).toHaveText('Done 1');
  const list=page.locator('#rqList');
  await expect(list.locator('tr[data-req="RQ-1045"]')).toContainText('Reading 58%');
  await expect(list.locator('tr[data-req="RQ-1042"]')).toContainText('Read');
  await expect(page.getByLabel('Type').locator('option')).toHaveText(['All types','New development','Import units','Floor plans','Renders and images']);
  await tab('waiting').click();
  await expect(list.locator('tr[data-req]')).toHaveCount(1);
  await expect(list.locator('tr[data-req="RQ-1039"]')).toContainText('Paused');
  await tab('needs').click();
  await page.getByLabel('Type').selectOption('units');
  await expect(list.locator('tr[data-req]')).toHaveCount(1);
  await expect(list.locator('tr[data-req="RQ-1044"]')).toBeVisible();
  await page.getByLabel('Type').selectOption('all');
  await page.getByLabel('Workspace').selectOption('gozo');
  await expect(list.locator('tr[data-req]')).toHaveText([/Floor plans/]);
  await page.getByLabel('Workspace').selectOption('all');
  await page.getByLabel('Mine').check();
  await expect(list.locator('tr[data-req]')).toHaveCount(0);
  await page.getByLabel('Mine').uncheck();
  await list.locator('tr[data-req="RQ-1044"] td').nth(1).click();
  await expect(page).toHaveURL(/#\/requests\/RQ-1044$/);
  expect(errors).toEqual([]);
});

test('Take it assigns the request to you, logs it and opens the work',async({page})=>{
  const errors=await load(page,'#/requests');
  const row=page.locator('#rqList tr[data-req="RQ-1044"]');
  await row.getByRole('button',{name:'Take it'}).click();
  await expect(page).toHaveURL(/#\/requests\/RQ-1044$/);
  await expect(page.locator('.rw-who')).toContainText('Sam Urpani');
  await expect(page.locator('.rw-head').getByRole('button',{name:'Take it'})).toHaveCount(0);
  expect(await page.evaluate(()=>BR.get('RQ-1044').assignee)).toBe('sam');
  expect(await page.evaluate(()=>BR.get('RQ-1044').history.at(-1).text)).toBe('Sam Urpani took the request');
  expect(await page.evaluate(()=>CS.staffLog[0].text)).toContain('Took RQ-1044');
  await page.goto(URL+'#/requests');
  await page.getByLabel('Mine').check();
  await expect(page.locator('#rqList tr[data-req]')).toHaveCount(1);
  expect(errors).toEqual([]);
});

test('Take it on the Overview opens each request at the step that needs a look',async({page})=>{
  const errors=await load(page);
  // New development, unit list, floor plans (still being read by AI): each opens its own flow
  for(const [id,step] of [['RQ-1042','files'],['RQ-1044','changes'],['RQ-1045','files']]){
    await page.goto(URL+'#/overview');
    await page.locator(`#ovRequests [data-req="${id}"]`).getByRole('button',{name:'Take it'}).click();
    await expect(page).toHaveURL(new RegExp(`#/requests/${id}$`));
    await expect(page.locator('.rw-main')).toHaveAttribute('data-work-step',step);
    await expect(page.locator('.rw-who')).toContainText('Sam Urpani');
    expect(await page.evaluate(id=>BR.get(id).assignee,id)).toBe('sam');
  }
  await page.goto(URL+'#/overview');
  await expect(page.locator('#ovRequests').getByRole('button',{name:'Take it'})).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('New request and Add development create a Bricly request and open it',async({page})=>{
  const errors=await load(page,'#/requests');
  await page.getByRole('button',{name:'New request'}).click();
  const dlg=page.locator('#csDlg');
  await dlg.getByLabel('Workspace').selectOption('mercury');
  await dlg.getByLabel('What needs doing').selectOption('plans');
  await expect(dlg.locator('#rqDev')).toHaveValue('mercury');
  await dlg.getByLabel('Note').fill('Architect sent new plans by email');
  await dlg.getByRole('button',{name:'Create and open'}).click();
  await expect(page).toHaveURL(/#\/requests\/RQ-1046$/);
  const r=await page.evaluate(()=>BR.get('RQ-1046'));
  expect(r).toMatchObject({type:'plans',source:'bricly',status:'needs_us',ws:'mercury',wsName:'Mercury Holdings',dev:{id:'mercury',name:'Mercury Tower'},title:'Floor plans · Mercury Tower',assignee:'sam',by:{name:'Sam Urpani',role:'bricly'}});
  expect(r.steps).toEqual({files:'todo',match:'todo',levels:'todo',send:'todo'});
  // Add development from the workspace: same dialog, already set to that workspace and New development
  await page.goto(URL+'#/workspaces/sliema/developments');
  await page.getByRole('button',{name:'Add development'}).click();
  await expect(dlg.locator('#csDlgT')).toHaveText('Add development');
  await expect(dlg.getByLabel('Workspace')).toHaveValue('sliema');
  await expect(dlg.getByLabel('What needs doing')).toHaveValue('newdev');
  await dlg.getByRole('button',{name:'Create and open'}).click();
  await expect(page.locator('#rqErr')).toHaveText('Add the development name.');
  await dlg.locator('#rqDevName').fill('La Lex');
  await dlg.getByRole('button',{name:'Create and open'}).click();
  await expect(page.locator('#rqErr')).toContainText('already has a development called La Lex');
  await dlg.locator('#rqDevName').fill('Sliema Point');
  await dlg.getByRole('button',{name:'Create and open'}).click();
  await expect(page).toHaveURL(/#\/requests\/RQ-1047$/);
  expect(await page.evaluate(()=>BR.get('RQ-1047').title)).toBe('New development · Sliema Point');
  // The new development shows on the workspace as a draft with its open request, and links to the development view
  await page.goto(URL+'#/workspaces/sliema/developments');
  const dev=page.locator('tr[data-dev="sliema-point"]');
  await expect(dev).toContainText('Draft');
  await expect(dev.locator('[data-badge="requests"]')).toHaveText('1 open');
  await dev.getByRole('link',{name:'Sliema Point'}).click();
  await expect(page).toHaveURL(/#\/workspaces\/sliema\/developments\/sliema-point$/);
  await page.goto(URL+'#/workspaces/sliema/requests');
  await expect(page.locator('tr[data-req="RQ-1047"]')).toBeVisible();
  await expect(page.locator('tr[data-req="RQ-1037"]')).toContainText('With customer');
  expect(errors).toEqual([]);
});

test('Roles that can\'t work requests see them read-only; contractors see no customer requests',async({page})=>{
  const errors=await load(page);
  await as(page,'luke');
  await expect(page.locator('#ovRequests .rq-row').first()).toBeVisible();
  await expect(page.getByRole('button',{name:'Take it'})).toHaveCount(0);
  await page.goto(URL+'#/requests');
  await expect(page.locator('#rqList tr[data-req="RQ-1042"]')).toContainText('Nobody yet');
  await expect(page.getByRole('button',{name:'Take it'})).toHaveCount(0);
  await expect(page.getByRole('button',{name:'New request'})).toHaveCount(0);
  await page.goto(URL+'#/workspaces/vella/developments');
  await expect(page.getByRole('button',{name:'Add development'})).toHaveCount(0);
  // Platform Admins can work requests
  await as(page,'nadia');
  await page.goto(URL+'#/requests');
  await expect(page.getByRole('button',{name:'New request'})).toBeVisible();
  await expect(page.locator('#rqList tr[data-req="RQ-1042"]').getByRole('button',{name:'Take it'})).toBeVisible();
  await as(page,'theo');
  await expect(page.locator('h1')).toHaveText('My work');
  await expect(page.locator('#rqList tr[data-req]')).toHaveCount(0);
  await expect(page.locator('#rqList')).toContainText('No work for you right now.');
  await page.goto(URL+'#/requests/RQ-1042');
  await expect(page.locator('h1')).toHaveText('Request not found');
  expect(errors).toEqual([]);
});
