#!/usr/bin/env node
// check-klm-lang-pages.mjs — audits every ?lang=en|zh|ja address in klifemap.ai/sitemap-lang.xml the way a search crawler receives it:
// status, <html lang>, canonical pointing to itself, <title> and meta description in the target language, share of Hangul in the visible text.
// usage: node scripts/check-klm-lang-pages.mjs [--out report.tsv] [--only en|zh|ja]
// exit code 1 when any address fails
import fs from 'node:fs';
const arg = (n) => (process.argv.includes(n) ? process.argv[process.argv.indexOf(n) + 1] : '');
const UA = 'Mozilla/5.0 (compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm)';
const xml = await fetch('https://klifemap.ai/sitemap-lang.xml', { headers: { 'User-Agent': UA } }).then((r) => r.text());
let urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].replace(/&amp;/g, '&'));
if (arg('--only')) urls = urls.filter((u) => u.includes('lang=' + arg('--only')));
const hangul = (s) => (s.match(/[가-힣]/g) || []).length;
const letters = (s) => (s.match(/[A-Za-z가-힣\u3040-\u30ff\u4e00-\u9fff]/g) || []).length;
const rows = [];
let bad = 0;
for (const u of urls) {
  const lang = (u.match(/lang=([a-z]+)/) || u.match(/\/articles\/(en|zh|ja)-/) || [])[1];
  let status = 0, html = '';
  try { const r = await fetch(u, { headers: { 'User-Agent': UA }, redirect: 'manual' }); status = r.status; html = await r.text(); } catch { status = -1; }
  const htmlLang = (html.match(/<html[^>]*\blang="([^"]+)"/) || [])[1] || '';
  const canonical = ((html.match(/rel="canonical" href="([^"]+)"/) || [])[1] || '').replace(/&amp;/g, '&');
  const title = ((html.match(/<title[^>]*>([^<]*)/) || [])[1] || '').trim();
  const descTag = (html.match(/<meta[^>]*name="description"[^>]*>/i) || [''])[0];
  const desc = ((descTag.match(/\scontent="([^"]*)"/) || [])[1] || '').trim();   // not data-i18n-content="…"
  const pathLang = (u.match(/\/articles\/(en|zh|ja)-\d+\.html/) || [])[1];
  const robots = (html.match(/name="robots" content="([^"]*)"/) || [])[1] || '';
  const text = html.replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<style[\s\S]*?<\/style>/g, ' ').replace(/<[^>]+>/g, ' ');
  const share = letters(text) ? hangul(text) / letters(text) : 0;
  const hreflangSelf = new RegExp('hreflang="' + lang + '"[^>]*href="' + u.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/&/g, '(&amp;|&)') + '"').test(html) || new RegExp('href="' + u.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/&/g, '(&amp;|&)') + '"[^>]*hreflang="' + lang + '"').test(html);
  const problems = [];
  if (status !== 200) problems.push('status ' + status);
  if (htmlLang !== lang && !(lang === 'zh' && /^zh/.test(htmlLang))) problems.push('html lang=' + (htmlLang || 'none'));
  if (canonical !== u) problems.push('canonical ' + (canonical ? canonical.replace('https://klifemap.ai', '') : 'none'));
  if (hangul(title) > 0) problems.push('Korean title');
  if (!desc) problems.push('no description'); else if (hangul(desc) > 0) problems.push('Korean description');
  if (/noindex/i.test(robots)) problems.push('noindex');
  if (share > 0.2) problems.push('Hangul ' + Math.round(share * 100) + '% of text');
  if (!hreflangSelf) problems.push('no self hreflang');
  if (problems.length) bad += 1;
  rows.push([problems.length ? 'BAD' : 'OK', u.replace('https://klifemap.ai', ''), Math.round(share * 100) + '%', title.slice(0, 60), problems.join('; ')]);
}
for (const r of rows.filter((x) => x[0] === 'BAD')) console.log(r.join('\t'));
const by = (l) => rows.filter((r) => r[1].includes('lang=' + l));
for (const l of ['en', 'zh', 'ja']) console.log(l + ': ' + by(l).filter((r) => r[0] === 'OK').length + ' ok / ' + by(l).length);
console.log('TOTAL ' + rows.length + ' · bad ' + bad);
if (arg('--out')) fs.writeFileSync(arg('--out'), rows.map((r) => r.join('\t')).join('\n') + '\n', 'utf8');
process.exit(bad ? 1 : 0);
