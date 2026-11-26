// Holds: the hold details step, Approvals links, and approving a hold from the opportunity (staging fixes 32–34).
const {test,expect}=require('@playwright/test');
const CRM='/prototypes/v3/Bricly_OS_Prototype_v3.html';

async function open(page,persona='owner'){
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(CRM);
  await page.evaluate(p=>{curPersona=p;},persona);
  return errors;
}

test('Put on hold: the user types the days (1–14) and checks the offer price before requesting',async({page})=>{
  const errors=await open(page);
  await page.evaluate(()=>{openOpp('OPP-1004');oppHoldRequest('#CM2702');});
  const modal=page.locator('#uh-modal');
  // Put on hold on one unit goes straight to the hold details
  await expect(modal.locator('.uhx-step')).toHaveText('Step 2 of 2 · Hold details');
  await expect(modal.locator('#uh-title')).toHaveText('Put #CM2702 on hold for Daniel Vella');
  const submit=modal.locator('#uh-submit');
  await expect(modal.locator('#uh-days')).toHaveValue('');
  await expect(submit).toBeDisabled();
  await expect(modal.locator('#uh-offer')).toHaveValue('455,000');
  await expect(modal.locator('#uh-offer-help')).toContainText('Same as the list price (€455,000)');
  await modal.locator('#uh-days').fill('20');
  await expect(modal.locator('#uh-days-help')).toContainText('Enter a whole number from 1 to 14');
  await expect(submit).toBeDisabled();
  await modal.locator('#uh-days').fill('');
  await modal.getByRole('button',{name:'7 days'}).click();
  await expect(modal.locator('#uh-days')).toHaveValue('7');
  await expect(modal.locator('#uh-days-help')).toContainText('Held until');
  await modal.locator('#uh-offer').fill('440000');
  await expect(modal.locator('#uh-offer-help')).toContainText('€15,000 below the list price of €455,000');
  await modal.locator('#uh-note').fill('Buyer offered 440k after the viewing');
  await submit.click();
  await expect(modal).toHaveCount(0);
  const r=await page.evaluate(()=>APPROVALS.find(q=>q.opp==='OPP-1004'&&q.unit==='#CM2702'&&!q.decided));
  expect([r.type,r.days,r.offer,r.ask,r.note]).toEqual(['hold',7,440000,455000,'Buyer offered 440k after the viewing']);
  expect(r.until).toMatch(/^\d{1,2} \w{3}, 18:00$/);
  expect(errors).toEqual([]);
});

test('From Units: step 1 picks the buyer, step 2 the hold; Back keeps the choice',async({page})=>{
  const errors=await open(page);
  await page.evaluate(()=>{go('properties');uhUnitHold('#CM9822');});
  const modal=page.locator('#uh-modal');
  await expect(modal.locator('.uhx-step')).toHaveText('Step 1 of 2 · Choose the buyer');
  await expect(modal.locator('#uh-submit')).toHaveText('Next: hold details');
  await expect(modal.locator('#uh-submit')).toBeDisabled();
  await modal.locator('.uhx-row',{hasText:'Mike Gatt'}).click();
  await modal.locator('#uh-submit').click();
  await expect(modal.locator('#uh-title')).toHaveText('Put #CM9822 on hold for Mike Gatt');
  await expect(modal.locator('.uhx-sum')).toContainText('3rd, behind 2 requests');
  await expect(modal.locator('#uh-submit')).toHaveText('Join the line');
  await modal.getByRole('button',{name:'‹ Back'}).click();
  await expect(modal.locator('.uhx-row.on')).toContainText('Mike Gatt');
  expect(errors).toEqual([]);
});

