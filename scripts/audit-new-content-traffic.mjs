#!/usr/bin/env node
// audit-new-content-traffic.mjs — for content published since a date: how many of the new pages received a visitor, by source (Singapore and our own check browser left out).
// usage: node scripts/audit-new-content-traffic.mjs <since YYYY-MM-DD> [days back for GA4, default 4]
import fs from 'node:fs';
import { 토큰받기 } from './ga4-report.mjs';
const since = process.argv[2]; const back = Number(process.argv[3] || 4);
const property = process.env.GA4_PROPERTY || '549135289';
const envText = fs.existsSync('C:/Users/User/Documents/GitHub/dataeconomics/.env') ? fs.readFileSync('C:/Users/User/Documents/GitHub/dataeconomics/.env', 'utf8') : '';
const keyFile = process.env.GOOGLE_APPLICATION_CREDENTIALS || ((envText.match(/^GOOGLE_APPLICATION_CREDENTIALS[ \t]*=[ \t]*(.+)$/m) || [])[1] || '').trim().replace(/^["']|["']$/g, '');
const token = await 토큰받기(JSON.parse(fs.readFileSync(keyFile, 'utf8')), 'https://www.googleapis.com/auth/analytics.readonly');
// new pages per site
const klm = JSON.parse(fs.readFileSync('C:/Users/User/Documents/GitHub/klifemap/content/generated-posts.json', 'utf8'));
const klmPosts = (Array.isArray(klm) ? klm : klm.posts || []).filter((p) => String(p.publishAt || p.date || '') >= since && !/-(en|ja|zh)$/.test(p.slug || '')).map((p) => ({ path: '/content/' + p.slug, day: String(p.publishAt || p.date).slice(0, 10) }));
const dir = 'C:/Users/User/Documents/GitHub/dataeconomics/content/articles/';
const smPosts = fs.readdirSync(dir).filter((f) => f.endsWith('.md')).map((f) => { const t = fs.readFileSync(dir + f, 'utf8').slice(0, 900); const d = (t.match(/^(?:pubDate|date|publishedAt):\s*["']?(\d{4}-\d{2}-\d{2})/m) || [])[1] || ''; return { path: '/article/' + f.replace(/\.md$/, ''), day: d }; }).filter((p) => p.day >= since);
const eq = (fieldName, value) => ({ filter: { fieldName, stringFilter: { value } } });
const run = async (host) => {
  const r = await fetch('https://analyticsdata.googleapis.com/v1beta/properties/' + property + ':runReport', { method: 'POST', headers: { authorization: 'Bearer ' + token, 'content-type': 'application/json' },
    body: JSON.stringify({ dateRanges: [{ startDate: back + 'daysAgo', endDate: 'today' }], dimensions: ['pagePath', 'sessionSource', 'country', 'screenResolution'].map((name) => ({ name })), metrics: [{ name: 'totalUsers' }], dimensionFilter: eq('hostName', host), limit: 50000 }) });
  const j = await r.json(); if (!r.ok) throw new Error(JSON.stringify(j).slice(0, 300));
  const m = new Map();
  for (const x of j.rows || []) { const [p, src, c, res] = x.dimensionValues.map((v) => v.value); const u = Number(x.metricValues[0].value);
    if (c === 'Singapore') continue; if ((src === '(direct)' || src === '(not set)') && c === 'South Korea' && res === '1366x768') continue;
    const path = decodeURIComponent(p.split('?')[0]).replace(/\/$/, ''); const o = m.get(path) || { u: 0, src: {} }; o.u += u; o.src[src] = (o.src[src] || 0) + u; m.set(path, o); }
  return m;
};
for (const [name, host, posts] of [['KLifeMap', 'klifemap.ai', klmPosts], ['SeoulMarkets', 'seoulmarkets.com', smPosts]]) {
  const m = await run(host);
  const got = posts.map((p) => ({ ...p, ...(m.get(p.path) || { u: 0, src: {} }) }));
  const withVisit = got.filter((p) => p.u > 0);
  console.log('\n' + name + ' — new pages since ' + since + ': ' + posts.length + ' · pages with at least one visitor: ' + withVisit.length + ' · visitors on them: ' + withVisit.reduce((t, p) => t + p.u, 0));
  const bySrc = {}; for (const p of withVisit) for (const [s, u] of Object.entries(p.src)) bySrc[s] = (bySrc[s] || 0) + u;
  console.log('  by source: ' + Object.entries(bySrc).sort((a, b) => b[1] - a[1]).map(([s, u]) => s + ' ' + u).join(' · '));
  const byDay = {}; for (const p of got) { const d = byDay[p.day] ??= { n: 0, hit: 0, u: 0 }; d.n += 1; if (p.u) d.hit += 1; d.u += p.u; }
  for (const [d, v] of Object.entries(byDay).sort()) console.log('  published ' + d + ': ' + v.n + ' pages · ' + v.hit + ' with a visitor · ' + v.u + ' visitors');
  for (const p of withVisit.sort((a, b) => b.u - a.u).slice(0, 8)) console.log('   ' + p.u + ' | ' + p.path.slice(0, 90) + ' | ' + Object.entries(p.src).map(([s, u]) => s + ' ' + u).join(', '));
}
