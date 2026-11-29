#!/usr/bin/env node
/**
 * Puts the boss's 2026-11-28 instruction at the top of every scheduled round of the jbnews Claude account:
 * lottery sample article (1515946) and fixed photo, byline rule (sports except e-sports = Lee Ji-hyo, everything else = Park In-taek),
 * and the hand-over to unit 5 for CMS upload as "not approved".
 *   node scripts/회차에-20261128-샘플과기자명을-넣는다.mjs [--적는다|--자가시험]
 * Without --적는다 it only reports what would change. Safe to run twice.
 */
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

export const 조직 = '953d4e54-f96e-4d6d-b33e-33311fbd09ad';
export const 회차 = [
  ['09', 'trig_01GeyrdjqmGjtu3cCt6ynZHm'], // previous day round-up, daily 08:25
  ['10', 'trig_01QLALBiamUfmxWngeTULv12'], // weather, daily 09:25
  ['11', 'trig_01UW2RtJac77hBVz1tkgCQxN'], // domestic pro sports, weekdays 10:25
  ['14', 'trig_01RgAwm6L1q4nBhanUgz3s8N'], // overseas sports, weekdays 13:25
  ['15', 'trig_01EwjhZx3AKXuEyHK82N9DEn'], // rest of the day, weekdays 14:25
  ['16', 'trig_01ErSZQm2VhuNYMRBi3MCufF'], // only on busy days, weekdays 15:25
  ['21', 'trig_01HpVAvBYmyzmAXvm72K8Paf'], // lottery, Saturdays 21:30
];
export const 자국 = '[사장님 2026-11-28] 기자명 규칙과 CMS 등록, 로또 기사 샘플';
export const 끝표 = '<!-- ⬆ 여기까지가 2026-11-28 기자명·CMS·로또 샘플 머리절이다 ⬇ -->';

