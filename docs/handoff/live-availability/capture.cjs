// Captures the Live availability handoff screenshots from the prototype.
// Usage: NODE_PATH=<repo>/node_modules node docs/handoff/live-availability/capture.cjs [base url]
// Without a base url it opens the prototype straight from disk.
const {chromium} = require('@playwright/test');
const path = require('node:path');
const fs = require('node:fs');
const ROOT = path.resolve(__dirname, '../../..');
const BASE = process.argv[2] || 'file://' + ROOT;
const URL_ = BASE + '/prototypes/live-availability/index.html';
const IMG = path.join(__dirname, 'img');
fs.mkdirSync(IMG, {recursive:true});

(async () => {
  const b = await chromium.launch();
  const errs = [];
  const open = async (w, h) => {
    const p = await b.newPage({viewport:{width:w, height:h}, reducedMotion:'reduce'});
    p.on('pageerror', e => errs.push(e.message));
    await p.goto(URL_);
    await p.getByRole('dialog', {name:'Unlock live availability'}).waitFor();
    await p.evaluate(() => document.fonts.ready);
    return p;
  };
  const shotOf = p => async (n, opts = {}) => { await p.waitForTimeout(350); await (opts.el ? p.locator(opts.el).first() : p).screenshot({path:path.join(IMG, n + '.png')}); };
  const toList = p => p.evaluate(() => scrollTo(0, document.getElementById('residences').getBoundingClientRect().top + scrollY));
  const signIn = async p => {
    const g = p.getByRole('dialog', {name:'Unlock live availability'});
    await g.waitFor();
    if (await g.getByLabel('Email address').count()) {
      await g.getByLabel('Email address').fill('returning@example.com');
      await g.getByRole('button', {name:'Continue', exact:true}).click();
    }
    await p.getByLabel('Password').fill('preview');
    await p.getByRole('button', {name:'Sign in'}).click();
    await g.waitFor({state:'detached'});
  };

  // A · Arrival and registration
  let p = await open(1440, 900), shot = shotOf(p);
  await shot('a1-gate-email');
  await p.getByLabel('Email address').fill('new.buyer@example.com');
  await p.getByRole('button', {name:'Continue', exact:true}).click();
  await shot('a2-gate-register');
  await p.getByRole('button', {name:'Back', exact:true}).click();
  await p.getByLabel('Email address').fill('returning@example.com');
  await p.getByRole('button', {name:'Continue', exact:true}).click();
  await shot('a3-gate-returning');
  await p.getByRole('dialog', {name:'Unlock live availability'}).getByRole('button', {name:'Close'}).click();
  await shot('a4-hero-locked');
  await toList(p); await shot('a5-list-locked');

  // B · Browse: hero, grid, filters, sort, list, building, split
  await p.locator('.av-dock').getByRole('button', {name:'Unlock prices'}).click();
  await signIn(p);
  await p.evaluate(() => scrollTo(0, 0)); await shot('b1-hero');
  await toList(p); await shot('b2-grid');
  const card = p.locator('.av-card:not(.taken)').nth(1);
  await card.hover(); await card.locator('[data-a=heart]').hover();
  await shot('b3-card', {el:'.av-card:not(.taken) >> nth=1'});
  await p.locator('.av-card.taken').first().scrollIntoViewIfNeeded(); await shot('b4-card-taken', {el:'.av-card.taken'});
  await toList(p);
  await p.locator('.av-dock').getByRole('button', {name:/^Filters/}).click();
  await p.locator('[data-a=fBeds][data-v="2"]').click();
  await shot('b5-filters');
  await p.locator('[data-a=fsec][data-v=floor]').click();
  await p.getByRole('button', {name:'Levels: Any level'}).click();
  await p.getByRole('option', {name:/Level 40/}).click();
  await shot('b6-filters-level');
  await p.locator('[data-a=fReset]').first().click();
  await p.keyboard.press('Escape'); await p.keyboard.press('Escape');
  await toList(p);
  await p.getByRole('button', {name:/^Sort by/}).click(); await shot('b7-sort');
  await p.keyboard.press('Escape');
  await p.locator('.av-top').getByRole('button', {name:'List view'}).click(); await p.waitForTimeout(600); await shot('b8-list');
  await p.locator('.av-top').getByRole('button', {name:'Building view'}).click(); await p.waitForTimeout(600);
  await p.locator('.av-main [data-floor="38"]').hover({force:true}); await shot('b9-building');
  await p.locator('.av-top').getByRole('button', {name:'Grid view'}).click();
  await p.locator('.av-top').getByRole('button', {name:'Split view with the building'}).click(); await p.waitForTimeout(600);
  await p.locator('.av-facade [data-unit="AP.3803"]').hover({force:true}); await shot('b10-split');
  await p.locator('.av-top').getByRole('button', {name:'List view'}).click(); await p.waitForTimeout(600);
  await shot('b11-split-list');
  await p.locator('.av-top').getByRole('button', {name:'Split view with the building'}).click();
  await p.locator('.av-top').getByRole('button', {name:'Grid view'}).click();

  // C · Residence pop-up
  await toList(p);
  await p.locator('.av-card:not(.taken)').nth(1).locator('.media .img').click();
  await shot('c1-unit-renders');
  await p.getByRole('tab', {name:'Floor plan'}).click(); await shot('c2-unit-plan');
  await p.getByRole('tab', {name:'Where it sits'}).click(); await shot('c3-unit-where');
  await p.getByRole('tab', {name:'Renders'}).click();
  await p.locator('.av-unit').evaluate(n => { n.scrollTop = n.scrollHeight; }); await shot('c4-unit-details');
  await p.locator('[data-a=itab][data-v=pay]').click(); await shot('c5-unit-payment', {el:'.av-umain'});
  await p.locator('.av-uacts [data-a=heart]').click();
  await p.locator('.av-unit').getByRole('button', {name:'Close'}).click();

  // D · Shortlist, compare, enquire
  await p.locator('.av-card:not(.taken) [data-a=heart][aria-pressed=false]').first().click();
  await p.locator('.av-slbtn').click();
  await p.getByLabel(/^Note for/).first().fill('Best light in the afternoon');
  await shot('d1-shortlist');
  await p.getByRole('button', {name:'Compare 2 homes'}).click(); await shot('d2-compare');
  await p.getByRole('dialog', {name:'Compare residences'}).getByRole('button', {name:'Enquire'}).first().click();
  await shot('d3-enquire');
  const sheet = p.getByRole('dialog', {name:'Enquire'});
  await sheet.getByRole('button', {name:/^Add /}).first().click();
  await sheet.getByRole('button', {name:'Book an appointment'}).click();
  await sheet.getByRole('button', {name:/^10:00/}).click();
  await p.locator('[data-reqmsg]').fill('Can we see both on Thursday morning?');
  await p.locator('.av-sheet').evaluate(n => { n.scrollTop = n.scrollHeight; });
  await shot('d4-enquire-appointment');
  await sheet.getByRole('button', {name:'Send'}).click(); await shot('d5-sent');
  await p.getByRole('button', {name:'Back to residences'}).click();

  // E · Menu and chat
  await p.getByRole('button', {name:'Menu'}).click(); await shot('e1-menu');
  await p.keyboard.press('Escape');
  await p.getByRole('button', {name:/^Chat with/}).click(); await shot('e2-chat');
  await p.close();

  // F · Phone
  p = await open(390, 844); shot = shotOf(p);
  await shot('f1-phone-gate');
  await signIn(p);
  await p.evaluate(() => scrollTo(0, 0)); await shot('f2-phone-hero');
  await toList(p); await shot('f3-phone-grid');
  await p.locator('.av-card:not(.taken)').first().locator('.media .img').click(); await shot('f4-phone-unit');
  await p.close();

  await b.close();
  if (errs.length) { console.error(errs); process.exit(1); }
  console.log('Saved to', IMG);
})();
