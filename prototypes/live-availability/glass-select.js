/* Glass select: a single- or multi-select field in Present Mode's Glass V2 style.
 * Needs the Glass V2 tokens (--base, --container, --hover, --selected, --primary,
 * --secondary) from a `.pv` ancestor and Material Symbols Rounded.
 *
 *   GlassSelect.render({id, label, options:[{value, label, hint?, icon?}], value, multi?, placeholder?, inline?, up?})
 *   GlassSelect.handle(clickEvent)  -> null | {type:'toggle'|'close'} | {type:'change', id, value}
 *   GlassSelect.handleKey(keyEvent) -> true when the key was used
 *
 * Values are strings; multi-selects take and return arrays. `inline` renders the list in
 * the page flow, for use inside scrolling panels. `up` opens the list above the trigger.
 * `light` gives a quiet white field for light page backgrounds.
 */
window.GlassSelect = (() => {
  'use strict';
  const I = (n, c = '') => `<span class="pv-i ${c}" aria-hidden="true">${n}</span>`;
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const configs = new Map();
  let openId = null;

  function summary(cfg) {
    const vals = cfg.multi ? cfg.value : [cfg.value];
    const picked = cfg.options.filter(o => vals.includes(o.value));
    if (!picked.length) return cfg.placeholder ?? 'Any';
    if (cfg.multi && picked.length > 2) return `${picked.length} selected`;
    return picked.map(o => o.label).join(', ');
  }

  function render(cfg) {
    cfg = {multi:false, inline:false, up:false, ...cfg, value:cfg.multi ? (cfg.value || []).map(String) : String(cfg.value ?? '')};
    cfg.options = cfg.options.map(o => ({...o, value:String(o.value)}));
    configs.set(cfg.id, cfg);
    const open = openId === cfg.id, vals = cfg.multi ? cfg.value : [cfg.value], text = summary(cfg);
    const list = open ? `<div class="gs-pop" role="listbox" aria-label="${esc(cfg.label)}" ${cfg.multi ? 'aria-multiselectable="true"' : ''}>${cfg.options.map(o => {
      const on = vals.includes(o.value);
      return `<button type="button" class="gs-opt ${on ? 'on' : ''}" role="option" aria-selected="${on}" data-gs-opt="${esc(cfg.id)}" data-value="${esc(o.value)}">
        ${cfg.multi ? `<span class="pv-check ${on ? 'on' : ''}">${on ? I('check') : ''}</span>` : ''}${o.icon ? I(o.icon) : ''}
        <span class="t">${esc(o.label)}${o.hint ? `<small>${esc(o.hint)}</small>` : ''}</span>${!cfg.multi && on ? I('check') : ''}</button>`;
    }).join('')}</div>` : '';
    return `<div class="gs ${cfg.inline ? 'gs-inline' : ''} ${cfg.light ? 'gs-light' : ''} ${cfg.up ? 'up' : ''} ${open ? 'open' : ''}" data-gs="${esc(cfg.id)}">
      <button type="button" class="gs-trigger" data-gs-toggle="${esc(cfg.id)}" aria-haspopup="listbox" aria-expanded="${open}" aria-label="${esc(cfg.label)}: ${esc(text)}">
        ${cfg.icon ? I(cfg.icon) : ''}<span class="gs-l">${cfg.inline ? '' : `<small>${esc(cfg.label)}</small>`}<b>${esc(text)}</b></span>${I(open ? 'expand_less' : 'expand_more')}</button>${list}</div>`;
  }

  function handle(e) {
    const toggle = e.target.closest('[data-gs-toggle]');
    if (toggle) { const id = toggle.dataset.gsToggle; openId = openId === id ? null : id; return {type:'toggle'}; }
    const opt = e.target.closest('[data-gs-opt]');
    if (opt) {
      const cfg = configs.get(opt.dataset.gsOpt), v = opt.dataset.value;
      if (!cfg) return null;
      let value = v;
      if (cfg.multi) value = cfg.value.includes(v) ? cfg.value.filter(x => x !== v) : [...cfg.value, v];
      else openId = null;
      return {type:'change', id:cfg.id, value};
    }
    if (openId && !e.target.closest('.gs')) { openId = null; return {type:'close'}; }
    return null;
  }

  function handleKey(e) {
    if (!openId) {
      const t = e.target.closest?.('[data-gs-toggle]');
      if (t && e.key === 'ArrowDown') { openId = t.dataset.gsToggle; return 'open'; }
      return false;
    }
    if (e.key === 'Escape') { openId = null; return 'close'; }
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return false;
    const opts = [...document.querySelectorAll(`[data-gs-opt="${CSS.escape(openId)}"]`)];
    if (!opts.length) return false;
    const i = opts.indexOf(document.activeElement);
    const next = e.key === 'ArrowDown' ? opts[Math.min(opts.length - 1, i + 1)] : opts[Math.max(0, i - 1)];
    next.focus(); e.preventDefault();
    return true;
  }

  return {render, handle, handleKey, close:() => { openId = null; }, get openId() { return openId; }};
})();
