#!/usr/bin/env node
// build-업무보고-슬라이드.mjs — builds the daily report in the boss's slide format (same layout as the 2026-11-25 deck:
// 13.33 x 7.5 in, Malgun Gothic, navy 28pt bold title, gold rule, optional table, body with bold navy sub-heads).
// usage: node scripts/build-업무보고-슬라이드.mjs <content.json> <out.pptx>
// content.json: { "cover": { "title", "sub" }, "slides": [ { "title", "table": { "widths": [..], "rows": [[..],..] }, "body": [ "# sub-head", "plain line", ... ] } ] }
import fs from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const Pptx = require('pptxgenjs');
const [, , inPath, outPath] = process.argv;
if (!inPath || !outPath) { console.error('usage: node scripts/build-업무보고-슬라이드.mjs <content.json> <out.pptx>'); process.exit(1); }
const data = JSON.parse(fs.readFileSync(inPath, 'utf8'));
const NAVY = '1D3A6B', GOLD = 'C9A84C', INK = '2C313C', FONT = '맑은 고딕';
const p = new Pptx();
p.layout = 'LAYOUT_WIDE';

const cover = p.addSlide();
cover.addText(data.cover.title, { x: 0.5, y: 2.6, w: 12.3, h: 1.0, fontFace: FONT, fontSize: 40, bold: true, color: NAVY, align: 'center' });
cover.addShape(p.ShapeType.line, { x: 4.4, y: 3.7, w: 4.5, h: 0, line: { color: GOLD, width: 2 } });
cover.addText(data.cover.sub, { x: 0.5, y: 3.85, w: 12.3, h: 0.5, fontFace: FONT, fontSize: 18, color: INK, align: 'center' });

for (const s of data.slides) {
  const sl = p.addSlide();
  sl.addText(s.title, { x: 0.5, y: 0.3, w: 12.3, h: 0.8, fontFace: FONT, fontSize: 28, bold: true, color: NAVY, valign: 'middle' });
  sl.addShape(p.ShapeType.line, { x: 0.5, y: 1.2, w: 12.3, h: 0, line: { color: GOLD, width: 2 } });
  let y = 1.4;
  if (s.table) {
    const rows = s.table.rows.map((r, i) => r.map((c) => ({ text: String(c), options: i === 0
      ? { bold: true, color: 'FFFFFF', fill: { color: NAVY }, fontFace: FONT, fontSize: 13, valign: 'middle' }
      : { color: INK, fontFace: FONT, fontSize: s.table.fontSize || 12, valign: 'middle', fill: { color: i % 2 ? 'FFFFFF' : 'F4F1E8' } } })));
    const rowH = s.table.rowH || 0.42;
    sl.addTable(rows, { x: 0.5, y, w: 12.3, colW: s.table.widths, rowH, border: { type: 'solid', color: 'D9D4C4', pt: 0.75 }, margin: [3, 6, 3, 6] });
    y += rowH * rows.length * (s.table.grow || 1.25) + 0.2;
  }
  if (s.body && s.body.length) {
    const size = s.bodySize || 14;
    const runs = s.body.map((line) => line.startsWith('# ')
      ? { text: line.slice(2), options: { bold: true, color: NAVY, fontFace: FONT, fontSize: size + 1, breakLine: true, paraSpaceBefore: 6 } }
      : { text: line, options: { color: INK, fontFace: FONT, fontSize: size, bullet: { indent: 14 }, breakLine: true } });
    sl.addText(runs, { x: 0.5, y, w: 12.3, h: 7.3 - y, valign: 'top', fit: 'shrink' });
  }
}
await p.writeFile({ fileName: outPath });
console.log('wrote ' + outPath + ' · ' + (data.slides.length + 1) + ' slides');
