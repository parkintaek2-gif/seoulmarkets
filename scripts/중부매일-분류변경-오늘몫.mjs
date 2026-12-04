#!/usr/bin/env node
/**
 * 중부매일-분류변경-오늘몫.mjs — 오늘 할당분(스포츠 기자명·분류 변경)을 실행하고 다시 열어 확인한다.
 *   PC 작업 스케줄러가 12월 5일~22일 매일 06:07·12:07 에 부른다(두 번째는 모자란 것을 다시 한다).
 *   일정 정본: docs/중부매일-작업일정-20261127-1204.md 맨 아래 「45건씩 15일」 절.
 *   ⛔ 7·8·9일은 하지 않는다(사장님 「7, 8일엔 네가 작업을 하면 안됨」 「7~9일 빼고 다시 계산해」).
 *   두 번 돌아도 안전하다 — 기록에 「된 것」으로 남은 기사는 건너뛴다.
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';

const d = new Date();                                    /* 이 PC 는 한국 시각이다 */
const 오늘 = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const 기록 = 'docs/고정업무-마커/중부매일-분류변경.log';
const 적기 = (s) => { fs.appendFileSync(기록, '[' + d.toLocaleString('ko-KR') + '] ' + s + '\n', 'utf8'); console.log(s); };
const 돌린다 = (인자) => {
  const r = spawnSync(process.execPath, 인자, { encoding: 'utf8', env: { ...process.env, CDP_ROOT: 'http://[::1]:9222' }, timeout: 3 * 60 * 60 * 1000 });
  const 끝줄 = String(r.stdout || '').trim().split('\n').filter((l) => /^■/.test(l)).slice(-3).join(' / ');
  적기(인자.slice(1).join(' ') + ' → 종료 ' + r.status + ' · ' + 끝줄);
  return r;
};

if (['2026-12-07', '2026-12-08', '2026-12-09'].includes(오늘)) { 적기(오늘 + ' 쉬는 날 — 하지 않는다'); process.exit(0); }
if (오늘 < '2026-12-05' || 오늘 > '2026-12-22') { 적기(오늘 + ' 기간 밖 — 하지 않는다'); process.exit(0); }

if (오늘 === '2026-12-05') 돌린다(['scripts/중부매일-기자와분류-바꾼다.mjs', '--일', '4']);          /* 스포츠 남은 28건 */
돌린다(['scripts/중부매일-분류변경-한다.mjs', '--날', 오늘]);
/* 지난 날 할당분 중 안 된 것이 있으면 오늘 다시 한다 */
for (const 날 of ['2026-12-05', '2026-12-06', '2026-12-10', '2026-12-11', '2026-12-12', '2026-12-13', '2026-12-14', '2026-12-15', '2026-12-16', '2026-12-17', '2026-12-18', '2026-12-19', '2026-12-20', '2026-12-21', '2026-12-22'].filter((x) => x < 오늘)) {
  돌린다(['scripts/중부매일-분류변경-한다.mjs', '--날', 날]);
}
돌린다(['scripts/중부매일-분류변경-한다.mjs', '--날', 오늘, '--확인']);
돌린다(['scripts/중부매일-분류변경-한다.mjs', '--누계']);
