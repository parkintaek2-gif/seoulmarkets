#!/usr/bin/env node
// ga4-naver-split.mjs — one host, last N days: naver visitors split by source / medium (search vs blog, cafe, etc.), with landing pages for the search part.
// usage: node scripts/ga4-naver-split.mjs [host=klifemap.ai] [days=28]
import { 토큰받기 } from './ga4-report.mjs';
const host = process.argv[2] || 'klifemap.ai', days = Number(process.argv[3] || 28);
const property = process.env.GA4_PROPERTY || '549135289';
import fs from 'node:fs';
// same key handling as scripts/ga4-klm-source-detail.mjs: the key file location comes from the environment or the repo .env (the value is never printed)
const envText = fs.existsSync('C:/Users/User/Documents/GitHub/dataeconomics/.env') ? fs.readFileSync('C:/Users/User/Documents/GitHub/dataeconomics/.env', 'utf8') : '';
const keyFile = process.env.GOOGLE_APPLICATION_CREDENTIALS || ((envText.match(/^GOOGLE_APPLICATION_CREDENTIALS[ \t]*=[ \t]*(.+)$/m) || [])[1] || '').trim().replace(/^["']|["']$/g, '');
const 토큰 = await 토큰받기(JSON.parse(fs.readFileSync(keyFile, 'utf8')), 'https://www.googleapis.com/auth/analytics.readonly');
const run = async (dimensions, extra) => {
  const r = await fetch('https://analyticsdata.googleapis.com/v1beta/properties/' + property + ':runReport', { method: 'POST', headers: { authorization: 'Bearer ' + 토큰, 'content-type': 'application/json' },
    body: JSON.stringify({ dateRanges: [{ startDate: days + 'daysAgo', endDate: 'yesterday' }], dimensions: dimensions.map((name) => ({ name })), metrics: [{ name: 'totalUsers' }, { name: 'sessions' }], limit: 200,
      orderBys: [{ metric: { metricName: 'totalUsers' }, desc: true }],
      dimensionFilter: { andGroup: { expressions: [{ filter: { fieldName: 'hostName', stringFilter: { matchType: 'EXACT', value: host } } }, ...extra] } } }) });
  const j = await r.json(); if (!r.ok) throw new Error(JSON.stringify(j).slice(0, 300));
  return (j.rows || []).map((x) => [...x.dimensionValues.map((d) => d.value), ...x.metricValues.map((m) => Number(m.value))]);
};
const naver = { filter: { fieldName: 'sessionSource', stringFilter: { matchType: 'CONTAINS', value: 'naver', caseSensitive: false } } };
const all = await run(['sessionSource', 'sessionMedium'], [naver]);
console.log(host + ' · last ' + days + ' days · naver sources');
let search = 0, other = 0;
for (const [s, m, u, se] of all) { const isSearch = /search\.naver|^naver$/.test(s) || m === 'organic'; if (isSearch) search += u; else other += u; console.log((isSearch ? 'SEARCH ' : 'OTHER  ') + s + ' / ' + m + ' | users ' + u + ' | sessions ' + se); }
console.log('SUM search ' + search + ' · other ' + other + ' (users are summed per source, one person can be in two rows)');
const total = await run(['hostName'], [naver]);
console.log('distinct naver users ' + (total[0] ? total[0][1] : 0));
const land = await run(['landingPage'], [naver, { orGroup: { expressions: [{ filter: { fieldName: 'sessionSource', stringFilter: { matchType: 'CONTAINS', value: 'search.naver' } } }, { filter: { fieldName: 'sessionMedium', stringFilter: { matchType: 'EXACT', value: 'organic' } } }] } }]);
console.log('search landing pages (top 12):');
for (const [p, u, se] of land.slice(0, 12)) console.log('  ' + u + ' | ' + decodeURIComponent(p).slice(0, 70));
