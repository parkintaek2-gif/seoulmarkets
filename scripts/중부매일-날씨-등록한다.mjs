#!/usr/bin/env node
/**
 * 중부매일-날씨-등록한다.mjs — 날씨 회차 원고를 «메일로 보내지 않고» CMS 에 미승인으로 넣는다.
 *
 * ── 🔴 왜 (2026-12-04 · 사장님) ─────────────────────────────────────
 * 「cms에 날씨기사 넣어야지, 왜 이메일을 보내나? 똘아이네, 메모리 확인해」
 * 거두는 자(collect-jbnews-sports-articles.mjs)가 10시 날씨 회차를 09:33 에 메일로 보냈다.
 * 날씨는 메일이 아니라 CMS 다. ⇒ 거두는 자는 날씨 회차를 만나면 메일 대신 이 자를 부른다.
 *
 * 하는 일
 *   ① 오늘 날씨 대화(docs/고정업무-마커/날씨-시킨대화.txt 의 오늘 줄)에서 원고를 받는다
 *   ①-2 🔴 데스킹(v.8)을 거친다 — 사장님 2026-12-04 「데스킹 했는지도 확인해」. 실패하면 원고로 넣고 기록에 적는다
 *   ② [제목]·[부제목]·[본문]을 뜯어 등록 기록(JSON)을 짓는다
 *      - 제목의 「청주·대전」은 「충청권」으로(사장님 수정본 1517318)
 *      - 키워드 일곱 개, 기자 박인택, 분류 S1N3/S2N15
 *      - 관련기사 = 가장 최근 날씨 등록 기록의 등록번호
 *      - 사진 = 가장 최근 날씨 등록 기록의 사진(원고에 사진이 없을 때)
 *   ③ 중부매일-스포츠-등록.mjs 의 걸음을 차례로 부른다 — 첫걸음 → 둘째걸음 ×2 → 셋째걸음 → 관련넣기 → 본다
 *   ④ 등록번호를 기록에 적는다(다음 날 관련기사가 이것을 집는다)
 *
 * ⛔ 승인·예약·삭제를 하지 않는다. 상태는 언제나 미승인(recog-c=C).
 * ⛔ 메일을 보내지 않는다(사장님 2026-12-01 「메일버내지마」, 2026-12-04 위 말씀).
 *
 * 쓰는 법
 *   node scripts/중부매일-날씨-등록한다.mjs               오늘 것
 *   node scripts/중부매일-날씨-등록한다.mjs --원고 <파일>  받은 원고로
 *   node scripts/중부매일-날씨-등록한다.mjs --짓기만        JSON 만 짓고 CMS 는 안 건드린다
 *   node scripts/중부매일-날씨-등록한다.mjs --자가시험
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const 뿌리 = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const 자국방 = path.join(뿌리, 'docs', '자국');
const 키워드 = ['내일날씨', '청주날씨', '대전날씨', '세종날씨', '천안날씨', '충주날씨', '오늘날씨'];

function 인자(이름) {
  const i = process.argv.indexOf('--' + 이름);
  if (i < 0) return null;
  const v = process.argv[i + 1];
  return v && !v.startsWith('--') ? v : null;
}
const 있나 = (이름) => process.argv.includes('--' + 이름);

function 오늘() {
  const d = new Date();
  return `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
}

/** 원고 글에서 칸을 뜯는다 */
export function 원고뜯기(글) {
  const 줄 = String(글).replace(/\r/g, '').replace(/\*\*/g, '').split('\n');
  const 칸 = {};
  let 지금 = null;
  for (const l of 줄) {
    const m = l.trim().match(/^\[(제목|부제목|사진|사진 제목 및 캡션|본문|추천 키워드|관련기사|분류)\]\s*(.*)$/);
    if (m) { 지금 = m[1]; 칸[지금] = m[2] ? [m[2]] : []; continue; }
    if (/^(검사:|참고:|---+$|판정:)/.test(l.trim())) { 지금 = null; continue; }
    if (지금) 칸[지금].push(l);
  }
  const 한줄 = (k) => (칸[k] ?? []).map((s) => s.trim()).filter(Boolean)[0] ?? '';
  const 문단 = (칸['본문'] ?? []).map((s) => s.trim()).filter(Boolean)
    .map((s) => s.replace(/^[\[［]중부매일 [^\]］]*기자[\]］]\s*/, ''))
    .filter(Boolean)
    .filter((s) => !/^\d+분 전$/.test(s));
  let 제목 = 한줄('제목');
  /* 사장님 수정본(1517318) — 제목은 충청권 전체로. 데스킹이 「대전·청주」로 바꿔도 되돌린다 */
  제목 = 제목.replace(/^(\[날씨\]\s*\d+일)\s*(청주·대전|대전·청주)/, '$1 충청권');
  return { 제목, 부제: 한줄('부제목'), 문단 };
}

