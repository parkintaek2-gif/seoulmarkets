#!/usr/bin/env node
// ga4-landing-by-hour.mjs — read-only: users and page views of one landing page of one host by hour, country, browser and screen size (today by default).
// usage: node scripts/ga4-landing-by-hour.mjs <host> <landing path starts with> [daysAgo=0]
import fs from 'node:fs';
import { 토큰받기 } from './ga4-report.mjs';
const host = process.argv[2] || 'klifemap.ai', begins = process.argv[3] || '/checkout.html', ago = (process.argv[4] || '0') + 'daysAgo';
const property = process.env.GA4_PROPERTY || '549135289';
const envText = fs.existsSync('C:/Users/User/Documents/GitHub/dataeconomics/.env') ? fs.readFileSync('C:/Users/User/Documents/GitHub/dataeconomics/.env', 'utf8') : '';
const line = envText.split('\n').find((l) => l.trim().startsWith('GOOGLE_APPLICATION_CREDENTIALS')) || '';
const keyFile = process.env.GOOGLE_APPLICATION_CREDENTIALS || line.slice(line.indexOf('=') + 1).trim().split('"').join('').split("'").join('');
const token = await 토큰받기(JSON.parse(fs.readFileSync(keyFile, 'utf8')), 'https://www.googleapis.com/auth/analytics.readonly');
const r = await fetch('https://analyticsdata.googleapis.com/v1beta/properties/' + property + ':runReport', { method: 'POST', headers: { authorization: 'Bearer ' + token, 'content-type': 'application/json' },
  body: JSON.stringify({ dateRanges: [{ startDate: ago, endDate: ago }], dimensions: ['hour', 'country', 'browser', 'screenResolution', 'sessionSource'].map((name) => ({ name })), metrics: [{ name: 'totalUsers' }, { name: 'screenPageViews' }],
    dimensionFilter: { andGroup: { expressions: [{ filter: { fieldName: 'hostName', stringFilter: { matchType: 'CONTAINS', value: host } } }, { filter: { fieldName: 'landingPage', stringFilter: { matchType: 'BEGINS_WITH', value: begins } } }] } }, limit: 200 }) });
const j = await r.json(); if (!r.ok) throw new Error(JSON.stringify(j).slice(0, 300));
console.log(host + begins + ' · ' + ago + ' · hour | country | browser | screen | source | users | page views');
for (const x of (j.rows || []).sort((a, b) => a.dimensionValues[0].value.localeCompare(b.dimensionValues[0].value))) console.log([...x.dimensionValues.map((d) => d.value), ...x.metricValues.map((m) => m.value)].join(' | '));
