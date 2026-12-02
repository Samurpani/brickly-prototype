# Live availability preview

Open [the standalone preview](index.html). Developer handoff: [docs/handoff/live-availability](../../docs/handoff/live-availability/index.html). It is separate from the v3 CRM and is built from Present Mode v3's Glass V2 components: it loads a copy of the Present stylesheet (`vendor/present-v3.css`, keep in sync with `../v3/present-v3.css`) and sample images in `assets/`, so the folder stands alone and reuses its chips, view group, filter sections, price histogram slider, feature tiles, toggles and panel motion. The development's brand comes in through `--b-*` variables in `availability.css`.

## Files
- `availability.js` / `availability.css`: the page (nav, hero, grid, list, building, split view, detail, shortlist, compare, enquire, menu).
- `glass-select.js` / `glass-select.css`: reusable glass single- or multi-select (`GlassSelect.render`, `handle`, `handleKey`). Needs a `.pv` ancestor for the Glass V2 tokens. Used for sort, level and orientation.

## What works
- Glass top nav: logo chip, view switch (Grid, List, Building) with a split-view icon, and Menu (profile, shortlist, enquire, follow, links, sign out) top right.
- Filters and Shortlist sit in a bottom dock that stays on screen. On a phone the view switch moves into the dock.
- Filters work like Present Mode: live results, `Show N matching`, and a toggle to show or hide sold and reserved homes.
- Sold and reserved homes stay in the grid as full cards, greyed out with a label on top.
- Split view and Building view map each home onto the tower facade (floors 31–42). Hovering a card highlights the home on the facade and the reverse; hovering a level shows its availability.
- Cards and the pop-up show interest as quiet text: how many shortlists a home is in (2+) and views this week (10+). The buyer's own actions are not counted.
- Cards have shorter images with a click-through image slider (arrows on hover, dots).
- Residence pop-up: media full width on top, sized to fit the window (renders, floor plan with zoom, where it sits, views), with details below: price, interest, Overview / Payment terms / Costs, actions and similar homes.
- Enquire: the residence you opened is attached as a card; other shortlisted homes can be added (up to 3). Contact details come from the account.

Registration asks for name, phone, buyer type and a password (min. 8 characters); the password is never read, stored or sent. To try the returning-buyer path, use `returning@example.com` and the preview password `preview`.

## Limits
Sample inventory, prices, facade mapping, advisor and payment figures. No lead, account, email, request, alert or CRM activity is created; Google sign-in is unavailable. There is no backend, real authentication, session persistence or live updates. All data, including prices, is in client-side code, so the visual gate is **not a security boundary**. Do not deploy it as a gated price list. The Map view is left out because this development is a single tower (Building view only, per decision D10).

Tests: `npx playwright test tests/live-availability.spec.cjs --reporter=line`
