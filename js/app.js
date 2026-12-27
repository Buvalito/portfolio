'use strict';
const $ = id => document.getElementById(id);
const K = 'portfolio-v1';
let S = { assets: [] }, cur = null, busy = false, again = false, ed = null, undo = null, tt = 0, more = false;
try { S = JSON.parse(localStorage.getItem(K)) || S; } catch (e) {}
const akey = a => a.kind === 'manual' ? 'm:' + a.name.trim().toLowerCase() : a.kind + ':' + a.sym;
const ACWI_SYM = ['SPYI.DE', 'IMIE.DE', 'IMIE.PA', 'IMIE.MI'], ACWI_OLD = ['imie', 'acwi imi', 'acwi', 'spdr acwi'];
function migrate() {
  let ch = false; if (!Array.isArray(S.assets)) S.assets = [];
  S.assets.forEach(a => { if (ACWI_SYM.includes(a.sym) && ACWI_OLD.includes(String(a.name).trim().toLowerCase())) { a.name = 'SPDR ACWI IMI'; ch = true; } });
  const seen = {};
  S.assets = S.assets.filter(a => { const f = seen[akey(a)]; if (!f) { seen[akey(a)] = a; return true; } f.buys.push(...a.buys); if (!(f.px > 0) && a.px > 0) f.px = a.px; ch = true; return false; });
  if (ch) try { localStorage.setItem(K, JSON.stringify(S)); } catch (e) {}
}
migrate();
try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch (e) {}
const save = () => { try { localStorage.setItem(K, JSON.stringify(S)); } catch (e) {} };

