#!/usr/bin/env node
// ga4-collector-look.mjs — profile of one country's traffic on one host over N days: browser, OS, screen, city, language, hour, landing path group — to tell a collector from people.
// usage: node scripts/ga4-collector-look.mjs <host> <country> [days, default 7]
import fs from 'node:fs';
import { 토큰받기 } from './ga4-report.mjs';
const [, , host, country, d = '7'] = process.argv;
const property = process.env.GA4_PROPERTY || '549135289';
const envText = fs.existsSync('C:/Users/User/Documents/GitHub/dataeconomics/.env') ? fs.readFileSync('C:/Users/User/Documents/GitHub/dataeconomics/.env', 'utf8') : '';
const keyFile = process.env.GOOGLE_APPLICATION_CREDENTIALS || ((envText.match(/^GOOGLE_APPLICATION_CREDENTIALS[ \t]*=[ \t]*(.+)$/m) || [])[1] || '').trim().replace(/^["']|["']$/g, '');
const token = await 토큰받기(JSON.parse(fs.readFileSync(keyFile, 'utf8')), 'https://www.googleapis.com/auth/analytics.readonly');
const eq = (fieldName, value) => ({ filter: { fieldName, stringFilter: { value } } });
const run = async (dims) => {
  const r = await fetch('https://analyticsdata.googleapis.com/v1beta/properties/' + property + ':runReport', { method: 'POST', headers: { authorization: 'Bearer ' + token, 'content-type': 'application/json' },
    body: JSON.stringify({ dateRanges: [{ startDate: d + 'daysAgo', endDate: '1daysAgo' }], dimensions: dims.map((name) => ({ name })), metrics: ['totalUsers', 'sessions', 'screenPageViews', 'userEngagementDuration'].map((name) => ({ name })), dimensionFilter: { andGroup: { expressions: [eq('hostName', host), eq('country', country)] } }, limit: 1000, orderBys: [{ metric: { metricName: 'totalUsers' }, desc: true }] }) });
  const j = await r.json(); if (!r.ok) throw new Error(JSON.stringify(j).slice(0, 300));
  return (j.rows || []).map((x) => [...x.dimensionValues.map((v) => v.value), ...x.metricValues.map((m) => Number(m.value))]);
};
for (const dims of [['browser', 'operatingSystem', 'deviceCategory'], ['screenResolution'], ['city'], ['language'], ['hour'], ['sessionSource'], ['newVsReturning']]) {
  const rows = await run(dims);
  console.log('\n' + dims.join(' / ') + '  (users | sessions | views | engaged seconds)');
  for (const x of rows.slice(0, dims[0] === 'hour' ? 24 : 8)) console.log('  ' + x.join(' | '));
}
const pages = await run(['pagePath']);
const groups = new Map(); for (const [p, u] of pages) { const g = '/' + (p.split('/')[1] || ''); groups.set(g, (groups.get(g) || 0) + u); }
console.log('\npath groups (users): ' + [...groups.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10).map(([g, u]) => g + ' ' + u).join(' · ') + ' · distinct paths ' + pages.length);
