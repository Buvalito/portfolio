'use strict';
/* Koersen ophalen. Geeft { p: prijs in EUR } terug; getPx(asset) is de enige functie die app.js gebruikt. */
/* ───── koersen: crypto via Bitvavo/Coinbase, aandelen en ETF's via Yahoo Finance ───── */
const jget = (u, ms = 5000) => { const c = new AbortController(); setTimeout(() => c.abort(), ms); return fetch(u, { signal: c.signal }).then(r => { if (!r.ok) throw 0; return r.json(); }); };
const first = ps => new Promise((res, rej) => { let n = ps.length; const bad = () => { if (!--n) rej(); }; ps.forEach(p => p.then(v => v && v.p > 0 ? res(v) : bad()).catch(bad)); });
const tget = (u, ms = 5000) => { const c = new AbortController(); setTimeout(() => c.abort(), ms); return fetch(u, { signal: c.signal }).then(r => { if (!r.ok) throw 0; return r.text(); }); };
const proxies = u => { const e = encodeURIComponent(u); return [u, 'https://corsproxy.io/?url=' + e, 'https://api.allorigins.win/raw?url=' + e, 'https://api.allorigins.win/get?url=' + e, 'https://api.codetabs.com/v1/proxy?quest=' + e, 'https://thingproxy.freeboard.io/fetch/' + u]; };
const unwrap = t => { t = t.trim(); if (t.startsWith('{')) { const j = JSON.parse(t); if (j.contents) return j.contents; } return t; };
/* Yahoo is vaak niet rechtstreeks bereikbaar vanuit de browser: daarom meerdere routes tegelijk, plus Stooq als reserve */
const yahoo = s => { const p = '/v8/finance/chart/' + encodeURIComponent(s) + '?range=5d&interval=1d'; return [...proxies('https://query1.finance.yahoo.com' + p), ...proxies('https://query2.finance.yahoo.com' + p).slice(0, 2)].map(u => tget(u).then(t => { const r = JSON.parse(unwrap(t)).chart.result[0]; return { p: +r.meta.regularMarketPrice }; })); };
const stooq = s => proxies('https://stooq.com/q/d/l/?s=' + encodeURIComponent(s.toLowerCase()) + '&i=d').map(u => tget(u).then(t => { const c = unwrap(t).trim().split('\n').slice(1).map(l => +l.split(',')[4]).filter(x => x > 0); return { p: c[c.length - 1] }; }));
const getPx = a => a.kind === 'crypto'
  ? first([jget(`https://api.bitvavo.com/v2/ticker/24h?market=${a.sym}-EUR`).then(j => ({ p: +j.last })), jget(`https://api.exchange.coinbase.com/products/${a.sym}-EUR/stats`).then(j => ({ p: +j.last }))])
    .catch(() => first([jget(`https://api.bitvavo.com/v2/ticker/price?market=${a.sym}-EUR`).then(j => ({ p: +j.price })), jget(`https://api.exchange.coinbase.com/products/${a.sym}-EUR/ticker`).then(j => ({ p: +j.price }))]))
  : first([...yahoo(a.sym), ...stooq(a.sym)]);

