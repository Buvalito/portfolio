'use strict';
/* Koersen ophalen. Geeft { p: prijs in EUR } terug; getPx(asset) is de enige functie die app.js gebruikt. */
/* ───── koersen: crypto via Bitvavo/Coinbase, aandelen en ETF's snel via Yahoo/Stooq + cache ───── */

const CACHE_KEY = 'portfolio_px_cache_v2';
const TIMEOUT_MS = 2200;
const WORKER = 'https://koersen.oriroggemans.workers.dev'; // jouw URL

const loadCache = () => {
  try {
    return JSON.parse(localStorage.getItem(CACHE_KEY) || '{}');
  } catch {
    return {};
  }
};

const saveCache = (key, p) => {
  try {
    const cache = loadCache();
    cache[key] = { p, ts: Date.now() };
    localStorage.setItem(CACHE_KEY, JSON.stringify(cache));
  } catch {}
};

const readCache = keys => {
  const cache = loadCache();
  for (const k of keys) {
    const entry = cache[k];
    if (entry && typeof entry.p === 'number' && Number.isFinite(entry.p) && entry.p > 0) {
      return entry.p;
    }
  }
  return null;
};

const isPosNum = v => typeof v === 'number' && Number.isFinite(v) && v > 0;

const fetchText = (url, ms = TIMEOUT_MS) => {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), ms);
  return fetch(url, { signal: ctrl.signal, cache: 'no-store' })
    .then(res => {
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return res.text();
    })
    .finally(() => clearTimeout(timer));
};

const fetchJson = (url, ms = TIMEOUT_MS) => fetchText(url, ms).then(t => JSON.parse(unwrap(t)));

/* Eerste geldige positieve prijs wint direct; wacht niet op trage/geblokkeerde bronnen */
const firstValid = promises => new Promise((resolve, reject) => {
  if (!promises.length) return reject(new Error('Geen bronnen'));
  let remaining = promises.length;
  let settled = false;

  const onFail = () => {
    if (settled) return;
    if (--remaining === 0) {
      settled = true;
      reject(new Error('Alle bronnen mislukt'));
    }
  };

  for (const p of promises) {
    Promise.resolve(p)
      .then(val => {
        const px = typeof val === 'number' ? val : val && val.p;
        if (!settled && isPosNum(px)) {
          settled = true;
          resolve({ p: px });
        } else {
          onFail();
        }
      })
      .catch(onFail);
  }
});

/* Alleen de snelste routes voor browser-fetch; te veel vrije proxies veroorzaken wachttijd */
const proxyUrls = url => {
  const enc = encodeURIComponent(url);
  return [
    url,
    'https://corsproxy.io/?url=' + enc,
    'https://api.allorigins.win/raw?url=' + enc,
    'https://api.codetabs.com/v1/proxy?quest=' + enc
  ];
};

const unwrap = text => {
  const s = String(text || '').trim();
  if (s.startsWith('{')) {
    const obj = JSON.parse(s);
    if (typeof obj.contents === 'string') return obj.contents;
  }
  return s;
};

const parseYahoo = raw => {
  const data = JSON.parse(unwrap(raw));
  const res = data && data.chart && Array.isArray(data.chart.result) ? data.chart.result[0] : null;
  if (!res) return NaN;

  const metaPx = Number(res.meta && res.meta.regularMarketPrice);
  if (isPosNum(metaPx)) return metaPx;

  const closes = res.indicators && res.indicators.quote && res.indicators.quote[0] && res.indicators.quote[0].close;
  if (Array.isArray(closes)) {
    for (let i = closes.length - 1; i >= 0; i--) {
      const v = Number(closes[i]);
      if (isPosNum(v)) return v;
    }
  }
  return NaN;
};

const parseStooq = raw => {
  const lines = unwrap(raw).trim().split(/\r?\n/).slice(1);
  for (let i = lines.length - 1; i >= 0; i--) {
    const closePx = Number((lines[i].split(',')[4] || '').trim());
    if (isPosNum(closePx)) return closePx;
  }
  return NaN;
};

const yahooTasks = sym => {
  const path = '/v8/finance/chart/' + encodeURIComponent(sym) + '?range=5d&interval=1d';
  const via = host => `${WORKER}/?url=${encodeURIComponent('https://' + host + path)}`;
  return [
    fetchText(via('query1.finance.yahoo.com'), 4000).then(parseYahoo),
    fetchText(via('query2.finance.yahoo.com'), 4000).then(parseYahoo)
  ];
};

const stooqTasks = sym => {
  const url = 'https://stooq.com/q/d/l/?s=' + encodeURIComponent(sym.toLowerCase()) + '&i=d';
  return proxyUrls(url).map(u => fetchText(u).then(parseStooq));
};

const stockCandidates = sym => {
  const clean = String(sym || '').trim().toUpperCase();
  const map = {
    'SPYI.DE': ['SPYI.DE', 'IMIE.DE', 'IMIE.PA', 'IMIE.MI'],
    'IMIE.DE': ['IMIE.DE', 'SPYI.DE', 'IMIE.PA', 'IMIE.MI'],
    'IMIE.PA': ['IMIE.PA', 'IMIE.DE', 'SPYI.DE', 'IMIE.MI']
  };
  return map[clean] || [clean];
};

const getCryptoPx = sym => {
  const s = String(sym || '').trim().toUpperCase();
  return firstValid([
    fetchJson(`https://api.bitvavo.com/v2/ticker/24h?market=${s}-EUR`).then(j => Number(j.last)),
    fetchJson(`https://api.exchange.coinbase.com/products/${s}-EUR/stats`).then(j => Number(j.last)),
    fetchJson(`https://api.bitvavo.com/v2/ticker/price?market=${s}-EUR`).then(j => Number(j.price)),
    fetchJson(`https://api.exchange.coinbase.com/products/${s}-EUR/ticker`).then(j => Number(j.price))
  ]);
};

const getStockPx = sym => {
  const symbols = stockCandidates(sym).slice(0, 2);
  return firstValid(symbols.flatMap(yahooTasks));
};

const getPx = async asset => {
  const sym = String(asset && asset.sym || '').trim().toUpperCase();
  const isCrypto = asset && asset.kind === 'crypto';
  const cacheKeys = isCrypto ? [`crypto:${sym}`] : stockCandidates(sym).map(s => `stock:${s}`);
  const primaryKey = cacheKeys[0];

  /* Als we al een recente cache hebben (< 60s), geef die direct terug voor snelle respons */
  const cache = loadCache();
  const freshEntry = cache[primaryKey];
  if (freshEntry && isPosNum(freshEntry.p) && Date.now() - Number(freshEntry.ts || 0) < 60000) {
    return { p: freshEntry.p };
  }

  try {
    const res = isCrypto ? await getCryptoPx(sym) : await getStockPx(sym);
    saveCache(primaryKey, res.p);
    return { p: res.p };
  } catch (err) {
    const fallback = readCache(cacheKeys);
    if (fallback !== null) return { p: fallback };
    throw err;
  }
};
