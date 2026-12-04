#!/usr/bin/env node
/**
 * Puts the boss's 2026-12-04 rule at the top of the jbnews account's 10 o'clock (weather) round:
 * do not email the weather manuscript; leave it in the chat only. 5번 takes it from the chat into the CMS.
 *   node scripts/회차에-20261204-날씨메일금지를-넣는다.mjs [--적는다|--자가시험]
 * Without --적는다 it only reports what would change. Safe to run twice.
 */
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

export const 조직 = '953d4e54-f96e-4d6d-b33e-33311fbd09ad';
export const 회차 = [['10', 'trig_01QLALBiamUfmxWngeTULv12']]; // weather, daily
export const 자국 = '[사장님 2026-12-04] 날씨 원고는 메일로 보내지 않는다';
export const 끝표 = '<!-- ⬆ 여기까지가 2026-12-04 날씨 메일 금지 머리절이다 ⬇ -->';

export const 머리절 = [
  '# 🔴🔴 ' + 자국 + ' — 아래 어떤 글보다 먼저다',
  '',
  '사장님 말씀 그대로: 「cms에 날씨기사 넣어야지, 왜 이메일을 보내나?」',
  '',
  '- 날씨 원고를 메일(Gmail 포함, 어느 주소로도)로 보내지 않는다. 메일 초안도 만들지 않는다.',
  '- 원고는 이 대화의 마지막 답에 [제목] [부제목] [사진] [본문] [추천 키워드] [관련기사] [분류] 순서로 전문을 적는다. 5번이 이 대화에서 받아 CMS에 넣는다.',
  '- 아래 글에서 「메일」「보낸다」「발송」이라고 한 자리는 모두 「이 대화에 적는다」로 읽는다.',
  '- 맨 끝의 「검사: …」 줄도 이 대화에 적는다. 셋 가운데 하나라도 못 맞추면 원고 대신 그 이유를 적는다.',
  '',
  끝표,
  '',
  '',
].join('\n');

/** Removes an earlier copy of this header if present and puts the new one first. */
export function 고치기(옛글, 쓸머리절 = 머리절) {
  if (typeof 옛글 !== 'string' || !옛글) return { 바뀌었나: false, 까닭: '지침이 비어 있다', 글: 옛글 };
  const 머리 = 쓸머리절.split('\n')[0].split(' — ')[0];
  const i = 옛글.indexOf(머리);
  if (i < 0) return { 바뀌었나: true, 까닭: '머리절을 맨 앞에 붙였다', 글: 쓸머리절 + 옛글 };
  if (i > 0) return { 바뀌었나: false, 까닭: '머리절이 맨 앞이 아닌 곳에 있다 — 직접 확인한다', 글: 옛글 };
  const 끝 = 옛글.indexOf(끝표);
  if (끝 < 0) return { 바뀌었나: false, 까닭: '앞서 붙인 머리절의 끝을 못 찾았다 — 직접 확인한다', 글: 옛글 };
  const 새글 = 쓸머리절 + 옛글.slice(끝 + 끝표.length).replace(/^\n+/, '');
  if (새글 === 옛글) return { 바뀌었나: false, 까닭: '이미 같은 머리절이 들어 있다', 글: 옛글 };
  return { 바뀌었나: true, 까닭: '머리절을 갈아 끼웠다', 글: 새글 };
}

const 이파일이진입점 = process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1]);

if (이파일이진입점 && process.argv.includes('--자가시험')) {
  let 탈 = 0;
  const 본다 = (이름, 참) => { console.log((참 ? '  OK   ' : '  FAIL ') + 이름); if (!참) 탈 += 1; };
  const a = 고치기('# 🔴🔴 [사장님 2026-12-01] 앞 머리절\n본문\n');
  본다('first run puts the header first', a.바뀌었나 && a.글.startsWith('# 🔴🔴 ' + 자국));
  본다('older text is kept', a.글.includes('[사장님 2026-12-01]') && a.글.includes('본문'));
  본다('second run changes nothing', !고치기(a.글).바뀌었나);
  본다('one copy after two runs', 고치기(a.글).글.split(자국).length - 1 === 1);
  본다('boss words verbatim', 머리절.includes('cms에 날씨기사 넣어야지, 왜 이메일을 보내나?'));
  본다('no-mail rule', 머리절.includes('메일(Gmail 포함, 어느 주소로도)로 보내지 않는다'));
  const 앞선 = '# 🔴🔴 [사장님 2026-12-03] 날씨 기사 세 가지 — 아래 어떤 글보다 먼저다\n규칙\n<!-- ⬆ 여기까지가 2026-12-03 날씨 세 가지 머리절이다 ⬇ -->\n\n본문\n';
  본다('keeps the 12-03 header after it', 고치기(앞선).글.includes('[사장님 2026-12-03]') && 고치기(앞선).글.startsWith('# 🔴🔴 ' + 자국));
  본다('weather round only', 회차.length === 1 && 회차[0][0] === '10');
  console.log(탈 ? '\nFAILED ' + 탈 : '\nall passed');
  process.exit(탈 ? 1 : 0);
}

