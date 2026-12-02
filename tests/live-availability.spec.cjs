const {test,expect} = require('@playwright/test');
const url = '/prototypes/live-availability/index.html';

async function unlock(page) {
  await page.goto(url);
  const gate = page.getByRole('dialog',{name:'Unlock live availability'});
  await gate.getByLabel('Email address').fill('buyer@example.com');
  await gate.getByRole('button',{name:'Continue',exact:true}).click();
  await page.getByLabel('First name').fill('Preview');
  await page.getByLabel('Last name').fill('Buyer');
  await page.getByLabel('Phone with country code').fill('+1 555 0100');
  await page.getByLabel('I am buying to').selectOption('Live in');
  await page.getByLabel('Create a password').fill('preview-pass');
  await page.getByRole('button',{name:'Unlock availability'}).click();
  await expect(gate).toHaveCount(0);
}

test('gate keeps prices locked until registration; returning buyer signs in',async({page}) => {
  await page.goto(url);
  const gate = page.getByRole('dialog',{name:'Unlock live availability'});
  await expect(gate).toBeVisible();
  await gate.getByRole('button',{name:'Close'}).click();
  await expect(page.locator('.av-hero')).not.toContainText('$');
  await expect(page.locator('.av-card h3').first()).toHaveText('Residence');
  await page.locator('.av-dock').getByRole('button',{name:'Unlock prices'}).click();
  await gate.getByLabel('Email address').fill('returning@example.com');
  await gate.getByRole('button',{name:'Continue',exact:true}).click();
  await page.getByLabel('Password').fill('wrong');
  await page.getByRole('button',{name:'Sign in'}).click();
  await expect(page.getByRole('alert')).toContainText('does not match');
  await page.getByLabel('Password').fill('preview');
  await page.getByRole('button',{name:'Sign in'}).click();
  await expect(page.locator('.av-hero')).toContainText('$');
  await expect(page.locator('.av-card h3').first()).toHaveText(/^AP\./);
});

test('taken homes stay in the grid greyed with a label, and the filter toggle hides them',async({page}) => {
  await unlock(page);
  const taken = page.locator('.av-card.taken');
  expect(await taken.count()).toBeGreaterThan(0);
  await expect(taken.first().locator('.av-stamp')).toHaveText(/Sold|Reserved/);
  await page.getByRole('button',{name:/^Filters/}).click();
  const panel = page.getByRole('dialog',{name:'Residence filters'});
  await panel.getByRole('button',{name:'Show sold & reserved'}).click();
  await expect(taken).toHaveCount(0);
  await panel.locator('[data-a=fBeds][data-v="2"]').click();
  await panel.getByRole('button',{name:/^Level/}).click();
  await panel.getByRole('button',{name:'Levels: Any level'}).click();
  await panel.getByRole('option',{name:/Level 42/}).click();
  await expect(panel.locator('.pv-show')).toContainText(/Show \d+ matching/);
  await panel.locator('.pv-show').click();
  await expect(panel).toHaveCount(0);
  for (const t of await page.locator('.av-card .meta').allTextContents()) expect(t).toContain('Level 42');
  await expect(page.locator('.av-chiprow')).toContainText('Level 42');
});

test('split view maps homes onto the facade and syncs hover both ways',async({page}) => {
  await unlock(page);
  await page.locator('.av-top').getByRole('button',{name:'Split view with the building'}).click();
  await expect(page.locator('.av-split .av-facade path.u')).toHaveCount(48);
  const card = page.locator('.av-left .av-card').first();
  const id = await card.getAttribute('data-home');
  await card.hover();
  await expect(page.locator(`.av-facade [data-unit="${id}"]`)).toHaveClass(/hl/);
  await expect(page.locator('.av-ftip')).toContainText(id);
  await page.locator('.av-facade [data-unit="AP.3803"]').hover({force:true});
  await expect(page.locator('.av-left [data-home="AP.3803"]')).toHaveClass(/hl/);
});

