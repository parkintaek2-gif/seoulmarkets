#!/usr/bin/env node
// jb-webpublish.mjs — presses the CMS "웹출판" button once with a real mouse click and prints the button text before and after.
// Changes no article. usage: node scripts/jb-webpublish.mjs [--look]   (--look reads the button only)
import { 새탭에서, 자리잡기, 재기 } from './lib/cdp.mjs';
import { 승인화면, 웹출판자리글 } from './중부매일-승인한다.mjs';
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const label = '(() => { const e = [...document.querySelectorAll("button,a")].find((x) => /웹출판/.test(x.innerText || "") && (x.offsetWidth || x.offsetHeight)); return e ? (e.innerText || "").replace(/\\s+/g, " ").trim() : ""; })()';
const out = await 새탭에서(승인화면, async (c) => {
  await 자리잡기(c, { 최대: 45000 }); await wait(3000);
  c.듣기('Page.javascriptDialogOpening', (e) => { console.log('dialog: ' + ((e && e.message) || '')); c.보내기('Page.handleJavaScriptDialog', { accept: true }).catch(() => {}); });
  await c.보내기('Page.enable', {}).catch(() => {});
  const before = String(await 재기(c, label, 20000));
  if (process.argv.includes('--look')) return { before };
  const at = String(await 재기(c, 웹출판자리글, 20000));
  if (!at) return { before, pressed: false };
  const p = JSON.parse(at);
  for (const type of ['mouseMoved', 'mousePressed', 'mouseReleased']) {
    await c.보내기('Input.dispatchMouseEvent', { type, x: p.x, y: p.y, button: type === 'mouseMoved' ? 'none' : 'left', clickCount: type === 'mouseMoved' ? 0 : 1 });
    await wait(300);
  }
  await wait(9000);
  let after = '';
  try { after = String(await 재기(c, label, 20000)); } catch { after = '(page changed)'; }
  return { before, pressed: true, after };
});
console.log(JSON.stringify(out));
