#!/usr/bin/env node
// jb-article-writer-look.mjs — read-only: opens the CMS «view» page of an article (not the edit form) and prints the writer fields found in the page (id, name, e-mail).
// usage: node scripts/jb-article-writer-look.mjs <idxno>
import { 새탭에서, 자리잡기, 재기 } from './lib/cdp.mjs';
const no = process.argv[2];
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
await 새탭에서('https://cms.jbnews.com/news/articleView.html?idxno=' + no, async (c) => {
  await 자리잡기(c, { 최대: 45000 }); await wait(3000);
  const out = await 재기(c, `(() => { const h = document.documentElement.innerHTML; const pick = (re) => [...new Set((h.match(re) || []))].slice(0, 6); return JSON.stringify({ title: document.title, ids: pick(/(?:user_id|sc_word|writer_id|mbr_id|userid)=?["':=\s]{0,4}[A-Za-z0-9_]{3,20}/gi), mails: pick(/[A-Za-z0-9._-]+@jbnews\.com/g), around: (document.body.innerText.match(/.{0,60}이장희.{0,80}/) || [''])[0].replace(/\s+/g, ' ') }); })()`, 20000);
  console.log(out);
});
