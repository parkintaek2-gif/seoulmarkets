#!/usr/bin/env node
// jb-lotto-official.mjs — reads the official Lotto 6/45 result from dhlottery.co.kr in a new Chrome tab:
// result table text, then follows the "winning stores" link and prints the first-prize store list.
// usage: node scripts/jb-lotto-official.mjs
import { 새탭에서, 자리잡기, 재기 } from './lib/cdp.mjs';
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
await 새탭에서('https://www.dhlottery.co.kr/lt645/result', async (c) => {
  await 자리잡기(c, { 최대: 40000 }); await wait(3000);
  const link = await 재기(c, `(() => { const a = [...document.querySelectorAll('a,button')].find((e) => /당첨판매점 조회/.test(e.textContent || '')); return a ? JSON.stringify({ href: a.getAttribute('href') || '', on: a.getAttribute('onclick') || '', tag: a.tagName }) : ''; })()`, 15000);
  console.log('LINK ' + link);
  await 재기(c, `(() => { const a = [...document.querySelectorAll('a,button')].find((e) => /당첨판매점 조회/.test(e.textContent || '')); if (a) a.click(); return 1; })()`, 15000);
  await wait(12000);
  const out = await 재기(c, `(() => JSON.stringify({ at: location.href, text: [...document.querySelectorAll('table tbody tr, ul.store-list li, .result-list li')].map((e) => e.innerText.replace(/\\s+/g, ' ').trim()).filter(Boolean).join('\\n').slice(0, 9000) + '\\n----\\n' + document.body.innerText.replace(/\\n\\s*\\n+/g, '\\n').slice(-60000) }))()`, 20000);
  const r = JSON.parse(String(out));
  console.log('AT ' + r.at);
  console.log(r.text);
});
