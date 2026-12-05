#!/usr/bin/env node
/**
 * 중부매일-운세S1N33-월요일.mjs — 2026-12-07(월) 14:00 한 번 돈다.
 *   🔴 사장님 2026-12-05 「S2N203에는 박스용 최근 운세(12월 4~5일)와 12월 6~12일 예약분만 남습니다
 *      >>>월요일 오후 2시에 분류 자동생성으로 바꿔」 · 「4단계. 오늘의 운세 박스 더보기 주소 변경해」
 *   첫째 S2N203 에 남긴 운세(박스용 4 + 예약 14)를 S1N33 으로 옮긴다 — 중부매일-운세-자동생성분류로-옮긴다.mjs --다
 *   둘째 PC·모바일 운세 박스 더보기 주소를 S1N33 목록으로 — 중부매일-운세박스-더보기-바꾼다.mjs --바꾼다
 *   ③ 결과를 사장님께 메일로 보고한다(parkintaek2@gmail.com)
 *   ⛔ S2N203 분류 삭제는 하지 않는다 — 박스 기사 출처가 아직 S2N203 이다(엔디소프트 요청 중)
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';

const 돌린다 = (인자) => {
  const r = spawnSync(process.execPath, 인자, { encoding: 'utf8', env: { ...process.env, CDP_ROOT: 'http://[::1]:9222', CLAUDE_SEAT: '5' }, timeout: 2 * 60 * 60 * 1000 });
  return { 끝: r.status, 글: String(r.stdout || '') + String(r.stderr || '') };
};
const 오늘 = new Date();
if (오늘.getFullYear() !== 2026 || 오늘.getMonth() !== 11 || 오늘.getDate() !== 7) { console.log('12월 7일이 아니다 — 하지 않는다'); process.exit(0); }

const 첫째 = 돌린다(['scripts/중부매일-운세-자동생성분류로-옮긴다.mjs', '--옮긴다', '--다']);
const 옮긴줄 = 첫째.글.split('\n').filter((l) => /^■|🔴/.test(l));
const 둘째 = 돌린다(['scripts/중부매일-운세박스-더보기-바꾼다.mjs', '--바꾼다']);
const 박스줄 = 둘째.글.split('\n').filter((l) => /박스|확인/.test(l));

const 본문 = [
  '사장님, 12월 5일 지시하신 운세 분류 변경을 오늘 오후 2시에 실행했습니다.',
  '',
  '1. 운세 기사를 오늘의 운세(자동생성) S1N33 으로 옮김',
  ...옮긴줄.map((l) => '- ' + l.replace(/^■\s*/, '')),
  '',
  '2. 운세 박스 더보기 주소 (PC·모바일)',
  ...박스줄.map((l) => '- ' + l.trim()),
  '',
  '3. 남은 일',
  '- 박스 안 기사 출처(자동박스 158)는 엔디소프트가 S1N33 으로 바꿔야 합니다. 바꾸기 전까지 박스에는 S2N203 에 남은 운세가 없어 비어 보일 수 있습니다.',
  '- S2N203 분류는 박스 출처가 바뀐 뒤 지우겠습니다.',
].join('\n');
const 곳 = 'docs/고정업무-마커/중부매일-운세S1N33-1207.txt';
fs.writeFileSync(곳, 본문 + '\n\n--- 원 기록 ---\n' + 첫째.글.slice(-4000) + '\n' + 둘째.글.slice(-2000), 'utf8');
const 글곳 = 'docs/고정업무-마커/중부매일-운세S1N33-1207-메일.txt';
fs.writeFileSync(글곳, 본문, 'utf8');
const 제목 = '[중부매일] 운세 분류 자동생성(S1N33) 변경 결과 — 12월 7일 오후 2시' + ((첫째.끝 || 둘째.끝) ? ' (확인 필요)' : '');
const m = 돌린다(['scripts/send-mail.mjs', '--받는곳=parkintaek2@gmail.com', '--제목=' + 제목, '--글=' + 글곳, '--흐르게', '--보낸다']);
console.log(본문 + '\n\n메일: ' + m.글.split('\n').filter((l) => /기록했다|못|🔴/.test(l)).join(' / '));
process.exit(첫째.끝 || 둘째.끝 ? 1 : 0);