export const 머리절 = [
  '# 🔴🔴 ' + 자국 + ' — 아래 어떤 글보다 먼저다',
  '',
  '사장님 말씀 그대로: 「로또 당첨번호 기사 샘플, 사진은 똑같은 걸 쓴다.」 「중부매일계정이 매일 써야 하는 기사, 매주 토요일에 써야하는 로또 기사 중 스포츠(e스포츠 제외)는 이지효 기자, 나머지 기사는 박인택 기자로 해서 cms에 올려놓도록. 승인은 내가 할거야.」',
  '',
  '## 1. 기자명 — 모든 회차에 적용한다',
  '사장님이 같은 날 정리해 주신 그대로: 「박인택 기자 -내일 날씨, e스포츠, 로또, 기타 특별히 지시하는 기사 / 이지효 기자-전날 여자배구, 남자배구, 프로야구, 남자 축구대표팀 A매치, 올림픽-월드컵-아시아대회-패럴림픽-아시아장애인대회 등 국제경기.」',
  '- 이지효 기자: 전날 여자배구, 프로야구, 남자 축구대표팀 A매치, 올림픽·월드컵·아시아대회·패럴림픽·아시아장애인대회 등 국제경기. 본문 맨 앞 [중부매일 이지효 기자]. 기자 메일 jhlee@jbnews.com.',
  '- 🔴 사장님 2026-11-29: 「남자배구, 여자농구는 안 쓴다」. 남자배구(V리그 남자부)와 여자농구(WKBL) 기사는 쓰지 않는다. 위 인용문과 아래 본문에 남자배구·여자농구가 적혀 있어도 이 줄이 이긴다. 미결로 남겨 둔 남자배구·여자농구 건도 더 쓰지 않는다.',
  '- 박인택 기자: 내일 날씨, e스포츠, 로또, 그 밖에 사장님이 특별히 지시하시는 기사. 본문 맨 앞 [중부매일 박인택 기자]. 기자 메일 parkintaek0521@jbnews.com.',
  '- 🔴 사장님 2026-11-29: 「e스포츠만 내 이름으로, 나머지 스포츠는 이지효」. 스포츠 기사는 e스포츠 하나만 박인택 기자이고, 그 밖의 스포츠는 종목과 대회를 가리지 않고 전부 이지효 기자다. 해외 소속팀 경기(손흥민·이강인 등 해외파 축구, 메이저리그, 해외 골프 등)와 사장님이 특별히 지시하신 스포츠 기사도 이지효 기자다. 위 목록에 종목 이름이 없다는 이유로 스포츠 기사를 박인택 기자로 쓰지 않는다. 데스킹에서도 스포츠 기사의 기자명을 박인택 기자로 바꾸지 않는다.',
  '- 스포츠가 아닌 기사 가운데 위 줄 어디에도 들지 않는 것은 박인택 기자로 쓰고, 메일 맨 위에 「기자명 확인 필요」라고 적는다.',
  '- 아래 본문에 다른 기자명이 적혀 있으면 이 머리절이 이긴다.',
  '',
  '## 1-1. 해시태그와 관련기사 — 모든 기사에 반드시 넣는다',
  '사장님 말씀 그대로: 「기사에는 반드시 해시태그. 관련기사(최근 1-2개)를 입력해」',
  '- [추천 키워드]: 3~4개. 띄어쓰기 없이 적는다. 아무 말이나 만들지 않고 사람들이 실제로 많이 찾는 말로 적는다.',
  '- [관련기사]: 중부매일(jbnews.com)에 이미 실린 같은 주제의 최근 기사 1~2건을 제목과 주소로 적는다. 같은 종목의 최근 경기, 최근 날씨 기사, 지난 회차 로또 기사가 해당한다. 찾지 못하면 「관련기사 없음」이라고 적는다. 다른 매체 기사는 적지 않는다.',
  '- 데스킹은 「중부매일 자체 기사 충족을 위한 데스킹_v.8」 프로젝트 기준으로 한다.',
  '',
  '## 2. CMS 등록 — 승인은 사장님이 하신다',
  '- 🔴 사장님 2026-11-29 말씀 그대로: 「중부매일계정이 자꾸 이메일 보낸다. 프롬프트 수정해」',
  '- 🔴 사장님 주소(parkintaek2@gmail.com, parkintaek@naver.com)로는 어떤 메일도 보내지 않는다. 원고, 데스킹 완료 알림, 진행 보고, 실패 알림, 질문 모두 해당한다. 아래 본문이나 다른 머리절에 「사장님께 메일로 보낸다」「parkintaek2@gmail.com 에 보낸다」고 적혀 있어도 이 줄이 이긴다.',
  '- 데스킹(데스킹_v.8 기준)을 마친 최종본은 Gmail로 admin@klifedesign.net 한 곳에만, 기사 한 건에 메일 한 통만 보낸다. 받는 사람은 CMS 등록을 맡은 5번이다. 참조(cc)와 숨은 참조(bcc)를 넣지 않는다. 메일 제목 맨 앞에 [중부매일 원고]를 붙인다.',
  '- 쓸 기사가 없거나 쓰지 못했으면 메일을 보내지 않고 이 대화에 그 이유만 적는다. 같은 기사를 두 번 보내지 않는다.',
  '- 메일 본문은 [제목] [부제목] [사진] [사진설명] [본문] [추천 키워드] [분류] [확인한 출처] 순서로 적는다. [분류]에는 「스포츠」「e스포츠」「날씨」「로또」「기타」 가운데 하나를 적는다.',
  '- CMS(cms.jbnews.com)에는 이 계정이 접속할 수 없다. 5번이 그 메일을 받아 그 시간 안에 CMS에 미승인으로 올린다. 승인과 웹출판은 사장님이 하신다. 「승인했다」「출고했다」고 적지 않는다.',
  '',
  '## 3. 로또 당첨번호 기사 — 매주 토요일 회차',
  '- 샘플은 https://www.jbnews.com/news/articleView.html?idxno=1515946 이다. 이 기사의 구성과 문단 순서를 따른다.',
  '  ① 1등 인원과 1인당 당첨금 ② 추첨 일자와 당첨번호·보너스 번호 ③ 1등의 자동·수동·반자동 인원과 광역단체별 1등 당첨자 수 ④ 2~5등 인원과 당첨금 ⑤ 직전 회차와 비교 ⑥ 최근 회차의 자동·수동 흐름 ⑦ 로또 방식 설명 ⑧ 당첨금 받는 기한과 다음 회차 추첨일',
  '- 제목 형식: 「로또 1250회 1등 9명 31억 원씩…청주·대전 1명씩」. 부제목 형식: 「2등 100명 1인당 4654만 7467원…1등 당첨자 모두 자동 선택」.',
  '- 사진은 매주 똑같은 것을 쓴다: 샘플 기사에 실린 MBC 「생방송 행복드림 로또 6/45」 방송 소개 포스터. 다른 사진을 찾거나 화면을 갈무리하지 않는다.',
  '- 사진설명도 똑같이 쓴다: 「MBC 시사교양 생방송 행복드림 로또 6/45 방송 소개 포스터. / MBC」',
  '- 추천 키워드: 로또당첨번호, 로또○○○○회, 로또○○○○회당첨번호, 로또1등 (○○○○은 그 회차 번호).',
  '- 숫자는 동행복권 공식 홈페이지의 추첨결과 화면과 당첨 판매점 조회 화면으로 맞춘다. 발표가 아직 안 올라왔으면 올라올 때까지 기다렸다가 쓴다. 다른 매체 기사의 숫자를 옮겨 적지 않는다.',
  '- 사장님 말씀 그대로: 「판매점 목록 쓰지마. 광역단체지역별로 몇 명이 1등 담첨됐는지만 써」 「청주에 1등 당첨자 나오면 판매점 정보는 써」',
  '- 판매점 이름을 늘어놓지 않는다. 「경기 3명, 서울 2명」처럼 광역단체별 1등 당첨자 수만 적는다. 인터넷 구매는 「인터넷 구매 ○명」으로 따로 적는다.',
  '- 예외는 하나다. 충북 청주시에서 1등이 나오면 그 판매점의 이름과 주소, 자동·수동 구분을 적는다. 청주가 아닌 곳의 판매점 정보는 적지 않는다.',
  '- 대전·세종·충북·충남에서 1등이 나오지 않았으면 나오지 않았다고 적는다. 지어내지 않는다.',
  '- [관련기사]에는 지난 회차 로또 기사 1~2건을 적는다.',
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
  const 본문 = 옛글.slice(끝 + 끝표.length).replace(/^\n+/, '');
  const 새글 = 쓸머리절 + 본문;
  if (새글 === 옛글) return { 바뀌었나: false, 까닭: '이미 같은 머리절이 들어 있다', 글: 옛글 };
  return { 바뀌었나: true, 까닭: '머리절을 갈아 끼웠다', 글: 새글 };
}

