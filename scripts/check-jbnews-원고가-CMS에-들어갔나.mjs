#!/usr/bin/env node
/**
 * check-jbnews-원고가-CMS에-들어갔나.mjs — 중부매일 계정이 보낸 「[중부매일 원고]」가 CMS에 다 들어갔나 본다.
 *
 * 🔴 사장님 2026-12-04 — 「왜 예약기사들을 cms에 안 올리지?」 「여자배구는 어제 안 했어?」
 *    「예약 잘 걸려있는 지 재확인 후 제대로 예약 기능 작동하게 만들어」
 *   계정은 10:28 에 여자배구 원고를 보냈는데 5번이 메일함을 안 봐 17시가 넘어서야 입력했다.
 *   옛 검사(check-jbnews-sent-today)는 «사장님께 메일이 갔나»를 쟀다 — 12-03 부터 원고는
 *   사장님께 가지 않으므로 그 자는 엉뚱한 것을 재고 있었다(게다가 자기 문구가 금지어에 걸려 알림도 못 나갔다).
 *   ⇒ 원고(계정 메일함의 보낸 편지)와 CMS 기사(이장희·박인택 기자 목록)를 제목으로 맞대어 본다.
 *
 *   node scripts/check-jbnews-원고가-CMS에-들어갔나.mjs            화면에만 찍는다
 *   node scripts/check-jbnews-원고가-CMS에-들어갔나.mjs --알린다    빠진 것이 있으면 사장님께 메일
 *   CDP_ROOT=http://[::1]:9222 (CMS·메일함이 로그인된 업무용 크롬). MAIL_USER 기본 1(중부매일 계정 메일함)
 * ⛔ 읽기만 한다. CMS 에 아무것도 저장하지 않는다.
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { 새탭에서, 자리잡기, 재기 } from './lib/cdp.mjs';

const 쉰다 = (ms) => new Promise((r) => setTimeout(r, ms));
const 두 = (n) => String(n).padStart(2, '0');
const 날글 = (d) => d.getFullYear() + '-' + 두(d.getMonth() + 1) + '-' + 두(d.getDate());
const 오늘 = new Date();
const 어제 = new Date(오늘.getFullYear(), 오늘.getMonth(), 오늘.getDate() - 1);

/** 제목을 견줄 꼴로 — 기호·띄어쓰기를 지운다 */
export function 제목뼈(s) {
  return String(s || '').replace(/^\[중부매일 원고\]\s*/, '').replace(/\[[^\]]*\]/g, '')
    .replace(/[\s'"‘’“”`·…,.\-–—~!?()「」<>:;/|]/g, '').toLowerCase();
}
/** 두 글자 묶음이 얼마나 겹치나(짧은 쪽 기준) */
export function 닮음(a, b) {
  const x = 제목뼈(a); const y = 제목뼈(b);
  if (!x || !y) return 0;
  const 짧 = x.length <= y.length ? x : y; const 긴 = 짧 === x ? y : x;
  let 같 = 0; for (let i = 0; i < 짧.length - 1; i += 1) if (긴.includes(짧.slice(i, i + 2))) 같 += 1;
  return 같 / Math.max(1, 짧.length - 1);
}

/** 제목의 낱말(두 글자 이상) 가운데 상대 제목에 그대로 든 것의 수 */
export function 낱말겹침(a, b) {
  const 상대 = String(b || '');
  const 말 = [...new Set(String(a || '').replace(/\[[^\]]*\]/g, ' ').split(/[\s,·…'"‘’“”!?()]+/).map((x) => x.replace(/(은|는|이|가|을|를|에|의|와|과|로|으로)$/, '')).filter((x) => x.length >= 2))];
  return 말.filter((x) => 상대.includes(x)).length;
}

if (process.argv.includes('--자가시험')) {
  const 본 = [['같은 제목은 1', 닮음('[중부매일 원고] 여자배구 GS칼텍스, 실바 37점', '여자배구 GS칼텍스, 실바 37점') === 1],
    ['조금 고친 제목도 닮았다', 닮음('여자배구 도로공사, 모마 26점 정관장 꺾고 단독 선두', '디펜딩 챔피언 도로공사, 모마 26점 단독 선두…대전 정관장은 3연패') >= 0.6],
    ['다른 기사는 안 닮았다', 닮음('프로농구 LG 양준석 19점, 정관장 7연승 저지', '여자배구 GS칼텍스, 실바 37점 트리플크라운') < 0.5],
    ['🔴 사장님이 고치신 제목도 낱말로 잡는다(1517623)', 낱말겹침('프로농구 LG 양준석 19점, 정관장 7연승 저지', '창원 LG 양준석-양홍석 듀오 맹활약 정관장 7연승 저지') >= 3],
    ['다른 경기는 낱말로도 안 잡힌다', 낱말겹침('프로농구 정관장, 2주 만에 재개전…소노는 이정현 결장 변수', '창원 LG 양준석-양홍석 듀오 맹활약 정관장 7연승 저지') < 3]];
  for (const [이름, v] of 본) console.log((v ? '✅ ' : '🔴 ') + 이름);
  process.exit(본.every(([, v]) => v) ? 0 : 1);
}

const 원고들 = [];
await 새탭에서('https://mail.google.com/mail/u/' + (process.env.MAIL_USER || '1') + '/#search/' + encodeURIComponent('subject:"중부매일 원고" newer_than:2d'), async (c) => {
  await 자리잡기(c, { 최대: 60000 }); await 쉰다(7000);
  const 줄 = JSON.parse(String(await 재기(c, 'JSON.stringify([...document.querySelectorAll("div[role=main] tr.zA")].filter((e) => e.offsetWidth).map((r) => ({ 제목: (r.querySelector(".bog") || {}).innerText || "", 때: (r.querySelector(".xW span") || {}).title || "" })))', 20000)));
  for (const x of 줄) if (/중부매일 원고/.test(x.제목)) 원고들.push(x);
});
console.log('■ 계정이 보낸 원고(이틀) ' + 원고들.length + '건');

const CMS = [];
await 새탭에서('https://cms.jbnews.com/news/articleList.html', async (c) => {
  await 자리잡기(c, { 최대: 45000 }); await 쉰다(3000);
  for (const 기자 of ['이장희', '박인택']) {
    const 글 = '(async () => { const u = "https://cms.jbnews.com/news/articleList.html?sc_area=A&sc_sdate=' + 날글(어제) + '&sc_edate=' + 날글(오늘) + '&view_type=sm&sc_order_by=E&sc_user_name=" + encodeURIComponent(' + JSON.stringify(기자) + ') + "&page=1";'
      + ' const d = new DOMParser().parseFromString(await (await fetch(u, { credentials: "include" })).text(), "text/html");'
      + ' return JSON.stringify([...d.querySelectorAll("ul.type2 > li")].filter((li) => li.querySelector("a[href*=idxno]")).map((li) => ({ 번호: (li.querySelector("a[href*=idxno]").getAttribute("href").split("idxno=")[1] || "").split("&")[0], 제목: ((li.querySelector("h4,h3,.titles") || {}).textContent || "").trim(), 날짜: (() => { const by = li.querySelector(".byline"); return by ? ([...by.children].map((e) => e.textContent.trim())[2] || "") : ""; })() }))); })()';
    CMS.push(...JSON.parse(String(await 재기(c, 글, 60000))));
  }
});
console.log('■ CMS 이장희·박인택 기사(어제·오늘) ' + CMS.length + '건');
if (process.argv.includes('--목록')) for (const a of CMS) console.log('   ' + a.번호 + ' ' + a.제목);

const 빠진 = [];
const 쓴번호 = new Set();
const 맞춤 = new Map();
const 원 = 원고들.map((w) => {
  const 도착 = (w.때.match(/(\d{4})년 (\d{1,2})월 (\d{1,2})일/) || []).slice(1).map(Number);
  return { ...w, 제: w.제목.replace(/^.*\[중부매일 원고\]\s*/, ''), 도착날: 도착.length ? 도착[0] + '-' + 두(도착[1]) + '-' + 두(도착[2]) : '' };
});
/* 날씨는 하루 한 편이다 — 사장님이 제목을 고치시므로 제목 대신 «도착한 날 입력된 [날씨]»로 본다 */
for (const w of 원.filter((x) => /^\[?날씨/.test(x.제))) {
  const 날씨 = CMS.find((a) => /^\[날씨\]/.test(a.제목) && a.날짜.startsWith(w.도착날) && !쓴번호.has(a.번호));
  if (날씨) { 쓴번호.add(날씨.번호); 맞춤.set(w, 날씨.번호); }
}
/* 🔴 한 CMS 기사는 원고 하나에만 짝지운다 — 12-04 오버워치 결과 기사가 전날 T1 예고 기사(1517569)에 잘못 붙었다.
   사장님이 제목을 손보신 기사도 잡도록 글자 닮음과 낱말 겹침 둘 다 보되, 점수 높은 짝부터 정한다 */
const 쌍 = [];
for (const w of 원.filter((x) => !맞춤.has(x))) for (const a of CMS) {
  const p = 닮음(w.제, a.제목); const k = 낱말겹침(w.제, a.제목);
  if (p >= 0.6 || k >= 3) 쌍.push({ w, a, 점: p + k / 10 });
}
for (const s of 쌍.sort((x, y) => y.점 - x.점)) {
  if (맞춤.has(s.w) || 쓴번호.has(s.a.번호)) continue;
  맞춤.set(s.w, s.a.번호); 쓴번호.add(s.a.번호);
}
/* 규칙에 따라 일부러 입력하지 않은 원고(1,000자 미달 등) — 한 줄에 제목 하나, # 뒤는 이유 */
const 안넣음파일 = 'docs/중부매일-원고-입력안함.txt';
const 안넣음 = fs.existsSync(안넣음파일) ? fs.readFileSync(안넣음파일, 'utf8').split(/\r?\n/).map((l) => l.split('#')[0].trim()).filter(Boolean) : [];
for (const w of 원) {
  /* 🔴🔴 사장님 2026-12-04 「2일 전 뉴스를 오늘 올려? 그게 뉴스야?」 — 지난 날 도착한 원고는 이미 낡았다.
     12-02 일을 다룬 모레노 원고(12-03 도착)를 12-04 에 올려 꾸중을 들었다. 오늘 도착한 원고만 «빠졌다»로 센다 */
  if (!맞춤.has(w) && w.도착날 !== 날글(오늘)) { console.log('  ⬜ 지난 날 원고 — 이제 올리지 않는다: ' + w.제); continue; }
  if (!맞춤.has(w) && 안넣음.some((t) => 닮음(t, w.제) >= 0.8)) { console.log('  ⬜ 입력하지 않기로 한 원고 — ' + w.제); continue; }
  if (맞춤.has(w)) console.log('  ✅ ' + w.제 + '  →  ' + 맞춤.get(w));
  else { 빠진.push({ 제목: w.제, 때: w.때 }); console.log('  🔴 CMS에 없다 — ' + w.제 + ' (' + w.때 + ')'); }
}
if (!빠진.length) { console.log('✅ 계정 원고가 모두 CMS에 들어갔다'); process.exit(0); }
if (!process.argv.includes('--알린다')) process.exit(1);
const 쪽지 = path.join('archive', 'tmp-원고-CMS-빠짐.txt');
fs.writeFileSync(쪽지, '사장님, 중부매일 계정이 보낸 원고 가운데 아직 CMS에 입력되지 않은 것이 있습니다.\n\n'
  + 빠진.map((x) => '· ' + x.제목 + ' (' + x.때 + ' 도착)').join('\n') + '\n\n바로 미승인으로 입력하고 다시 알려 드리겠습니다.\n\n— 5번\n', 'utf8');
execFileSync(process.execPath, ['scripts/send-mail.mjs', '--받는곳=parkintaek2@gmail.com',
  '--제목=[중부매일] CMS 미입력 원고 ' + 빠진.length + '건', '--글=' + 쪽지, '--보낸다'], { stdio: 'inherit' });
process.exit(1);
