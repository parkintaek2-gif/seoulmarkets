#!/usr/bin/env node
// jb-sheet-color-look.mjs — read-only: finds the text-colour toolbar button in the jbnews sheet and lists the palette swatches after opening it (then closes with Escape).
import { 새탭에서, 자리잡기, 재기 } from './lib/cdp.mjs';
import { 시트손 } from './lib/gs-type.mjs';
const id = '18rEcErHG_PyVPy94ycAqSFLwXcXxtl-FXCoJkQ9tWpA', gid = '1747466165';
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
await 새탭에서('https://docs.google.com/spreadsheets/d/' + id + '/edit#gid=' + gid, async (c) => {
  const h = 시트손(c);
  await 자리잡기(c, { 최대: 60000 }); await wait(9000);
  await c.보내기('Page.bringToFront', {}).catch(() => {});
  console.log(JSON.stringify(await h.go('D9')));
  const btn = String(await 재기(c, `(() => JSON.stringify([...document.querySelectorAll('[aria-label]')].filter((e) => /텍스트 색상|Text color/i.test(e.getAttribute('aria-label')) && e.getBoundingClientRect().width > 0).map((e) => { const r = e.getBoundingClientRect(); return { id: e.id, label: e.getAttribute('aria-label'), x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) }; })))()`, 20000));
  console.log('buttons ' + btn);
  const b = JSON.parse(btn)[0];
  if (!b) return;
  for (const type of ['mouseMoved', 'mousePressed', 'mouseReleased']) await c.보내기('Input.dispatchMouseEvent', { type, x: b.x, y: b.y, button: type === 'mouseMoved' ? 'none' : 'left', clickCount: type === 'mouseMoved' ? 0 : 1 });
  await wait(1500);
  const sw = String(await 재기(c, `(() => JSON.stringify([...document.querySelectorAll('[aria-label], [title]')].filter((e) => /^(빨간색|검은색|red|black)$/i.test((e.getAttribute('aria-label') || e.getAttribute('title') || '').trim()) && e.getBoundingClientRect().width > 0).map((e) => { const r = e.getBoundingClientRect(); return { tag: e.tagName, cls: e.className.slice(0, 40), label: e.getAttribute('aria-label') || e.getAttribute('title'), x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) }; })))()`, 20000));
  console.log('swatches ' + sw);
  await c.보내기('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
  await c.보내기('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
  await wait(800);
});