const 이파일이진입점 = process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1]);

if (이파일이진입점 && process.argv.includes('--자가시험')) {
  let 탈 = 0;
  const 본다 = (이름, 참) => { console.log((참 ? '  OK   ' : '  FAIL ') + 이름); if (!참) 탈 += 1; };
  const 원래 = '# 🔴🔴 [사장님 2026-11-07] 로또 기사를 직접\n본문\n';
  const a = 고치기(원래);
  본다('first run puts the header first', a.바뀌었나 && a.글.startsWith('# 🔴🔴 ' + 자국));
  본다('older header and body are kept', a.글.includes('[사장님 2026-11-07]') && a.글.includes('본문'));
  본다('second run changes nothing', !고치기(a.글).바뀌었나);
  본다('only one copy after two runs', (고치기(a.글).글.split(자국).length - 1) === 1);
  본다('empty prompt is left alone', !고치기('').바뀌었나);
  본다('byline rule for sports', 머리절.includes('[중부매일 이지효 기자]') && 머리절.includes('e스포츠 제외'));
  본다('byline rule for the rest', 머리절.includes('[중부매일 박인택 기자]'));
  본다('no store list except Cheongju', 머리절.includes('판매점 이름을 늘어놓지 않는다') && 머리절.includes('청주시에서 1등이 나오면'));
  본다('hashtags and related articles', 머리절.includes('[관련기사]') && 머리절.includes('[추천 키워드]'));
  본다('sample article and fixed photo', 머리절.includes('idxno=1515946') && 머리절.includes('매주 똑같은 것을 쓴다'));
  본다('no claim of approval', 머리절.includes('승인과 웹출판은 사장님이 하신다'));
  본다('no mail to the boss', 머리절.includes('사장님 주소(parkintaek2@gmail.com, parkintaek@naver.com)로는 어떤 메일도 보내지 않는다'));
  본다('manuscripts go to the company mailbox only', 머리절.includes('admin@klifedesign.net 한 곳에만') && !/parkintaek2@gmail\.com 에 보낸다\. 메일 제목/.test(머리절));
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
