#!/usr/bin/env node
// ga4-klm-source-detail.mjs — KLifeMap, last N days: every session of one source with date, landing page (with query), page referrer, campaign and device.
// usage: node scripts/ga4-klm-source-detail.mjs <source substring> [days=90]
import fs from 'node:fs';
import { 토큰받기 } from './ga4-report.mjs';
const word = (process.argv[2] || '').toLowerCase();
const days = Number(process.argv[3] || 90);
const envText = fs.existsSync('C:/Users/User/Documents/GitHub/dataeconomics/.env') ? fs.readFileSync('C:/Users/User/Documents/GitHub/dataeconomics/.env', 'utf8') : '';
const keyFile = process.env.GOOGLE_APPLICATION_CREDENTIALS || ((envText.match(/^GOOGLE_APPLICATION_CREDENTIALS[ \t]*=[ \t]*(.+)$/m) || [])[1] || '').trim().replace(/^["']|["']$/g, '');
const token = await 토큰받기(JSON.parse(fs.readFileSync(keyFile, 'utf8')), 'https://www.googleapis.com/auth/analytics.readonly');
const run = async (dimensions) => {
  const res = await fetch('https://analyticsdata.googleapis.com/v1beta/properties/549135289:runReport', {
    method: 'POST', headers: { authorization: 'Bearer ' + token, 'content-type': 'application/json' },
    body: JSON.stringify({ dateRanges: [{ startDate: days + 'daysAgo', endDate: 'today' }], dimensions: dimensions.map((name) => ({ name })), metrics: [{ name: 'sessions' }, { name: 'totalUsers' }],
      dimensionFilter: { filter: { fieldName: 'sessionSource', stringFilter: { matchType: 'CONTAINS', value: word, caseSensitive: false } } }, limit: 500 }),
  });
  const j = await res.json();
  if (!res.ok) { console.log('GA4 error ' + res.status + ' ' + JSON.stringify(j).slice(0, 300)); return []; }
  return (j.rows || []).map((r) => r.dimensionValues.map((d) => d.value).concat(r.metricValues.map((m) => m.value)));
};
console.log('date | source / medium | campaign | landing page | sessions | users');
for (const r of (await run(['date', 'sessionSource', 'sessionMedium', 'sessionCampaignName', 'landingPagePlusQueryString'])).sort((a, b) => a[0].localeCompare(b[0]))) console.log(r.slice(0, 1).concat([r[1] + ' / ' + r[2]], r.slice(3)).join(' | '));
console.log('\npage referrer | device | sessions | users');
for (const r of await run(['pageReferrer', 'deviceCategory', 'sessionSource'])) console.log([r[0], r[1], r[3], r[4]].join(' | '));
