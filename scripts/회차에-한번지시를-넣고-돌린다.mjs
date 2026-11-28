#!/usr/bin/env node
/**
 * Puts a ONE-OFF dated instruction at the top of one scheduled round of the jbnews Claude account and presses "run now".
 * The instruction carries its own expiry line, so a later run of the same round ignores it; --걷는다 removes it.
 *   node scripts/회차에-한번지시를-넣고-돌린다.mjs --slot=11 --file=docs/지시-….txt --until="2026-11-29 02:00" [--적는다] [--돌린다] [--wait=14]
 *   node scripts/회차에-한번지시를-넣고-돌린다.mjs --slot=11 --걷는다
 * Without --적는다 it only shows what would change. --돌린다 presses "run now" and waits for the round to finish.
 */
import fs from 'node:fs';
import { createRequire } from 'node:module';
const 조직 = '953d4e54-f96e-4d6d-b33e-33311fbd09ad';
const 회차 = { '09': 'trig_01GeyrdjqmGjtu3cCt6ynZHm', '10': 'trig_01QLALBiamUfmxWngeTULv12', '11': 'trig_01UW2RtJac77hBVz1tkgCQxN', '14': 'trig_01RgAwm6L1q4nBhanUgz3s8N', '15': 'trig_01EwjhZx3AKXuEyHK82N9DEn', '16': 'trig_01ErSZQm2VhuNYMRBi3MCufF', '21': 'trig_01HpVAvBYmyzmAXvm72K8Paf' };
const 첫줄 = '# 🔴🔴🔴 [한 번만 하는 지시] ';
const 끝표 = '<!-- ⬆ 여기까지가 한 번만 하는 지시다 ⬇ -->';
const arg = (n) => { const a = process.argv.find((x) => x.startsWith('--' + n + '=')); return a ? a.slice(n.length + 3) : ''; };
const has = (n) => process.argv.includes('--' + n);
const slot = arg('slot').padStart(2, '0');
const trig = 회차[slot];
if (!trig) { console.error('unknown slot'); process.exit(1); }

/** removes an earlier one-off block if it sits at the very top */
export function 걷기(글) { if (!글.startsWith(첫줄)) return 글; const i = 글.indexOf(끝표); return i < 0 ? 글 : 글.slice(i + 끝표.length).replace(/^\n+/, ''); }

const require = createRequire('file:///C:/Users/User/Documents/GitHub/klifemap/package.json');
const puppeteer = require('puppeteer-core');
const b = await puppeteer.connect({ browserURL: 'http://127.0.0.1:9222', defaultViewport: null, protocolTimeout: 30 * 60_000 });
const page = await b.newPage();
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let bad = 0;
try {
  await page.goto('https://claude.ai/scheduled-task/' + trig, { waitUntil: 'domcontentloaded', timeout: 90000 });
  await wait(6000);
  const read = () => page.evaluate(async (o, t) => { const r = await fetch('/api/organizations/' + o + '/cowork/scheduled_tasks/' + t, { headers: { accept: 'application/json' } }); return { s: r.status, t: await r.text() }; }, 조직, trig);
  const write = (prompt) => page.evaluate(async (o, t, p) => { const r = await fetch('/api/organizations/' + o + '/cowork/scheduled_tasks/' + t, { method: 'PATCH', headers: { accept: 'application/json', 'content-type': 'application/json' }, body: JSON.stringify({ prompt: p }) }); return r.status; }, 조직, trig, prompt);
  const got = await read();
  if (got.s !== 200) throw new Error('read ' + got.s);
  const old = JSON.parse(got.t).trigger?.derived_state?.prompt;
  if (typeof old !== 'string' || !old) throw new Error('prompt not found');
  const base = 걷기(old);
  let next = base;
  if (!has('걷는다')) {
    const body = fs.readFileSync(arg('file'), 'utf8').trim();
    const until = arg('until');
    if (!body || !until) throw new Error('give --file and --until');
    next = [첫줄 + '— 아래 어떤 글보다 먼저 한다', '', '이 지시는 ' + until + ' (한국시간)까지만 유효하다. 지금 시각이 그보다 늦으면 이 절 전체를 무시하고 아래 본문대로 한다.', '이 지시가 유효한 동안에는 이 절의 일만 하고 끝낸다. 아래 본문의 평소 기사는 이번 실행에서 쓰지 않는다. 기자명, 해시태그, 관련기사, 메일 형식은 아래 「[사장님 2026-11-28]」 절을 그대로 따른다.', '', body, '', 끝표, '', ''].join('\n') + base;
  }
  console.log('slot ' + slot + ' · prompt ' + old.length + ' -> ' + next.length + (next === old ? ' (no change)' : ''));
  if (has('적는다') && next !== old) {
    const st = await write(next);
    const back = JSON.parse((await read()).t).trigger;
    const places = [back.derived_state?.prompt, ...(back.session_request?.events || []).map((e) => e?.payload?.internal_anthropic_catchall?.message?.content), ...(back.job_config?.ccr?.events || []).map((e) => e?.data?.message?.content)].map((x) => String(x || '')).filter(Boolean);
    const ok = st === 200 && places.length > 0 && places.every((x) => x === next || x.startsWith(next.slice(0, 200)));
    console.log((ok ? 'OK   ' : 'FAIL ') + 'written ' + st + ' · read back ' + places.filter((x) => x.startsWith(next.slice(0, 200))).length + '/' + places.length);
    if (!ok) bad += 1;
  }
  if (has('돌린다') && !bad) {
    await page.reload({ waitUntil: 'domcontentloaded' }); await wait(8000);
    const pressed = await page.evaluate(() => { const t = [...document.querySelectorAll('button')].find((e) => /지금 실행/.test(e.textContent || '')); if (!t) return false; t.click(); return true; });
    console.log(pressed ? 'OK   pressed run-now' : 'FAIL run-now button not found');
    if (!pressed) bad += 1;
    const end = Date.now() + (Number(arg('wait')) || 14) * 60_000;
    let last = '';
    while (pressed && Date.now() < end) {
      await wait(30_000);
      last = await page.evaluate(() => { const n = [...document.querySelectorAll('[data-testid="assistant-message"]')]; return n.length ? n[n.length - 1].innerText : ''; });
      const running = /실행 중|생각 중|매끄럽게 하는 중|초\s*$/.test(last);
      if (!running && last.replace(/\s/g, '').length >= 300) break;
      console.log('   … running (' + last.length + ' chars)');
    }
    console.log('at ' + page.url());
    console.log('last message (' + last.length + ' chars): ' + last.replace(/\s+/g, ' ').slice(0, 700));
  }
} finally { await page.close().catch(() => {}); b.disconnect(); }
process.exit(bad ? 1 : 0);
