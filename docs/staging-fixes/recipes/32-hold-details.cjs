// Putting a unit on hold: a second step where the user types the days (max 14) and checks the offer price.
const OPP="curPersona='owner';openOpp('OPP-1004');";
module.exports={
  added:'26 Nov',
  id:'32', title:'Put on hold: type the days and check the offer price',
  source:'Sam, staging review 26 Nov (point 1)', devItems:'—',
  changes:[
    'Putting a unit on hold is now **two steps**. Step 1 picks the buyer (from Units) or the unit (from an opportunity). Step 2 is the hold itself. Nothing is sent until the user presses **Request hold** on step 2.',
    '**Put on hold** on one unit (Linked units, timeline, Request hold) goes straight to step 2 for that unit. **‹ Change unit** goes back.',
    '**How many days?** is required and starts empty. The user types a number from 1 to 14, or taps 3, 7 or 14 days. More than 14 shows an error and the button stays off. The help line shows the date it is held until.',
    '**Offer price** starts at the unit’s price, with € in the field. If the buyer offered a different price, the user changes it and sees how far it is from the list price, with **Use the list price** to undo.',
    'An optional **note to the manager** goes with the request.',
    'The dialog no longer scrolls the button out of view: the list scrolls inside the dialog and the buttons stay at the bottom.',
    'The request saves the days, the until date, the offer price and the list price at the time. Approvals and the opportunity show them.',
  ],
  notes:['`uhOpen`, `uhDetailsHtml`, `uhDetailsSync` and `uhSubmit` in `unit-hold.js`. `uhFile(o, unit, join, {days, offer, note})` stores `days`, `until`, `offer`, `ask` and `note` on the request. Without terms it falls back to 14 days at the list price.'],
  tryIt:'Opportunities › Daniel Vella › Linked units › Put on hold. Or Units › #CM9822 › Put on hold.',
  before:[
    {label:'Put on hold from the opportunity', run:OPP+"oppHoldRequest('#CM2702');"},
    {label:'Put on hold from Units', run:"curPersona='owner';go('properties');uhUnitHold('#CM9822');"},
  ],
  after:[
    {label:'Step 2: days empty and required, offer price is the unit price', run:OPP+"oppHoldRequest('#CM2702');"},
    {label:'Filled in: 7 days and a lower offer', run:OPP+"oppHoldRequest('#CM2702');uhSetDays(7,true);const o=document.getElementById('uh-offer');o.value='440000';uhSetOffer('440000');"},
    {label:'More than 14 days is not allowed', run:OPP+"oppHoldRequest('#CM2702');const d=document.getElementById('uh-days');d.value='20';uhSetDays('20');"},
    {label:'From Units: step 1 picks the buyer, buttons stay in view', run:"curPersona='owner';go('properties');uhUnitHold('#CM9822');uhPick('OPP-1001');"},
  ],
};