const nf = o => new Intl.NumberFormat('nl-BE', o);
const SV = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const EYE_P = '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>';
const EYE = SV(EYE_P), EYE_OFF = SV(EYE_P + '<path d="M3 3l18 18"/>');
const eur = n => S.hide ? '€ •••' : nf({ style: 'currency', currency: 'EUR' }).format(n);
const disp = a => a.kind === 'manual' ? 'Handmatig' : a.sym.replace(/\.[A-Z]{1,3}$/, '');
const epx = n => S.hide ? '€ •••' : nf({ style: 'currency', currency: 'EUR', maximumFractionDigits: n < 1 ? 6 : 2 }).format(n);
const un = n => S.hide ? '•••' : n === 0 || n >= 0.005 ? nf({ minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n) : nf({ maximumSignificantDigits: 2 }).format(n);
const tried = new Set(), acol = a => (S.cols && S.cols[a.sym]) || BRAND[a.sym] || BRAND[a.name.toUpperCase()] || `hsl(${hue(a.name)} 55% 45%)`;
function dom(img) {
  try {
    const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'); x.drawImage(img, 0, 0, 32, 32);
    const d = x.getImageData(0, 0, 32, 32).data, b = {};
    for (let i = 0; i < d.length; i += 4) {
      const r = d[i], g = d[i + 1], bl = d[i + 2], mx = Math.max(r, g, bl), mn = Math.min(r, g, bl), l = (mx + mn) / 510;
      if (d[i + 3] < 200 || mx === mn || l < .25 || l > .88 || (mx - mn) / (255 - Math.abs(mx + mn - 255)) < .3) continue;
      const k = (r >> 5) + ',' + (g >> 5) + ',' + (bl >> 5), e = b[k] || (b[k] = [0, 0, 0, 0]); e[0]++; e[1] += r; e[2] += g; e[3] += bl;
    }
    const t = Object.values(b).sort((p, q) => q[0] - p[0])[0];
    return t ? '#' + [1, 2, 3].map(j => Math.round(t[j] / t[0]).toString(16).padStart(2, '0')).join('') : null;
  } catch (e) { return null; }
}
function colorize(a) {
  if ((S.cols && S.cols[a.sym]) || tried.has(a.sym)) return; tried.add(a.sym);
  const src = a.kind === 'crypto' && ICON[a.sym] ? 'data:image/svg+xml;utf8,' + encodeURIComponent(ICON[a.sym]) : IMG[a.sym]; if (!src) return;
  const im = new Image(); im.crossOrigin = 'anonymous'; im.referrerPolicy = 'no-referrer';
  im.onload = () => { const c = dom(im); if (c) { (S.cols = S.cols || {})[a.sym] = c; save(); render(true); } };
  im.src = src;
}
const hue = t => [...t].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 360, 7);
function logo(a) {
  if (a.kind === 'crypto' && ICON[a.sym]) return `<span class="lg"><img alt="" src="data:image/svg+xml;utf8,${encodeURIComponent(ICON[a.sym])}"></span>`;
  const col = BRAND[a.sym] || BRAND[a.name.toUpperCase()] || `hsl(${hue(a.name)} 55% 45%)`;
  const t = a.kind === 'crypto' ? a.sym.slice(0, 4) : a.name.slice(0, a.kind === 'manual' ? 2 : 4);
  const im = IMG[a.sym] ? `<img class="ex" alt="" referrerpolicy="no-referrer" src="${IMG[a.sym]}" onload="this.parentNode.classList.add('ok')" onerror="this.remove()">` : '';
  return `<span class="lg t" style="--c:${col}">${im}<span class="tx">${esc(t.toUpperCase())}</span></span>`;
}
const sg = n => S.hide ? '€ •••' : (n >= 0 ? '+' : '−') + eur(Math.abs(n));
const pc = n => (n >= 0 ? '+' : '−') + nf({ minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(Math.abs(n)) + '%';
const ret = (x, q) => `<span class="${cls(x)}">${sg(x)}<span class="pill">${pc(q)}</span></span>`;
const cls = n => n >= 0 ? 'up' : 'down';
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const val = v => { v = String(v).trim().replace(/\s/g, ''); return parseFloat(v.includes(',') ? v.replace(/\./g, '').replace(',', '.') : v); };
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
const today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const fdate = s => s.split('-').reverse().join('/');

function calc(a) {
  const inv = a.buys.reduce((s, b) => s + b.eur, 0), u = a.buys.reduce((s, b) => s + b.u, 0);
  const v = a.px > 0 ? u * a.px : null;
  return { inv, u, v, pl: v == null ? null : v - inv, pct: v == null || !inv ? null : (v / inv - 1) * 100, avg: u ? inv / u : 0 };
}

/* crypto: elke 5 min; ETF's/aandelen: elke 6 uur (slotkoersen); na een fout pas na 10 min opnieuw; de verversknop dwingt alles af */
const TTL = { crypto: 5 * 60e3, stock: 6 * 3600e3 };
const lbl = () => { $('sync').textContent = S.upd ? 'Bijgewerkt ' + new Date(S.upd).toLocaleTimeString('nl-BE', { hour: '2-digit', minute: '2-digit' }) : ''; };
async function refresh(force) {
  force = force === true;
  const now = Date.now(), L = S.assets.filter(a => a.kind !== 'manual' && (force || ((!a.t || now - a.t > TTL[a.kind]) && (!a.tf || now - a.tf > 6e5))));
  if (!L.length) return;
  if (busy) { again = again || force; return; } busy = true; $('sync').textContent = 'Koersen laden…'; let fail = 0, left = L.length;
  const cap = p => Promise.race([p, new Promise((_, rj) => setTimeout(rj, 8000))]);
  await Promise.all(L.map(a => cap(getPx(a)).then(r => { a.px = r.p; a.t = Date.now(); a.tf = 0; }).catch(() => { fail++; a.tf = Date.now(); }).then(() => { left--; save(); render(true); if (left) $('sync').textContent = 'Koersen laden… (' + left + ' nog bezig)'; })));
  busy = false; if (fail < L.length) S.upd = Date.now(); save(); render(true);
  if (again) { again = false; return refresh(); }
  fail ? $('sync').textContent = fail + ' koers(en) niet beschikbaar' : lbl();
}

/* ───── overzicht ───── */
function render(keep) {
  const L = S.assets;
  $('lh').hidden = !L.length;
  document.querySelectorAll('.seg .chip').forEach(b => b.classList.toggle('on', b.dataset.sv === (S.view === 'i' ? 'i' : 'u')));
  let inv = 0, v = 0; L.forEach(a => { const c = calc(a); inv += c.inv; v += c.v ?? c.inv; });
  $('ey').innerHTML = S.hide ? EYE_OFF : EYE; $('ey').setAttribute('aria-label', S.hide ? 'Bedragen tonen' : 'Bedragen verbergen');
  $('tot').textContent = eur(v);
  $('stats').hidden = !inv;
  $('pl').innerHTML = inv ? ret(v - inv, (v / inv - 1) * 100) : '';
  $('inv').textContent = inv ? eur(inv) : '';
  const key = a => { const c = calc(a); return c.v ?? c.inv; };
  const sorted = L.slice().sort((a, b) => key(b) - key(a)), sm = S.sort || 'v', mm = x => x == null ? -Infinity : x;
  const listed = sm === 'n' ? L.slice().sort((a, b) => a.name.localeCompare(b.name, 'nl')) : sm === 'p' ? L.slice().sort((a, b) => mm(calc(b).pl) - mm(calc(a).pl)) : sm === 'r' ? L.slice().sort((a, b) => mm(calc(b).pct) - mm(calc(a).pct)) : sorted;
  const SO = [['v','Waarde'],['p','Winst'],['r','Rendement'],['n','Naam']];
  $('slab').textContent = (SO.find(o => o[0] === sm) || SO[0])[1];
  $('smenu').innerHTML = SO.map(o => `<button role="option" data-s="${o[0]}" class="${o[0] === sm ? 'on' : ''}">${o[1]}<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12l5 5 9-10"/></svg></button>`).join('');
  $('bar').hidden = !(L.length > 1 && v > 0);
  const pos = sorted.filter(a => key(a) > 0), pcs = x => x > 0 && x < 1 ? '<1%' : nf({ maximumFractionDigits: 0 }).format(x) + '%';
  $('bar').innerHTML = pos.map(a => `<i style="flex:${key(a)};background:${acol(a)}" title="${esc(a.name)} ${pcs(key(a) / v * 100)}"></i>`).join('');
  const top = pos.length > 4 ? pos.slice(0, 3) : pos, rest = pos.slice(top.length).reduce((s, a) => s + key(a), 0);
  $('lgd').hidden = $('bar').hidden;
  const lab = a => a.kind === 'crypto' ? a.sym : (SHORT[a.sym] || a.name);
  $('lgd').innerHTML = top.map(a => `<span title="${esc(a.name)}"><i style="background:${acol(a)}"></i>${esc(lab(a))} ${pcs(key(a) / v * 100)}</span>`).join('') + (rest > 0 ? `<span><i style="background:var(--mute);opacity:.5"></i>Overig ${pcs(rest / v * 100)}</span>` : '');

  L.forEach(colorize);
  $('list').innerHTML = L.length ? listed.map(a => {
    const c = calc(a), x = c.pl, xp = c.pct;
    return `<div class="row" data-id="${a.id}">${logo(a)}<div class="m"><b>${esc(a.name)}</b><small>${esc(S.view === 'i' ? eur(c.inv) : a.kind === 'manual' ? 'Handmatig' : un(c.u) + ' ' + disp(a))}</small></div>
    <div class="r"><b>${c.v == null ? '–' : eur(c.v)}</b><small class="${x == null ? '' : cls(x)}">${x == null ? (c.pl == null ? 'geen koers' : '–') : sg(x) + '<span class="pill">' + pc(xp || 0) + '</span>'}</small></div></div>`;
  }).join('') : '<div class="empty">Nog geen assets.<br>Tik op + om je eerste toe te voegen.</div>';
  renderTabs();
  if (!keep && cur && !$('sh').hidden && $('card').dataset.v === 'detail') detail(cur, true);
}

/* ───── schermen ───── */
const hideToast = () => { clearTimeout(tt); undo = null; $('toast').hidden = true; };
const toast = (msg, fn) => { clearTimeout(tt); undo = fn; $('tmsg').textContent = msg; $('toast').hidden = false; tt = setTimeout(hideToast, 7000); };
const open = (html, v) => { $('card').innerHTML = html; $('card').dataset.v = v; $('sh').hidden = false; };
const close = () => { $('sh').hidden = true; cur = null; ed = null; };

const CHV = SV('<path d="M9 6l6 6-6 6"/>'), BACK = SV('<path d="M15 6l-6 6 6 6"/>');

/* scherm 1: overzicht van één asset */
function detail(id, keep) {
  const a = S.assets.find(x => x.id === id); if (!a) return close();
  cur = id; ed = null; const c = calc(a), st = $('card').scrollTop, man = a.kind === 'manual';
  const sorted = a.buys.slice().sort((x, y) => x.d < y.d ? 1 : -1), shown = more ? sorted : sorted.slice(0, 5);
  const buys = shown.map(b => `<div class="bi" data-edit="${b.id}"><span class="bi-d">${fdate(b.d)}</span><span class="bi-v">${eur(b.eur)}${man ? '' : ' @ ' + epx((b.eur - (b.fee || 0)) / b.u)}</span>${CHV}</div>`).join('');
  open(`<div class="ch"><div class="hl">${logo(a)}<div><h2>${esc(a.name)}</h2><span class="sub">${esc(disp(a))}</span></div></div><button class="ib" data-x="close" aria-label="Sluiten">✕</button></div>
  <div class="big">${c.v == null ? '–' : eur(c.v)}</div>
  <div class="pl">${c.pl == null ? '<span class="mut">Nog geen koers</span>' : ret(c.pl, c.pct || 0)}</div>
  <div class="kv"><div><small>Geïnvesteerd</small><b>${eur(c.inv)}</b></div><div><small>Aantal</small><b>${un(c.u)}</b></div>
  ${(af => af > 0 ? `<div><small>Betaalde AutoInvest-fee</small><b>${eur(af)}</b></div>` : '')(a.buys.reduce((s, b) => s + (b.af || 0), 0))}
  ${man ? '' : `<div><small>Gem. aankoopprijs</small><b>${c.u ? epx(c.avg) : '–'}</b></div><div><small>Huidige koers</small><b>${a.px > 0 ? epx(a.px) : '–'}</b></div>`}</div>
  ${man ? `<form data-form="px"><label>Huidige koers per stuk (€)<input name="px" inputmode="decimal" value="${a.px ?? ''}" placeholder="1"></label><button class="btn ghost" style="margin-top:10px">Koers opslaan</button></form>` : ''}
  <div class="sec"><h3>Aankopen${sorted.length ? ' <span class="cnt">' + sorted.length + '</span>' : ''}</h3><button class="lnk acc" data-x="addbuy">+ Toevoegen</button></div>
  ${buys || '<p class="hint">Nog geen aankopen.</p>'}
  ${!more && sorted.length > 5 ? `<button class="lnk" data-x="more">Alle ${sorted.length} aankopen tonen</button>` : ''}
  <button class="lnk dl" data-x="rm">Asset verwijderen</button>`, 'detail');
  $('card').scrollTop = keep ? st : 0;
}

/* scherm 2: aankoop toevoegen of bewerken */
function buyScreen(id, bid) {
  const a = S.assets.find(x => x.id === id); if (!a) return close();
  cur = id; ed = bid || null; const eb = ed && a.buys.find(b => b.id === ed); if (!eb) ed = null;
  open(`<div class="ch"><div class="hl"><button class="ib" data-x="back" aria-label="Terug">${BACK}</button><div><h2>${eb ? 'Aankoop bewerken' : 'Aankoop toevoegen'}</h2><span class="sub">${esc(a.name)}</span></div></div><button class="ib" data-x="close" aria-label="Sluiten">✕</button></div>
  <form data-form="buy" novalidate>
    <label>Datum<input type="date" name="d" value="${eb ? eb.d : today()}" max="${today()}" required></label>
    <div class="two">${a.kind === 'stock' ? `<label>Aantal<input name="q" inputmode="decimal" value="${eb ? +eb.u.toFixed(6) : ''}" required></label>` : `<label>Bedrag (€)<input name="eur" inputmode="decimal" value="${eb ? eb.eur : ''}" required></label>`}<label>Koers bij aankoop (€)<input name="p" inputmode="decimal" value="${eb ? +((eb.eur - (eb.fee || 0)) / eb.u).toPrecision(10) : a.px > 0 ? +a.px.toPrecision(6) : ''}" required></label></div>
    ${a.kind === 'stock' ? `<label>Totaal afgeschreven (€, optioneel)<input name="tot" inputmode="decimal" value="${eb ? +(eb.eur - (eb.af || 0)).toFixed(2) : ''}"></label><label>AutoInvest-fee (€)<input name="af" inputmode="decimal" value="${eb ? (eb.af || '') : 2}"></label>` : ''}
    <p class="hint">${a.kind === 'manual' ? 'Bij sparen: koers 1.' : a.kind === 'stock' ? 'Totaal afgeschreven = het bedrag van de transactie bij Saxo (incl. beurstaks). De AutoInvest-fee komt daar los bovenop. Leeg = geen kosten.' : 'Het aantal wordt berekend uit bedrag en koers.'}</p>
    <button class="btn">${eb ? 'Opslaan' : 'Toevoegen'}</button></form>
  ${eb ? `<button class="lnk dl" data-del="${eb.id}">Aankoop verwijderen</button>` : ''}`, 'buy');
  $('card').scrollTop = 0;
}

function addForm() {
  open(`<div class="ch"><h2>Asset toevoegen</h2><button class="ib" data-x="close" aria-label="Sluiten">✕</button></div>
  <form data-form="asset" novalidate>
    <div class="chips" style="margin:14px 0 0">${PRE.map(([n, s]) => `<button type="button" class="chip" data-p="${s}">${n}</button>`).join('')}</div>
    <label>Naam<input name="name" id="nm" list="nl" required><datalist id="nl">${PRE.map(p => `<option>${p[0]}</option>`).join('')}</datalist></label>
    <label>Type<select name="kind" id="kind"><option value="crypto">Crypto</option><option value="stock">ETF of aandeel</option><option value="manual">Handmatig (sparen, pensioen)</option></select></label>
    <label id="symL">Symbool<input name="sym" id="sym" placeholder="BTC" list="sl" autocapitalize="characters" spellcheck="false"><datalist id="sl">${PRE.map(p => `<option>${p[1]}</option>`).join('')}</datalist></label>
    <div class="two"><label id="eurL">Bedrag (€)<input name="eur" inputmode="decimal"></label><label>Koers bij aankoop (€)<input name="p" inputmode="decimal"></label></div>
    <p class="hint" id="ah">Bedrag en koers zijn optioneel; aankopen voeg je ook later toe.</p>
    <button class="btn">Toevoegen</button></form>`, 'add');
  const sync = () => { const k = $('kind').value; $('symL').hidden = k === 'manual'; $('sym').required = k !== 'manual'; $('sym').placeholder = k === 'crypto' ? 'BTC' : 'IWDA.AS'; $('symL').firstChild.textContent = k === 'crypto' ? 'Symbool (EUR-koers)' : 'Yahoo-ticker (in EUR)'; $('eurL').firstChild.textContent = k === 'stock' ? 'Aantal' : 'Bedrag (€)'; };
  $('kind').onchange = sync; sync();
  const pick = (n, s, k) => { $('nm').value = n; $('kind').value = k; sync(); $('sym').value = s; };
  $('nm').oninput = () => { const m = PRE.find(p => p[0].toLowerCase() === $('nm').value.trim().toLowerCase()); if (m) pick(...m); };
  $('card').querySelectorAll('[data-p]').forEach(b => b.onclick = () => pick(...PRE.find(p => p[1] === b.dataset.p)));
}

function menu() {
  open(`<div class="ch"><h2>Gegevens</h2><button class="ib" data-x="close" aria-label="Sluiten">✕</button></div>
  <p class="hint">Alles staat alleen op dit toestel. Maak een back-up om je portfolio naar een ander toestel te verhuizen.</p>
  <button class="btn" data-x="export">Back-up downloaden</button><button class="btn ghost" data-x="import">Back-up importeren</button>`, 'menu');
}

/* ───── acties ───── */
document.addEventListener('click', e => {
  const t = e.target;
  if (t === $('sh')) return close();
  const sb = t.closest('form .btn'); if (sb) { e.preventDefault(); return submitForm(sb.closest('form')); }
  const v = t.closest('[data-sv]'); if (v) { S.view = v.dataset.sv; save(); return render(); }
  const row = t.closest('.row[data-id]'); if (row) { ed = null; more = false; return detail(row.dataset.id); }
  const del = t.closest('[data-del]');
  if (del) { const a = S.assets.find(x => x.id === cur), b = a.buys.find(x => x.id === del.dataset.del); a.buys = a.buys.filter(x => x !== b); ed = null; save(); render(); detail(cur); return toast('Aankoop verwijderd', () => { a.buys.push(b); save(); render(); }); }
  const eb = t.closest('[data-edit]'); if (eb) return buyScreen(cur, eb.dataset.edit);
  const x = t.closest('[data-x]'); if (!x) return;
  const k = x.dataset.x;
  if (k === 'close') close();
  if (k === 'back') { ed = null; detail(cur, true); }
  if (k === 'addbuy') buyScreen(cur);
  if (k === 'more') { more = true; detail(cur, true); }
  if (k === 'rm') { const a = S.assets.find(x => x.id === cur); S.assets = S.assets.filter(x => x.id !== cur); save(); close(); render(); toast(a.name + ' verwijderd', () => { S.assets.push(a); save(); render(); refresh(); }); }
  if (k === 'undo') { const f = undo; hideToast(); f && f(); }
  if (k === 'import') $('file').click();
  if (k === 'export') { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(S, null, 2)], { type: 'application/json' })); a.download = 'portfolio-' + today() + '.json'; a.click(); }
});
$('add').onclick = () => S.tab === 's' ? potForm() : addForm(); $('mn').onclick = menu;
$('rf').onclick = () => refresh(true);
$('rf').innerHTML = SV('<path d="M20 11a8 8 0 0 0-14.9-3M4 4v4h4M4 13a8 8 0 0 0 14.9 3M20 20v-4h-4"/>');
$('mn').innerHTML = SV('<circle cx="5" cy="12" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="19" cy="12" r="1.2"/>');
const sm_ = o => { $('smenu').hidden = !o; $('sbtn').setAttribute('aria-expanded', o); };
$('sbtn').onclick = e => { e.stopPropagation(); sm_($('smenu').hidden); };
$('smenu').onclick = e => { e.stopPropagation(); const b = e.target.closest('[data-s]'); if (!b) return; S.sort = b.dataset.s; save(); sm_(false); render(); };
document.addEventListener('click', () => sm_(false));
$('ey').onclick = () => { S.hide = !S.hide; save(); render(); };

