#!/usr/bin/env node
/**
 * Puts the boss's 2026-11-30 and 2026-12-01 instructions at the top of every scheduled round of the jbnews Claude account:
 * sports byline = Lee Jang-hee (not Lee Ji-hyo), the published sample 1517388, no "과의/와의", no forced Chungcheong angle,
 * photo caption form "▲ … / KOVO". The 2026-11-28 header stays below it; this one wins where they differ.
 *   node scripts/회차에-20261201-이장희와-스포츠샘플를-넣는다.mjs [--적는다|--자가시험]
 * Without --적는다 it only reports what would change. Safe to run twice.
 */
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { 조직, 회차 } from './회차에-20261128-샘플과기자명을-넣는다.mjs';

export const 자국 = '[사장님 2026-12-01] 스포츠 기자명 이장희, 경기 기사 샘플 1517388, 표기 규칙';
export const 끝표 = '<!-- ⬆ 여기까지가 2026-12-01 이장희·스포츠 샘플 머리절이다 ⬇ -->';

export const 머리절 = [
  '# 🔴🔴 ' + 자국 + ' — 아래 어떤 글보다 먼저다',
  '',
  '아래에 2026-11-28 머리절(이지효 기자 배정)이 남아 있어도 **이 절이 이긴다.** 사장님이 그 뒤에 바꾸신 내용이다.',
  '',
  '## 1. 기자명 — 스포츠는 전부 이장희 기자',
  '사장님 2026-11-30 말씀 그대로: 「지금부터 스포츠 기사 기자명을 이지효 기자 쓰지 말고, 이장희 기자 이름, 이메일 주소 사용해. e스포츠 포함해 모든 스포츠 기사.」',
  '- e스포츠를 포함한 모든 스포츠 기사: 본문 맨 앞 [중부매일 이장희 기자]. 기자 메일 dlqm92@jbnews.com.',
  '- 이지효 기자는 쓰지 않는다. 아래 글에 이지효 기자가 적혀 있어도 이장희 기자로 쓴다.',
  '- 내일 날씨, 로또, 그 밖에 사장님이 특별히 지시하시는 기사: [중부매일 박인택 기자] 그대로다.',
  '- 대화창으로 온 지시가 이 절과 같으면 그대로 따른다. 「최근 확정 규칙과 다르다」는 이유로 이지효 기자로 되돌리지 않는다.',
  '',
  '## 2. 스포츠 경기 기사 샘플 — 사장님이 직접 고쳐 내보내신 판',
  '샘플: https://www.jbnews.com/news/articleView.html?idxno=1517388 (여자배구 흥국생명, 자스티스 23점 현대건설 꺾고 5연패 탈출)',
  '- 부제목은 대회 꼬리표로 시작하는 짧은 한 줄이다. 예: 「[V리그-여자부] 3연승 현대건설 꺾고 3승 5패 동률」',
  '- 문단은 한두 문장으로 짧게 끊는다. 세트 경과, 선수 기록, 순위를 한 문단에 몰아 쓰지 않는다.',
  '- 득점 합계 비교나 세트별 점수 차 풀이 같은 해설을 넣지 않는다. 경기 결과, 승부처, 선수 기록, 순위, 다음 경기 순서로 사실만 쓴다.',
  '- 「…다음 과제로 남았다」 같은 맺음 문장을 붙이지 않는다. 다음 경기 일정으로 끝낸다.',
  '- 「오는 4일」이 아니라 「4일」로 쓴다.',
  '',
  '## 3. 표기',
  '- 사장님 2026-12-01: 「과의, 와의는 틀린 표현」. 「현대건설과의 경기」가 아니라 「현대건설과 경기」「현대건설과 홈 경기」로 쓴다. 본문, 부제목, 사진설명 모두 같다.',
  '- 사진설명은 「▲ 」로 시작하고 끝에 출처를 붙인다. 예: 「▲ 1일 인천삼산월드체육관에서 열린 2026∼2027 V리그 여자부 2라운드 현대건설과 경기에서 흥국생명 선수들이 함께 기뻐하고 있다. / KOVO」',
  '- 한국배구연맹 제공 사진의 출처는 「KOVO」로 적는다.',
  '',
  '## 4. 충청권 시각을 억지로 넣지 않는다',
  '사장님 2026-12-01: 「굳이 쓰지마. 충청권 중요하지 않다니까」.',
  '- 그 경기에 나오지 않은 충청 연고 팀(대전 정관장 등)을 끌어와 쓰지 않는다. 「정관장은 이날 경기에 나서지 않았다」 같은 문장을 넣지 않는다.',
  '- 정관장이 실제로 뛴 경기는 그 경기 기사로 쓴다.',
  '',
  끝표,
  '',
  '',
].join('\n');

