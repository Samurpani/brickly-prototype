// Approvals detail: records as clickable chips, offer price, source link, no queue wording.
const AP=id=>`curPersona='manager';go('approvals');apSel='${id}';apRender();`;
module.exports={
  added:'26 Nov',
  id:'33', title:'Approvals: open the opportunity, unit and development from the request',
  source:'Sam, staging review 26 Nov (points 2–4)', devItems:'—',
  changes:[
    'Under the title (“Hold #CM9822 for Daniel Vella”) there are **chips** for the **opportunity**, the **unit** and the **development**. Each opens its page. The same chips replace the plain text in **Terms**.',
    'Every request now links to an opportunity. Seed requests for Luca Camilleri, Joseph Grech and Anna Spiteri have one; the reservation on #CM9706 is Tom Azzopardi’s, who holds it.',
    'Holds show **Hold for** (days and until date), **List price** and **Offer price**, with how far the offer is below list.',
    'The queue wording is gone: “1st of 2 requests on #CM9822 · first come, first served”, “Only request on this unit” and the “Only one on unit” / “1st of 2 on unit” chips. When a request can’t be approved yet, the existing yellow note still says why.',
    '**Filed 08:12 by Sam via App** is now a link. **via WhatsApp · conversation** opens the buyer’s WhatsApp thread on the opportunity; **via App** opens the opportunity it was filed from.',
    'In **Context**, each request in **Other demand** is clickable (opens that request) and shows its opportunity chip and offer.',
  ],
  notes:['Chips: `apChip`, `apOppChip`, `apUnitChip`, `apDevChip` in `approvals.js`. Source link: `apSourceHtml` / `apGoSource`. New seed opportunities OPP-1033 to OPP-1035 in the v3 HTML.'],
  tryIt:'Approvals › REQ-1041 or REQ-1042.',
  before:[
    {label:'Hold for Daniel Vella', run:AP('REQ-1041')},
    {label:'Hold for Luca Camilleri (from WhatsApp)', run:AP('REQ-1042')},
  ],
  after:[
    {label:'Chips for opportunity, unit and development; list and offer price', run:AP('REQ-1041')},
    {label:'Luca’s request: opportunity chip, offer below list, WhatsApp link', run:AP('REQ-1042')},
    {label:'“via WhatsApp · conversation” opens the thread it came from', run:AP('REQ-1042')+"apGoSource('REQ-1042');"},
  ],
};
