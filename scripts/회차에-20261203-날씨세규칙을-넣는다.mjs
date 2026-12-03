#!/usr/bin/env node
/**
 * Puts the boss's 2026-12-03 weather rules at the top of the jbnews account's 10 o'clock (weather) round:
 * no repeated words between title and subtitle, body at least 800 chars without spaces, the latest weather article as related.
 *   node scripts/회차에-20261203-날씨세규칙을-넣는다.mjs [--적는다|--자가시험]
 * Without --적는다 it only reports what would change. Safe to run twice.
 */
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

export const 조직 = '953d4e54-f96e-4d6d-b33e-33311fbd09ad';
export const 회차 = [['10', 'trig_01QLALBiamUfmxWngeTULv12']]; // weather, daily
export const 자국 = '[사장님 2026-12-03] 날씨 기사 세 가지 — 제목·부제 중복, 800자, 관련기사';
export const 끝표 = '<!-- ⬆ 여기까지가 2026-12-03 날씨 세 가지 머리절이다 ⬇ -->';

export const 머리절 = [
  '# 🔴🔴 ' + 자국 + ' — 아래 어떤 글보다 먼저다',
  '',
  '사장님 말씀 그대로: 「날씨 기사: (1) 제목/부제에 4일, 충청권 대체로 맑고 아침 영하권… 등 중복해서 쓰지마..(2) 800자 안됨 (3) 관련기사에 최근 날씨 기사 한 건 안넣음....개판이야...오늘 건 냅두고 내일부터 똑바로 써」',
  '',
  '## 1. 제목과 부제목에 같은 말을 쓰지 않는다',
  '- 부제목에 날짜(「4일」)를 다시 쓰지 않는다.',
  '- 제목에 쓴 낱말(충청권·청주·대전·맑고·영하권·포근 등)을 부제목에 다시 쓰지 않는다. 「아침」「낮」 같은 시간대 말만 예외다.',
  '- 부제목은 제목에 없는 수치(기온 범위·일교차·강수확률·바람)로 짧게 쓴다. 도시 이름을 늘어놓지 않는다.',
  '- 사장님이 고치신 판: 제목 「[날씨] 2일 충청권 아침 0도 안팎으로 쌀쌀, 낮엔 16~17도로 포근」 / 부제목 「아침 -1~0도 일교차 16~18도…강수확률 최대 30%」',
  '- 잘못 쓴 판(12월 3일): 제목 「[날씨] 4일 청주·대전 아침 영하권, 낮엔 맑고 포근」 / 부제목 「4일 충청권 대체로 맑고 아침 영하권…청주 영하 1도·충주 영하 1도·대전 0도, 낮엔 12~14도로 포근」 — 날짜·청주·대전·맑고·영하권·포근을 두 번 썼다.',
  '',
  '## 2. 본문은 공백을 빼고 800자 미만이면 보내지 않는다',
  '- 12월 3일 원고는 공백을 빼고 356자였다. 800자가 바닥이고, 아래 본문의 1,000자 지시는 그대로 목표다.',
  '- 다 쓰면 본문 문단만(제목·부제목·사진설명·기자명 제외) 공백을 빼고 직접 센다. 800자 밑이면 보내지 않고 더 찾아 채운다.',
  '- 채울 거리는 확인한 값으로만 찾는다: 기상청 단기예보(모레 기온·하늘), 중기예보(주말 전망), 에어코리아 미세먼지 예보, 오늘 관측값, 기상특보. 느낌·생활 조언·지역끼리 비교하는 문장으로 채우지 않는다.',
  '',
  '## 3. [관련기사]에 가장 최근 중부매일 날씨 기사 1건을 반드시 적는다',
  '- jbnews.com 에서 「[날씨]」 기사 가운데 가장 최근 것 1건의 제목과 기사번호(idxno)를 적는다. 보통 전날 날씨 기사다.',
  '- 번호는 기사 주소에서 직접 읽는다. 지어내지 않는다.',
  '',
  '## 4. 보내기 전에 세 가지를 스스로 대조한다',
  '- 메일 맨 아래에 이 줄을 적는다: 「검사: 부제목 중복 없음 / 본문 공백 제외 ○○○자 / 관련기사 [제목](번호)」',
  '- 셋 가운데 하나라도 못 맞추면 보내지 않고 이 대화에 그 이유를 적는다.',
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
  본다('boss words verbatim', 머리절.includes('오늘 건 냅두고 내일부터 똑바로 써'));
  본다('three rules', 머리절.includes('## 1.') && 머리절.includes('800자 미만이면 보내지 않는다') && 머리절.includes('가장 최근 중부매일 날씨 기사 1건'));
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
