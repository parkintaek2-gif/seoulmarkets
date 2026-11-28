#!/usr/bin/env node
// jb-naver-exclude-check.mjs — checks whether excluded jbnews articles are really gone from Naver search.
// For each article: searches Naver (web and news tabs) for the exact title and looks for a result LINK to that article number.
// A control search (a live jbnews article given with --control <idxno> "<title>") proves the method can see a listed article.
// usage: node scripts/jb-naver-exclude-check.mjs <ids.tsv> <titles.json> [--control <idxno> "<title>"]
//   titles.json: any JSON in which objects carry the article number ("번호") and a title ("제목"); it is searched recursively.
import fs from 'node:fs';
const ids = fs.readFileSync(process.argv[2], 'utf8').split('\n').map((l) => l.split('\t')[0].trim()).filter((x) => /^[0-9]{6,9}$/.test(x));
const titles = new Map();
const walk = (v) => { if (Array.isArray(v)) v.forEach(walk); else if (v && typeof v === 'object') { const n = String(v['번호'] || v.idxno || ''); const t = v['제목'] || v.title; if (/^[0-9]{6,9}$/.test(n) && typeof t === 'string' && t && !titles.has(n)) titles.set(n, t); Object.values(v).forEach(walk); } };
walk(JSON.parse(fs.readFileSync(process.argv[3], 'utf8')));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
async function look(id, title) {
  const out = {};
  for (const where of ['web', 'news']) {
    const html = await fetch('https://search.naver.com/search.naver?where=' + where + '&query=' + encodeURIComponent('"' + title + '" 중부매일'), { headers: { 'User-Agent': UA, 'Accept-Language': 'ko' } }).then((r) => r.text()).catch(() => '');
    if (!html || html.length < 5000) { out[where] = 'no answer'; continue; }
    const links = [...html.matchAll(/https?:\/\/(?:www\.|m\.)?jbnews\.com\/news\/articleView\.html\?idxno=(\d+)/g)].map((m) => m[1]);
    const naverNews = (html.match(/n\.news\.naver\.com\/(?:mnews\/)?article\/\d+\/\d+/g) || []).length;
    out[where] = links.includes(id) ? 'LINK SHOWN' : 'no link (jbnews links ' + new Set(links).size + ', naver news links ' + naverNews + ')';
    await wait(800);
  }
  return out;
}
const ci = process.argv.indexOf('--control');
if (ci > 0) { const r = await look(process.argv[ci + 1], process.argv[ci + 2]); console.log('CONTROL ' + process.argv[ci + 1] + '\tweb: ' + r.web + '\tnews: ' + r.news); }
let shown = 0, gone = 0, skipped = 0;
for (const id of ids) {
  const t = (titles.get(id) || '').replace(/\s*\([0-9,]+\)\s*(이미지기사|포토|동영상)?\s*$/, '').trim();
  if (!t) { skipped += 1; console.log(id + '\t(no title on record)'); continue; }
  const r = await look(id, t);
  const isShown = r.web === 'LINK SHOWN' || r.news === 'LINK SHOWN';
  if (isShown) shown += 1; else gone += 1;
  console.log(id + '\t' + (isShown ? 'STILL SHOWN' : 'not shown') + '\tweb: ' + r.web + '\tnews: ' + r.news + '\t' + t.slice(0, 40));
  await wait(900);
}
console.log('SUMMARY not shown ' + gone + ' · still shown ' + shown + ' · no title ' + skipped);
