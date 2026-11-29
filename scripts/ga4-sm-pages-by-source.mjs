#!/usr/bin/env node
// ga4-sm-pages-by-source.mjs — read-only: for one host, pages by non-direct source over N days (users). Shows where real visitors land.
// usage: node scripts/ga4-sm-pages-by-source.mjs [host=seoulmarkets.com] [days=28]
import fs from 'node:fs';
import { 토큰받기 } from './ga4-report.mjs';
const host = process.argv[2] || 'seoulmarkets.com';
const days = Number(process.argv[3] || 28);
const property = process.env.GA4_PROPERTY || '549135289';
const envText = fs.existsSync('C:/Users/User/Documents/GitHub/dataeconomics/.env') ? fs.readFileSync('C:/Users/User/Documents/GitHub/dataeconomics/.env', 'utf8') : '';
const line = envText.split('\n').find((l) => l.trim().startsWith('GOOGLE_APPLICATION_CREDENTIALS')) || '';
const keyFile = process.env.GOOGLE_APPLICATION_CREDENTIALS || line.slice(line.indexOf('=') + 1).trim().split('"').join('').split("'").join('');
const token = await 토큰받기(JSON.parse(fs.readFileSync(keyFile, 'utf8')), 'https://www.googleapis.com/auth/analytics.readonly');
const r = await fetch('https://analyticsdata.googleapis.com/v1beta/properties/' + property + ':runReport', { method: 'POST', headers: { authorization: 'Bearer ' + token, 'content-type': 'application/json' },
  body: JSON.stringify({ dateRanges: [{ startDate: days + 'daysAgo', endDate: 'today' }], dimensions: [{ name: 'landingPage' }, { name: 'sessionSource' }], metrics: [{ name: 'totalUsers' }, { name: 'userEngagementDuration' }],
    dimensionFilter: { andGroup: { expressions: [ { filter: { fieldName: 'hostName', stringFilter: { matchType: 'CONTAINS', value: host } } }, { notExpression: { filter: { fieldName: 'sessionSource', stringFilter: { value: '(direct)' } } } } ] } }, limit: 2000 }) });
const j = await r.json(); if (!r.ok) throw new Error(JSON.stringify(j).slice(0, 300));
const rows = (j.rows || []).map((x) => ({ page: x.dimensionValues[0].value, src: x.dimensionValues[1].value, users: Number(x.metricValues[0].value), sec: Number(x.metricValues[1].value) }));
const byPage = new Map();
for (const o of rows) { const p = byPage.get(o.page) || { users: 0, sec: 0, src: new Map() }; p.users += o.users; p.sec += o.sec; p.src.set(o.src, (p.src.get(o.src) || 0) + o.users); byPage.set(o.page, p); }
console.log(host + ' · ' + days + ' days · landing pages with non-direct users: ' + byPage.size);
for (const [page, p] of [...byPage.entries()].sort((a, b) => b[1].users - a[1].users).slice(0, 30)) console.log(p.users + ' | ' + Math.round(p.sec / Math.max(1, p.users)) + 's | ' + page.slice(0, 70) + ' | ' + [...p.src.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4).map(([s, u]) => s + ' ' + u).join(' · '));
const bySrc = new Map(); for (const o of rows) bySrc.set(o.src, (bySrc.get(o.src) || 0) + o.users);
console.log('\nsources: ' + [...bySrc.entries()].sort((a, b) => b[1] - a[1]).slice(0, 12).map(([s, u]) => s + ' ' + u).join(' · '));
