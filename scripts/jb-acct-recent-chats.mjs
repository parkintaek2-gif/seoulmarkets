#!/usr/bin/env node
// jb-acct-recent-chats.mjs — read-only: lists the jbnews Claude account's most recent conversations (name, updated time, uuid).
// usage: node scripts/jb-acct-recent-chats.mjs [limit=25] [name filter]
import { createRequire } from 'node:module';
const require = createRequire('file:///C:/Users/User/Documents/GitHub/klifemap/package.json');
const puppeteer = require('puppeteer-core');
const ORG = '953d4e54-f96e-4d6d-b33e-33311fbd09ad';
const limit = Number(process.argv[2] || 25);
const filter = process.argv[3] || '';
const b = await puppeteer.connect({ browserURL: 'http://127.0.0.1:9222', defaultViewport: null, protocolTimeout: 120000 });
const page = await b.newPage();
try {
  await page.goto('https://claude.ai/recents', { waitUntil: 'domcontentloaded', timeout: 60000 });
  await new Promise((r) => setTimeout(r, 4000));
  const rows = await page.evaluate(async (org, n) => {
    const r = await fetch('/api/organizations/' + org + '/chat_conversations?limit=' + n + '&starred=false', { credentials: 'include' });
    if (!r.ok) return 'HTTP ' + r.status;
    const j = await r.json();
    return j.map((c) => ({ name: c.name, at: c.updated_at, id: c.uuid }));
  }, ORG, limit);
  if (typeof rows === 'string') { console.log(rows); }
  else for (const c of rows) if (!filter || (c.name || '').includes(filter)) console.log(new Date(c.at).toLocaleString('sv-SE', { timeZone: 'Asia/Seoul' }).slice(5, 16) + ' | ' + c.name + ' | ' + c.id);
} finally { await page.close().catch(() => {}); b.disconnect(); }
