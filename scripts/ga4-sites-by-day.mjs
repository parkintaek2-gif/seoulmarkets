#!/usr/bin/env node
// ga4-sites-by-day.mjs — users, sessions and page views per site per day (whole numbers, no averages). Today is a partial day.
// usage: node scripts/ga4-sites-by-day.mjs [days back, default 1 = yesterday and today]
import fs from 'node:fs';
import { 토큰받기 } from './ga4-report.mjs';
const back = Number(process.argv[2] || 1);
const property = process.env.GA4_PROPERTY || '549135289';
// same key handling as scripts/ga4-klm-source-detail.mjs: the key file location comes from the environment or the repo .env (the value is never printed)
const envText = fs.existsSync('C:/Users/User/Documents/GitHub/dataeconomics/.env') ? fs.readFileSync('C:/Users/User/Documents/GitHub/dataeconomics/.env', 'utf8') : '';
const keyFile = process.env.GOOGLE_APPLICATION_CREDENTIALS || ((envText.match(/^GOOGLE_APPLICATION_CREDENTIALS[ \t]*=[ \t]*(.+)$/m) || [])[1] || '').trim().replace(/^["']|["']$/g, '');
const token = await 토큰받기(JSON.parse(fs.readFileSync(keyFile, 'utf8')), 'https://www.googleapis.com/auth/analytics.readonly');
const sites = { 'klifemap.ai': 'KLifeMap', 'www.klifemap.ai': 'KLifeMap', 'seoulmarkets.com': 'SeoulMarkets', 'www.seoulmarkets.com': 'SeoulMarkets', '100yearmap.com': '100yearmap', 'www.100yearmap.com': '100yearmap' };
const run = async (dimensions, extra) => {
  const r = await fetch('https://analyticsdata.googleapis.com/v1beta/properties/' + property + ':runReport', { method: 'POST', headers: { authorization: 'Bearer ' + token, 'content-type': 'application/json' },
    body: JSON.stringify({ dateRanges: [{ startDate: back + 'daysAgo', endDate: 'today' }], dimensions: dimensions.map((name) => ({ name })), metrics: [{ name: 'totalUsers' }, { name: 'sessions' }, { name: 'screenPageViews' }], limit: 1000, ...(extra || {}) }) });
  const j = await r.json(); if (!r.ok) throw new Error(JSON.stringify(j).slice(0, 300));
  return (j.rows || []).map((x) => [...x.dimensionValues.map((d) => d.value), ...x.metricValues.map((m) => Number(m.value))]);
};
const out = new Map();
for (const [date, host, users, sessions, views] of await run(['date', 'hostName'])) {
  const site = sites[host]; if (!site) continue;
  const k = date + ' ' + site; const o = out.get(k) || { date, site, users: 0, sessions: 0, views: 0 };
  o.users += users; o.sessions += sessions; o.views += views; out.set(k, o);
}
console.log('date | site | users | sessions | page views');
for (const o of [...out.values()].sort((a, b) => (a.site + a.date).localeCompare(b.site + b.date))) console.log([o.date, o.site, o.users, o.sessions, o.views].join(' | '));
// where the users came from, per site per day (top sources)
const src = new Map();
for (const [date, host, source, users] of await run(['date', 'hostName', 'sessionSource'])) {
  const site = sites[host]; if (!site) continue;
  const k = date + ' ' + site; const m = src.get(k) || new Map(); m.set(source, (m.get(source) || 0) + users); src.set(k, m);
}
console.log('\ntop sources');
for (const [k, m] of [...src.entries()].sort()) console.log(k + ' | ' + [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([s, u]) => s + ' ' + u).join(' · '));
// country split for the English site (collector check)
console.log('\ncountries');
for (const [date, host, country, users] of (await run(['date', 'hostName', 'country'])).sort((a, b) => (a[0] + a[1]).localeCompare(b[0] + b[1]) || b[3] - a[3])) { if (sites[host] && users >= 5) console.log([date, sites[host], country, users].join(' | ')); }
