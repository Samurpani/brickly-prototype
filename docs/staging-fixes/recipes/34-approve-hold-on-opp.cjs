// Opportunity page: a floating bar to approve the waiting hold, with list and offer price and the line.
module.exports={
  added:'26 Nov',
  id:'34', title:'Opportunity: approve the hold for this buyer without leaving the page',
  source:'Sam, staging review 26 Nov (point 2)', devItems:'—',
  changes:[
    'When a manager opens an opportunity that has a hold waiting in Approvals, a **floating bar** stays at the bottom of the page.',
    'It shows the unit and development, the request, how many days and until when, the **list price** and the **offer price**.',
    '**Approve hold for Daniel** approves it right there, with the same rules and Undo as Approvals. The unit goes on hold and the bar goes away.',
    'If someone is ahead (the unit is held or another request is first), the button is off and the bar says who, for example “Held for Daniel Vella”.',
    '**View the line** opens the unit with everyone in line. The Linked units card on the right stays as it is.',
    'Coming from Approvals adds **‹ Back to Approvals**, which returns to the same request.',
    'Reps don’t see the bar: holds are decided by managers.',
  ],
  notes:['`apOppBarHtml(o)` and `apApproveFromOpp(id)` in `approvals.js`; `renderOpp()` appends the bar. `AP_FROM` remembers the request the manager came from; it clears when they open another page.'],
  tryIt:'Sign in as a manager. Approvals › REQ-1041 › click “Daniel Vella · OPP-1004”.',
  before:[
    {label:'Daniel Vella’s opportunity (manager)', run:"curPersona='manager';openOpp('OPP-1004');"},
    {label:'Luca Camilleri: no opportunity before', run:"curPersona='manager';go('approvals');apSel='REQ-1042';apRender();"},
  ],
  after:[
    {label:'From Approvals: floating bar with Approve hold for Daniel', run:"curPersona='manager';go('approvals');apSel='REQ-1041';apRender();apGoOpp('OPP-1004','REQ-1041');"},
    {label:'Luca is second: the bar says who holds it', run:"curPersona='manager';apApprove('REQ-1041');openOpp('OPP-1033');"},
  ],
};