test('Approvals: the opportunity, unit and development are chips that open them; no queue wording',async({page})=>{
  const errors=await open(page,'manager');
  await page.evaluate(()=>{go('approvals');apSel='REQ-1041';apRender();});
  const d=page.locator('.apq-d');
  await expect(d.locator('.apq-d-title')).toHaveText('Hold #CM9822 for Daniel Vella');
  await expect(d.locator('.apq-d-chips [data-ap-link]')).toHaveText(['Daniel Vella · OPP-1004','#CM9822','La Lex']);
  await expect(d).not.toContainText('first come, first served');
  await expect(d).not.toContainText('requests on #CM9822');
  await expect(page.locator('.apq-list')).not.toContainText('on unit');
  await expect(d.locator('.apq-kv')).toContainText('List price€365,000');
  await expect(d.locator('.apq-kv')).toContainText('Offer price€365,000 same as list');
  // Every unit request links to an opportunity
  expect(await page.evaluate(()=>APPROVALS.filter(r=>r.unit&&!r.opp).map(r=>r.id))).toEqual([]);
  await d.locator('.apq-d-chips [data-ap-link="dev"]').click();
  await expect(page.locator('#p-development')).toHaveClass(/on/);
  await page.evaluate(()=>{go('approvals');apSel='REQ-1041';apRender();});
  await page.locator('.apq-d-chips [data-ap-link="unit"]').click();
  await expect(page.locator('#p-unit')).toHaveClass(/on/);
  // Other demand on the unit opens that request
  await page.evaluate(()=>{go('approvals');apSel='REQ-1041';apRender();});
  await page.locator('[data-ap-other="REQ-1042"] .apq-ctx-v').click();
  await expect(page.locator('.apq-d-title')).toHaveText('Hold #CM9822 for Luca Camilleri');
  await expect(page.locator('.apq-kv')).toContainText('€350,000 €15,000 below list');
  expect(errors).toEqual([]);
});

test('Approvals: "via WhatsApp" opens the conversation the request came from',async({page})=>{
  const errors=await open(page,'manager');
  await page.evaluate(()=>{go('approvals');apSel='REQ-1042';apRender();});
  await page.locator('.apq-d-meta [data-ap-link="src"]').click();
  await expect(page.locator('#p-opp')).toHaveClass(/on/);
  expect(await page.evaluate(()=>[oppCur.id,oppTabB,oppConvF])).toEqual(['OPP-1033','conv','wa']);
  await expect(page.locator('#opp-root .fi').first()).toContainText('Leave it with me, Luca');
  await expect(page.locator('#opp-root')).toContainText('Can you hold it for us till Tuesday?');
  expect(errors).toEqual([]);
});

test('Opportunity: a manager approves the waiting hold from a floating bar, with list and offer price',async({page})=>{
  const errors=await open(page,'manager');
  await page.evaluate(()=>{go('approvals');apSel='REQ-1041';apRender();});
  await page.locator('.apq-d-chips [data-ap-link="opp"]').click();
  const bar=page.locator('.apq-oppbar');
  await expect(bar).toBeVisible();
  await expect(bar).toContainText('#CM9822 · La Lex');
  await expect(bar).toContainText('List €365,000');
  await expect(bar).toContainText('Offer €365,000');
  await expect(bar.getByRole('button',{name:'‹ Back to Approvals'})).toBeVisible();
  await bar.getByRole('button',{name:/View the line/}).click();
  await expect(page.locator('#unPeek')).toBeVisible();
  await page.evaluate(()=>closeUnPeek());
  await bar.getByRole('button',{name:'Approve hold for Daniel'}).click();
  expect(await page.evaluate(()=>[APPROVALS.find(r=>r.id==='REQ-1041').decided,UN('#CM9822').status])).toEqual(['approved','hold']);
  await expect(page.locator('.apq-oppbar')).toHaveCount(0);
  // Luca is next in line: his bar shows who holds it and can't approve yet
  await page.evaluate(()=>openOpp('OPP-1033'));
  await expect(bar).toContainText('Held for Daniel Vella');
  await expect(bar.getByRole('button',{name:'Approve hold for Luca'})).toBeDisabled();
  await expect(bar.getByRole('button',{name:'‹ Back to Approvals'})).toHaveCount(0);
  // Reps don't decide holds, so they don't get the bar
  await page.evaluate(()=>{curPersona='rep';openOpp('OPP-1035');});
  await expect(page.locator('.apq-oppbar')).toHaveCount(0);
  await page.evaluate(()=>{curPersona='manager';openOpp('OPP-1035');});
  await expect(page.locator('.apq-oppbar')).toContainText('Approve hold for Anna');
  expect(errors).toEqual([]);
});
