#!/usr/bin/env node
/**
 * Puts the boss's 2026-12-03 stove-league rule (baseball + e-sports) at the top of the jbnews account's five sports rounds.
 *   node scripts/회차에-20261203-스토브리그를-넣는다.mjs [--적는다|--자가시험]
 * Without --적는다 it only reports what would change. Safe to run twice.
 */
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

export const 조직 = '953d4e54-f96e-4d6d-b33e-33311fbd09ad';
export const 회차 = [
  ['09', 'trig_01GeyrdjqmGjtu3cCt6ynZHm'], ['11', 'trig_01UW2RtJac77hBVz1tkgCQxN'],
  ['14', 'trig_01RgAwm6L1q4nBhanUgz3s8N'],
  ['15', 'trig_01EwjhZx3AKXuEyHK82N9DEn'], ['16', 'trig_01ErSZQm2VhuNYMRBi3MCufF'],
]; // sports rounds = 온회차 in collect-jbnews-sports-articles.mjs
export const 자국 = '[사장님 2026-12-03] 야구·e스포츠 스토브리그를 제대로 챙긴다';
export const 끝표 = '<!-- ⬆ 여기까지가 2026-12-03 스토브리그 머리절이다 ⬇ -->';

export const 머리절 = [
  '# 🔴🔴 ' + 자국 + ' — 아래 어떤 글보다 먼저다',
  '',
  '사장님 말씀 그대로: 「중부매일계정에게 기사쓰라 해. 야구 와 e스포츠 스토브리그 제대로 챙기게 해」',
  '12월 3일 구자욱이 SSG와 8년 308억 원 FA 계약(KBO리그 사상 최대)을 했는데, 회차가 이 소식을 스스로 잡지 못했다.',
  '',
  '## 1. 회차마다 스토브리그 소식을 먼저 확인한다',
  '- 야구: KBO 10개 구단 공식 발표(보도자료·공식 SNS)와 KBO 공시에서 지난 회차 뒤에 나온 FA 계약, 트레이드, 외국인 선수 계약, 비FA 다년 계약, 포스팅, 감독 선임을 찾는다.',
  '- e스포츠: LCK 10개 팀 공식 발표(공식 SNS)와 LCK 공지에서 지난 회차 뒤에 나온 주전 선수 영입·이적·재계약, 감독 선임을 찾는다.',
  '- 경기가 없는 날이라도 이 확인을 건너뛰지 않는다.',
  '',
  '## 2. 무엇을 기사로 쓰나',
  '- 야구 FA 계약은 한 건도 빠뜨리지 않고 쓴다. 남은 FA(원태인 등)가 계약하면 그 회차에서 바로 쓴다.',
  '- 큰 트레이드, 포스팅 결과, 외국인 선수 재계약·영입도 쓴다.',
  '- e스포츠는 LCK 주전 선수와 감독의 이동을 쓴다. 같은 날 한 팀의 여러 발표는 한 기사로 묶는다.',
  '- 앞 회차에서 이미 쓴 소식은 다시 쓰지 않는다(jbnews.com 에서 검색해 확인한다).',
  '',
  '## 3. 지킬 것',
  '- 구단·팀 공식 발표로 확인된 것만 쓴다. 「협상 중」「관심」「유력」 같은 소문은 쓰지 않는다.',
  '- 계약 금액·기간·조건은 공식 발표 숫자 그대로 쓰고, 출처를 원고 맨 아래에 적는다.',
  '- 기자명·형식·사진 규칙은 아래 본문 지침을 그대로 따른다. 관련기사는 같은 선수나 같은 스토브리그의 최근 중부매일 기사 1건이다.',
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
  본다('boss words verbatim', 머리절.includes('야구 와 e스포츠 스토브리그 제대로 챙기게 해'));
  본다('baseball and esports both', 머리절.includes('KBO 10개 구단') && 머리절.includes('LCK 10개 팀'));
  본다('five sports rounds', 회차.length === 5 && 회차.every(([, t]) => t.startsWith('trig_')));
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
