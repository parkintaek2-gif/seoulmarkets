#!/usr/bin/env node
// ga4-direct-detail.mjs — read-only: what the "(direct)" users of one host look like on one day (country, device, landing page, time, new vs returning).
// usage: node scripts/ga4-direct-detail.mjs <host> [daysAgo=0]
import fs from 'node:fs';
import { 토큰받기 } from './ga4-report.mjs';
const host = process.argv[2] || 'klifemap.ai';
const ago = (process.argv[3] || '0') + 'daysAgo';
const property = process.env.GA4_PROPERTY || '549135289';
const envText = fs.existsSync('C:/Users/User/Documents/GitHub/dataeconomics/.env') ? fs.readFileSync('C:/Users/User/Documents/GitHub/dataeconomics/.env', 'utf8') : '';
const line = envText.split('\n').find((l) => l.trim().startsWith('GOOGLE_APPLICATION_CREDENTIALS')) || '';
const keyFile = process.env.GOOGLE_APPLICATION_CREDENTIALS || line.slice(line.indexOf('=') + 1).trim().split('"').join('').split("'").join('');
const token = await 토큰받기(JSON.parse(fs.readFileSync(keyFile, 'utf8')), 'https://www.googleapis.com/auth/analytics.readonly');
const run = async (dims) => {
  const r = await fetch('https://analyticsdata.googleapis.com/v1beta/properties/' + property + ':runReport', { method: 'POST', headers: { authorization: 'Bearer ' + token, 'content-type': 'application/json' },
    body: JSON.stringify({ dateRanges: [{ startDate: ago, endDate: ago }], dimensions: dims.map((name) => ({ name })), metrics: [{ name: 'totalUsers' }, { name: 'userEngagementDuration' }, { name: 'screenPageViews' }],
      dimensionFilter: { andGroup: { expressions: [ { filter: { fieldName: 'hostName', stringFilter: { matchType: 'CONTAINS', value: host } } }, { filter: { fieldName: 'sessionSource', stringFilter: { value: '(direct)' } } } ] } }, limit: 500 }) });
  const j = await r.json(); if (!r.ok) throw new Error(JSON.stringify(j).slice(0, 300));
  return (j.rows || []).map((x) => [...x.dimensionValues.map((d) => d.value), ...x.metricValues.map((m) => Number(m.value))]).sort((a, b) => b[dims.length] - a[dims.length]);
};
console.log(host + ' · ' + ago + ' · direct only (users | seconds per user | page views)');
for (const d of ['country', 'deviceCategory', 'newVsReturning', 'landingPage']) {
  console.log('\n' + d);
  for (const [k, u, s, v] of (await run([d])).slice(0, 12)) console.log('  ' + k.slice(0, 60) + ' | ' + u + ' | ' + Math.round(s / Math.max(1, u)) + 's | ' + v);
}
