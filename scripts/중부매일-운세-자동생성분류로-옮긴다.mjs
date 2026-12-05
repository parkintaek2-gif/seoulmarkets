#!/usr/bin/env node
/**
 * 중부매일-운세-자동생성분류로-옮긴다.mjs
 *   — 오늘의 운세 기사를 1차 「오늘의 운세(자동생성)」 S1N33 으로 옮긴다.
 * ─────────────────────────────────────────────────────────────────────────────
 * 🔴 사장님 2026-12-05 — 「현재 운세를, 1차 오늘의 운세(자동분류)=S1N33 로 통합해」
 *   「1단계. 옛 코드(S2N157) 남아있으면 삭제 2단계. S2N203을 S1N33으로 통합해 3단계. s2n203 삭제」
 *   「다한다음에 4단계. 오늘의 운세 박스 더보기 주소 변경해」
 *   ⚠ S2N157 은 기획·특집 > «연재»다. 남의 연재 863건이 들어 있다 — 분류는 지우지 않고
 *     그 안에 잘못 들어간 운세만 빼낸다(사장님께 12-05 보고).
 *
 * 대상: 기획·특집 > 오늘의 운세(S2N203) 와 기획·특집 > 연재(S2N157) 에서
 *       제목이 「[오늘의 운세]」 로 시작하는 기사. 목록은 CMS 에서 그 자리에서 읽는다.
 *
 * 바꾸는 것: 1차 섹션 S1N33, 2차는 비운다(S1N33 밑에 2차가 없다). 그 밖에는 건드리지 않는다.
 * ⛔ 승인 라디오를 건드리지 않는다(사장님 2026-11-22 「예약기사는 수정해… 미승인 체크하지말고」)
 * ⛔ 저장 뒤 다시 열어 1차·승인·예약 시각·제목을 저장 전과 견준다. 어긋나면 빨간불이다
 * ⛔ 웹출판·삭제를 누르지 않는다 · b.close() 금지
 *
 *   node scripts/중부매일-운세-자동생성분류로-옮긴다.mjs --잰다          (목록만 읽는다)
 *   node scripts/중부매일-운세-자동생성분류로-옮긴다.mjs --한편 1517656   (한 편만)
 *   node scripts/중부매일-운세-자동생성분류로-옮긴다.mjs --옮긴다        (전부)
 */
import fs from 'node:fs';
import { 새탭에서, 자리잡기, 재기 } from './lib/cdp.mjs';

export const 새1차 = 'S1N33';
export const 옛자리 = [['S1N29', 'S2N203'], ['S1N29', 'S2N157']];
const 기록 = 'docs/중부매일-운세-S1N33-옮긴기록.tsv';
const 서식주소 = (n) => 'https://cms.jbnews.com/news/adminArticleWriteForm.html?mode=modify&idxno=' + n;
const 쉰다 = (ms) => new Promise((r) => setTimeout(r, ms));
const 오늘 = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0') + ' ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };

const 장 = (s1, s2, p) => `(async () => { const u = "./articleList.html?sc_section_code=${s1}&sc_sub_section_code=${s2}&sc_serial_code=&sc_area=A&sc_level=&sc_article_type=&sc_view_level=&sc_sdate=&sc_edate=&sc_word=&sc_order_by=E&view_type=sm&page=${p}"; const r = await fetch(u, { credentials: "include" }); const d = new DOMParser().parseFromString(await r.text(), "text/html"); return JSON.stringify([...d.querySelectorAll("ul.type2 > li")].map((li) => { const a = li.querySelector("a[href*=idxno]"); return { n: a ? (a.getAttribute("href").split("idxno=")[1] || "").split("&")[0] : "", t: li.textContent.replace(/\\s+/g, " ").trim().slice(0, 80) }; })); })()`;