function submitForm(f) {
  const k = f.dataset.form, d = Object.fromEntries(new FormData(f));
  const say = t => { let m = f.querySelector('.msg'); if (!m) { m = document.createElement('p'); m.className = 'hint msg'; m.style.color = 'var(--down)'; f.querySelector('.btn').before(m); } m.textContent = t; };
  if (k === 'pot' || k === 'potmove') return potSubmit(k, d, say);
  if (k === 'asset') {
    const eu0 = val(d.eur), p0 = val(d.p) || (d.kind === 'manual' ? 1 : 0);
    if (!d.name.trim()) return say('Vul een naam in.');
    if (d.kind !== 'manual' && !d.sym.trim()) return say('Vul een symbool in.');
    if ((d.eur.trim() || d.p.trim()) && !(eu0 > 0 && p0 > 0)) return say('Vul bedrag én koers in, of laat beide leeg.');
    const a = { id: uid(), name: d.name.trim(), kind: d.kind, sym: (d.sym || '').trim().toUpperCase(), buys: [], px: d.kind === 'manual' ? 1 : null };
    const q = d.kind === 'stock', n = val(d.eur), p = val(d.p) || (d.kind === 'manual' ? 1 : 0), eu = q ? n * p : n, buy = n > 0 && p > 0 ? { id: uid(), d: today(), eur: eu, u: q ? n : eu / p } : null;
    const ex = S.assets.find(x => akey(x) === akey(a));
    if (ex) {
      if (!buy) { ed = null; return detail(ex.id); }
      ex.buys.push(buy); save(); render(); close(); refresh();
      return toast('Toegevoegd aan ' + ex.name, () => { ex.buys = ex.buys.filter(b => b !== buy); save(); render(); });
    }
    if (buy) a.buys.push(buy);
    S.assets.push(a); save(); render(); close(); refresh();
  }
  if (k === 'buy') {
    let a = S.assets.find(x => x.id === cur), q = a.kind === 'stock', n = val(q ? d.q : d.eur), p = val(d.p), tot = q ? val(d.tot) : NaN, hasTot = q && tot > 0, fee = hasTot ? tot - n * p : 0, eu = q ? (hasTot ? tot : n * p) : n, u = q ? n : n / p;
    if (!(n > 0 && p > 0)) return say(n > 0 ? 'Vul de koers van je aankoop in.' : q ? 'Vul een aantal in.' : 'Vul een bedrag in.');
    if (hasTot && fee < -0.005) return say('Het afgeschreven bedrag is lager dan aantal × koers. Controleer de cijfers.');
    if (fee < 0) fee = 0;
    const af = q ? Math.max(val(d.af) || 0, 0) : 0; fee += af; eu += af;
    const eb = ed && a.buys.find(b => b.id === ed); if (eb) Object.assign(eb, { d: d.d, eur: eu, u, fee, af }); else a.buys.push({ id: uid(), d: d.d, eur: eu, u, fee, af }); ed = null; save(); render(); detail(cur);
  }
  if (k === 'px') { const p = val(d.px); if (!(p > 0)) return; S.assets.find(x => x.id === cur).px = p; save(); render(); }
}
document.addEventListener('submit', e => { e.preventDefault(); submitForm(e.target); });

