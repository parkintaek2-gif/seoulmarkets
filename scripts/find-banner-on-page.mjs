#!/usr/bin/env node
// find-banner-on-page.mjs — opens pages in a new Chrome tab (desktop or mobile emulation), scrolls through them, and looks for links to a target host.
// For each hit it prints where the link sits (position, size, nearest section heading, image) and saves a screenshot of that area.
// usage: node scripts/find-banner-on-page.mjs <target host substring> <out dir> [--mobile] <url> [<url> ...]
import fs from 'node:fs';
import { 새탭에서, 자리잡기, 재기 } from './lib/cdp.mjs';
const args = process.argv.slice(2);
const mobile = args.includes('--mobile');
const [target, outDir, ...urls] = args.filter((a) => a !== '--mobile');
fs.mkdirSync(outDir, { recursive: true });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let n = 0;
for (const url of urls) {
  await 새탭에서('about:blank', async (c) => {
    if (mobile) {
      await c.보내기('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true }, 8000);
      await c.보내기('Emulation.setUserAgentOverride', { userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1' }, 8000);
    } else {
      await c.보내기('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false }, 8000);
    }
    await c.보내기('Page.navigate', { url }, 20000);
    await 자리잡기(c, { 최대: 45000 }); await wait(5000);
    // scroll through the page so lazy banners load
    await 재기(c, `(async () => { const h = document.documentElement.scrollHeight; for (let y = 0; y < h; y += 700) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 250)); } window.scrollTo(0, 0); return h; })()`, 60000).catch(() => {});
    await wait(2500);
    const hits = JSON.parse(String(await 재기(c, `(() => {
      const t = ${JSON.stringify(target)};
      const out = [];
      for (const a of document.querySelectorAll('a[href]')) {
        if (!a.href.includes(t)) continue;
        const r = a.getBoundingClientRect(); const img = a.querySelector('img');
        let box = a; for (let i = 0; i < 6 && box.parentElement; i += 1) { box = box.parentElement; if (box.id || /banner|ad|aside|side|section|article/i.test(box.className || '')) break; }
        out.push({ href: a.href.slice(0, 200), x: Math.round(r.left + window.scrollX), y: Math.round(r.top + window.scrollY), w: Math.round(r.width), h: Math.round(r.height), visible: r.width > 0 && r.height > 0, img: img ? (img.currentSrc || img.src).slice(0, 160) : '', alt: img ? img.alt : '', text: (a.innerText || '').trim().slice(0, 60), box: (box.tagName + '#' + box.id + '.' + String(box.className || '').slice(0, 60)) });
      }
      return JSON.stringify({ title: document.title, height: document.documentElement.scrollHeight, width: document.documentElement.scrollWidth, frames: [...document.querySelectorAll('iframe')].map((f) => (f.src || '').slice(0, 120)).filter(Boolean), hits: out });
    })()`, 25000)));
    console.log((mobile ? '[mobile] ' : '[desktop] ') + url + ' — ' + hits.title + ' — page height ' + hits.height + ' — links to target: ' + hits.hits.length);
    for (const f of hits.frames.filter((s) => s.includes(target))) console.log('   iframe ' + f);
    for (const h of hits.hits) {
      console.log('   ' + JSON.stringify(h));
      if (!h.visible) continue;
      n += 1;
      const top = Math.max(0, h.y - 350);
      const clipH = Math.min(hits.height - top, Math.max(h.h + 700, 900));
      const shot = await c.보내기('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, clip: { x: 0, y: top, width: hits.width, height: clipH, scale: mobile ? 1 : 0.8 } }, 40000);
      const file = outDir + '/banner-' + (mobile ? 'mobile' : 'desktop') + '-' + n + '.png';
      fs.writeFileSync(file, Buffer.from(shot.data, 'base64'));
      console.log('   saved ' + file + ' (banner starts ' + (h.y - top) + 'px from the top of the image)');
    }
  });
}
console.log('done, screenshots ' + n);
