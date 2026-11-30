#!/usr/bin/env node
// ga4-own-checks-look.mjs — per site per day: users whose source is direct/(not set), split by "our check browser" signature (desktop Chrome, 1366x768, South Korea) vs the rest.
// usage: node scripts/ga4-own-checks-look.mjs [days, default 7]
import fs from 'node:fs';
import { 토큰받기 } from './ga4-report.mjs';
const days = Number(process.argv[2] || 7);
const property = process.env.GA4_PROPERTY || '549135289';
const envText = fs.existsSync('C:/Users/User/Documents/GitHub/dataeconomics/.env') ? fs.readFileSync('C:/Users/User/Documents/GitHub/dataeconomics/.env', 'utf8') : '';
const keyFile = process.env.GOOGLE_APPLICATION_CREDENTIALS || ((envText.match(/^GOOGLE_APPLICATION_CREDENTIALS[ \t]*=[ \t]*(.+)$/m) || [])[1] || '').trim().replace(/^["']|["']$/g, '');
const token = await 토큰받기(JSON.parse(fs.readFileSync(keyFile, 'utf8')), 'https://www.googleapis.com/auth/analytics.readonly');
const r = await fetch('https://analyticsdata.googleapis.com/v1beta/properties/' + property + ':runReport', { method: 'POST', headers: { authorization: 'Bearer ' + token, 'content-type': 'application/json' },
  body: JSON.stringify({ dateRanges: [{ startDate: days + 'daysAgo', endDate: '1daysAgo' }], dimensions: ['date', 'hostName', 'country', 'browser', 'screenResolution', 'sessionSource', 'deviceCategory'].map((name) => ({ name })), metrics: ['totalUsers', 'sessions', 'screenPageViews'].map((name) => ({ name })), limit: 50000 }) });
const j = await r.json(); if (!r.ok) throw new Error(JSON.stringify(j).slice(0, 300));
const t = new Map();
for (const x of j.rows || []) {
  const [date, host, country, browser, res, source, dev] = x.dimensionValues.map((d) => d.value); const [u, s, v] = x.metricValues.map((m) => Number(m.value));
  const site = host.replace('www.', ''); if (!['klifemap.ai', 'seoulmarkets.com', '100yearmap.com'].includes(site)) continue;
  if (country === 'Singapore') continue;
  const direct = source === '(direct)' || source === '(not set)';
  const ours = direct && country === 'South Korea' && browser === 'Chrome' && res === '1366x768' && dev === 'desktop';
  const k = site + ' ' + date; const o = t.get(k) || { ours: 0, oursViews: 0, directOther: 0, referred: 0 };
  if (ours) { o.ours += u; o.oursViews += v; } else if (direct) o.directOther += u; else o.referred += u; t.set(k, o);
}
console.log('site date | check-browser signature users (page views) | other direct users | referred users');
for (const [k, o] of [...t.entries()].sort()) console.log(k + ' | ' + o.ours + ' (' + o.oursViews + ') | ' + o.directOther + ' | ' + o.referred);