$('file').onchange = e => {
  const r = new FileReader(); r.onload = () => {
    try { const j = JSON.parse(r.result); if (!Array.isArray(j.assets)) throw 0; if (confirm('Je huidige gegevens vervangen door deze back-up?')) { S = j; migrate(); mergePots(); close(); render(); refresh(); } }
    catch (x) { alert('Dit bestand is geen geldige back-up.'); }
  }; r.readAsText(e.target.files[0]); e.target.value = '';
};

document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });
setInterval(refresh, 60000);
/* ───── spaargeld ───── */
const PIDEE = ['Buffer', 'Eigen inbreng huis', 'Reisspaarpot'];
const PKLEUR = ['#4285f4', '#f4a62a', '#0f9d58', '#9b59d0', '#e8605a', '#14a7b8'];
const bedrag = v => { v = String(v || '').trim().replace(/[\s€]/g, ''); return val(/^\d{1,3}(\.\d{3})+$/.test(v) ? v.replace(/\./g, '') : v); };
const pkey = n => String(n).trim().toLowerCase();
/* dubbele potten van vroeger samenvoegen */
function mergePots() { const seen = {}; S.pots = (S.pots || []).filter(p => { const f = seen[pkey(p.name)]; if (!f) { seen[pkey(p.name)] = p; return true; } f.moves.push(...p.moves); return false; }); save(); }
const saldo = p => p.moves.reduce((s, m) => s + m.eur, 0);
const verschil = p => { const m = p.moves.slice().sort((a, b) => a.d.localeCompare(b.d)); if (m.length < 2) return '<small>Nog geen wijziging</small>'; const x = m[m.length - 1].eur; return `<small class="${cls(x)}">${sg(x)}</small>`; };
const pots = () => S.pots || (S.pots = []);
const getPot = () => pots().find(p => p.id === cur);
const kop = (titel, sub) => `<div class="ch"><div><h2>${titel}</h2>${sub ? `<span class="sub">${sub}</span>` : ''}</div><button class="ib" data-x="close" aria-label="Sluiten">✕</button></div>`;

