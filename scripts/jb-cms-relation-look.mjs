#!/usr/bin/env node
// jb-cms-relation-look.mjs — read-only look at the CMS "related article search" popup: forms, fields, row markup and page scripts.
// usage: node scripts/jb-cms-relation-look.mjs <idxno>
import { 새탭에서, 자리잡기, 재기 } from './lib/cdp.mjs';
const id = process.argv[2];
if (!/^[0-9]{6,9}$/.test(id || '')) { console.error('usage: node scripts/jb-cms-relation-look.mjs <idxno>'); process.exit(1); }
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
await 새탭에서('https://cms.jbnews.com/news/adminFindArticleRelation.html?ridxno=' + id + '&cartnum=look-' + id, async (c) => {
  await 자리잡기(c, { 최대: 45000 }); await wait(3000);
  const js = `(() => {
    const forms = [...document.forms].map((f) => 'FORM name=' + f.name + ' action=' + f.getAttribute('action') + ' method=' + f.method + ' :: ' + [...f.elements].map((e) => e.tagName + ':' + (e.name || e.id) + '=' + String(e.value || '').slice(0, 30) + (e.tagName === 'SELECT' ? '[' + [...e.options].map((o) => o.value + ':' + o.textContent.trim()).join(',').slice(0, 200) + ']' : '')).join(' | '));
    const row = [...document.querySelectorAll('li, tr, .list-block, article')].find((e) => /로또 1252회/.test(e.textContent || '') && e.outerHTML.length < 3000);
    const scripts = [...document.scripts].filter((s) => !s.src).map((s) => s.textContent.replace(/\\s+/g, ' ')).join(' ## ').slice(0, 5000);
    return JSON.stringify({ forms, row: row ? row.outerHTML.replace(/\\s+/g, ' ') : '', scripts });
  })()`;
  const r = JSON.parse(String(await 재기(c, js, 25000)));
  for (const f of r.forms) console.log(f);
  console.log('---- row\n' + r.row);
  console.log('---- scripts\n' + r.scripts);
});