/** 가장 최근 날씨 등록 기록 — 관련기사 번호와 사진을 여기서 집는다 */
function 앞선날씨기록(제외파일) {
  const 파일 = fs.readdirSync(자국방)
    .filter((f) => /^중부매일-등록-\d{8}-날씨\d+일\.json$/.test(f) && f !== 제외파일)
    .sort();
  for (let i = 파일.length - 1; i >= 0; i--) {
    try {
      const j = JSON.parse(fs.readFileSync(path.join(자국방, 파일[i]), 'utf8'));
      if (j.등록번호) return { 파일: 파일[i], j };
    } catch { /* 다음 */ }
  }
  return null;
}

function 걸음(json, 번호, 걸음이름) {
  const 인 = [path.join(뿌리, 'scripts', '중부매일-스포츠-등록.mjs'), `--기사=${json}`];
  if (번호) 인.push(`--번호=${번호}`);
  인.push(`--${걸음이름}`);
  const 출력 = execFileSync('node', 인, {
    cwd: 뿌리, encoding: 'utf8', stdio: 'pipe', timeout: 300000,
    env: { ...process.env, CDP_ROOT: process.env.CDP_ROOT || 'http://[::1]:9222' },
  });
  return String(출력);
}

function 자가시험() {
  const 시험글 = `[제목]\n[날씨] 5일 청주·대전 종일 흐리고 비\n\n[부제목]\n아침 2~5도\n\n[사진]\n없음\n\n[본문]\n[중부매일 박인택 기자]\n\n첫 문단.\n\n둘째 문단.\n\n[추천 키워드] 내일날씨\n[관련기사] 어제\n\n검사: 본문 874자\n\n16분 전`;
  const r = 원고뜯기(시험글);
  const 맞다 = [
    ['제목을 충청권으로', r.제목 === '[날씨] 5일 충청권 종일 흐리고 비'],
    ['부제', r.부제 === '아침 2~5도'],
    ['기자줄·검사줄 빠짐', JSON.stringify(r.문단) === JSON.stringify(['첫 문단.', '둘째 문단.'])],
  ];
  /* 데스킹 답의 꼴 — **[제목]** 굵은 표, 기자명이 첫 문단 앞에 붙음, 캡션 칸, 끝의 --- 판정 */
  const 데 = 원고뜯기('📰 **수정된 최종 기사**\n\n**[제목]**\n[날씨] 5일 대전·청주 종일 비\n\n**[부제목]**\n최저 2~5도\n\n**[사진 제목 및 캡션]**\n▲ 사진\n\n**[본문]**\n\n[중부매일 박인택 기자] 첫 문단.\n\n둘째 문단.\n\n**[추천 키워드]**\n내일날씨\n\n---\n\n**판정:** 낼 수 있음');
  맞다.push(['데스킹 제목을 충청권으로', 데.제목 === '[날씨] 5일 충청권 종일 비']);
  맞다.push(['데스킹 부제', 데.부제 === '최저 2~5도']);
  맞다.push(['데스킹 본문 — 기자명 떼고 판정 빠짐', JSON.stringify(데.문단) === JSON.stringify(['첫 문단.', '둘째 문단.'])]);
  for (const [이름, ok] of 맞다) console.log(`${ok ? '✅' : '🔴'} ${이름}`);
  process.exit(맞다.every((x) => x[1]) ? 0 : 1);
}

