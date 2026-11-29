#!/usr/bin/env node
/**
 * 시도별 학교 개황 (2024) — KOSIS 공표값을 지면이 읽는 한 파일로 줄인다 (2026-11-30 · 1번)
 *
 *   node scripts/build-100y-school-kosis-2024.mjs
 *
 * 출처  교육부·한국교육개발원 교육통계 → 국가데이터처 KOSIS orgId 334
 *       DT_1963003_002 초등학교 · _003 중학교 · _004 고등학교 · _005 특수학교 · _011 전문대학 · _013 대학 개황 (2024 기준)
 * 원본은 archive/raw/kosis/<표>-2024.json (gitignore). KOSIS 통계정보 활용약관 제8조 — 상업적 활용 가능, 출처표시.
 * ⛔ 합계를 우리가 더해 만들지 않는다 — 전국은 KOSIS 가 준 «총계» 행 값 그대로다. 못 읽은 칸은 null 이다().
 */
import fs from 'node:fs';
import path from 'node:path';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname).replace(/^\/([A-Za-z]:)/, '$1'), '..');
const read = (t) => JSON.parse(fs.readFileSync(path.join(ROOT, `archive/raw/kosis/${t}-2024.json`), 'utf8'));
const num = (v) => (v === '-' || v == null || v === '' ? null : Number(v));

// [표, 키, {항목이름: C3 코드}]
const 정의 = [
  ['DT_1963003_002', '초등학교', { 학교: 'A_1', 학급: 'B', 학생: 'C_1', 교원: 'D_1' }],
  ['DT_1963003_003', '중학교', { 학교: 'A_1', 학급: 'G_1', 학생: 'H_1', 교원: 'B_1' }],
  ['DT_1963003_004', '고등학교', { 학교: 'A_1', 학급: 'G_1', 학생: 'H_1', 교원: 'B_1' }],
  ['DT_1963003_005', '특수학교', { 학교: 'A', 학급: 'B_1', 학생: 'C_0', 교원: 'D_1', 유치원과정학생: 'C_3', 초등과정학생: 'C_5', 중학과정학생: 'C_7', 고등과정학생: 'C_9', 전공과학생: 'C_11' }],
  ['DT_1963003_011', '전문대학', { 학교: 'A', 재적학생: 'E_0', 교원: 'C_1' }],
  ['DT_1963003_013', '대학', { 학교: 'A_1', 재적학생: 'E_0', 교원: 'C_1' }],
];
const 설립 = { A001: '계', A002: '국립', A003: '공립', A004: '사립' };
const out = {
  이름: '시도별 학교 개황 2024 — KOSIS 공표값',
  기준연도: 2024,
  출처: { 기관: '교육부·한국교육개발원 교육통계', 창구: '국가데이터처 KOSIS', orgId: '334', 표: '', 이용허락범위: 'KOSIS 통계정보 활용약관 제8조 — 상업적 활용 가능' },
  표들: {},
  단계: {},
};
const 표이름 = [];
for (const [t, 키, 항목] of 정의) {
  const j = read(t);
  표이름.push(`${t} ${j[0].TBL_NM}`);
  const 시도 = new Map();
  for (const r of j) {
    const 이름 = r.C1 === '00' ? '전국' : r.C1_NM;
    const 칸 = 시도.get(이름) ?? { 이름, 설립별학교: {} };
    for (const [k, c3] of Object.entries(항목)) {
      if (r.C3 !== c3) continue;
      if (r.C2 === 'A001') 칸[k] = num(r.DT);
      if (k === '학교') 칸.설립별학교[설립[r.C2]] = num(r.DT);
    }
    시도.set(이름, 칸);
  }
  const 목록 = [...시도.values()];
  out.표들[키] = { 표: t, 전국: 목록.find((x) => x.이름 === '전국'), 시도: 목록.filter((x) => x.이름 !== '전국') };
}
out.출처.표 = 표이름.join(' · ');
fs.writeFileSync(path.join(ROOT, 'src/data/100yearmap/school-kosis-2024.json'), JSON.stringify(out, null, 1));
console.log('저장', Object.entries(out.표들).map(([k, v]) => `${k}: 전국 학교 ${v.전국.학교} · 시도 ${v.시도.length}`).join(' | '));