function renderTabs() {
  const s = S.tab === 's';
  $('scr-b').hidden = s; $('scr-s').hidden = !s; $('rf').hidden = s; $('sync').hidden = s;
  if (!$('ssync')) $('sync').insertAdjacentHTML('afterend', '<span id="ssync"></span>');
  const laatst = pots().flatMap(p => p.moves).filter(m => m.eur > 0).reduce((d, m) => m.d > d ? m.d : d, '');
  $('ssync').hidden = !s; $('ssync').textContent = laatst ? 'Laatst toegevoegd ' + fdate(laatst) : '';
  $('add').setAttribute('aria-label', s ? 'Spaarpot toevoegen' : 'Asset toevoegen');
  document.querySelectorAll('[data-tab]').forEach(b => { const on = (b.dataset.tab === 's') === s; b.classList.toggle('on', on); b.setAttribute('aria-current', on ? 'page' : 'false'); });
  const L = pots().slice().sort((a, b) => saldo(b) - saldo(a)), tot = L.reduce((t, p) => t + saldo(p), 0);
  L.forEach(p => { if (!p.c) { p.c = PKLEUR.find(c => !pots().some(x => x.c === c)) || PKLEUR[pots().indexOf(p) % PKLEUR.length]; save(); } });
  const pcs = x => x > 0 && x < 1 ? '<1%' : nf({ maximumFractionDigits: 0 }).format(x) + '%';
  const pos = L.filter(p => saldo(p) > 0), top = pos.length > 4 ? pos.slice(0, 3) : pos, over = pos.slice(top.length).reduce((t, p) => t + saldo(p), 0);
  $('scr-s').innerHTML = `<div class="hero"><small>Totaal spaargeld</small><div class="big">${eur(tot)}</div><div class="stats"><div class="st"><small>Inclusief beleggingen</small><div class="pl sv">${eur(tot + S.assets.reduce((t, a) => { const c = calc(a); return t + (c.v ?? c.inv); }, 0))}</div></div></div></div>`
    + (L.length > 1 && tot > 0 ? `<div class="bar">${pos.map(p => `<i style="flex:${saldo(p)};background:${p.c}" title="${esc(p.name)} ${pcs(saldo(p) / tot * 100)}"></i>`).join('')}</div>
      <div class="lgd">${top.map(p => `<span><i style="background:${p.c}"></i>${esc(p.name)} ${pcs(saldo(p) / tot * 100)}</span>`).join('')}${over > 0 ? `<span><i style="background:var(--mute);opacity:.5"></i>Overig ${pcs(over / tot * 100)}</span>` : ''}</div>` : '')
    + (L.length ? '<div class="pots">' + L.map(p => `<button class="row" data-pot="${p.id}"><span class="lg t" style="--c:${p.c}">${esc(p.name.slice(0, 2).toUpperCase())}</span><span class="m"><b>${esc(p.name)}</b>${verschil(p)}</span><span class="r"><b>${eur(saldo(p))}</b></span></button>`).join('') + '</div>'
      : '<div class="empty">Nog geen spaarpotten.<br>Tik op + om je eerste toe te voegen.</div>');
}

