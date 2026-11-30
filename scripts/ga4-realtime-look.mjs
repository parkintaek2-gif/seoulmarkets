#!/usr/bin/env node
// ga4-realtime-look.mjs — realtime: active users in the last 30 minutes by minutes-ago, page title and country (to see that analytics is still receiving visitors).
// usage: node scripts/ga4-realtime-look.mjs [title filter, e.g. KLifeMap]
import fs from 'node:fs';
import { 토큰받기 } from './ga4-report.mjs';
const property = process.env.GA4_PROPERTY || '549135289';
const envText = fs.existsSync('C:/Users/User/Documents/GitHub/dataeconomics/.env') ? fs.readFileSync('C:/Users/User/Documents/GitHub/dataeconomics/.env', 'utf8') : '';
const keyFile = process.env.GOOGLE_APPLICATION_CREDENTIALS || ((envText.match(/^GOOGLE_APPLICATION_CREDENTIALS[ \t]*=[ \t]*(.+)$/m) || [])[1] || '').trim().replace(/^["']|["']$/g, '');
const token = await 토큰받기(JSON.parse(fs.readFileSync(keyFile, 'utf8')), 'https://www.googleapis.com/auth/analytics.readonly');
const r = await fetch('https://analyticsdata.googleapis.com/v1beta/properties/' + property + ':runRealtimeReport', { method: 'POST', headers: { authorization: 'Bearer ' + token, 'content-type': 'application/json' },
  body: JSON.stringify({ dimensions: ['minutesAgo', 'unifiedScreenName', 'country', 'deviceCategory'].map((name) => ({ name })), metrics: [{ name: 'activeUsers' }, { name: 'screenPageViews' }], limit: 200 }) });
const j = await r.json(); if (!r.ok) throw new Error(JSON.stringify(j).slice(0, 300));
const f = process.argv[2];
const rows = (j.rows || []).map((x) => [...x.dimensionValues.map((d) => d.value), ...x.metricValues.map((m) => m.value)]).filter((x) => !f || x[1].includes(f)).sort((a, b) => Number(a[0]) - Number(b[0]));
console.log('minutes ago | title | country | device | users | views  (' + rows.length + ' rows)');
for (const x of rows.slice(0, 40)) console.log(x.map((v) => String(v).slice(0, 60)).join(' | '));