test('detail, interest, shortlist, compare and enquire with unit cards',async({page}) => {
  await unlock(page);
  const first = page.locator('.av-card:not(.taken)').first();
  const id = await first.getAttribute('data-home');
  const src = await first.locator('.media .img img').getAttribute('src');
  await first.hover();
  await first.getByRole('button',{name:/^Next image/}).click();
  await expect(first.locator('.media .img img')).not.toHaveAttribute('src',src);
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await first.locator('[data-a=open]').click();
  const detail = page.getByRole('dialog',{name:`Residence ${id}`});
  await detail.getByRole('tab',{name:'Floor plan'}).click();
  await expect(detail.locator('.av-stage.plan img')).toBeVisible();
  
  await detail.getByRole('button',{name:new RegExp(`Save ${id.replace('.','\\.')} to shortlist`)}).click();
  await expect(detail.locator('.av-umedia')).toBeVisible();
  await detail.getByRole('button',{name:'Close'}).click();
  const second = page.locator('.av-card:not(.taken)').nth(1);
  await second.locator('[data-a=heart]').click();
  await expect(page.locator('.av-slbtn .av-count')).toHaveText('2');
  await expect(page.locator('.av-card .av-sig span').first()).toContainText(/shortlists|views this week/);
  await page.locator('.av-slbtn').click();
  const sl = page.getByRole('dialog',{name:'Shortlist'});
  await sl.getByLabel(`Note for ${id}`).fill('Great light');
  await sl.getByRole('button',{name:'Compare 2 homes'}).click();
  await expect(page.getByRole('table',{name:'Residence comparison'})).toContainText(id);
  await page.getByRole('dialog',{name:'Compare residences'}).getByRole('button',{name:'Enquire'}).first().click();
  const sheet = page.getByRole('dialog',{name:'Enquire'});
  await expect(sheet.locator('.av-hcard')).toHaveCount(2);
  await expect(sheet.getByRole('button',{name:/^Remove/})).toHaveCount(1);
  await expect(sheet.getByLabel(/contact/i)).toHaveCount(0);
  await sheet.getByRole('button',{name:/^Add /}).click();
  await expect(sheet.getByRole('button',{name:/^Remove/})).toHaveCount(2);
  await sheet.getByRole('button',{name:'Book an appointment'}).click();
  await sheet.getByRole('button',{name:/10:00/}).click();
  await expect(sheet).toContainText('Sending as Preview Buyer');
  await sheet.getByRole('button',{name:'Send'}).click();
  await expect(page.getByRole('dialog',{name:'Request sent'})).toContainText('Thu 4 Dec · 10:00');
});

test('menu holds navigation and links; phone layout moves views to the dock',async({page}) => {
  await page.setViewportSize({width:390,height:844});
  await unlock(page);
  await expect(page.locator('.av-dock .av-views')).toBeVisible();
  await expect(page.locator('.av-top .av-views')).toBeHidden();
  await page.getByRole('button',{name:'Menu'}).click();
  const menu = page.getByRole('dialog',{name:'Menu'});
  await expect(menu).toContainText('Preview Buyer');
  for (const t of ['My profile','My shortlist','Enquire','Unfollow updates','Website','Brochure','Specifications','FAQs','Sign out']) await expect(menu).toContainText(t);
  await menu.getByRole('button',{name:'Sign out'}).click();
  await expect(page.locator('.av-card h3').first()).toHaveText('Residence');
});

test('hero snaps to the list; render arrows swap the image in place; price column stays visible',async({page}) => {
  await unlock(page);
  expect(await page.evaluate(() => scrollY)).toBe(0);
  await page.locator('.av-top').getByRole('button',{name:'List view'}).click();
  await expect.poll(() => page.evaluate(() => Math.round(document.getElementById('residences').getBoundingClientRect().top))).toBe(0);
  await page.locator('.av-top').getByRole('button',{name:'Split view with the building'}).click();
  const pin = page.locator('.av-table tbody tr').first().locator('td.pin');
  const box = await pin.boundingBox(), wrap = await page.locator('.av-table-wrap').boundingBox();
  expect(Math.round(box.x + box.width)).toBeLessThanOrEqual(Math.round(wrap.x + wrap.width));
  await page.locator('.av-top').getByRole('button',{name:'Grid view'}).click();
  await page.locator('.av-card:not(.taken) .media .img').first().click();
  const dialog = page.locator('.av-unit');
  await expect(dialog.getByRole('button',{name:'Previous residence'})).toHaveCount(0);
  await dialog.evaluate(n => { n.dataset.mark = '1'; });
  const before = await dialog.locator('img.fit').getAttribute('src');
  await dialog.getByRole('button',{name:'Next render'}).click();
  await expect(dialog.locator('img.fit')).not.toHaveAttribute('src',before);
  await expect(dialog.locator('.av-count-pill')).toHaveText(/^2 \//);
  await expect(dialog).toHaveAttribute('data-mark','1');
});

test('chat button sits bottom left on every screen',async({page}) => {
  await unlock(page);
  const fab = page.getByRole('button',{name:/^Chat with/});
  const box = await fab.boundingBox();
  expect(box.x).toBeLessThan(40);
  await fab.click();
  await expect(page.locator('.av-toast')).toContainText('WhatsApp');
});

test('shortlist shows compare only with two or more homes',async({page}) => {
  await unlock(page);
  await page.locator('.av-card:not(.taken) [data-a=heart]').first().click();
  await page.locator('.av-slbtn').click();
  const sl = page.getByRole('dialog',{name:'Shortlist'});
  await expect(sl.getByRole('button',{name:/^Compare/})).toHaveCount(0);
  await page.locator('.av-slbtn').click();
  await page.locator('.av-card:not(.taken) [data-a=heart][aria-pressed=false]').first().click();
  await page.locator('.av-slbtn').click();
  await expect(sl.getByRole('button',{name:'Compare 2 homes'})).toBeVisible();
  await expect(sl.locator('[data-a=cmp]')).toHaveCount(2);
});
