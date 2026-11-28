#!/usr/bin/env node
// gsc-klm-lang.mjs — Google Search Console, klifemap.ai: does Google show the foreign-language addresses?
// Prints (1) the sitemaps Google knows with submitted counts, (2) 28-day impressions/clicks split by language of the address,
// (3) the top foreign-language pages and queries. Read-only (webmasters.readonly).
// usage: node scripts/gsc-klm-lang.mjs [days=28]
import { 토큰받기 } from './fetch-gsc.mjs';
const days = Number(process.argv[2] || 28);
const site = encodeURIComponent('sc-domain:klifemap.ai');
const { 토큰 } = await 토큰받기();
const H = { authorization: 'Bearer ' + 토큰, 'content-type': 'application/json' };
const d = (n) => { const t = new Date(Date.now() - n * 86400000); return t.getFullYear() + '-' + String(t.getMonth() + 1).padStart(2, '0') + '-' + String(t.getDate()).padStart(2, '0'); };
const sm = await fetch('https://searchconsole.googleapis.com/webmasters/v3/sites/' + site + '/sitemaps', { headers: H }).then((r) => r.json());
console.log('sitemaps known to Google:');
for (const s of sm.sitemap || []) console.log('  ' + s.path + ' · last read ' + (s.lastDownloaded || '-').slice(0, 10) + ' · errors ' + (s.errors || 0) + ' · ' + (s.contents || []).map((c) => c.type + ' submitted ' + c.submitted + ' indexed ' + (c.indexed ?? '-')).join(', '));
if (!(sm.sitemap || []).length) console.log('  (none) ' + JSON.stringify(sm).slice(0, 200));
const q = async (dimensions, filters) => {
  const r = await fetch('https://searchconsole.googleapis.com/webmasters/v3/sites/' + site + '/searchAnalytics/query', { method: 'POST', headers: H,
    body: JSON.stringify({ startDate: d(days + 2), endDate: d(2), dimensions, rowLimit: 5000, dimensionFilterGroups: filters ? [{ filters }] : undefined }) });
  const j = await r.json(); if (!r.ok) console.log('GSC error ' + r.status + ' ' + JSON.stringify(j).slice(0, 200)); return j.rows || [];
};
const pages = await q(['page']);
const langOf = (p) => (p.match(/[?&]lang=(en|zh|ja)/) || p.match(/\/articles\/(en|zh|ja)-/) || (/-(en|zh|ja)$/.test(p) ? [0, p.match(/-(en|zh|ja)$/)[1]] : null) || [0, 'ko'])[1];
const tot = { ko: [0, 0, 0], en: [0, 0, 0], zh: [0, 0, 0], ja: [0, 0, 0] };
for (const r of pages) { const l = langOf(r.keys[0]); tot[l][0] += 1; tot[l][1] += r.impressions; tot[l][2] += r.clicks; }
console.log('\n' + days + ' days, by language of the address (pages shown at least once · impressions · clicks):');
for (const l of ['ko', 'en', 'zh', 'ja']) console.log('  ' + l + ': ' + tot[l][0] + ' pages · ' + tot[l][1] + ' impressions · ' + tot[l][2] + ' clicks');
const foreign = pages.filter((r) => langOf(r.keys[0]) !== 'ko').sort((a, b) => b.impressions - a.impressions);
console.log('\ntop foreign-language pages:');
for (const r of foreign.slice(0, 12)) console.log('  ' + r.impressions + ' imp · ' + r.clicks + ' clk · pos ' + r.position.toFixed(1) + ' · ' + r.keys[0].replace('https://klifemap.ai', ''));
for (const l of ['en', 'ja', 'zh']) {
  const rows = (await q(['query', 'page'])).filter((r) => langOf(r.keys[1]) === l).sort((a, b) => b.impressions - a.impressions);
  console.log('\ntop queries landing on ' + l + ' addresses: ' + rows.slice(0, 10).map((r) => r.keys[0] + ' (' + r.impressions + '/' + r.clicks + ', pos ' + r.position.toFixed(0) + ')').join(' · '));
}
const countries = (await q(['country'])).sort((a, b) => b.impressions - a.impressions).slice(0, 8);
console.log('\ncountries (all pages): ' + countries.map((r) => r.keys[0] + ' ' + r.impressions + '/' + r.clicks).join(' · '));
