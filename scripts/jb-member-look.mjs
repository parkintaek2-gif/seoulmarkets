#!/usr/bin/env node
// jb-member-look.mjs — read-only: opens the CMS member information form of one account and prints its id, name, e-mail and level fields. Nothing is typed or saved; the tab is closed.
// usage: node scripts/jb-member-look.mjs <user_id>
import { 새탭에서, 자리잡기, 재기 } from './lib/cdp.mjs';
const id = process.argv[2];
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
await 새탭에서('https://cms.jbnews.com/member/adminMemberRegForm.html?mode=modify&user_id=' + encodeURIComponent(id), async (c) => {
  await 자리잡기(c, { 최대: 45000 }); await wait(3000);
  const out = await 재기(c, `(() => { const v = (n) => { const e = document.querySelector('[name="' + n + '"]'); return e ? String(e.value || '').slice(0, 60) : null; }; const names = [...document.querySelectorAll('input[name], select[name]')].map((e) => e.name).filter((n) => /mail|name|id|nick|level|depart/i.test(n)); return JSON.stringify({ fields: [...new Set(names)].slice(0, 30), user_id: v('user_id'), user_name: v('user_name'), user_nick: v('user_nick'), email: v('user_email') || v('email'), email1: v('user_email1') || v('email1'), email2: v('user_email2') || v('email2') }); })()`, 20000);
  console.log(out);
});
