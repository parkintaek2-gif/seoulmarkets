#!/usr/bin/env node
// ga4-real-visitors-split.mjs — last 7 full days, per site: all users, users outside Singapore, and those split into direct / not direct, with engaged sessions and mean engagement seconds per session.
// usage: node scripts/ga4-real-visitors-split.mjs [days, default 7]
import fs from 'node:fs';
import { 토큰받기 } from './ga4-report.mjs';
const days = Number(process.argv[2] || 7);
const property = process.env.GA4_PROPERTY || '549135289';
const envText = fs.existsSync('C:/Users/User/Documents/GitHub/dataeconomics/.env') ? fs.readFileSync('C:/Users/User/Documents/GitHub/dataeconomics/.env', 'utf8') : '';
const keyFile = process.env.GOOGLE_APPLICATION_CREDENTIALS || ((envText.match(/^GOOGLE_APPLICATION_CREDENTIALS[ \t]*=[ \t]*(.+)$/m) || [])[1] || '').trim().replace(/^["']|["']$/g, '');
const token = await 토큰받기(JSON.parse(fs.readFileSync(keyFile, 'utf8')), 'https://www.googleapis.com/auth/analytics.readonly');
const sites = { 'klifemap.ai': 'KLifeMap', 'seoulmarkets.com': 'SeoulMarkets', '100yearmap.com': '100yearmap' };
const r = await fetch('https://analyticsdata.googleapis.com/v1beta/properties/' + property + ':runReport', { method: 'POST', headers: { authorization: 'Bearer ' + token, 'content-type': 'application/json' },
  body: JSON.stringify({ dateRanges: [{ startDate: days + 'daysAgo', endDate: '1daysAgo' }], dimensions: ['hostName', 'country', 'sessionSource'].map((name) => ({ name })), metrics: ['totalUsers', 'sessions', 'engagedSessions', 'userEngagementDuration'].map((name) => ({ name })), limit: 10000 }) });
const j = await r.json(); if (!r.ok) throw new Error(JSON.stringify(j).slice(0, 300));
const t = {};
for (const x of j.rows || []) {
  const [host, country, source] = x.dimensionValues.map((d) => d.value); const [u, s, e, d] = x.metricValues.map((m) => Number(m.value));
  const site = sites[host.replace('www.', '')]; if (!site) continue;
  const k = country === 'Singapore' ? 'singapore' : source === '(direct)' || source === '(not set)' ? 'direct' : 'referred';
  const o = (t[site] ??= {})[k] ??= { u: 0, s: 0, e: 0, d: 0 }; o.u += u; o.s += s; o.e += e; o.d += d;
}
console.log('per day over ' + days + ' days — users are summed over country and source rows, so a person seen under two sources is counted twice (upper bound)');
for (const [site, g] of Object.entries(t)) for (const k of ['singapore', 'direct', 'referred']) { const o = g[k]; if (!o) continue;
  console.log(site + ' | ' + k + ' | users/day ' + (o.u / days).toFixed(1) + ' | sessions/day ' + (o.s / days).toFixed(1) + ' | engaged sessions/day ' + (o.e / days).toFixed(1) + ' | seconds per session ' + (o.s ? (o.d / o.s).toFixed(0) : '-')); }