/* nieuwe pot, of naam en doel wijzigen */
function potForm(p) {
  cur = p ? p.id : null;
  open(`${kop(p ? 'Spaarpot wijzigen' : 'Spaarpot toevoegen')}
  <form data-form="pot" novalidate>
    ${p ? '' : `<div class="chips">${PIDEE.map(n => `<button type="button" class="chip" data-idee="${n}">${n}</button>`).join('')}</div>`}
    <label>Naam<input name="name" value="${p ? esc(p.name) : ''}"></label>
    ${p ? '' : '<label>Bedrag (€, optioneel)<input name="start" inputmode="decimal"></label>'}
    <button class="btn">${p ? 'Opslaan' : 'Toevoegen'}</button></form>`, 'potform');
}

function potDetail() {
  const p = getPot(); if (!p) return close();
  const rows = p.moves.slice().sort((a, b) => b.d.localeCompare(a.d)).map(m => `<div class="buy plain"><span class="bd">${fdate(m.d)}</span><span class="bv ${cls(m.eur)}">${sg(m.eur)}</span><button data-mdel="${m.id}" aria-label="Verwijderen">✕</button></div>`).join('');
  open(`${kop(esc(p.name))}
  <div class="big">${eur(saldo(p))}</div>
  <form data-form="potmove" novalidate>
    <div class="two"><label>Bedrag (€)<input name="eur" inputmode="decimal"></label><label>Datum<input type="date" name="d" value="${today()}" max="${today()}"></label></div>
    <label>Actie<select name="richting"><option value="1">Storten</option><option value="-1">Opnemen</option></select></label>
    <button class="btn">Opslaan</button></form>
  <h3>Verrichtingen</h3>${rows || '<p class="hint">Nog geen verrichtingen.</p>'}
  <button class="lnk" data-pa="edit">Naam wijzigen</button><button class="lnk dl" data-pa="rm">Spaarpot verwijderen</button>`, 'pot');
}

