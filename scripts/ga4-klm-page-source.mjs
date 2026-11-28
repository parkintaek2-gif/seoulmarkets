#!/usr/bin/env node
// ga4-klm-page-source.mjs — KLifeMap, last 28 days: for landing pages whose path matches a prefix, users by session source.
// usage: node scripts/ga4-klm-page-source.mjs [prefix ...]     default: /unse /horoscope.html /
import { 토큰받기 } from './ga4-report.mjs';
const property = process.env.GA4_PROPERTY || '549135289';
const prefixes = process.argv.slice(2).length ? process.argv.slice(2) : ['/unse', '/horoscope.html', '/'];
import fs from 'node:fs';
// key file location comes from the environment or the repo .env (the value is never printed)
const envText = fs.existsSync('C:/Users/User/Documents/GitHub/dataeconomics/.env') ? fs.readFileSync('C:/Users/User/Documents/GitHub/dataeconomics/.env', 'utf8') : '';
const keyFile = process.env.GOOGLE_APPLICATION_CREDENTIALS || ((envText.match(/^GOOGLE_APPLICATION_CREDENTIALS[ \t]*=[ \t]*(.+)$/m) || [])[1] || '').trim().replace(/^["']|["']$/g, '');
const token = await 토큰받기(JSON.parse(fs.readFileSync(keyFile, 'utf8')), 'https://www.googleapis.com/auth/analytics.readonly');
const res = await fetch('https://analyticsdata.googleapis.com/v1beta/properties/' + property + ':runReport', {
  method: 'POST', headers: { authorization: 'Bearer ' + token, 'content-type': 'application/json' },
  body: JSON.stringify({ dateRanges: [{ startDate: '28daysAgo', endDate: 'today' }], dimensions: [{ name: 'landingPage' }, { name: 'sessionSource' }, { name: 'sessionMedium' }], metrics: [{ name: 'totalUsers' }, { name: 'sessions' }], limit: 20000,
    // the property holds several sites: always restrict to one host (default klifemap.ai, override with GA4_HOST)
    dimensionFilter: { filter: { fieldName: 'hostName', stringFilter: { matchType: 'EXACT', value: process.env.GA4_HOST || 'klifemap.ai' } } } }),
});
const j = await res.json();
if (!res.ok) { console.log('GA4 error ' + res.status + ' ' + JSON.stringify(j).slice(0, 300)); process.exit(1); }
const rows = (j.rows || []).map((r) => ({ page: r.dimensionValues[0].value.split('?')[0], src: r.dimensionValues[1].value + ' / ' + r.dimensionValues[2].value, users: Number(r.metricValues[0].value), sessions: Number(r.metricValues[1].value) }));
for (const p of prefixes) {
  const hit = rows.filter((r) => (p === '/' ? (r.page === '/' || r.page === '/index.html') : r.page.startsWith(p)));
  const by = new Map();
  for (const r of hit) { const o = by.get(r.src) || { users: 0, sessions: 0 }; o.users += r.users; o.sessions += r.sessions; by.set(r.src, o); }
  const total = [...by.values()].reduce((a, b) => a + b.users, 0);
  console.log('\n' + p + ' — users ' + total + ' (sum over sources; a person can be counted in more than one row)');
  for (const [s, o] of [...by.entries()].sort((a, b) => b[1].users - a[1].users).slice(0, 10)) console.log('   ' + String(o.users).padStart(4) + ' users · ' + String(o.sessions).padStart(4) + ' sessions · ' + s);
  if (p.startsWith('/unse')) {
    const pg = new Map(); for (const r of hit) pg.set(r.page, (pg.get(r.page) || 0) + r.users);
    console.log('   pages: ' + [...pg.entries()].sort((a, b) => b[1] - a[1]).map(([k, v]) => k + ' ' + v).join(' · '));
  }
}