if (이파일이진입점 && !process.argv.includes('--자가시험')) {
  const 적는다 = process.argv.includes('--적는다');
  const require = createRequire('file:///C:/Users/User/Documents/GitHub/klifemap/package.json');
  const puppeteer = require('puppeteer-core');
  const b = await puppeteer.connect({ browserURL: 'http://127.0.0.1:' + (process.env.KLM_CHROME_PORT || '9222'), defaultViewport: null, protocolTimeout: 240000 });
  const page = await b.newPage();
  let 탈 = 0;
  try {
    await page.goto('https://claude.ai/scheduled-task/' + 회차[0][1], { waitUntil: 'domcontentloaded', timeout: 90000 }).catch((e) => console.log('goto ' + e.message));
    await new Promise((r) => setTimeout(r, 4000));
    for (const [시, trig] of 회차) {
      const 읽기 = () => page.evaluate(async (o, t) => {
        const res = await fetch('/api/organizations/' + o + '/cowork/scheduled_tasks/' + t, { headers: { accept: 'application/json' } });
        return { 상태: res.status, 글: await res.text() };
      }, 조직, trig);
      const 받은 = await 읽기();
      if (받은.상태 !== 200) { console.log('FAIL ' + 시 + ' read ' + 받은.상태); 탈 += 1; continue; }
      const 옛글 = JSON.parse(받은.글).trigger?.derived_state?.prompt;
      if (typeof 옛글 !== 'string' || !옛글) { console.log('FAIL ' + 시 + ' prompt not found'); 탈 += 1; continue; }
      const r = 고치기(옛글);
      if (!r.바뀌었나) { console.log('SAME ' + 시 + ' ' + r.까닭); continue; }
      if (!적는다) { console.log('PLAN ' + 시 + ' ' + 옛글.length + ' -> ' + r.글.length + ' ' + r.까닭); continue; }
      const 답 = await page.evaluate(async (o, t, prompt) => {
        const res = await fetch('/api/organizations/' + o + '/cowork/scheduled_tasks/' + t, {
          method: 'PATCH', headers: { accept: 'application/json', 'content-type': 'application/json' }, body: JSON.stringify({ prompt }),
        });
        return { 상태: res.status, 글: (await res.text()).slice(0, 300) };
      }, 조직, trig, r.글);
      if (답.상태 !== 200) { console.log('FAIL ' + 시 + ' write ' + 답.상태 + ' ' + 답.글.replace(/\s+/g, ' ')); 탈 += 1; continue; }
      const t2 = JSON.parse((await 읽기()).글).trigger;
      const 모은글 = [
        t2.derived_state?.prompt,
        ...(t2.session_request?.events || []).map((e) => e?.payload?.internal_anthropic_catchall?.message?.content),
        ...(t2.job_config?.ccr?.events || []).map((e) => e?.data?.message?.content),
      ].map((x) => String(x || '')).filter(Boolean);
      const 든곳 = 모은글.filter((x) => x.includes(자국)).length;
      const 됐나 = 모은글.length > 0 && 든곳 === 모은글.length;
      console.log((됐나 ? 'OK   ' : 'FAIL ') + 시 + ' ' + 옛글.length + ' -> ' + r.글.length + ' read back ' + 든곳 + '/' + 모은글.length);
      if (!됐나) 탈 += 1;
    }
  } finally { await page.close().catch(() => {}); b.disconnect(); }
  process.exit(탈 ? 1 : 0);
}
