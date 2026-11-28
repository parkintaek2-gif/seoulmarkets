#!/usr/bin/env node
// jb-cms-form-look.mjs — read-only look at a CMS article edit form: prints the markup around a given word
// (default: the related-articles block) and the form fields whose name matches. Does not save anything.
// usage: node scripts/jb-cms-form-look.mjs <idxno> [word] [fieldNameRegex]
import { 새탭에서, 자리잡기, 재기 } from './lib/cdp.mjs';
const id = process.argv[2];
const word = process.argv[3] || '관련기사';
const re = process.argv[4] || 'relat|rel_|link';
if (!/^[0-9]{6,9}$/.test(id || '')) { console.error('usage: node scripts/jb-cms-form-look.mjs <idxno> [word] [fieldNameRegex]'); process.exit(1); }
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
await 새탭에서('https://cms.jbnews.com/news/adminArticleWriteForm.html?mode=modify&idxno=' + id, async (c) => {
  try { await c.보내기('Page.enable', {}, 8000); c.듣기('Page.javascriptDialogOpening', () => { c.보내기('Page.handleJavaScriptDialog', { accept: true }, 8000).catch(() => {}); }); } catch { /* no dialog support */ }
  await 자리잡기(c, { 최대: 45000 }); await wait(5000);
  const js = `(() => {
    window.onbeforeunload = null;
    const word = ${JSON.stringify(word)}; const re = new RegExp(${JSON.stringify(re)}, 'i');
    const hits = [...document.querySelectorAll('*')].filter((e) => e.children.length < 40 && (e.textContent || '').includes(word)).sort((a, b) => a.outerHTML.length - b.outerHTML.length);
    const small = hits[0];
    let box = small; for (let i = 0; i < 5 && box && box.parentElement && box.outerHTML.length < 2500; i += 1) box = box.parentElement;
    const fields = [...document.querySelectorAll('input,select,textarea,button,a')].filter((e) => re.test(e.name || '') || re.test(e.id || '') || re.test(e.className || '') || re.test(e.getAttribute('onclick') || '') || re.test(e.getAttribute('href') || ''))
      .map((e) => e.tagName + ' name=' + (e.name || '') + ' id=' + (e.id || '') + ' class=' + String(e.className || '').slice(0, 50) + ' type=' + (e.type || '') + ' value=' + String(e.value || '').slice(0, 60) + ' onclick=' + String(e.getAttribute('onclick') || '').slice(0, 100) + ' href=' + String(e.getAttribute('href') || '').slice(0, 100) + ' text=' + (e.textContent || '').trim().slice(0, 30));
    return JSON.stringify({ at: location.href, count: hits.length, html: box ? box.outerHTML.replace(/\\s+/g, ' ').slice(0, 5000) : '', fields: fields.slice(0, 40) });
  })()`;
  const r = JSON.parse(String(await 재기(c, js, 25000)));
  console.log('AT ' + r.at + ' · hits ' + r.count);
  console.log(r.html);
  console.log('---- fields');
  for (const f of r.fields) console.log(f);
});
