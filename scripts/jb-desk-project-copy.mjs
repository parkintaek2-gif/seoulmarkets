#!/usr/bin/env node
// jb-desk-project-copy.mjs — reads a claude.ai project of the jbnews account (instructions, knowledge files, memory)
// through the logged-in Chrome (9222) and saves everything under docs/중부매일-데스킹-v8/.
// usage: node scripts/jb-desk-project-copy.mjs --list            list projects (name, uuid)
//        node scripts/jb-desk-project-copy.mjs --copy <uuid>     save that project
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire('file:///C:/Users/User/Documents/GitHub/klifemap/package.json');
const puppeteer = require('puppeteer-core');
const org = '953d4e54-f96e-4d6d-b33e-33311fbd09ad';
const root = 'C:/Users/User/Documents/GitHub/dataeconomics';
const b = await puppeteer.connect({ browserURL: 'http://127.0.0.1:9222', defaultViewport: null, protocolTimeout: 240000 });
const page = await b.newPage();
const get = (p) => page.evaluate(async (u) => { const r = await fetch(u, { headers: { accept: 'application/json' } }); return { s: r.status, t: await r.text() }; }, p);
try {
  await page.goto('https://claude.ai/projects', { waitUntil: 'domcontentloaded', timeout: 90000 });
  await new Promise((r) => setTimeout(r, 4000));
  if (process.argv.includes('--list')) {
    const r = await get('/api/organizations/' + org + '/projects?limit=100');
    console.log('status ' + r.s);
    for (const p of JSON.parse(r.t)) console.log(p.uuid + '\t' + p.name + '\t' + (p.updated_at || ''));
  }
  const i = process.argv.indexOf('--copy');
  if (i > 0) {
    const id = process.argv[i + 1];
    const out = path.join(root, 'docs', '중부매일-데스킹-v8');
    fs.mkdirSync(path.join(out, 'files'), { recursive: true });
    const proj = await get('/api/organizations/' + org + '/projects/' + id);
    console.log('project ' + proj.s);
    const pj = JSON.parse(proj.t);
    fs.writeFileSync(path.join(out, 'project.json'), JSON.stringify(pj, null, 1), 'utf8');
    fs.writeFileSync(path.join(out, '지침.md'), String(pj.prompt_template || ''), 'utf8');
    console.log('name ' + pj.name + ' · instructions ' + String(pj.prompt_template || '').length + ' chars · keys ' + Object.keys(pj).join(','));
    const docs = await get('/api/organizations/' + org + '/projects/' + id + '/docs');
    console.log('docs ' + docs.s);
    if (docs.s === 200) for (const d of JSON.parse(docs.t)) {
      const name = String(d.file_name || d.uuid).replace(/[\\/:*?"<>|]/g, '_');
      fs.writeFileSync(path.join(out, 'files', name + (/\.[a-z0-9]{2,5}$/i.test(name) ? '' : '.txt')), String(d.content || ''), 'utf8');
      console.log('  doc ' + name + ' ' + String(d.content || '').length);
    }
    const files = await get('/api/organizations/' + org + '/projects/' + id + '/files');
    console.log('files ' + files.s + ' ' + files.t.slice(0, 600).replace(/\s+/g, ' '));
    fs.writeFileSync(path.join(out, 'files.json'), files.t, 'utf8');
    for (const ep of ['memory', 'memories', 'project_memory', 'kb/stats', 'syncs']) {
      const m = await get('/api/organizations/' + org + '/projects/' + id + '/' + ep);
      console.log(ep + ' ' + m.s + ' ' + m.t.slice(0, 300).replace(/\s+/g, ' '));
      if (m.s === 200) fs.writeFileSync(path.join(out, ep.replace('/', '-') + '.json'), m.t, 'utf8');
    }
    const mem = await get('/api/organizations/' + org + '/memory?project_uuid=' + id);
    console.log('org-memory ' + mem.s + ' ' + mem.t.slice(0, 300).replace(/\s+/g, ' '));
    if (mem.s === 200) fs.writeFileSync(path.join(out, 'memory.json'), mem.t, 'utf8');
  }
} finally { await page.close().catch(() => {}); b.disconnect(); }
