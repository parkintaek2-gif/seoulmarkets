#!/usr/bin/env node
// jb-cms-fix.mjs — two small edits on an UNAPPROVED jbnews CMS article. Refuses to touch an approved article.
//   node scripts/jb-cms-fix.mjs <idxno> --paragraph <plan.json>     replace whole paragraphs, then save
//        plan.json: { "title": "<exact title, safety check>", "replace": [ { "startsWith": "...", "text": "..." } ] }
//   node scripts/jb-cms-fix.mjs <idxno> --relation <search word> <idxno> [<idxno>]   add related articles (search by title word)
//   node scripts/jb-cms-fix.mjs <idxno> --look                      print status, paragraphs and related articles
import fs from 'node:fs';
import { 새탭에서, 자리잡기, 재기 } from './lib/cdp.mjs';
const id = process.argv[2];
if (!/^[0-9]{6,9}$/.test(id || '')) { console.error('usage: see file header'); process.exit(1); }
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const editUrl = 'https://cms.jbnews.com/news/adminArticleWriteForm.html?mode=modify&idxno=' + id;
const dialogs = (c) => c.듣기('Page.javascriptDialogOpening', (e) => { console.log('   (dialog) ' + String((e && e.message) || '').slice(0, 100)); c.보내기('Page.handleJavaScriptDialog', { accept: true }).catch(() => {}); });
const ready = async (c) => { for (let i = 0; i < 25; i += 1) { if (String(await 재기(c, '(() => !!(window.CKEDITOR && CKEDITOR.instances && CKEDITOR.instances.FCKeditor1 && CKEDITOR.instances.FCKeditor1.status === "ready"))()', 15000)) === 'true') return true; await wait(2000); } return false; };
const stateJs = `(() => {
  const v = (n) => { const e = document.getElementsByName(n)[0]; return e ? (e.value || '') : '(none)'; };
  const picked = document.querySelector('input[name=recognition]:checked');
  const d = document.createElement('div'); d.innerHTML = CKEDITOR.instances.FCKeditor1.getData() || '';
  const rel = [...document.querySelectorAll('[class*=relation] li, #relation-list li, .relation-list li')].map((e) => (e.textContent || '').replace(/\\s+/g, ' ').trim().slice(0, 80));
  return JSON.stringify({ id: v('idxno'), title: v('title'), user_id: v('user_id'), state: picked ? picked.value : '', date: v('embargo_date'), time: v('embargo_time'), keyword: v('keyword'),
    figures: d.querySelectorAll('figure').length, paragraphs: [...d.querySelectorAll('p')].map((p) => p.textContent.trim()), related: rel });
})()`;

if (process.argv.includes('--look')) {
  await 새탭에서(editUrl, async (c) => {
    dialogs(c); await 자리잡기(c, { 최대: 45000 });
    if (!(await ready(c))) { console.log('STOP editor not ready'); return; }
    await 재기(c, 'window.onbeforeunload = null; 1', 8000);
    const s = JSON.parse(String(await 재기(c, stateJs, 25000)));
    console.log(JSON.stringify({ ...s, paragraphs: s.paragraphs.map((p) => p.slice(0, 70)) }, null, 1));
  });
}

