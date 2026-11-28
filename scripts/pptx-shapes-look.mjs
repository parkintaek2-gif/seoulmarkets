#!/usr/bin/env node
// pptx-shapes-look.mjs — prints position, size, fill, font size, colour and text of every shape in an unpacked .pptx.
// usage: node scripts/pptx-shapes-look.mjs <unpacked dir> [slide numbers...]
import fs from 'node:fs';
import path from 'node:path';
const dir = process.argv[2];
const dirSlides = path.join(dir, 'ppt', 'slides');
const all = fs.readdirSync(dirSlides).filter((f) => /^slide\d+\.xml$/.test(f)).map((f) => Number(f.match(/\d+/)[0])).sort((a, b) => a - b);
const want = process.argv.slice(3).map(Number).filter(Boolean);
const inch = (v) => (Number(v) / 914400).toFixed(2);
for (const n of (want.length ? want : all)) {
  const x = fs.readFileSync(path.join(dirSlides, 'slide' + n + '.xml'), 'utf8');
  console.log('--- slide ' + n + ' (' + x.length + ' bytes) bg ' + ((x.match(/<p:bg>[\s\S]*?srgbClr val="(\w+)"/) || [])[1] || '-'));
  const parts = x.split(/<p:(?:sp|cxnSp|graphicFrame|pic)>/).slice(1);
  for (const s of parts) {
    const off = (s.match(/<a:off x="(\d+)" y="(\d+)"/) || []).slice(1).map(inch).join(',');
    const ext = (s.match(/<a:ext cx="(\d+)" cy="(\d+)"/) || []).slice(1).map(inch).join('x');
    const fill = (s.match(/<p:spPr>[\s\S]*?<a:solidFill><a:srgbClr val="(\w+)"/) || [])[1] || '-';
    const sizes = [...new Set([...s.matchAll(/ sz="(\d+)"/g)].map((m) => m[1] / 100))].join('/');
    const cols = [...new Set([...s.matchAll(/<a:rPr[^>]*>(?:(?!<\/a:rPr>)[\s\S])*?<a:srgbClr val="(\w+)"/g)].map((m) => m[1]))].join('/');
    const font = (s.match(/typeface="([^"]+)"/) || [])[1] || '';
    const bold = / b="1"/.test(s) ? 'B' : '';
    const isTable = /<a:tbl>/.test(s) ? 'TABLE rows=' + (s.match(/<a:tr /g) || []).length + ' cols=' + (s.match(/<a:gridCol /g) || []).length : '';
    const text = [...s.matchAll(/<a:t>([^<]*)/g)].map((m) => m[1]).join(' | ').slice(0, 260);
    console.log(off + ' ' + ext + ' fill=' + fill + ' sz=' + sizes + bold + ' col=' + cols + ' ' + font + ' ' + isTable + ' :: ' + text);
  }
}
