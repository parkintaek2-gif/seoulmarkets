#!/usr/bin/env node
// gsc-submit-sitemap.mjs — submits a sitemap to Google Search Console through the API (service account) and reads the list back.
// usage: node scripts/gsc-submit-sitemap.mjs <sc-domain:site or https://site/> <sitemap url> [<sitemap url> ...]
import fs from 'node:fs';
import { 토큰받기 } from './ga4-report.mjs';
const [, , prop, ...maps] = process.argv;
const envText = fs.existsSync('C:/Users/User/Documents/GitHub/dataeconomics/.env') ? fs.readFileSync('C:/Users/User/Documents/GitHub/dataeconomics/.env', 'utf8') : '';
const keyFile = process.env.GOOGLE_APPLICATION_CREDENTIALS || ((envText.match(/^GOOGLE_APPLICATION_CREDENTIALS[ \t]*=[ \t]*(.+)$/m) || [])[1] || '').trim().replace(/^["']|["']$/g, '');
const token = await 토큰받기(JSON.parse(fs.readFileSync(keyFile, 'utf8')), 'https://www.googleapis.com/auth/webmasters');
const H = { authorization: 'Bearer ' + token };
const base = 'https://searchconsole.googleapis.com/webmasters/v3/sites/' + encodeURIComponent(prop) + '/sitemaps';
for (const m of maps) {
  const r = await fetch(base + '/' + encodeURIComponent(m), { method: 'PUT', headers: H });
  console.log(m + ' -> ' + r.status + ' ' + (r.ok ? 'submitted' : (await r.text()).replace(/\s+/g, ' ').slice(0, 200)));
}
const list = await fetch(base, { headers: H }).then((r) => r.json());
for (const s of list.sitemap || []) console.log('  listed: ' + s.path + ' · submitted ' + (s.lastSubmitted || '-').slice(0, 10) + ' · pending ' + s.isPending + ' · ' + (s.contents || []).map((c) => c.type + ' ' + c.submitted).join(', '));