async function 대상읽기() {
  const 모 = new Map();
  await 새탭에서('https://cms.jbnews.com/news/articleList.html', async (붙음) => {
    await 자리잡기(붙음, { 최대: 45000 });
    for (const [s1, s2] of 옛자리) {
      const 본것 = new Set();
      for (let p = 1; p <= 60; p++) {
        const 줄 = JSON.parse(String(await 재기(붙음, 장(s1, s2, p), 60000)));
        const 새 = 줄.filter((x) => x.n && !본것.has(x.n));
        if (!새.length) break;
        새.forEach((x) => { 본것.add(x.n); if (/^\[오늘의 운세\]/.test(x.t)) 모.set(x.n, { n: x.n, t: x.t, 자리: s2 }); });
      }
    }
  });
  return [...모.values()];
}

const 읽는글 = `(() => { const d = document; const v = (s) => { const e = d.querySelector(s); return e ? (e.value || "") : ""; };
  const 큰 = d.querySelector("#sectionCode"); const 작은 = d.querySelector("#subSectionCode");
  const 승인 = d.querySelector("#recog-e")?.checked ? "승인" : (d.querySelector("#recog-c")?.checked ? "미승인" : "모름");
  return JSON.stringify({ 제목: v("input[name=title], #title"), 큰분류: 큰 ? 큰.value : "", 분류: 작은 ? 작은.value : "", 승인, 예약: (v("#embargo_date") + " " + v("#embargo_time")).trim(),
    새코드가있나: !!(큰 && [...큰.options].some((o) => o.value === "${새1차}")) }); })()`;
const 고르는글 = `(() => { const 큰 = document.querySelector("#sectionCode"); if (!큰) return "1차 칸 없음";
  큰.value = "${새1차}"; 큰.dispatchEvent(new Event("change", { bubbles: true })); return 큰.value === "${새1차}" ? "골랐다" : "안 골라졌다"; })()`;
const 이차비우는글 = `(() => { const 작은 = document.querySelector("#subSectionCode"); if (!작은) return "2차 칸 없음";
  작은.value = ""; 작은.dispatchEvent(new Event("change", { bubbles: true })); return "비웠다:" + [...작은.options].length; })()`;
const 저장글 = `(() => { for (const b of document.querySelectorAll("button, a, input[type=button], input[type=submit]")) { if ((b.innerText || b.value || "").trim() === "저장") { b.click(); return "눌렀다"; } } return "저장 단추 없음"; })()`;

async function 한편읽기(n) {
  let 것 = null;
  await 새탭에서(서식주소(n), async (붙음) => {
    await 자리잡기(붙음, { 최대: 45000 }); await 쉰다(2500);
    try { 것 = JSON.parse(String(await 재기(붙음, 읽는글, 25000))); } catch { 것 = null; }
  });
  return 것;
}

export function 어긋남(앞, 뒤) {
  const 것 = [];
  if (뒤.큰분류 !== 새1차) 것.push('1차가 ' + 새1차 + ' 가 아니다(' + 뒤.큰분류 + ')');
  if (뒤.승인 !== 앞.승인) 것.push('승인 상태가 바뀌었다 ' + 앞.승인 + '→' + 뒤.승인);
  if (뒤.예약 !== 앞.예약) 것.push('예약 시각이 바뀌었다 ' + 앞.예약 + '→' + 뒤.예약);
  if (뒤.제목 !== 앞.제목) 것.push('제목이 바뀌었다');
  return 것;
}