function potSubmit(k, d, say) {
  if (k === 'pot') {
    const name = d.name.trim(), start = bedrag(d.start);
    if (!name) return say('Vul een naam in.');
    if ((d.start || '').trim() && !(start >= 0)) return say('Controleer het bedrag.');
    let p = getPot();
    const ex = pots().find(x => x !== p && pkey(x.name) === pkey(name));
    if (ex && p) return say('Er bestaat al een pot met deze naam.');
    if (ex) {
      cur = ex.id;
      if (!(start > 0)) return potDetail();
      const m = { id: uid(), d: today(), eur: start }; ex.moves.push(m); save(); close(); renderTabs();
      return toast('Toegevoegd aan ' + ex.name, () => { ex.moves = ex.moves.filter(x => x !== m); save(); renderTabs(); });
    }
    if (p) Object.assign(p, { name });
    else { p = { id: uid(), name, moves: start > 0 ? [{ id: uid(), d: today(), eur: start }] : [] }; pots().push(p); cur = p.id; }
  } else {
    const p = getPot(), n = bedrag(d.eur) * d.richting;
    if (!n) return say('Vul een bedrag in.');
    if (!d.d) return say('Kies een datum.');
    if (saldo(p) + n < -0.005) return say('Er staat niet genoeg in deze pot.');
    p.moves.push({ id: uid(), d: d.d, eur: n });
  }
  save(); renderTabs(); potDetail();
}

document.addEventListener('click', e => {
  const t = e.target, q = s => t.closest(s);
  let b;
  if ((b = q('[data-tab]'))) { S.tab = b.dataset.tab; save(); hideToast(); renderTabs(); return scrollTo(0, 0); }
  if ((b = q('[data-pot]'))) { cur = b.dataset.pot; return potDetail(); }
  if ((b = q('[data-idee]'))) { b.closest('form').elements.name.value = b.dataset.idee; return; }
  if ((b = q('[data-mdel]'))) { const p = getPot(), m = p.moves.find(x => x.id === b.dataset.mdel); p.moves = p.moves.filter(x => x !== m); save(); renderTabs(); potDetail(); return toast('Verrichting verwijderd', () => { p.moves.push(m); save(); renderTabs(); if (cur === p.id) potDetail(); }); }
  if ((b = q('[data-pa]'))) {
    const p = getPot();
    if (b.dataset.pa === 'edit') return potForm(p);
    const i = pots().indexOf(p); pots().splice(i, 1); save(); close(); renderTabs(); toast(p.name + ' verwijderd', () => { pots().splice(i, 0, p); save(); renderTabs(); });
  }
});

mergePots(); lbl(); render(); refresh();