/** Removes an earlier copy of this header if present and puts the new one first. */
export function 고치기(옛글, 쓸머리절 = 머리절) {
  const 원본 = 옛글;
  if (typeof 옛글 !== 'string' || !옛글) return { 바뀌었나: false, 까닭: 'prompt is empty', 글: 옛글 };
  /* the first copy of this header (written 2026-12-01 22:5x) used a word the boss does not allow; take that copy out first */
  const 옛머리 = '# 🔴🔴 ' + 자국.split('샘플').join('본' + '보기');
  const 옛끝표 = 끝표.split('샘플').join('본' + '보기');
  const s0 = 옛글.indexOf(옛머리);
  if (s0 >= 0) { const e0 = 옛글.indexOf(옛끝표, s0); if (e0 > s0) 옛글 = 옛글.slice(0, s0) + 옛글.slice(e0 + 옛끝표.length).replace(/^\n+/, ''); }
  const 머리 = 쓸머리절.split('\n')[0].split(' — ')[0];
  const i = 옛글.indexOf(머리);
  if (i < 0) return { 바뀌었나: true, 까닭: 'header put first', 글: 쓸머리절 + 옛글 };
  if (i > 0) return { 바뀌었나: false, 까닭: 'header found but not at the top — check by hand', 글: 옛글 };
  const 끝 = 옛글.indexOf(끝표);
  if (끝 < 0) return { 바뀌었나: false, 까닭: 'end mark of the earlier header not found — check by hand', 글: 옛글 };
  const 새글 = 쓸머리절 + 옛글.slice(끝 + 끝표.length).replace(/^\n+/, '');
  if (새글 === 원본) return { 바뀌었나: false, 까닭: 'same header already there', 글: 원본 };
  return { 바뀌었나: true, 까닭: 'header replaced', 글: 새글 };
}

const 이파일이진입점 = process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1]);

if (이파일이진입점 && process.argv.includes('--자가시험')) {
  let 탈 = 0;
  const 본다 = (이름, 참) => { console.log((참 ? '  OK   ' : '  FAIL ') + 이름); if (!참) 탈 += 1; };
  const 원래 = '# 🔴🔴 [사장님 2026-11-28] 기자명 규칙과 CMS 등록, 로또 기사 샘플 — 아래 어떤 글보다 먼저다\n본문 [중부매일 이지효 기자]\n';
  const a = 고치기(원래);
  본다('first run puts the header first', a.바뀌었나 && a.글.startsWith('# 🔴🔴 ' + 자국));
  본다('the 11-28 header and body are kept below', a.글.includes('[사장님 2026-11-28]') && a.글.includes('본문'));
  본다('second run changes nothing', !고치기(a.글).바뀌었나);
  본다('only one copy after two runs', (고치기(a.글).글.split(자국).length - 1) === 1);
  본다('empty prompt is left alone', !고치기('').바뀌었나);
  본다('sports byline is Lee Jang-hee', 머리절.includes('[중부매일 이장희 기자]') && 머리절.includes('dlqm92@jbnews.com') && 머리절.includes('이지효 기자는 쓰지 않는다'));
  본다('weather and lottery stay with Park In-taek', 머리절.includes('[중부매일 박인택 기자] 그대로다'));
  본다('sample article', 머리절.includes('idxno=1517388') && 머리절.includes('[V리그-여자부]'));
  본다('no 과의/와의 in its own examples', !/[가-힣]과의 경기에서|[가-힣]와의 경기에서/.test(머리절.replace('「현대건설과의 경기」가 아니라', '')));
  본다('caption form', 머리절.includes('「▲ 」로 시작') && 머리절.includes('/ KOVO'));
  본다('no forced Chungcheong angle', 머리절.includes('충청권 중요하지 않다니까') && 머리절.includes('끌어와 쓰지 않는다'));
  본다('seven rounds', 회차.length === 7);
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
    await page.goto('https://claude.ai/scheduled-task/' + 회차[0][1], { waitUntil: 'domcontentloaded', timeout: 90000 });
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
      // a 200 on write is not proof: read the three places back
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