async function 한편옮기기(n) {
  const 앞 = await 한편읽기(n);
  if (!앞) return '🔴 서식을 못 읽었다';
  if (!앞.새코드가있나) return '🔴 ' + 새1차 + ' 가 1차 보기에 없다';
  if (앞.큰분류 === 새1차) return '이미 옮겼다';
  let 단계 = '';
  await 새탭에서(서식주소(n), async (붙음) => {
    붙음.듣기('Page.javascriptDialogOpening', () => { 붙음.보내기('Page.handleJavaScriptDialog', { accept: true }).catch(() => {}); });
    await 자리잡기(붙음, { 최대: 45000 }); await 쉰다(2500);
    단계 = String(await 재기(붙음, 고르는글, 20000)); if (단계 !== '골랐다') return;
    await 쉰다(3000);
    단계 = String(await 재기(붙음, 이차비우는글, 20000)); if (!단계.startsWith('비웠다')) return;
    await 쉰다(1500);
    단계 = String(await 재기(붙음, 저장글, 20000));
    await 쉰다(6000);
  });
  if (단계 !== '눌렀다') return '🔴 ' + 단계;
  const 뒤 = await 한편읽기(n);
  if (!뒤) return '🔴 되읽기를 못 했다';
  const 틀 = 어긋남(앞, 뒤);
  return 틀.length ? '🔴 ' + 틀.join(' · ') : '됐다 · ' + 앞.승인 + ' · ' + 앞.예약;
}

if (process.argv.includes('--자체검사')) {
  const 앞 = { 큰분류: 'S1N29', 승인: '승인', 예약: '2026-12-12 00:02', 제목: 'ㄱ' };
  const ok = 어긋남(앞, { ...앞, 큰분류: 'S1N33' }).length === 0
    && 어긋남(앞, { ...앞, 큰분류: 'S1N33', 승인: '미승인' }).length === 1
    && 어긋남(앞, { ...앞, 큰분류: 'S1N33', 예약: 'x' }).length === 1
    && 어긋남(앞, { ...앞 }).length === 1;
  console.log(ok ? '✅ 자체 검사 통과' : '🔴 자체 검사 탈'); process.exit(ok ? 0 : 1);
}

const i = process.argv.indexOf('--한편');
/* 🔴 사장님 2026-12-05 「운세 박스를 위해 4건 남겨」 — 기사보기 화면의 운세 박스(PC·모바일)가
   S2N203 에서 최근 4건을 가져온다. 이 4건은 S2N203 에 둔다(12월 4~5일 띠별·별자리). */
export const 박스몫 = ['1516539', '1516540', '1516909', '1516910'];
/* 「최근걸로」 — 12월 6~12일 예약 원본도 박스가 이어 보이도록 S2N203 에 둔다 */
export const 예약몫 = Array.from({ length: 14 }, (_, k) => String(1517087 + k));
/* 🔴 사장님 2026-12-05 「월요일 오후 2시에 분류 자동생성으로 바꿔」 — 그때 --다 를 붙여 남긴 것까지 옮긴다
   (작업 스케줄러 SeoulMarkets-중부매일-운세S1N33-1207 이 부른다) */
const 다 = process.argv.includes('--다');
const 남길것 = 다 ? [] : [...박스몫, ...예약몫];
const 대상 = i > 0 ? [{ n: process.argv[i + 1], t: '(손으로)', 자리: '?' }] : (await 대상읽기()).filter((x) => !남길것.includes(x.n));
console.log('■ 대상 ' + 대상.length + '편 (S2N203 ' + 대상.filter((x) => x.자리 === 'S2N203').length + ' · S2N157 ' + 대상.filter((x) => x.자리 === 'S2N157').length + ')');
if (!process.argv.includes('--옮긴다') && i < 0) { 대상.forEach((x) => console.log('  ', x.자리, x.n, x.t.slice(0, 50))); process.exit(0); }

if (!fs.existsSync(기록)) fs.writeFileSync(기록, '# 때\t기사번호\t옛자리\t결과\t제목\n', 'utf8');
let 됐 = 0; let 탈 = 0;
for (const x of 대상) {
  const r = await 한편옮기기(x.n);
  console.log(x.n + '  ' + x.자리 + '  ' + r + '  ' + x.t.slice(0, 40));
  fs.appendFileSync(기록, [오늘(), x.n, x.자리, r, x.t.slice(0, 60)].join('\t') + '\n', 'utf8');
  if (/^(됐다|이미)/.test(r)) 됐 += 1; else 탈 += 1;
}
console.log('\n■ 됐다 ' + 됐 + '편 · 🔴 탈 ' + 탈 + '편');
process.exit(탈 ? 1 : 0);
