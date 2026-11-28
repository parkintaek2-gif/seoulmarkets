#!/usr/bin/env node
// page-shot.mjs — screenshot of the part of a page around a given text (or the whole page when no text is given).
// usage: node scripts/page-shot.mjs <url> <out.png> [--mobile] [--around "<text>"] [--height 1400]
import fs from 'node:fs';
import { 새탭에서, 자리잡기, 재기 } from './lib/cdp.mjs';
const a = process.argv.slice(2);
const mobile = a.includes('--mobile');
const opt = (n, d) => (a.includes(n) ? a[a.indexOf(n) + 1] : d);
const around = opt('--around', '');
const height = Number(opt('--height', 1400));
const [url, out] = a.filter((x, i) => !x.startsWith('--') && !(i > 0 && ['--around', '--height'].includes(a[i - 1])));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
await 새탭에서('about:blank', async (c) => {
  await c.보내기('Emulation.setDeviceMetricsOverride', mobile ? { width: 390, height: 844, deviceScaleFactor: 2, mobile: true } : { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false }, 8000);
  if (mobile) await c.보내기('Emulation.setUserAgentOverride', { userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1' }, 8000);
  await c.보내기('Page.navigate', { url }, 20000);
  await 자리잡기(c, { 최대: 45000 }); await wait(4000);
  await 재기(c, `(async () => { const h = document.documentElement.scrollHeight; for (let y = 0; y < h; y += 700) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 250)); } window.scrollTo(0, 0); return h; })()`, 60000).catch(() => {});
  await wait(2500);
  const m = JSON.parse(String(await 재기(c, `(() => {
    const t = ${JSON.stringify(around)}; let y = 0, found = '';
    if (t) { const hits = [...document.querySelectorAll('h1,h2,h3,h4,strong,span,a,div,em')].filter((e) => e.children.length === 0 && (e.textContent || '').trim().startsWith(t) && e.getBoundingClientRect().width > 0); if (hits[0]) { y = Math.round(hits[0].getBoundingClientRect().top + window.scrollY); found = (hits[0].textContent || '').trim().slice(0, 40); } }
    return JSON.stringify({ y, found, w: document.documentElement.scrollWidth, h: document.documentElement.scrollHeight });
  })()`, 20000)));
  const top = around ? Math.max(0, m.y - 250) : 0;
  const clipH = around ? Math.min(m.h - top, height) : m.h;
  const shot = await c.보내기('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, clip: { x: 0, y: top, width: Math.min(m.w, mobile ? 390 : 1440), height: clipH, scale: 1 } }, 60000);
  fs.writeFileSync(out, Buffer.from(shot.data, 'base64'));
  console.log('saved ' + out + ' · around "' + around + '" found "' + m.found + '" at y=' + m.y + ' · page ' + m.w + 'x' + m.h);
});
