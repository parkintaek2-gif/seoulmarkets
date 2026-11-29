#!/usr/bin/env node
// sitemap-char-check.mjs — read-only: looks for things a strict sitemap parser may reject although the XML is well-formed.
// usage: node scripts/sitemap-char-check.mjs <file or https url>
import fs from 'node:fs';
const src = process.argv[2];
const buf = /^https?:/.test(src) ? Buffer.from(await (await fetch(src)).arrayBuffer()) : fs.readFileSync(src);
let utfBad = 0; try { new TextDecoder('utf-8', { fatal: true }).decode(buf); } catch { utfBad = 1; }
const s = buf.toString('utf8');
const lines = s.split('\n');
const astral = [], odd = [];
const oddSet = new Set([0x2028, 0x2029, 0x00A0, 0x200B, 0x200C, 0x200D, 0x200E, 0x200F, 0xFEFF, 0x0085, 0xFFFD]);
lines.forEach((l, i) => {
  let a = false, o = false;
  for (const ch of l) { const c = ch.codePointAt(0); if (c > 0xFFFF) a = true; if (oddSet.has(c)) o = true; }
  if (a) astral.push(i + 1); if (o) odd.push(i + 1);
});
console.log('bytes ' + buf.length + ' · lines ' + lines.length + ' · invalid utf-8: ' + utfBad);
console.log('lines with characters above U+FFFF (emoji etc.): ' + astral.length + (astral.length ? ' first at ' + astral.slice(0, 5).join(',') : ''));
if (astral[0]) console.log('  ' + lines[astral[0] - 1].trim().slice(0, 150));
console.log('lines with unusual separators or the replacement character: ' + odd.length + (odd.length ? ' first at ' + odd.slice(0, 5).join(',') : ''));
if (odd[0]) console.log('  ' + JSON.stringify(lines[odd[0] - 1].trim().slice(0, 150)));
console.log('comments: ' + (s.match(/<!--/g) || []).length + ' · longest line ' + Math.max(...lines.map((l) => l.length)));
const urls = s.split('<url>').length - 1;
console.log('url entries: ' + urls + ' · image entries: ' + (s.split('<image:image>').length - 1) + ' · xhtml links: ' + (s.split('<xhtml:link').length - 1));