async function 본() {
  if (있나('자가시험')) return 자가시험();
  const 날 = 오늘();
  const 원고파일 = 인자('원고') ?? path.join('docs', `원고-중부매일-${날}-날씨.txt`);
  if (!인자('원고')) {
    const 줄 = fs.readFileSync(path.join(뿌리, 'docs', '고정업무-마커', '날씨-시킨대화.txt'), 'utf8')
      .split('\n').map((s) => s.trim().split('\t')).filter((x) => x.length >= 2);
    const 오늘줄 = 줄.reverse().find((x) => x[0].replace(/-/g, '') === 날);
    if (!오늘줄) { console.log('⛔ 오늘 날씨 대화를 못 찾았다 — 등록하지 않는다'); process.exit(2); }
    console.log(`■ 원고 받기 — ${오늘줄[1]}`);
    execFileSync('node', [path.join(뿌리, 'scripts', '받는다-중부매일-대화에서-기사.mjs'),
      '--대화', 오늘줄[1], '--받는곳', 원고파일], { cwd: 뿌리, encoding: 'utf8', stdio: 'pipe', timeout: 300000 });
  }
  let r = 원고뜯기(fs.readFileSync(path.resolve(뿌리, 원고파일), 'utf8'));
  if (!r.제목 || !r.문단.length) { console.log('⛔ 원고에서 제목·본문을 못 뜯었다 — 등록하지 않는다'); process.exit(2); }

  /* 🔴 [2026-12-04 · 사장님] 「데스킹 했는지도 확인해」 — 원고를 그대로 넣지 않는다.
     데스킹(v.8 프로젝트)을 거친 최종본으로 넣는다. 그날 데스킹이 잡은 것: 「기온은 오늘보다 올라」(낮은 내려감),
     「중기예보」(단기예보였다), 7일 전국값, 생활 조언 문단.
     ⛔ 데스킹본이 800자(공백 제외) 밑이거나 뜯기지 않으면 원고로 넣고 그 사실을 기록에 남긴다. */
  let 데스킹 = '안 거침';
  if (!있나('데스킹없이')) {
    try {
      const D = await import('./desk-jbnews-article.mjs');
      const 요청 = ['[날씨 기사 데스킹 요청] 중부매일 사회 > 일반. 기자 박인택. 사장님 날씨 규칙: 제목은 충청권 요약, 부제에 제목 낱말·날짜 반복 금지, 본문 공백 제외 800자 이상, 첫 문단 권역 요약, 청주만 자세히, 지역끼리 비교 금지, 지역마다 문장 형식 다르게, 느낌·생활조언으로 채우지 않음, 수치는 기상청·에어코리아 값만. 사장님 2026-12-04 수정본 샘플(제목 「[날씨] 주말 내내 충청권 종일 흐리고 비… 강풍 동반」, 부제 「5일 기온은 올라 아침 최저 2~5도, 낮 최고 11~12도」, 지역마다 강수확률 되풀이 안 함, 긴 문장 끊기, 마지막 시설물·안전 당부 한 문단은 둠)의 형식을 따른다. 수정된 최종 기사는 [제목] [부제목] [본문] 칸으로 적는다.',
        '', '[제목]', r.제목, '', '[부제목]', r.부제, '', '[본문]', '［중부매일 박인택 기자］', '', ...r.문단.flatMap((p) => [p, ''])].join('\n');
      const dr = await D.혼자데스킹(요청, `[날씨 자동 데스킹] ${날}`);
      const d = dr?.됐나 && dr.기사 ? 원고뜯기(dr.기사) : null;
      const 글자 = d ? d.문단.join('').replace(/\s/g, '').length : 0;
      if (d && d.제목 && d.부제 && 글자 >= 800) {
        r = d; 데스킹 = `거침 — ${dr.판정 ?? ''} · ${글자}자 · ${dr.주소 ?? ''}`;
        fs.writeFileSync(path.join(뿌리, 'docs', `데스킹-중부매일-${날}-날씨.txt`), String(dr.답 ?? dr.기사), 'utf8');
      } else 데스킹 = `🔴 데스킹본을 못 썼다(${dr?.까닭 ?? (d ? `${글자}자` : '뜯기 실패')}) — 원고로 넣음`;
    } catch (e) { 데스킹 = `🔴 데스킹 실패 — ${String(e?.message ?? e).slice(0, 100)} — 원고로 넣음`; }
  }
  console.log(`■ 데스킹 — ${데스킹}`);

  const 일 = (r.제목.match(/\[날씨\]\s*(\d+)일/) ?? [])[1] ?? 'x';
  const 기록이름 = `중부매일-등록-${날}-날씨${일}일.json`;
  const 기록 = path.join(자국방, 기록이름);
  if (fs.existsSync(기록)) {
    const 있던 = JSON.parse(fs.readFileSync(기록, 'utf8'));
    if (있던.등록번호) { console.log(`⏭ 이미 등록했다 — ${있던.등록번호}`); return; }
  }
  const 앞 = 앞선날씨기록(기록이름);
  const 사진 = 앞?.j?.사진?.[0];
  const j = {
    출처: `중부매일 계정 날씨 회차 원고(${원고파일}). 중부매일-날씨-등록한다.mjs 가 지음`,
    손본것: [`데스킹 ${데스킹}`, '제목 「청주·대전」→「충청권」(있을 때)', '키워드 일곱 개', `관련기사 ${앞?.j?.등록번호 ?? '없음'}`],
    제목: r.제목, 부제: r.부제, 큰섹션: 'S1N3', 작은섹션: 'S2N15',
    기자: { user_id: 'parkintaek0521', user_name: '박인택 기자', user_email: 'parkintaek0521@jbnews.com' },
    첫머리: '［중부매일 박인택 기자］',
    문단: r.문단, 키워드, 추가키워드: 키워드,
    관련기사: 앞?.j?.등록번호 ? [앞.j.등록번호] : [],
    사진: 사진 ? [{ ...사진, 설명: String(사진.설명).replace(/^▲\s*/, ''), 문단앞: 0 }] : [],
  };
  fs.writeFileSync(기록, JSON.stringify(j, null, 1) + '\n', 'utf8');
  console.log(`■ 기록 — docs/자국/${기록이름}`);
  if (있나('짓기만')) return;

  const 상대 = `docs/자국/${기록이름}`;
  const 첫 = 걸음(상대, null, '첫걸음');
  const 번호 = (첫.match(/"잡은번호":\s*"(\d+)"/) ?? [])[1];
  if (!번호) { console.log('🔴 첫걸음에서 번호를 못 잡았다\n' + 첫.slice(-800)); process.exit(1); }
  j.등록번호 = 번호;
  fs.writeFileSync(기록, JSON.stringify(j, null, 1) + '\n', 'utf8');
  console.log(`■ 잡은 번호 ${번호}`);
  for (const g of ['둘째걸음', '둘째걸음', '셋째걸음', '관련넣기']) {
    try { console.log(`■ ${g}\n` + 걸음(상대, 번호, g).split('\n').slice(-4).join('\n')); }
    catch (e) { console.log(`⚠ ${g} — ${String(e?.stdout ?? e?.message ?? e).split('\n').slice(-4).join(' ')}`); }
  }
  const 본것 = 걸음(상대, 번호, '본다');
  const 상태 = (본것.match(/"상태":\s*"([^"]+)"/) ?? [])[1];
  console.log(`✅ 미승인 입력 — ${번호} · 상태 ${상태} · ${r.제목}`);
}

/* 불러오기만 할 때는 돌지 않는다 — 들여다보려고 import 하다가 등록이 돌 뻔했다(2026-12-04) */
if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  본().catch((e) => { console.log('🔴 ' + (e?.message ?? e)); process.exit(1); });
}
