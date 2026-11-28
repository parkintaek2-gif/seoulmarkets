#!/usr/bin/env node
// ga4-klm-lang-traffic.mjs — KLifeMap, last N days: sessions that LANDED on a ?lang=en|zh|ja address (and English content posts "-en"),
// by language and by source, plus the top landing pages. Host is fixed to klifemap.ai.
// usage: node scripts/ga4-klm-lang-traffic.mjs [days=28]
import fs from 'node:fs';
import { 토큰받기 } from './ga4-report.mjs';
const days = Number(process.argv[2] || 28);
const envText = fs.existsSync('C:/Users/User/Documents/GitHub/dataeconomics/.env') ? fs.readFileSync('C:/Users/User/Documents/GitHub/dataeconomics/.env', 'utf8') : '';
const keyFile = process.env.GOOGLE_APPLICATION_CREDENTIALS || ((envText.match(/^GOOGLE_APPLICATION_CREDENTIALS[ \t]*=[ \t]*(.+)$/m) || [])[1] || '').trim().replace(/^["']|["']$/g, '');
const token = await 토큰받기(JSON.parse(fs.readFileSync(keyFile, 'utf8')), 'https://www.googleapis.com/auth/analytics.readonly');
const res = await fetch('https://analyticsdata.googleapis.com/v1beta/properties/549135289:runReport', {
  method: 'POST', headers: { authorization: 'Bearer ' + token, 'content-type': 'application/json' },
  body: JSON.stringify({ dateRanges: [{ startDate: days + 'daysAgo', endDate: 'today' }], dimensions: [{ name: 'landingPagePlusQueryString' }, { name: 'sessionSource' }, { name: 'sessionMedium' }, { name: 'country' }], metrics: [{ name: 'totalUsers' }, { name: 'sessions' }], limit: 50000,
    dimensionFilter: { filter: { fieldName: 'hostName', stringFilter: { matchType: 'EXACT', value: 'klifemap.ai' } } } }),
});
const j = await res.json();
if (!res.ok) { console.log('GA4 error ' + res.status + ' ' + JSON.stringify(j).slice(0, 300)); process.exit(1); }
const rows = (j.rows || []).map((r) => ({ page: r.dimensionValues[0].value, src: r.dimensionValues[1].value + ' / ' + r.dimensionValues[2].value, country: r.dimensionValues[3].value, users: Number(r.metricValues[0].value) }));
const langOf = (p) => (p.match(/[?&]lang=(en|zh|ja)/) || p.match(/\/articles\/(en|zh|ja)-/) || (/-en(\?|$)/.test(p) ? [0, 'en'] : null) || [])[1];
const sum = (list, key) => { const m = new Map(); for (const r of list) m.set(key(r), (m.get(key(r)) || 0) + r.users); return [...m.entries()].sort((a, b) => b[1] - a[1]); };
const all = rows.reduce((a, r) => a + r.users, 0);
const foreign = rows.filter((r) => langOf(r.page));
console.log('klifemap.ai, ' + days + ' days — all landing users ' + all + ' · landed on a foreign-language address ' + foreign.reduce((a, r) => a + r.users, 0));
for (const l of ['en', 'zh', 'ja']) {
  const part = foreign.filter((r) => langOf(r.page) === l);
  console.log('\n[' + l + '] users ' + part.reduce((a, r) => a + r.users, 0));
  console.log('  sources: ' + sum(part, (r) => r.src).slice(0, 8).map(([k, v]) => k + ' ' + v).join(' · '));
  console.log('  countries: ' + sum(part, (r) => r.country).slice(0, 6).map(([k, v]) => k + ' ' + v).join(' · '));
  console.log('  pages: ' + sum(part, (r) => r.page.split('&')[0]).slice(0, 8).map(([k, v]) => k + ' ' + v).join(' · '));
}
const search = rows.filter((r) => /organic/.test(r.src) || /search|duckduckgo|bing|yahoo|ecosia/.test(r.src));
console.log('\nsearch engines for the whole site: ' + sum(search, (r) => r.src).slice(0, 10).map(([k, v]) => k + ' ' + v).join(' · '));
