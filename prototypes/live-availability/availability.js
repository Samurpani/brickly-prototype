/* Live availability · buyer-facing price list for one development, built from
 * Present Mode v3 components (glass chips, filter panel, selection tray, unit page).
 * Sample data only: no backend, account, CRM write or message is created.
 */
(() => {
  'use strict';
  const GS = window.GlassSelect;
  const ASSET = 'assets/';
  const root = document.getElementById('app');
  const I = (n, c = '') => `<span class="pv-i ${c}" aria-hidden="true">${n}</span>`;
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const money = n => '$' + Math.round(n).toLocaleString('en-US');
  const kMoney = n => n >= 1e6 ? '$' + (n / 1e6).toFixed(2).replace(/0$/, '') + 'M' : '$' + Math.round(n / 1e3) + 'k';

  // ---------- Sample inventory: floors 31–42 of the tower, four residences per floor ----------
  const FEATURES = {sea:['Bay view','waves'], terrace:['Terrace','deck'], corner:['Corner','select_all'], storage:['Storage','deployed_code'], parking:['2 parking','local_parking'], high:['High floor','vertical_align_top']};
  const ORIENT = {N:'North', NE:'North-east', E:'East', W:'West'};
  const SLOTS = [
    {n:'01', beds:1, baths:1, area:88, outdoor:24, view:'Cityscape', orient:'W', feats:[], img:'miami/r-dining.jpg'},
    {n:'02', beds:3, baths:3, area:182, outdoor:61, view:'Bay & Design District', orient:'N', feats:['sea','terrace','storage','parking'], img:'miami/r-living.jpg'},
    {n:'03', beds:2, baths:2, area:141, outdoor:44, view:'Bay views', orient:'NE', feats:['sea','terrace','parking'], img:'miami/r-kitchen.jpg'},
    {n:'04', beds:2, baths:2, area:150, outdoor:50, view:'Downtown', orient:'E', feats:['terrace','corner','parking'], img:'miami/r-terrace.jpg'},
  ];
  const RENDERS = ['miami/hero-living.jpg','miami/r-living.jpg','miami/r-kitchen.jpg','miami/r-kitchen2.jpg','miami/r-dining.jpg','miami/r-bath.jpg','miami/r-terrace.jpg','miami/r-detail.jpg'];
  const FLOORS = Array.from({length:12}, (_, i) => 42 - i);
  const homes = [];
  FLOORS.forEach(floor => SLOTS.forEach((s, slot) => {
    const r = (floor * 7 + slot * 13) % 10, pent = floor >= 41;
    const area = s.area + (pent ? 20 : 0), outdoor = s.outdoor + (pent ? 30 : 0);
    homes.push({
      id:`AP.${floor}${s.n}`, floor, slot, type:pent ? 'Penthouse' : 'Apartment', beds:s.beds, baths:s.baths, area, outdoor,
      view:s.view, orient:s.orient, feats:[...s.feats, ...(floor >= 39 ? ['high'] : [])], img:s.img,
      status:r < 5 ? 'available' : r < 7 ? 'reserved' : 'sold',
      price:Math.round((area + outdoor * .4) * (5600 + (floor - 30) * 140) / 1000) * 1000,
      saves:(floor * 3 + slot * 5) % 14, views:3 + (floor * 11 + slot * 17) % 42, takenDays:1 + (floor * 5 + slot * 3) % 13,
    });
  }));
  const DEV_NAME = 'One Residences';
  const REP = {name:'Sofia Marin', initials:'SM', role:'Sales advisor · One Residences', reply:'Replies in about 2 hours'};
  const REASONS = [['Book an appointment','event'],['Book a video viewing','videocam'],['Ask about a home','question_answer'],['Request information','description'],['General question','help']];
  const TIMES = [['Thu 4 Dec','10:00'],['Thu 4 Dec','15:30'],['Fri 5 Dec','11:00'],['Sat 6 Dec','10:30'],['Mon 8 Dec','14:00'],['Tue 9 Dec','17:00']];

  // ---------- State ----------
  const freshFilters = () => ({beds:[], types:[], floors:[], orient:[], feats:[], min:null, max:null, showTaken:true});
  const S = {
    unlocked:false, gateSeen:false, gateStep:'email', email:'', buyer:null, follow:true,
    view:'grid', split:false, sort:'recommended', f:freshFilters(), fopen:{beds:true, price:true},
    panel:null, modal:null, sel:[], notes:{}, cmp:[],
    detail:null, media:'renders', rimg:0, zoom:1, itab:'overview',
    req:null, toast:null, reveal:false, bump:false, cimg:{},
  };
  const last = {panel:null, modal:null, opener:null};

  const byId = id => homes.find(h => h.id === id);
  const avail = u => u.status === 'available';
  const isSel = id => S.sel.includes(id);
  const statusLabel = u => ({available:'Available', reserved:'Reserved', sold:'Sold'})[u.status];
  const nameOf = u => S.unlocked ? u.id : 'Residence';
  const lock = (t = '$0,000,000') => `<span class="av-lock" aria-label="Shown after you register">${t}</span>`;
  const priceOf = u => !avail(u) ? statusLabel(u) : S.unlocked ? money(u.price) : lock();
  const ppm = u => money(u.price / u.area) + ' / m²';
  const bedsTxt = u => `${u.beds} bed${u.beds > 1 ? 's' : ''}`;
  const img = u => ASSET + u.img;
  const unitShots = u => [u.img, ...RENDERS.filter(r => r !== u.img)];
  const shotsOf = u => [u.img, ...RENDERS.filter(r => r !== u.img).slice(u.slot, u.slot + 3)];
  const typeTxt = u => `${u.beds}-bedroom ${u.type.toLowerCase()}`;

  // ---------- Filtering, sorting and signals ----------
  function matches(u, f = S.f, taken = f.showTaken) {
    if (!taken && !avail(u)) return false;
    if (f.beds.length && !f.beds.includes(u.beds)) return false;
    if (f.types.length && !f.types.includes(u.type)) return false;
    if (f.floors.length && !f.floors.includes(u.floor)) return false;
    if (f.orient.length && !f.orient.includes(u.orient)) return false;
    if (!f.feats.every(k => u.feats.includes(k))) return false;
    if (S.unlocked && (f.min != null || f.max != null)) {
      if (!avail(u)) return false;
      if (f.min != null && u.price < f.min) return false;
      if (f.max != null && u.price > f.max) return false;
    }
    return true;
  }
  const byAvail = (a, b) => avail(b) - avail(a);
  const SORTS = {
    recommended:(a, b) => byAvail(a, b) || b.floor - a.floor || a.slot - b.slot,
    'price-asc':(a, b) => byAvail(a, b) || a.price - b.price,
    'price-desc':(a, b) => byAvail(a, b) || b.price - a.price,
    size:(a, b) => byAvail(a, b) || b.area - a.area,
    floor:(a, b) => byAvail(a, b) || b.floor - a.floor || a.slot - b.slot,
    popular:(a, b) => byAvail(a, b) || b.saves - a.saves,
  };
  const shown = (f = S.f) => homes.filter(u => matches(u, f)).sort(SORTS[S.sort] || SORTS.recommended);
  const activeCount = (f = S.f) => [f.beds.length, f.types.length, f.floors.length, f.orient.length, f.min != null || f.max != null, !f.showTaken].filter(Boolean).length + f.feats.length;
  const availCount = homes.filter(avail).length;
  const takenCount = homes.length - availCount;
  const fromPrice = Math.min(...homes.filter(avail).map(u => u.price));
  const recent = homes.filter(u => !avail(u)).sort((a, b) => a.takenDays - b.takenDays)[0];
  const lastOfType = u => { const n = homes.filter(x => avail(x) && x.beds === u.beds && x.type === u.type).length; return avail(u) && n <= 3 ? n : 0; };
  const daysTxt = d => d === 1 ? 'yesterday' : `${d} days ago`;

  // Thresholds from the brief: saved by others shows at 2+, viewed this week at 10+.
  function interest(u, mode = 'chips') {
    const out = [];
    if (u.saves >= 2) out.push(`<span title="Saved by ${u.saves} other buyers">${I('favorite', 'fill')}In ${u.saves} shortlists</span>`);
    if (u.views >= 10) out.push(`<span title="Views by other buyers this week">${I('visibility')}${u.views} views this week</span>`);
    return mode === 'chips' ? `<div class="av-sig">${out.join('')}</div>` : out.join('');
  }
  function why(u) {
    if (!avail(u)) return [];
    const peers = homes.filter(x => avail(x) && x.beds === u.beds), out = [];
    if (peers.every(x => x.floor <= u.floor)) out.push(['vertical_align_top', `Highest available ${u.beds}-bedroom home in the tower`]);
    if (peers.every(x => x.price / x.area >= u.price / u.area)) out.push(['savings', `Lowest price per m² of the ${u.beds}-bedroom homes`]);
    if (u.feats.includes('corner')) out.push(['select_all', 'Corner home with dual aspect']);
    if (lastOfType(u)) out.push(['hourglass_bottom', lastOfType(u) === 1 ? `The last ${typeTxt(u)} available` : `One of the last ${lastOfType(u)} ${typeTxt(u)}s`]);
    return out.slice(0, 3);
  }

  // ---------- Facade: unit outlines mapped onto the tower render (890 × 1600) ----------
  const FY = f => 130 + (42 - f) * 24.9, FH = 21.5;
  const SX = [[113, 220], [250, 402], [402, 554], [557, 621]];
  function shape(u) {
    const y = FY(u.floor), [a, b] = SX[u.slot];
    if (u.slot === 3) return `M${a} ${y}L${b} ${y - 4}L${b} ${y + FH - 4}L${a} ${y + FH}Z`;
    return `M${a} ${y}H${b}V${y + FH}H${a}Z`;
  }
  function facade({focus = null, fit = 'meet', hint = true} = {}) {
    const ids = new Set(homes.filter(u => matches(u, S.f, true)).map(u => u.id));
    const floors = FLOORS.map(f => `<g class="fl" data-floor="${f}"><rect x="627" y="${FY(f) + 2}" width="24" height="17" rx="3"/><text x="639" y="${FY(f) + 14}" text-anchor="middle">${f}</text></g>`).join('');
    const units = homes.map(u => `<path class="u ${u.status} ${ids.has(u.id) ? '' : 'out'} ${focus === u.id ? 'focus' : ''}" d="${shape(u)}" data-unit="${u.id}" tabindex="0" role="button"
      aria-label="${esc(S.unlocked ? u.id : typeTxt(u))}, ${statusLabel(u)}${S.unlocked ? ', level ' + u.floor : ''}"/>`).join('');
    return `<div class="av-facade" data-facade>
      <svg viewBox="95 40 560 640" preserveAspectRatio="xMidYMid ${fit}" role="group" aria-label="Tower facade with each residence outlined">
        <image href="${ASSET}miami/tower.jpg" x="0" y="0" width="890" height="1600"/>${units}${floors}</svg>
      <div class="av-ftip" hidden></div>
      ${hint ? `<span class="av-fhint">${I('touch_app')}Illustrative facade mapping · hover a home</span>` : ''}
      <div class="av-legend"><span><i style="background:rgba(235,214,220,.6)"></i>Available</span><span><i style="background:rgba(35,37,35,.7);border-style:dashed"></i>Reserved</span><span><i style="background:rgba(250,249,245,.85)"></i>Sold</span></div></div>`;
  }
  function tipHtml(u) {
    return `<b>${esc(nameOf(u))}</b><small>${statusLabel(u)} · ${esc(u.type)}${S.unlocked ? ' · Level ' + u.floor : ''}</small>
      <div class="specs"><span>${I('bed')}${u.beds}</span><span>${I('bathtub')}${u.baths}</span><span>${I('square_foot')}${u.area} m²</span><span>${I('explore')}${u.orient}</span></div>
      <small>${esc(u.view)}</small><div class="p">${priceOf(u)}</div>${u.saves >= 2 ? `<div class="sig">${I('favorite', 'fill')}In ${u.saves} shortlists</div>` : ''}`;
  }
  function floorTip(f) {
    const us = homes.filter(u => u.floor === f), av = us.filter(avail);
    return `<b>Level ${f}</b><small>${av.length} of ${us.length} available${av.length && S.unlocked ? ' · from ' + money(Math.min(...av.map(u => u.price))) : ''}</small>`;
  }
  function placeTip(target, html) {
    const box = target.closest('[data-facade]'); if (!box) return;
    const tip = box.querySelector('.av-ftip'), r = target.getBoundingClientRect(), b = box.getBoundingClientRect();
    tip.innerHTML = html; tip.hidden = false;
    let x = r.right - b.left + 12, y = r.top - b.top + r.height / 2 - tip.offsetHeight / 2;
    if (x + tip.offsetWidth > b.width - 8) x = r.left - b.left - tip.offsetWidth - 12;
    tip.style.left = Math.max(8, x) + 'px';
    tip.style.top = Math.max(8, Math.min(b.height - tip.offsetHeight - 8, y)) + 'px';
  }
  function clearHL() {
    root.querySelectorAll('.hl').forEach(n => n.classList.remove('hl'));
    root.querySelectorAll('.floorhl').forEach(n => n.classList.remove('floorhl'));
    root.querySelectorAll('.av-ftip').forEach(t => { t.hidden = true; });
  }
  function highlight(id, from) {
    clearHL();
    root.querySelectorAll(`[data-home="${id}"],[data-unit="${id}"]`).forEach(n => n.classList.add('hl'));
    const path = root.querySelector(`.av-main [data-unit="${id}"]`);
    if (path) placeTip(path, tipHtml(byId(id)));
    if (from === 'facade' && S.split) root.querySelector(`.av-left [data-home="${id}"]`)?.scrollIntoView({block:'nearest', behavior:'smooth'});
  }

  // ---------- Building blocks ----------
  const heart = (u, cls = 'av-heart') => !avail(u) ? '' :
    `<button class="${cls} ${isSel(u.id) ? 'on' : ''}" data-a="heart" data-v="${u.id}" aria-pressed="${isSel(u.id)}"
      aria-label="${isSel(u.id) ? 'Remove' : 'Save'} ${esc(nameOf(u))} ${isSel(u.id) ? 'from' : 'to'} shortlist" data-tip="${isSel(u.id) ? 'Remove from shortlist' : 'Add to shortlist'}">${I('favorite', isSel(u.id) ? 'fill' : '')}</button>`;
  const specs = u => `<div class="av-specs"><span title="Bedrooms">${I('bed')}${u.beds}</span><span title="Bathrooms">${I('bathtub')}${u.baths}</span>
    <span title="Internal area">${I('square_foot')}${u.area} m²</span><span title="Outdoor area">${I('deck')}${u.outdoor} m²</span><span title="Orientation">${I('explore')}${u.orient}</span></div>`;

  function card(u, i) {
    const taken = !avail(u), n = lastOfType(u), shots = shotsOf(u), k = (S.cimg[u.id] || 0) % shots.length;
    return `<article class="av-card ${taken ? 'taken' : ''}" data-home="${u.id}" style="--i:${Math.min(i, 12)}">
      <div class="media"><button class="img" data-a="open" data-v="${u.id}" aria-label="Open ${esc(nameOf(u))}, ${typeTxt(u)}, ${statusLabel(u)}"><img src="${ASSET + shots[k]}" alt="" loading="lazy"></button>
        ${taken ? '' : `<button class="av-cnav prev" data-a="cimg" data-v="${u.id}:-1" aria-label="Previous image of ${esc(nameOf(u))}">${I('chevron_left')}</button><button class="av-cnav next" data-a="cimg" data-v="${u.id}:1" aria-label="Next image of ${esc(nameOf(u))}">${I('chevron_right')}</button>
        <span class="av-dots" aria-hidden="true">${shots.map((_, d) => `<i class="${d === k ? 'on' : ''}"></i>`).join('')}</span>`}
        ${taken ? `<span class="av-stamp ${u.status}">${I(u.status === 'sold' ? 'sell' : 'lock_clock')}${statusLabel(u)}</span>` : ''}
        ${n ? `<span class="av-badge">${I('hourglass_bottom')}${n === 1 ? 'Last' : 'Last ' + n} of this type</span>` : ''}
        <span class="av-ai">Artist's impression</span><div class="acts">${heart(u)}</div></div>
      <div class="body"><div class="row1"><h3>${esc(nameOf(u))}</h3><div class="price">${priceOf(u)}${S.unlocked && !taken ? `<small>${ppm(u)}</small>` : ''}</div></div>
        <div class="meta">${esc(u.type)}${S.unlocked ? ` · Level ${u.floor}` : ''} · ${esc(u.view)}</div>${specs(u)}${interest(u)}</div></article>`;
  }
  function emptyState() {
    return `<div class="av-empty">${I('filter_alt_off')}<h3>Filters are hiding every home</h3><p>${homes.length} homes match nothing with these filters on.</p>
      <div class="row"><button class="pv-cta sm" data-a="fReset">Clear filters</button><button class="pv-ghost" style="background:var(--b-line);color:var(--b-ink)" data-a="panel" data-v="filters">Adjust filters</button></div></div>`;
  }
  const cards = list => list.length ? `<div class="av-cards">${list.map(card).join('')}</div>` : emptyState();
  function table(list) {
    if (!list.length) return emptyState();
    return `<div class="av-table-wrap"><table class="av-table" aria-label="Residences"><thead><tr><th><span class="pv-sr">Shortlist</span></th><th>Residence</th><th>Status</th><th class="hide-sm">Type</th><th>Level</th><th>Beds</th><th class="hide-sm">Baths</th><th>Size</th><th class="hide-sm">Outlook</th><th class="hide-sm">Interest</th><th class="hide-sm">Price / m²</th><th class="pin">Price</th></tr></thead>
      <tbody>${list.map(u => `<tr class="${avail(u) ? '' : 'taken'}" data-home="${u.id}"><td class="hcell">${heart(u)}</td><td><button class="rowbtn" data-a="open" data-v="${u.id}" aria-label="Open ${esc(nameOf(u))}"><img src="${img(u)}" alt=""><span class="id">${esc(nameOf(u))}</span></button></td>
        <td><span class="av-pill ${u.status}">${statusLabel(u)}</span></td><td class="hide-sm">${esc(u.type)}</td><td class="num">${S.unlocked ? u.floor : '—'}</td><td class="num">${u.beds}</td><td class="num hide-sm">${u.baths}</td><td class="num">${u.area} m²</td>
        <td class="hide-sm">${esc(u.view)}</td><td class="hide-sm">${u.saves >= 2 ? `<span class="sig">${I('favorite', 'fill')}${u.saves}</span>` : ''}</td><td class="num hide-sm">${S.unlocked && avail(u) ? ppm(u) : '—'}</td><td class="num pin">${priceOf(u)}</td></tr>`).join('')}</tbody></table></div>`;
  }
  function floorList() {
    return `<div class="av-floors" aria-label="Floors">${FLOORS.map(f => {
      const us = homes.filter(u => u.floor === f), av = us.filter(avail);
      return `<button class="av-floor" data-a="floorPick" data-v="${f}" data-floorrow="${f}"><b>${f}</b><span class="t">${av.length} of ${us.length} available<small>${av.length ? (S.unlocked ? 'From ' + money(Math.min(...av.map(u => u.price))) : 'Unlock to see prices') : 'Fully taken'}</small></span>
        <span class="dots">${us.map(u => `<i class="${u.status}"></i>`).join('')}</span></button>`; }).join('')}</div>`;
  }

  // ---------- Page ----------
  const VIEWS = [['grid','grid_view','Grid'],['list','view_list','List'],['building','apartment','Building']];
  const viewGroup = () => `<div class="pv-group av-views" role="group" aria-label="Views">${VIEWS.map(([k, icon, label]) =>
    `<button class="pv-ib wide av-vbtn" data-a="view" data-v="${k}" aria-pressed="${S.view === k}" aria-label="${label} view">${I(icon)}<span>${label}</span></button>`).join('')}
    <span class="av-sep" aria-hidden="true"></span><button class="pv-ib wide av-vbtn" data-a="split" aria-pressed="${S.split}" aria-label="Split view with the building" ${S.view === 'building' ? 'disabled' : ''}>${I('vertical_split')}<span>Split view</span></button></div>`;
  function nav() {
    return `<header class="av-top"><div class="l"><button class="pv-chip av-logo" data-a="top" aria-label="One Residences, back to top"><b>One</b><small>Residences</small></button></div>
      ${viewGroup()}
      <div class="r"><button class="pv-chip av-menu-btn" data-a="panel" data-v="menu" aria-expanded="${S.panel === 'menu'}" aria-label="Menu">${S.unlocked ? `<span class="av-avatar">${esc(S.buyer.name[0])}</span>` : ''}${I(S.panel === 'menu' ? 'close' : 'menu')}</button></div></header>`;
  }
  function hero() {
    return `<section class="av-hero"><img src="${ASSET}hero/one.jpg" alt="One Residences tower at dusk"><div class="shade"></div>
      <div class="in"><p class="av-kicker">Miami Design District · Live availability</p><h1>One Residences</h1><p class="lede">Live prices and availability for every residence. Save the homes you like, compare them and talk to your advisor.</p>
        <div class="av-stats"><div class="av-stat"><small>From</small><b>${S.unlocked ? money(fromPrice) : 'Unlock to view'}</b></div><div class="av-stat"><small>Available</small><b>${availCount} of ${homes.length} homes</b></div><div class="av-stat"><small>Completion</small><b>Q4 2027</b></div></div></div>
      <button class="av-cue" data-a="toList" aria-label="Go to live availability">${I('keyboard_arrow_down')}<span>View availability</span></button><span class="av-demo">${I('science')}Interactive preview · sample data</span></section>`;
  }
  function chips() {
    const f = S.f, out = [];
    const chip = (label, key) => out.push(`<button class="av-fchip" data-a="fClear" data-v="${key}" aria-label="Remove filter ${esc(label)}">${esc(label)}${I('close')}</button>`);
    if (f.beds.length) chip(f.beds.join(', ') + ' bed', 'beds');
    if (f.types.length) chip(f.types.join(', '), 'types');
    if (f.floors.length) chip('Level ' + f.floors.sort((a, b) => b - a).join(', '), 'floors');
    if (f.orient.length) chip(f.orient.map(o => ORIENT[o]).join(', '), 'orient');
    f.feats.forEach(k => chip(FEATURES[k][0], 'feat:' + k));
    if (f.min != null || f.max != null) chip(`${kMoney(f.min ?? 0)} – ${f.max != null ? kMoney(f.max) : 'any'}`, 'price');
    if (!f.showTaken) chip('Available only', 'taken');
    return out.length ? `<div class="av-chiprow">${out.join('')}<button class="av-fchip clear" data-a="fReset">Clear all</button></div>` : '';
  }
  function main() {
    const list = shown(), nAvail = list.filter(avail).length;
    const sortOpts = [['recommended','Recommended'],['popular','Most shortlisted'],['size','Largest first'],['floor','Highest floor'],
      ...(S.unlocked ? [['price-asc','Price: low to high'],['price-desc','Price: high to low']] : [])].map(([value, label]) => ({value, label}));
    const body = S.view === 'building'
      ? `<div class="av-building">${facade()}${floorList()}</div>`
      : S.split ? `<div class="av-split"><div class="av-left">${S.view === 'list' ? table(list) : cards(list)}</div><aside class="av-right" aria-label="Building">${facade({fit:'slice'})}</aside></div>`
      : S.view === 'list' ? table(list) : cards(list);
    return `<main class="av-main ${S.reveal ? 'av-reveal' : ''}" id="residences"><div class="av-head"><div><p class="av-kicker">Live availability</p><h2>Choose your residence</h2>
        <p class="av-sub"><b>${nAvail} available</b>${S.f.showTaken ? ` · ${list.length - nAvail} sold or reserved shown` : ''} · ${takenCount} of ${homes.length} homes already taken${recent ? ` · <span class="live">${esc(S.unlocked ? recent.id : 'A home')} ${recent.status} ${daysTxt(recent.takenDays)}</span>` : ''}</p></div>
        <div class="av-tools">${S.view === 'building' ? '' : GS.render({id:'sort', label:'Sort by', icon:'swap_vert', light:true, options:sortOpts, value:S.sort})}</div></div>
      ${chips()}${body}</main>`;
  }
  function infoSecs() {
    const sec = (id, title, text) => `<details id="${id}"><summary>${title}${I('expand_more')}</summary><p>${text}</p></details>`;
    return `<section class="av-info-secs" aria-label="About the development"><div><p class="av-kicker">More to discover</p><h2>Life at One</h2></div><div>
      ${sec('info-about', 'About the development', 'A 42-storey tower where Midtown meets the Miami Design District. Spa, yoga studio, pool deck and residents’ dining, with bay and downtown views. Sample content for this preview.')}
      ${sec('info-spec', 'Specification and finishes', 'Floor-to-ceiling glazing, wide-plank oak floors, Italian kitchens with integrated appliances and stone bathrooms. Final specification is confirmed in the contract.')}
      ${sec('info-location', 'Location', 'Design District 2 min walk · Midtown 5 min walk · Wynwood 8 min drive · Miami International Airport 15 min drive.')}
      ${sec('info-payment', 'Payment plan', '10% on reservation, 10% on contract, 20% at structure complete, 60% on completion. Illustrative schedule; each residence shows its own amounts.')}
      ${sec('info-faq', 'Frequently asked questions', 'How do I reserve? Send an enquiry and your advisor will confirm the next step. Can I visit? Book an appointment or a video viewing from any residence.')}
    </div></section><footer class="av-foot"><span>One Residences · Interactive preview with sample data</span><span>Powered by Bricly · Not a live sales page</span></footer>`;
  }
  function dock() {
    const n = activeCount(), k = S.sel.length;
    return `<div class="av-dock ${S.unlocked ? '' : 'locked'}">${viewGroup()}
      ${S.unlocked ? '' : `<button class="pv-cta" data-a="gate">${I('lock_open')}Unlock prices</button>`}
      <button class="pv-afbtn ${S.panel === 'filters' ? 'open' : ''}" data-a="panel" data-v="filters" aria-expanded="${S.panel === 'filters'}" aria-label="Filters${n ? ', ' + n + ' active' : ''}"><span class="lbl">Filters${n ? ' · ' + n : ''}</span><i>${I(S.panel === 'filters' ? 'close' : 'tune')}</i></button>
      <button class="pv-chip av-slbtn ${S.bump ? 'bump' : ''}" data-a="panel" data-v="shortlist" aria-expanded="${S.panel === 'shortlist'}" aria-label="Shortlist, ${k} saved">${I('favorite', k ? 'fill' : '')}<span class="lbl">Shortlist</span><span class="av-count">${k}</span></button></div>`;
  }

  // Floating chat: on the live page this opens WhatsApp with the assigned advisor.
  const chatFab = () => `<button class="av-chatfab" data-a="chat" aria-label="Chat with ${REP.name}" title="Chat with ${REP.name}">${I('chat', 'fill')}</button>`;

  // ---------- Panels (Present Mode glass) ----------
  const still = key => last.panel === key ? 'still' : '';
  const fsec = (key, label, value, body) => `<div class="pv-fsec ${still('filters') && S.fopen[key] === 'new' ? 'grow' : ''}"><button data-a="fsec" data-v="${key}" aria-expanded="${!!S.fopen[key]}">${esc(label)}<span>${esc(value)}${I(S.fopen[key] ? 'expand_less' : 'expand_more')}</span></button>${S.fopen[key] ? `<div class="body">${body}</div>` : ''}</div>`;
  const PRICE_LO = Math.floor(Math.min(...homes.map(u => u.price)) / 50000) * 50000;
  const PRICE_HI = Math.ceil(Math.max(...homes.map(u => u.price)) / 50000) * 50000;
  const PRICE_STEP = 25000;
  function priceBlock() {
    const f = S.f, lo = PRICE_LO, hi = PRICE_HI, a = f.min ?? lo, b = f.max ?? hi, bins = 24, w = (hi - lo) / bins, counts = Array(bins).fill(0);
    homes.filter(avail).forEach(u => { counts[Math.min(bins - 1, Math.floor((u.price - lo) / w))]++; });
    const top = Math.max(1, ...counts), pct = v => (v - lo) / (hi - lo) * 100;
    const thumb = (t, v, label) => `<span class="thumb" role="slider" tabindex="0" data-t="${t}" aria-label="${label}" aria-valuemin="${lo}" aria-valuemax="${hi}" aria-valuenow="${v}" aria-valuetext="${money(v)}" style="left:${pct(v)}%"></span>`;
    return `<div class="pv-range av-range" data-lo="${lo}" data-hi="${hi}" data-step="${PRICE_STEP}"><div class="pv-range-label" data-lbl="range">${money(a)} — ${money(b)}</div>
      <div class="pv-histo" aria-hidden="true">${counts.map((c, i) => { const mid = lo + w * (i + .5); return `<i data-mid="${mid}" class="${mid >= a && mid <= b ? 'in' : ''}" style="height:${c ? 10 + c / top * 90 : 4}%;--i:${i}"></i>`; }).join('')}</div>
      <div class="pv-slider"><div class="track"></div><div class="fillr" style="left:${pct(a)}%;right:${100 - pct(b)}%"></div>${thumb('min', a, 'Minimum price')}${thumb('max', b, 'Maximum price')}</div>
      <div class="pv-minmax"><span data-lbl="min">${kMoney(a)} min</span><span data-lbl="max">${kMoney(b)} max</span></div></div>`;
  }
  const showLabel = f => { const n = shown(f).length; return `Show ${n} matching residence${n === 1 ? '' : 's'}`; };
  function filtersPanel() {
    const f = S.f, types = [...new Set(homes.map(u => u.type))];
    const floorOpts = FLOORS.map(fl => { const us = homes.filter(u => u.floor === fl); return {value:fl, label:'Level ' + fl, hint:`${us.filter(avail).length} of ${us.length} available`}; });
    const orientOpts = Object.entries(ORIENT).map(([value, label]) => ({value, label, icon:'explore'}));
    return `<div class="pv-panel av-pop av-fpanel ${still('filters')}" data-pk="filters" data-panel role="dialog" aria-label="Residence filters">
      <div class="pv-panel-h">Filters<button class="pv-esc" data-a="fReset" aria-label="Reset filters">${I('restart_alt')}</button></div>
      ${fsec('beds', 'Bedrooms', f.beds.length ? f.beds.join(', ') + ' bed' : 'Any', `<div class="pv-opts">${[['', 'Any'], [1, '1'], [2, '2'], [3, '3']].map(([v, l]) =>
        `<button class="pv-opt" style="flex:1" data-a="fBeds" data-v="${v}" aria-pressed="${v === '' ? !f.beds.length : f.beds.includes(v)}">${l}</button>`).join('')}</div>`)}
      ${fsec('type', 'Property type', !f.types.length ? 'Any' : f.types.join(', '), `<div class="pv-opts">${['', ...types].map(t =>
        `<button class="pv-opt" data-a="fType" data-v="${t}" aria-pressed="${t === '' ? !f.types.length : f.types.includes(t)}">${t === '' ? 'Any' : I(f.types.includes(t) ? 'check' : 'add') + t}</button>`).join('')}</div>`)}
      ${fsec('price', 'Price range', f.min != null || f.max != null ? `${kMoney(f.min ?? PRICE_LO)}–${kMoney(f.max ?? PRICE_HI)}` : 'Any',
        S.unlocked ? priceBlock() : `<div class="av-lockbox">${I('lock')}Prices show after you register.<button class="pv-ghost" data-a="gate">${I('lock_open')}Unlock prices</button></div>`)}
      ${fsec('floor', 'Level', f.floors.length ? f.floors.length + ' selected' : 'Any', GS.render({id:'f-floor', label:'Levels', inline:true, multi:true, placeholder:'Any level', options:floorOpts, value:f.floors}))}
      ${fsec('feat', 'Outlook & features', f.feats.length ? f.feats.length + ' selected' : 'Any', `<div class="pv-tiles av-tiles">${Object.entries(FEATURES).map(([k, [label, icon]]) =>
        `<button class="pv-tile" data-a="fFeat" data-v="${k}" aria-pressed="${f.feats.includes(k)}">${I(icon)}${label}</button>`).join('')}</div>`)}
      ${fsec('orient', 'Orientation', f.orient.length ? f.orient.join(', ') : 'Any', GS.render({id:'f-orient', label:'Orientation', inline:true, multi:true, placeholder:'Any direction', options:orientOpts, value:f.orient}))}
      <button class="av-fsec-toggle" data-a="fTaken" aria-pressed="${f.showTaken}">Show sold &amp; reserved<span class="pv-toggle ${f.showTaken ? 'on' : ''}"></span></button>
      <button class="pv-show" data-a="panel" data-v="filters">${showLabel(f)} ${I('arrow_forward')}</button></div>`;
  }
  function shortlistPanel() {
    const list = S.sel.map(byId), nc = S.cmp.length, canCmp = list.length >= 2;
    return `<div class="pv-panel av-pop av-slpanel ${still('shortlist')}" data-pk="shortlist" data-panel role="dialog" aria-label="Shortlist">
      <div class="pv-panel-h" style="flex-direction:column;align-items:flex-start;gap:0">Your shortlist<small>${list.length} home${list.length === 1 ? '' : 's'}${canCmp ? ' · tick 2 or 3 to compare' : ''}</small></div>
      ${list.length ? list.map(u => `<div class="av-slrow ${avail(u) ? '' : 'gone'}"><div class="top">
          <button style="display:flex;gap:12px;flex:1;min-width:0;align-items:center;text-align:left" data-a="open" data-v="${u.id}"><img src="${img(u)}" alt=""><span class="t"><b>${u.id}</b><small>${typeTxt(u)} · Level ${u.floor}</small><small>${u.area} m² · ${esc(u.view)}</small></span><span class="p">${priceOf(u)}</span></button>
          ${canCmp ? `<button class="pv-check ${S.cmp.includes(u.id) ? 'on' : ''}" data-a="cmp" data-v="${u.id}" aria-pressed="${S.cmp.includes(u.id)}" aria-label="Compare ${u.id}" ${!S.cmp.includes(u.id) && nc >= 3 ? 'disabled' : ''}>${S.cmp.includes(u.id) ? I('check') : ''}</button>` : ''}
          <button class="pv-ib" style="width:32px;height:32px" data-a="heart" data-v="${u.id}" aria-label="Remove ${u.id} from shortlist">${I('close')}</button></div>
          <input data-note="${u.id}" value="${esc(S.notes[u.id] || '')}" placeholder="Add a private note" aria-label="Note for ${u.id}"></div>`).join('')
        : `<div class="av-slempty">${I('favorite')}<b>No homes saved yet</b>Tap the heart on a residence to keep it here.</div>`}
      ${list.length ? `<div class="av-slfoot">${canCmp ? `<button class="pv-show" data-a="compare" ${nc < 2 ? 'disabled' : ''}>${I('compare_arrows')}Compare ${nc} home${nc === 1 ? '' : 's'}</button>` : ''}
        <div class="row"><button class="pv-ghost" data-a="slEnquire">${I('chat')}Enquire about these</button><button class="pv-ghost" data-a="slViewing">${I('event')}Book an appointment</button></div></div>` : ''}</div>`;
  }
  function menuPanel() {
    const item = (a, icon, label, extra = '', v = '') => `<button class="av-mi" data-a="${a}" data-v="${v}">${I(icon)}<span class="t">${label}</span>${extra}</button>`;
    return `<div class="pv-panel av-pop av-menu ${still('menu')}" data-pk="menu" data-panel role="dialog" aria-label="Menu">
      <div class="av-me"><span class="av-avatar lg">${S.unlocked ? esc(S.buyer.name[0]) : I('person')}</span><div><b>${S.unlocked ? esc(S.buyer.name) : 'Guest'}</b><small>${S.unlocked ? esc(S.email) : 'Register to see prices'}</small></div></div>
      <div class="av-mh">Navigation</div>
      ${item('profile', 'person', 'My profile')}
      ${item('panel', 'favorite', 'My shortlist', `<small>${S.sel.length}</small>`, 'shortlist')}
      ${item('enquire', 'chat', 'Enquire')}
      ${item('follow', S.follow ? 'notifications_off' : 'notifications', S.follow ? 'Unfollow updates' : 'Follow updates')}
      <div class="av-mh">Links &amp; downloads</div>
      ${item('link', 'link', 'Website', I('open_in_new'), 'website')}
      ${item('link', 'download', 'Brochure', '<small>PDF</small>', 'brochure')}
      ${item('link', 'description', 'Specifications', '', 'info-spec')}
      ${item('link', 'help', 'FAQs', '', 'info-faq')}
      <div class="av-mfoot">${S.unlocked ? item('signout', 'logout', 'Sign out') : item('gate', 'login', 'Sign in or register')}</div></div>`;
  }

  // ---------- Modals ----------
  const scrim = (html, cls = '') => `<div class="av-scrim ${cls} ${last.modal === S.modal ? 'still' : ''}" data-scrim>${html}</div>`;
  const closeBtn = (label = 'Close', icon = 'close') => `<button class="pv-chip sq" data-a="closeModal" aria-label="${label}">${I(icon)}</button>`;
  function gate() {
    const head = (title, sub) => `<div class="av-mh2"><div><h2>${title}</h2><p>${sub}</p></div></div>`;
    let body;
    if (S.gateStep === 'email') body = head(`Get access and explore ${DEV_NAME}' interactive price list`, 'Enter your email to unlock live prices and save homes.') + `<form data-form="email">
      <div class="av-field"><label for="g-email">Email address</label><input id="g-email" name="email" type="email" autocomplete="email" required value="${esc(S.email)}" placeholder="you@example.com" data-autofocus></div>
      <p class="av-fine">By continuing you agree that One Residences may contact you about this development. Preview only: nothing is stored or sent.</p>
      <div class="av-actions"><button class="pv-cta" type="submit">Continue ${I('arrow_forward')}</button><div class="av-or">or</div><button class="pv-ghost" type="button" disabled>${I('account_circle')}Continue with Google · not in preview</button></div></form>`;
    else if (S.gateStep === 'returning') body = head('Welcome back', esc(S.email)) + `<form data-form="signin">
      <div class="av-field"><label for="g-pass">Password</label><input id="g-pass" name="password" type="password" autocomplete="off" required data-autofocus></div>
      <p class="av-fine">Preview account: returning@example.com with password “preview”.</p><p class="av-err" id="g-err" role="alert"></p>
      <div class="av-actions"><button class="pv-cta" type="submit">Sign in</button><button class="av-link" type="button" data-a="forgot">Forgot password</button><button class="av-link" type="button" data-a="gateBack">Use another email</button></div></form>`;
    else body = head('A little about you', 'One step to unlock prices and residence details.') + `<form data-form="register">
      <div class="av-grid2"><div class="av-field"><label for="g-first">First name</label><input id="g-first" name="first" required autocomplete="given-name" data-autofocus></div><div class="av-field"><label for="g-last">Last name</label><input id="g-last" name="last" required autocomplete="family-name"></div></div>
      <div class="av-field"><label for="g-phone">Phone with country code</label><input id="g-phone" name="phone" type="tel" required placeholder="+1 305 000 0000"></div>
      <div class="av-field"><label for="g-type">I am buying to</label><select id="g-type" name="buyerType" required><option value="">Select one</option><option>Live in</option><option>Invest</option></select></div>
      <div class="av-field"><label for="g-newpass">Create a password</label><input id="g-newpass" name="password" type="password" required minlength="8" autocomplete="new-password" aria-describedby="g-passhint"></div>
      <p class="av-fine" id="g-passhint">At least 8 characters. Use it to sign in on any device. Preview only: don't use a real password, it is not stored.</p>
      <div class="av-actions"><button class="pv-cta" type="submit">${I('lock_open')}Unlock availability</button><button class="av-link" type="button" data-a="gateBack">Back</button></div></form>`;
    return scrim(`<section class="pv-glass av-modal av-gate" role="dialog" aria-modal="true" aria-label="Unlock live availability">
      <div class="av-gimg"><img src="${ASSET}hero/one.jpg" alt=""><span class="logo"><b>One</b><small>Residences</small></span>${closeBtn()}</div><div class="av-gbody">${body}</div></section>`);
  }
  function detail() {
    const u = byId(S.detail), list = shown(), i = list.findIndex(x => x.id === u.id), on = isSel(u.id);
    const tabs = [['renders', 'Renders'], ['plan', 'Floor plan'], ['where', 'Where it sits'], ['views', 'Views']];
    let stage;
    if (S.media === 'renders') {
      const shots = unitShots(u), n = shots.length, k = S.rimg % n;
      stage = `<div class="av-stage"><img class="fit" src="${ASSET + shots[k]}" alt="Render ${k + 1} of ${n} for ${u.id}">
        <button class="pv-chip sq av-arrow prev" data-a="rimg" data-v="-1" aria-label="Previous render">${I('chevron_left')}</button><button class="pv-chip sq av-arrow next" data-a="rimg" data-v="1" aria-label="Next render">${I('chevron_right')}</button>
        <span class="cap">Artist's impression</span><span class="av-count-pill">${k + 1} / ${n}</span></div>`;
    } else if (S.media === 'plan') {
      stage = `<div class="av-stage plan"><div class="planwrap" style="transform:scale(${S.zoom})"><img src="${ASSET}miami/plan.png" alt="Floor plan of ${u.id}" draggable="false"></div><span class="cap">Indicative plan · ${u.area} m² internal · ${u.outdoor} m² outdoor</span>
        <div class="pv-group av-zoom" style="height:40px;padding:3px;border-radius:9px"><button class="pv-ib" style="width:34px;height:34px" data-a="zoom" data-v="-1" aria-label="Zoom out">${I('remove')}</button><span style="font-size:12px;min-width:44px;text-align:center">${Math.round(S.zoom * 100)}%</span><button class="pv-ib" style="width:34px;height:34px" data-a="zoom" data-v="1" aria-label="Zoom in">${I('add')}</button><button class="pv-ib wide" style="height:34px;font-size:12px" data-a="zoom" data-v="0">Reset</button></div></div>`;
    } else if (S.media === 'where') {
      stage = `<div class="av-stage">${facade({focus:u.id, hint:false})}</div>`;
    } else {
      stage = `<div class="av-stage"><img class="fit" src="${ASSET}miami/r-terrace.jpg" alt="View from ${u.id}"><span class="cap">Indicative view · ${ORIENT[u.orient]} from level ${u.floor}</span></div>`;
    }
    const w = why(u), sig = interest(u, 'lines'), tab = S.itab;
    const facts = [['Internal', u.area + ' m²'], ['Outdoor', u.outdoor + ' m² terrace'], ['Bedrooms', u.beds], ['Bathrooms', u.baths], ['Level', u.floor + ' of 42'], ['Orientation', ORIENT[u.orient]],
      ['Outlook', u.view], ['Parking', u.feats.includes('parking') ? '2 spaces' : '1 space'], ['Completion', 'Q4 2027'], ['Finish', 'Signature']];
    const plan = [['On reservation', 10, 'On signing'], ['On contract', 10, 'Within 30 days'], ['Structure complete', 20, 'Est. Q2 2026'], ['On completion', 60, 'Est. Q4 2027']];
    let body;
    if (tab === 'overview') body = `${w.length ? `<div class="av-why">${w.map(([icon, t]) => `<div>${I(icon)}${esc(t)}</div>`).join('')}</div>` : ''}<div class="av-facts">${facts.map(([k, v]) => `<div><small>${k}</small><b>${esc(v)}</b></div>`).join('')}</div>`;
    else if (tab === 'pay') body = `<div class="av-pay">${plan.map(([t, pct, when]) => `<div><span>${pct}% · ${t}<small>${when}</small></span><span>${avail(u) ? money(u.price * pct / 100) : '—'}</span></div>`).join('')}</div><p class="av-fine">Estimate, confirmed in your contract. Deposits are held in escrow.</p>`;
    else body = `<div class="av-pay"><div><span>HOA dues<small>Monthly · estimate</small></span><span>${money(u.area * 10.76 * 1.15)}</span></div><div><span>Property tax<small>Yearly · approx. 1.9%</small></span><span>${avail(u) ? money(u.price * .019) : '—'}</span></div><div><span>Closing costs<small>Once · approx. 2%</small></span><span>${avail(u) ? money(u.price * .02) : '—'}</span></div></div><p class="av-fine">Illustrative figures for the preview.</p>`;
    const similar = homes.filter(x => avail(x) && x.id !== u.id && x.beds === u.beds).sort((a, b) => Math.abs(a.price - u.price) - Math.abs(b.price - u.price)).slice(0, 3);
    return scrim(`<section class="pv-glass av-unit" role="dialog" aria-modal="true" aria-label="Residence ${u.id}">
      <div class="av-umedia">${stage}
        <div class="av-utop"><div class="pv-group" role="tablist" aria-label="Media">${tabs.map(([k, l]) => `<button class="pv-ib wide ${S.media === k ? 'on' : ''}" role="tab" aria-selected="${S.media === k}" data-a="media" data-v="${k}">${l}</button>`).join('')}</div>
          <div class="r">${closeBtn()}</div></div></div>
      <div class="av-ubody">
        <div class="av-uhead"><div><small>${esc(u.type)} · Level ${u.floor} · <span class="st ${u.status}">${statusLabel(u)}</span></small><h2>${u.id}</h2>
            <div class="av-uspecs"><span>${I('bed')}${u.beds} bed</span><span>${I('bathtub')}${u.baths} bath</span><span>${I('square_foot')}${u.area} m²</span><span>${I('deck')}${u.outdoor} m²</span><span>${I('explore')}${ORIENT[u.orient]}</span></div></div>
          <div class="price"><b>${priceOf(u)}</b>${avail(u) ? `<small>${ppm(u)}</small>` : ''}</div></div>
        ${sig ? `<div class="av-usig">${sig}</div>` : ''}
        <div class="av-ucols"><div class="av-umain"><div class="pv-seg">${[['overview', 'Overview'], ['pay', 'Payment terms'], ['costs', 'Costs']].map(([k, l]) => `<button data-a="itab" data-v="${k}" aria-pressed="${tab === k}">${l}</button>`).join('')}</div>${body}</div>
          <aside class="av-uacts"><button class="pv-cta" data-a="enquire" data-v="${u.id}">${I('chat')}${avail(u) ? 'Enquire' : 'Ask about this home'}</button>
            ${avail(u) ? `<button class="pv-ghost av-save ${on ? 'on' : ''}" data-a="heart" data-v="${u.id}" aria-pressed="${on}" aria-label="${on ? 'Remove' : 'Save'} ${u.id} ${on ? 'from' : 'to'} shortlist">${I('favorite', on ? 'fill' : '')}${on ? 'Saved to shortlist' : 'Save to shortlist'}</button>` : ''}
            <button class="pv-ghost" data-a="enquire" data-v="${u.id}" data-reason="Book an appointment">${I('event')}Book an appointment</button>
            <div class="av-rep sm"><span class="av-avatar">${REP.initials}</span><div><b>${REP.name}</b><small>${REP.reply}</small></div></div></aside></div>
        ${similar.length ? `<div class="av-similar"><div class="av-lbl">Similar homes</div><div class="av-simrow">${similar.map(x => `<button class="av-hcard" data-a="open" data-v="${x.id}"><img src="${img(x)}" alt=""><span class="t"><b>${x.id}</b><small>${typeTxt(x)} · Level ${x.floor}</small><span>${priceOf(x)}</span></span></button>`).join('')}</div></div>` : ''}
      </div></section>`, 'unit');
  }
  const hcard = (u, a, icon, verb, dis = false) => `<div class="av-hcard ${a === 'reqAdd' ? 'add' : ''}"><img src="${img(u)}" alt=""><div class="t"><b>${u.id}</b><small>${typeTxt(u)} · Level ${u.floor} · ${u.area} m²</small><span>${priceOf(u)}</span></div>
    ${a ? `<button class="pv-ib" data-a="${a}" data-v="${u.id}" aria-label="${verb} ${u.id}" ${dis ? 'disabled' : ''}>${I(icon)}</button>` : ''}</div>`;
  function request() {
    const q = S.req, att = q.homes.map(byId), more = S.sel.filter(id => !q.homes.includes(id)).map(byId), viewing = /appointment|viewing/i.test(q.reason);
    return scrim(`<section class="pv-glass av-sheet" role="dialog" aria-modal="true" aria-label="Enquire">
      <div class="av-mh2" style="margin:0"><div><h2>Enquire</h2><p>Your advisor gets your request with the homes attached.</p></div>${closeBtn()}</div>
      <div class="av-rep"><span class="av-avatar lg">${REP.initials}</span><div><b>${REP.name}</b><small>${REP.role}</small></div><span class="when">${I('schedule')}${REP.reply}</span></div>
      <div class="av-sec"><div class="av-lbl">${att.length === 1 ? 'Residence' : 'Residences'}<small>${att.length} of 3</small></div>
        ${att.length ? `<div class="av-hcards">${att.map(u => hcard(u, 'reqRemove', 'close', 'Remove')).join('')}</div>` : '<p class="av-muted">No residence attached. Add one from your shortlist, or ask a general question.</p>'}
        ${more.length ? `<div class="av-lbl" style="margin-top:6px">Add from your shortlist</div><div class="av-hcards">${more.map(u => hcard(u, 'reqAdd', 'add', 'Add', att.length >= 3)).join('')}</div>` : ''}</div>
      <div class="av-sec"><div class="av-lbl">What would you like to do?</div><div class="pv-opts" role="group" aria-label="Reason">${REASONS.map(([r, icon]) => `<button class="pv-opt" data-a="reason" data-v="${r}" aria-pressed="${q.reason === r}">${I(icon)}${r}</button>`).join('')}</div></div>
      ${viewing ? `<div class="av-sec"><div class="av-lbl">Pick a time<small>${REP.name.split(' ')[0]}'s next free slots</small></div><div class="av-slots" role="group" aria-label="Viewing times">${TIMES.map(([d, t]) => { const v = d + ' · ' + t; return `<button class="pv-opt" data-a="slot" data-v="${v}" aria-pressed="${q.slot === v}">${t}<small>${d}</small></button>`; }).join('')}</div></div>` : ''}
      <form data-form="request" class="av-sec"><label class="av-lbl" for="req-msg">Message<small>Optional</small></label>
        <textarea id="req-msg" name="message" class="av-input" rows="3" placeholder="Anything ${REP.name.split(' ')[0]} should know?" data-reqmsg>${esc(q.msg)}</textarea>
        <div class="av-shfoot"><small>${I('account_circle')}Sending as <b>${esc(S.buyer.name)}</b> · ${esc(S.email)}</small><button class="pv-show" type="submit">Send ${I('send')}</button></div></form></section>`, 'side');
  }
  function sent() {
    const q = S.req;
    return scrim(`<section class="pv-glass av-modal av-sent" role="dialog" aria-modal="true" aria-label="Request sent"><span class="ok">${I('check')}</span><h2>Request sent</h2>
      <p>${REP.name} has your ${q.reason.toLowerCase()} request${q.slot ? ' for ' + esc(q.slot) : ''} and will reply within about 2 hours.</p>
      ${q.homes.length ? `<div class="av-hcards">${q.homes.map(id => hcard(byId(id))).join('')}</div>` : ''}
      <p class="av-fine">Preview: nothing was actually sent.</p><div class="av-actions" style="width:100%"><button class="pv-cta" data-a="closeModal" data-autofocus>Back to residences</button></div></section>`);
  }
  function compare() {
    const list = S.cmp.map(byId), best = (fn, dir) => { const vals = list.map(fn); const t = dir > 0 ? Math.max(...vals) : Math.min(...vals); return u => fn(u) === t && list.length > 1; };
    const rows = [
      ['Price', u => priceOf(u), best(u => u.price, -1)], ['Price per m²', u => avail(u) ? ppm(u) : '—', best(u => u.price / u.area, -1)],
      ['Internal', u => u.area + ' m²', best(u => u.area, 1)], ['Outdoor', u => u.outdoor + ' m²', best(u => u.outdoor, 1)], ['Bedrooms', u => u.beds], ['Bathrooms', u => u.baths],
      ['Level', u => u.floor, best(u => u.floor, 1)], ['Orientation', u => ORIENT[u.orient]], ['Outlook', u => esc(u.view)],
      ['Deposit on signing', u => avail(u) ? money(u.price * .1) : '—'], ['Interest', u => u.saves >= 2 ? `In ${u.saves} shortlists` : '—'],
    ];
    return scrim(`<section class="pv-glass av-modal wide" role="dialog" aria-modal="true" aria-label="Compare residences"><div class="av-mh2"><div><h2>Compare</h2><p>Highlighted values are the best of the set.</p></div>${closeBtn()}</div>
      <div class="av-cmp"><table aria-label="Residence comparison"><thead><tr><th></th>${list.map(u => `<td><img src="${img(u)}" alt=""><b>${u.id}</b></td>`).join('')}</tr></thead>
      <tbody>${rows.map(([l, fn, b]) => `<tr><th>${l}</th>${list.map(u => `<td class="${b && b(u) ? 'best' : ''}">${fn(u)}</td>`).join('')}</tr>`).join('')}
      <tr><th></th>${list.map(u => `<td><button class="pv-cta sm" data-a="enquire" data-v="${u.id}">${I('chat')}Enquire</button></td>`).join('')}</tr></tbody></table></div></section>`);
  }
  function profile() {
    const row = (k, v) => `<div class="av-field"><label>${k}</label><div class="av-input" style="display:flex;align-items:center">${esc(v)}</div></div>`;
    return scrim(`<section class="pv-glass av-modal" role="dialog" aria-modal="true" aria-label="My profile"><div class="av-mh2"><div><h2>My profile</h2><p>Shared with your advisor</p></div>${closeBtn()}</div>
      ${row('Name', S.buyer.name)}${row('Email', S.email)}${row('Phone', S.buyer.phone || '—')}${row('Buying to', S.buyer.type || '—')}<p class="av-fine">Editing is not part of this preview.</p></section>`);
  }
  function modalHtml() {
    return ({gate, detail, request, sent, compare, profile})[S.modal]?.() || '';
  }
  function panelHtml() {
    return ({filters:filtersPanel, shortlist:shortlistPanel, menu:menuPanel})[S.panel]?.() || '';
  }

  // ---------- Render ----------
  const keyOf = el => {
    if (!el || el === document.body) return null;
    if (el.dataset.a) return `[data-a="${el.dataset.a}"][data-v="${CSS.escape(el.dataset.v || '')}"]`;
    if (el.dataset.gsToggle) return `[data-gs-toggle="${el.dataset.gsToggle}"]`;
    if (el.dataset.gsOpt) return `[data-gs-opt="${el.dataset.gsOpt}"][data-value="${CSS.escape(el.dataset.value)}"]`;
    if (el.dataset.note) return `[data-note="${el.dataset.note}"]`;
    if (el.id) return '#' + CSS.escape(el.id);
    return null;
  };
  function render() {
    const focus = keyOf(document.activeElement), modalChanged = last.modal !== S.modal;
    const keepScroll = !modalChanged && S.modal && last.detail === S.detail ? root.querySelector('[aria-modal="true"]')?.scrollTop || 0 : 0;
    if (modalChanged && S.modal && !last.modal) last.opener = focus;
    root.innerHTML = nav() + hero() + main() + infoSecs() + dock() + chatFab() + panelHtml() + modalHtml() +
      (S.toast ? `<div class="pv-toast av-toast" role="status">${I('info')}${esc(S.toast)}</div>` : '<div class="av-toast" role="status"></div>');
    document.body.style.overflow = S.modal ? 'hidden' : '';
    const modal = root.querySelector('[aria-modal="true"]');
    let target = null;
    if (modal && modalChanged) target = modal.querySelector('[data-autofocus]') || modal.querySelector('button,input,select,textarea');
    else if (!S.modal && modalChanged && last.opener) target = root.querySelector(last.opener);
    else if (focus) target = root.querySelector(focus);
    target?.focus({preventScroll:true});
    if (modal) modal.scrollTop = keepScroll;
    last.detail = S.detail;
    last.panel = S.panel; last.modal = S.modal; S.bump = false;
    if (S.reveal) setTimeout(() => { S.reveal = false; }, 900);
  }
  let toastTimer;
  function toast(t) { S.toast = t; render(); clearTimeout(toastTimer); toastTimer = setTimeout(() => { S.toast = null; render(); }, 3200); }

  // ---------- Actions ----------
  const tog = (arr, v) => arr.includes(v) ? arr.filter(x => x !== v) : [...arr, v];
  function openGate() { if (S.unlocked) return; S.gateSeen = true; S.panel = null; S.modal = 'gate'; render(); }
  const needUnlock = () => { if (S.unlocked) return false; openGate(); return true; };
  function openDetail(id) { if (needUnlock()) return; S.detail = id; S.media = 'renders'; S.rimg = 0; S.zoom = 1; S.panel = null; S.modal = 'detail'; render(); }
  function openRequest(ids, reason) {
    if (needUnlock()) return;
    S.req = {homes:ids.slice(0, 3), reason:reason || (ids.length ? 'Ask about a home' : 'General question'), slot:null, msg:''};
    S.panel = null; S.modal = 'request'; render();
  }
  // Swap an image without re-rendering: load first, then cross-fade, so nothing flashes.
  function swapImg(el, src, alt) {
    if (!el) return;
    const pre = new Image();
    pre.onload = pre.onerror = () => { el.src = src; if (alt) el.alt = alt; el.animate?.([{opacity:.35}, {opacity:1}], {duration:280, easing:'ease-out'}); };
    pre.src = src;
  }
  // The hero is the first screen; any view, filter or sort change moves the buyer to the list.
  function toList(always = false) {
    const m = document.getElementById('residences'); if (!m) return;
    const top = m.getBoundingClientRect().top + window.scrollY;
    if (always || window.scrollY < top - 1) window.scrollTo({top, behavior:matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'});
  }
  const ACTIONS = {
    top:() => window.scrollTo({top:0}),
    view:v => { S.view = v; if (v === 'building') S.split = false; render(); toList(true); },
    split:() => { S.split = !S.split; render(); toList(true); },
    panel:v => { S.panel = S.panel === v ? null : v; GS.close(); render(); if (v === 'filters' && S.panel) toList(); },
    gate:openGate,
    gateBack:() => { S.gateStep = 'email'; render(); },
    forgot:() => toast('Password reset is not connected in this preview.'),
    closeModal:() => { S.modal = null; render(); },
    open:openDetail,
    heart:v => {
      if (needUnlock()) return;
      if (isSel(v)) { S.sel = S.sel.filter(x => x !== v); S.cmp = S.cmp.filter(x => x !== v); }
      else { S.sel.push(v); S.bump = true; if (S.cmp.length < 3) S.cmp.push(v); }
      render();
    },
    cimg:v => {
      const [id, d] = v.split(':'), shots = shotsOf(byId(id)), n = shots.length, k = S.cimg[id] = ((S.cimg[id] || 0) + +d + n) % n;
      const card = root.querySelector(`.av-card[data-home="${id}"]`); if (!card) return;
      swapImg(card.querySelector('.media .img img'), ASSET + shots[k], '');
      card.querySelectorAll('.av-dots i').forEach((dot, j) => dot.classList.toggle('on', j === k));
    },
    toList:() => toList(true),
    chat:() => toast(`Chat with ${REP.name} (WhatsApp) opens here on the live page.`),
    media:v => { S.media = v; S.rimg = 0; S.zoom = 1; render(); },
    rimg:v => {
      const u = byId(S.detail), shots = unitShots(u), n = shots.length;
      S.rimg = (S.rimg + +v + n) % n;
      swapImg(root.querySelector('.av-unit .av-stage img.fit'), ASSET + shots[S.rimg], `Render ${S.rimg + 1} of ${n} for ${u.id}`);
      const pill = root.querySelector('.av-unit .av-count-pill'); if (pill) pill.textContent = `${S.rimg + 1} / ${n}`;
    },
    zoom:v => { S.zoom = +v === 0 ? 1 : Math.max(1, Math.min(3, S.zoom + +v * .5)); render(); },
    step:v => { const list = shown(), i = list.findIndex(x => x.id === S.detail); S.detail = list[(i + +v + list.length) % list.length].id; S.rimg = 0; S.zoom = 1; render(); },
    itab:v => { S.itab = v; render(); },
    enquire:(v, t) => openRequest(v ? [v] : [...S.sel].slice(0, 3), t?.dataset.reason),
    reqAdd:v => { if (S.req.homes.length < 3) S.req.homes.push(v); render(); },
    reqRemove:v => { S.req.homes = S.req.homes.filter(x => x !== v); render(); },
    reason:v => { S.req.reason = v; if (!/appointment|viewing/i.test(v)) S.req.slot = null; render(); },
    slot:v => { S.req.slot = S.req.slot === v ? null : v; render(); },
    cmp:v => { S.cmp = tog(S.cmp, v).slice(0, 3); render(); },
    compare:() => { S.panel = null; S.modal = 'compare'; render(); },
    slEnquire:() => openRequest(S.sel.slice(0, 3)),
    slViewing:() => openRequest(S.sel.slice(0, 3), 'Book an appointment'),
    fsec:v => { S.fopen[v] = S.fopen[v] ? false : 'new'; render(); },
    fBeds:v => { S.f.beds = v === '' ? [] : tog(S.f.beds, +v); render(); },
    fType:v => { S.f.types = v === '' ? [] : tog(S.f.types, v); render(); },
    fFeat:v => { S.f.feats = tog(S.f.feats, v); render(); },
    fTaken:() => { S.f.showTaken = !S.f.showTaken; render(); },
    fReset:() => { S.f = freshFilters(); render(); },
    fClear:v => {
      if (v.startsWith('feat:')) S.f.feats = S.f.feats.filter(k => k !== v.slice(5));
      else if (v === 'price') { S.f.min = null; S.f.max = null; }
      else if (v === 'taken') S.f.showTaken = true;
      else S.f[v] = [];
      render();
    },
    floorPick:v => { S.f.floors = [+v]; S.view = 'grid'; S.split = true; render(); document.getElementById('residences').scrollIntoView(); },
    profile:() => { if (needUnlock()) return; S.panel = null; S.modal = 'profile'; render(); },
    follow:() => { S.follow = !S.follow; toast(S.follow ? 'You will hear about price changes and new releases.' : 'You will no longer get updates for One Residences.'); },
    link:v => {
      S.panel = null;
      if (v.startsWith('info-')) { render(); const d = document.getElementById(v); d.open = true; d.scrollIntoView(); }
      else toast(v === 'brochure' ? 'The brochure download is not connected in this preview.' : 'The developer website opens here on the live page.');
    },
    signout:() => { S.unlocked = false; S.buyer = null; S.email = ''; S.sel = []; S.cmp = []; S.panel = null; S.gateStep = 'email'; S.f.min = S.f.max = null; render(); },
  };

  root.addEventListener('click', e => {
    const g = GS.handle(e);
    if (g?.type === 'change') {
      if (g.id === 'sort') { S.sort = g.value; requestAnimationFrame(() => toList(true)); }
      if (g.id === 'f-floor') S.f.floors = g.value.map(Number);
      if (g.id === 'f-orient') S.f.orient = g.value;
    }
    if (g && g.type !== 'close') { render(); return; }
    if (e.target.matches('[data-scrim]')) { S.modal = null; render(); return; }
    const t = e.target.closest('[data-a]');
    if (S.panel && !e.target.closest('[data-panel]') && !(t && t.dataset.a === 'panel')) { S.panel = null; if (!t) { render(); return; } }
    if (!t) { if (g) render(); return; }
    if (t.disabled) return;
    ACTIONS[t.dataset.a]?.(t.dataset.v ?? '', t);
  });
  root.addEventListener('input', e => {
    if (e.target.dataset.note) S.notes[e.target.dataset.note] = e.target.value;
    if (e.target.matches('[data-reqmsg]')) S.req.msg = e.target.value;
  });
  root.addEventListener('submit', e => {
    const form = e.target, kind = form.dataset.form; if (!kind) return;
    e.preventDefault();
    const d = new FormData(form);
    if (kind === 'email') { S.email = String(d.get('email')).trim(); S.gateStep = S.email.toLowerCase() === 'returning@example.com' ? 'returning' : 'register'; render(); }
    else if (kind === 'signin') {
      if (d.get('password') !== 'preview') { form.querySelector('#g-err').textContent = 'That password does not match. Try again or reset it.'; return; }
      unlock({name:'Alex Morgan', phone:'+1 305 555 0142', type:'Live in'});
    } else if (kind === 'register') unlock({name:`${d.get('first')} ${d.get('last')}`.trim(), phone:d.get('phone'), type:d.get('buyerType')});
    else if (kind === 'request') { S.req.msg = String(d.get('message') || ''); S.modal = 'sent'; render(); }
  });
  function unlock(buyer) { S.buyer = buyer; S.unlocked = true; S.modal = null; S.reveal = true; render(); }

  document.addEventListener('keydown', e => {
    const g = GS.handleKey(e);
    if (g === 'open' || g === 'close') { render(); e.preventDefault(); return; }
    if (g) return;
    if (e.key === 'Escape') {
      if (S.modal) { S.modal = null; render(); return; }
      if (S.panel) { S.panel = null; render(); return; }
    }
    if (S.modal === 'detail' && !e.target.closest('input,textarea') && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) { if (S.media === 'renders') ACTIONS.rimg(e.key === 'ArrowRight' ? 1 : -1); return; }
    const unit = e.target.closest?.('[data-unit]');
    if (unit && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); openDetail(unit.dataset.unit); return; }
    if (e.key === 'Tab' && S.modal) {
      const f = [...root.querySelectorAll('[aria-modal="true"] :is(button,input,select,textarea,[tabindex="0"]):not(:disabled)')];
      if (!f.length) return;
      if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f.at(-1).focus(); }
      else if (!e.shiftKey && document.activeElement === f.at(-1)) { e.preventDefault(); f[0].focus(); }
    }
    const th = e.target.closest?.('.av-range .thumb');
    if (th) {
      const st = rangeState(th.closest('.av-range')), cur = th.dataset.t === 'min' ? st.a : st.b;
      const next = {ArrowLeft:cur - st.step, ArrowDown:cur - st.step, ArrowRight:cur + st.step, ArrowUp:cur + st.step, Home:st.lo, End:st.hi}[e.key];
      if (next == null) return;
      e.preventDefault(); rangeSet(th.closest('.av-range'), th.dataset.t, next, true);
    }
  });

  // Facade and card hover stay in the DOM (no re-render) so the pointer never loses its target.
  root.addEventListener('pointerover', e => {
    const p = e.target.closest('[data-unit]');
    if (p) { highlight(p.dataset.unit, 'facade'); return; }
    const fl = e.target.closest('[data-floor],[data-floorrow]');
    if (fl) {
      clearHL(); const f = +(fl.dataset.floor || fl.dataset.floorrow);
      root.querySelectorAll('.av-main [data-unit]').forEach(n => { if (byId(n.dataset.unit).floor === f) n.classList.add('floorhl'); });
      root.querySelector(`[data-floorrow="${f}"]`)?.classList.add('hl');
      const label = root.querySelector(`.av-main [data-floor="${f}"]`); if (label) placeTip(label, floorTip(f));
      return;
    }
    const c = e.target.closest('[data-home]');
    if (c && (S.split || S.view === 'building')) { highlight(c.dataset.home, 'card'); return; }
    if (root.querySelector('.hl,.floorhl')) clearHL();
  });
  root.addEventListener('focusin', e => { const p = e.target.closest?.('[data-unit]'); if (p) highlight(p.dataset.unit, 'facade'); });

  // Price range: same markup and behaviour as Present Mode; preview while dragging, commit on release.
  function rangeState(el) { const d = el.dataset, th = el.querySelectorAll('.thumb'); return {lo:+d.lo, hi:+d.hi, step:+d.step, a:+th[0].getAttribute('aria-valuenow'), b:+th[1].getAttribute('aria-valuenow')}; }
  function rangePaint(el, a, b) {
    const {lo, hi} = rangeState(el), pct = v => (v - lo) / (hi - lo) * 100, th = el.querySelectorAll('.thumb');
    [[th[0], a], [th[1], b]].forEach(([t, v]) => { t.style.left = pct(v) + '%'; t.setAttribute('aria-valuenow', v); t.setAttribute('aria-valuetext', money(v)); });
    const fill = el.querySelector('.fillr'); fill.style.left = pct(a) + '%'; fill.style.right = (100 - pct(b)) + '%';
    el.querySelector('[data-lbl=range]').textContent = `${money(a)} — ${money(b)}`;
    el.querySelector('[data-lbl=min]').textContent = kMoney(a) + ' min'; el.querySelector('[data-lbl=max]').textContent = kMoney(b) + ' max';
    el.querySelectorAll('.pv-histo i').forEach(i => i.classList.toggle('in', +i.dataset.mid >= a && +i.dataset.mid <= b));
    const show = el.closest('.pv-panel')?.querySelector('.pv-show');
    if (show) show.firstChild.textContent = showLabel({...S.f, min:a <= lo ? null : a, max:b >= hi ? null : b}) + ' ';
  }
  function rangeSet(el, t, v, commit) {
    const st = rangeState(el); v = Math.max(st.lo, Math.min(st.hi, Math.round((v - st.lo) / st.step) * st.step + st.lo));
    let {a, b} = st;
    if (t === 'min') a = Math.min(v, b - st.step); else b = Math.max(v, a + st.step);
    rangePaint(el, a, b);
    if (commit) { S.f.min = a <= st.lo ? null : a; S.f.max = b >= st.hi ? null : b; render(); }
  }
  let drag = null;
  root.addEventListener('pointerdown', e => {
    const sl = e.target.closest('.av-range .pv-slider'); if (!sl || e.button) return;
    const el = sl.closest('.av-range'), r = sl.getBoundingClientRect(), st = rangeState(el);
    const val = x => st.lo + Math.max(0, Math.min(1, (x - r.left) / r.width)) * (st.hi - st.lo);
    const v = val(e.clientX), t = e.target.closest('.thumb')?.dataset.t || (Math.abs(v - st.a) <= Math.abs(v - st.b) ? 'min' : 'max');
    drag = {el, t, val, id:e.pointerId}; sl.setPointerCapture(e.pointerId); el.classList.add('dragging');
    el.querySelector(`.thumb[data-t="${t}"]`).classList.add('active');
    rangeSet(el, t, v, false); e.preventDefault();
  });
  root.addEventListener('pointermove', e => { if (drag && e.pointerId === drag.id) rangeSet(drag.el, drag.t, drag.val(e.clientX), false); });
  const endDrag = e => { if (!drag || e.pointerId !== drag.id) return; const d = drag; drag = null; rangeSet(d.el, d.t, d.val(e.clientX), true); };
  root.addEventListener('pointerup', endDrag); root.addEventListener('pointercancel', endDrag);

  // Gate opens after 1.5 s, or on the first scroll or tap, whichever comes first.
  const autoGate = () => { if (!S.gateSeen && !S.unlocked && !S.modal) openGate(); };
  window.addEventListener('scroll', autoGate, {once:true, passive:true});
  root.addEventListener('pointerdown', e => { if (!e.target.closest('[data-a="gate"]')) setTimeout(autoGate, 0); }, {once:true});
  setTimeout(autoGate, 1500);
  render();
})();
