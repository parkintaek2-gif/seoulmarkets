#!/usr/bin/env node
// gsc-inspect.mjs — Google URL Inspection API: index verdict for each address (read-only, quota 2,000/day per property).
// usage: node scripts/gsc-inspect.mjs <sc-domain:site> <url> [<url> ...]   or   --file <one url per line>
import fs from 'node:fs';
import { 토큰받기 } from './fetch-gsc.mjs';
const prop = process.argv[2];
const fi = process.argv.indexOf('--file');
const urls = fi > 0 ? fs.readFileSync(process.argv[fi + 1], 'utf8').split('\n').map((s) => s.trim()).filter(Boolean) : process.argv.slice(3);
const { 토큰 } = await 토큰받기();
const tally = new Map();
for (const u of urls) {
  const r = await fetch('https://searchconsole.googleapis.com/v1/urlInspection/index:inspect', { method: 'POST', headers: { authorization: 'Bearer ' + 토큰, 'content-type': 'application/json' }, body: JSON.stringify({ inspectionUrl: u, siteUrl: prop, languageCode: 'en' }) });
  const j = await r.json();
  const x = (j.inspectionResult || {}).indexStatusResult || {};
  const state = r.ok ? (x.coverageState || x.verdict || '(no state)') : 'ERROR ' + r.status + ' ' + JSON.stringify(j).slice(0, 120);
  tally.set(state, (tally.get(state) || 0) + 1);
  console.log(state + ' | crawled ' + (x.lastCrawlTime || '-').slice(0, 10) + ' | google canonical ' + (x.googleCanonical || '-').replace('https://klifemap.ai', '') + ' | robots ' + (x.robotsTxtState || '-') + ' | fetch ' + (x.pageFetchState || '-') + ' | ' + u.replace(/^https:\/\/[^/]+/, ''));
}
console.log('SUMMARY ' + [...tally.entries()].map(([k, v]) => k + ': ' + v).join(' · '));