const pi = process.argv.indexOf('--paragraph');
if (pi > 0) {
  const plan = JSON.parse(fs.readFileSync(process.argv[pi + 1], 'utf8'));
  await 새탭에서(editUrl, async (c) => {
    dialogs(c); await 자리잡기(c, { 최대: 45000 });
    if (!(await ready(c))) { console.log('STOP editor not ready'); return; }
    const before = JSON.parse(String(await 재기(c, stateJs, 25000)));
    if (before.id !== id || before.title !== plan.title || before.state !== 'C') { console.log('STOP not the expected unapproved article ' + JSON.stringify({ id: before.id, title: before.title, state: before.state })); return; }
    const done = String(await 재기(c, `(() => {
      const plan = ${JSON.stringify(plan.replace)};
      const ed = CKEDITOR.instances.FCKeditor1; const d = document.createElement('div'); d.innerHTML = ed.getData() || '';
      const ps = [...d.querySelectorAll('p')]; const out = [];
      for (const r of plan) {
        const hit = ps.filter((p) => p.textContent.trim().startsWith(r.startsWith));
        if (hit.length !== 1) return 'STOP ' + hit.length + ' paragraphs start with: ' + r.startsWith;
        hit[0].textContent = r.text; out.push(r.startsWith.slice(0, 20));
      }
      ed.setData(d.innerHTML);
      // optional plan.byline = { user_id, user_name, user_email }: the three reporter fields of the form (boss 2026-11-29, byline correction)
      const by = ${JSON.stringify(plan.byline || null)};
      if (by) for (const k of ['user_id', 'user_name', 'user_email']) { const e = document.getElementsByName(k)[0]; if (!e) return 'STOP no field ' + k; e.value = by[k]; e.dispatchEvent(new Event('change', { bubbles: true })); }
      // optional plan.newTitle / plan.newSubtitle: desked title and subtitle (5번 2026-12-04, weather desking)
      const nt = ${JSON.stringify({ title: plan.newTitle || null, subTitle: plan.newSubtitle || null })};
      for (const k of Object.keys(nt)) { if (!nt[k]) continue; const e = document.getElementsByName(k)[0]; if (!e) return 'STOP no field ' + k; e.value = nt[k]; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); }
      return 'replaced ' + out.length + (by ? ' · byline set to ' + by.user_id : '') + (nt.title ? ' · title set' : '') + (nt.subTitle ? ' · subtitle set' : '');
    })()`, 25000));
    console.log(done);
    if (!/^replaced/.test(done)) return;
    await wait(2500);
    const mid = JSON.parse(String(await 재기(c, stateJs, 25000)));
    const ok = mid.state === 'C' && mid.figures === before.figures && mid.paragraphs.length === before.paragraphs.length && plan.replace.every((r) => mid.paragraphs.includes(r.text)) && mid.date === before.date && mid.time === before.time;
    if (!ok) { console.log('STOP check before save failed, nothing saved ' + JSON.stringify({ figures: mid.figures, n: mid.paragraphs.length, state: mid.state })); await 재기(c, 'window.onbeforeunload = null; 1', 8000); return; }
    const pressed = String(await 재기(c, `(() => { const b = [...document.querySelectorAll('button')].find((x) => (x.innerText || '').trim() === '저장'); if (!b) return 'no save button'; b.click(); return 'pressed'; })()`, 20000));
    console.log('save ' + pressed);
    await wait(9000);
    console.log('after ' + String(await 재기(c, 'location.href', 20000).catch(() => '(no answer)')));
  });
}

const ri = process.argv.indexOf('--relation');
if (ri > 0) {
  const word = process.argv[ri + 1];
  const targets = process.argv.slice(ri + 2).filter((x) => /^[0-9]{6,9}$/.test(x));
  if (!word || !targets.length || targets.includes(id)) { console.error('give a search word and 1-2 other article numbers'); process.exit(1); }
  const cart = 'u5-' + id + '-' + Date.now();
  const url = 'https://cms.jbnews.com/news/adminFindArticleRelation.html?ridxno=' + id + '&cartnum=' + cart + '&sc_area=T&sc_word=' + encodeURIComponent(word);
  await 새탭에서(url, async (c) => {
    dialogs(c); await 자리잡기(c, { 최대: 45000 }); await wait(3000);
    for (const t of targets) {
      const r = String(await 재기(c, `(() => { const e = document.getElementById('chkbox-${t}'); if (!e) return 'not listed'; const row = e.closest('li'); if (!e.checked) e.click(); return 'ticked ' + ((row && row.textContent) || '').replace(/\\s+/g, ' ').trim().slice(0, 70); })()`, 20000));
      console.log(t + ' ' + r);
      if (!/^ticked/.test(r)) { console.log('STOP nothing saved'); return; }
      await wait(2500);
    }
    const cartText = String(await 재기(c, `(() => { const e = document.querySelector('.relation-choice-list'); return e ? e.innerText.replace(/\\s+/g, ' ').trim().slice(0, 300) : '(no cart)'; })()`, 20000));
    console.log('cart ' + cartText);
    if (!targets.every((t) => true) || /\(no cart\)/.test(cartText)) { console.log('STOP nothing saved'); return; }
    const pressed = String(await 재기(c, `(() => { const b = document.querySelector('.relation-choice-list .save_relation_btn'); if (!b) return 'no save button'; window.close = function () {}; try { self.top.close = function () {}; } catch (e) {} b.click(); return 'pressed'; })()`, 20000));
    console.log('save ' + pressed);
    await wait(5000);
  });
}
