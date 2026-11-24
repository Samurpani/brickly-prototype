const {test,expect}=require('@playwright/test');
const URL='/prototypes/admin/Bricly_Control_Station.html';
async function load(page,hash='#/workspaces'){
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(URL+hash);await page.waitForFunction(()=>window.CS&&CS.booted&&document.querySelector('#csBody h1'));
  return errors;
}
const as=(page,id)=>page.locator('#csWho').selectOption(id);

test('Accounts is renamed Workspaces, and old #/accounts links still open it',async({page})=>{
  const errors=await load(page,'#/accounts/vella');
  await expect(page).toHaveURL(/#\/workspaces\/vella$/);
  await expect(page.locator('.crumb')).toContainText('Workspaces');
  await expect(page.locator('#csNav')).toContainText('Workspaces');
  await expect(page.locator('#csNav')).not.toContainText('Accounts');
  await expect(page.locator('#csBody')).toContainText('Bricly owner');
  expect(errors).toEqual([]);
});

test('Only Platform Admins and founders can create, edit and invite',async({page})=>{
  await load(page);
  await as(page,'anna');
  await expect(page.getByRole('button',{name:'New workspace'})).toHaveCount(0);
  await page.goto(URL+'#/workspaces/vella');
  await expect(page.getByRole('button',{name:'Edit workspace'})).toHaveCount(0);
  await expect(page.getByRole('button',{name:'Invite people'})).toHaveCount(0);
  await as(page,'nadia');
  await expect(page.locator('#csWho')).toContainText('Nadia Mizzi · Platform Admin');
  await expect(page.getByRole('button',{name:'Edit workspace'})).toBeVisible();
  await page.goto(URL+'#/team');
  await expect(page.locator('#cs-roles [data-role="platform"]')).toContainText('Creates workspaces');
});

test('Platform Admin creates a workspace, edits it and invites people',async({page})=>{
  const errors=await load(page);
  await as(page,'nadia');
  await page.getByRole('button',{name:'New workspace'}).click();
  await page.getByRole('button',{name:'Create and send invitation'}).click();
  await expect(page.locator('#wsErr')).toHaveText('Add a workspace name.');
  await page.fill('#wsName','Vinci Homes');await page.fill('#wsOName','Diane Abela');await page.fill('#wsOEmail','diane@vinci');
  await page.getByRole('button',{name:'Create and send invitation'}).click();
  await expect(page.locator('#wsErr')).toContainText('valid email');
  await page.fill('#wsOEmail','diane@vinci.mt');
  await page.getByRole('button',{name:'Create and send invitation'}).click();
  await expect(page).toHaveURL(/#\/workspaces\/vinci-homes\/team$/);
  await expect(page.locator('h1')).toHaveText('Vinci Homes');
  await expect(page.locator('[data-seat]')).toContainText(['Invited']);

  await page.getByRole('button',{name:'Edit workspace'}).click();
  await page.fill('#wsName','Vinci Homes Ltd');await page.locator('#wsCountry').selectOption('United Kingdom');
  await expect(page.locator('#wsCur')).toHaveValue('GBP');
  await page.getByRole('button',{name:'Save changes'}).click();
  await expect(page.locator('h1')).toHaveText('Vinci Homes Ltd');

  await page.locator('.page-head').getByRole('button',{name:'Invite people'}).click();
  await expect(page.locator('#wiRole option[value="owner"]')).toHaveCount(0);
  await page.fill('#wiName','Ben Cassar');await page.fill('#wiEmail','diane@vinci.mt');
  await page.getByRole('button',{name:'Send invitation'}).click();
  await expect(page.locator('#wiErr')).toContainText('already has an invitation');
  await page.fill('#wiEmail','ben@vinci.mt');await page.locator('#wiRole').selectOption('manager');
  await page.getByRole('button',{name:'Send invitation'}).click();
  await expect(page.locator('[data-seat]')).toHaveCount(2);

  const ben=page.locator('[data-seat]',{hasText:'Ben Cassar'});
  await ben.getByRole('button',{name:'Revoke'}).click();
  await page.locator('#csDlg').getByRole('button',{name:'Revoke'}).click();
  await expect(page.locator('[data-seat]')).toHaveCount(1);

  await page.goto(URL+'#/team');
  await expect(page.locator('#csBody')).toContainText('Created workspace Vinci Homes');
  await expect(page.locator('#csBody')).toContainText('Name: Vinci Homes → Vinci Homes Ltd');
  expect(errors).toEqual([]);
});

test('Overview: Requests on top, then one full-width row per workspace',async({page})=>{
  const errors=await load(page,'#/overview');
  const req=await page.locator('#ovRequests').boundingBox(),tiles=page.locator('.fleet-rows .tile');
  await expect(tiles.first()).toBeVisible();
  const first=await tiles.nth(0).boundingBox(),second=await tiles.nth(1).boundingBox(),body=await page.locator('#csBody').boundingBox();
  expect(first.y).toBeGreaterThan(req.y);
  expect(second.y).toBeGreaterThan(first.y+first.height-1);
  expect(first.width).toBeGreaterThan(body.width*0.9);
  expect(errors).toEqual([]);
});

test('Bricly team: founders and Platform Admins add people; only founders add founders',async({page})=>{
  const errors=await load(page,'#/team');
  await as(page,'anna');
  await expect(page.getByRole('button',{name:'Add person'})).toHaveCount(0);
  await as(page,'nadia');
  await page.getByRole('button',{name:'Add person'}).click();
  await expect(page.locator('#tmRole option[value="founder"]')).toHaveCount(0);
  await page.fill('#tmName','Kurt Spiteri');await page.fill('#tmEmail','kurt@bricly.com');await page.locator('#tmRole').selectOption('contractor');
  await expect(page.locator('#tmSkillW')).toBeVisible();
  await page.fill('#tmSkill','Renders');
  await page.getByRole('button',{name:'Send invitation'}).click();
  const row=page.locator('tr[data-invite]',{hasText:'Kurt Spiteri'});
  await expect(row).toContainText('Invited');
  await row.getByRole('button',{name:'Demo: they sign in'}).click();
  await expect(page.locator('tr[data-invite]')).toHaveCount(0);
  await expect(page.locator('#csWho')).toContainText('Kurt Spiteri');
  await as(page,'sam');
  await page.getByRole('button',{name:'Add person'}).click();
  await expect(page.locator('#tmRole option[value="founder"]')).toHaveCount(1);
  expect(errors).toEqual([]);
});
