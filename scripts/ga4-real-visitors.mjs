#!/usr/bin/env node
// ga4-real-visitors.mjs — daily users per site with the Singapore collector traffic removed (boss 2026-11-30: report real visitors).
// "real" here = GA4 totalUsers whose country is not Singapore, minus users with our own check-browser signature (boss 2026-11-30). Today is left out (partial day). Prints the last N full days, weekly means, and 28-day sources.
// usage: node scripts/ga4-real-visitors.mjs [days, default 56]
import fs from 'node:fs';
import { 토큰받기 } from './ga4-report.mjs';
const days = Number(process.argv[2] || 56);
const byDay = Number((process.argv.find((a) => a.startsWith("--byday=")) || "").slice(8)) || 7;
const property = process.env.GA4_PROPERTY || '549135289';
const envText = fs.existsSync('C:/Users/User/Documents/GitHub/dataeconomics/.env') ? fs.readFileSync('C:/Users/User/Documents/GitHub/dataeconomics/.env', 'utf8') : '';
const keyFile = process.env.GOOGLE_APPLICATION_CREDENTIALS || ((envText.match(/^GOOGLE_APPLICATION_CREDENTIALS[ \t]*=[ \t]*(.+)$/m) || [])[1] || '').trim().replace(/^["']|["']$/g, '');
const token = await 토큰받기(JSON.parse(fs.readFileSync(keyFile, 'utf8')), 'https://www.googleapis.com/auth/analytics.readonly');
const sites = { 'klifemap.ai': 'KLifeMap', 'www.klifemap.ai': 'KLifeMap', 'seoulmarkets.com': 'SeoulMarkets', 'www.seoulmarkets.com': 'SeoulMarkets', '100yearmap.com': '100yearmap', 'www.100yearmap.com': '100yearmap' };
const notSG = { notExpression: { filter: { fieldName: 'country', stringFilter: { value: 'Singapore' } } } };
const run = async (dimensions, start, filter) => {
  const r = await fetch('https://analyticsdata.googleapis.com/v1beta/properties/' + property + ':runReport', { method: 'POST', headers: { authorization: 'Bearer ' + token, 'content-type': 'application/json' },
    body: JSON.stringify({ dateRanges: [{ startDate: start + 'daysAgo', endDate: '1daysAgo' }], dimensions: dimensions.map((name) => ({ name })), metrics: [{ name: 'totalUsers' }], limit: 5000, ...(filter ? { dimensionFilter: filter } : {}) }) });
  const j = await r.json(); if (!r.ok) throw new Error(JSON.stringify(j).slice(0, 300));
  return (j.rows || []).map((x) => [...x.dimensionValues.map((d) => d.value), Number(x.metricValues[0].value)]);
};
const fold = (rows) => { const m = new Map(); for (const [date, host, u] of rows) { const s = sites[host]; if (!s) continue; const k = s + ' ' + date; m.set(k, (m.get(k) || 0) + u); } return m; };
// our own check browser (Chrome 9222 on the office PC): desktop Chrome, 1366x768, South Korea, no referrer. Each check opens a fresh browser context, so GA4 counts every run as a new user.
const eq = (fieldName, value) => ({ filter: { fieldName, stringFilter: { value } } });
const ownCheck = { andGroup: { expressions: [eq('country', 'South Korea'), eq('browser', 'Chrome'), eq('screenResolution', '1366x768'), eq('deviceCategory', 'desktop'), { orGroup: { expressions: [eq('sessionSource', '(direct)'), eq('sessionSource', '(not set)')] } }] } };
const all = fold(await run(['date', 'hostName'], days)), noSG = fold(await run(['date', 'hostName'], days, notSG)), own = fold(await run(['date', 'hostName'], days, ownCheck));
const real = new Map([...noSG.entries()].map(([k, v]) => [k, Math.max(0, v - (own.get(k) || 0))]));
const dates = [...new Set([...all.keys()].map((k) => k.split(' ')[1]))].sort();
for (const s of ['KLifeMap', 'SeoulMarkets', '100yearmap']) {
  console.log('\n' + s + ' — week ending | all users/day | real users/day (Singapore collector and our own check browser removed)');
  for (let i = dates.length; i >= 7; i -= 7) {
    const w = dates.slice(i - 7, i); const a = w.reduce((t, d) => t + (all.get(s + ' ' + d) || 0), 0) / 7, r = w.reduce((t, d) => t + (real.get(s + ' ' + d) || 0), 0) / 7;
    console.log('  ' + w[6] + ' | ' + a.toFixed(1) + ' | ' + r.toFixed(1));
  }
  console.log('  last ' + byDay + ' days by day (real): ' + dates.slice(-byDay).map((d) => d.slice(4) + ' ' + (real.get(s + ' ' + d) || 0)).join(' · '));
}
// where the real visitors came from, last 28 days
const src = new Map();
for (const [host, source, u] of await run(['hostName', 'sessionSource'], 28, notSG)) { const s = sites[host]; if (!s) continue; const m = src.get(s) || new Map(); m.set(source, (m.get(source) || 0) + u); src.set(s, m); }
console.log('\nreal visitors by source, 28 days');
for (const [s, m] of src) console.log('  ' + s + ' | ' + [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, v]) => k + ' ' + v).join(' · '));
const cty = new Map();
for (const [host, country, u] of await run(['hostName', 'country'], 28)) { const s = sites[host]; if (!s) continue; const m = cty.get(s) || new Map(); m.set(country, (m.get(country) || 0) + u); cty.set(s, m); }
console.log('\ncountries, 28 days (all)');
for (const [s, m] of cty) console.log('  ' + s + ' | ' + [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 7).map(([k, v]) => k + ' ' + v).join(' · '));
