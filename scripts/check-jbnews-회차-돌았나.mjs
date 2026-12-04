#!/usr/bin/env node
/**
 * check-jbnews-회차-돌았나.mjs — 중부매일 계정 예약 작업이 오늘 제때 돌았는지 보고, 안 돌았으면 바로 «지금 실행»을 누른다.
 *
 * 🔴 사장님 2026-12-04 — 「정확히 예약 작업이 하루도 빠짐없이 완료되도록 조치해」
 *   예약 시각 + 20분이 지났는데 오늘 실행 기록(last_fired_at)이 없으면 그 자리에서 실행시킨다.
 *   다시 실행시켜도 30분 넘게 기록이 안 생기면 사장님께 메일로 알린다(대화창에는 아무것도 남기지 않는다).
 *   기록: docs/고정업무-마커/중부매일-회차점검.log · 상태: docs/고정업무-마커/중부매일-회차점검.json
 *
 *   node scripts/check-jbnews-회차-돌았나.mjs            (CDP_ROOT=http://127.0.0.1:9222 — 중부매일 계정 크롬)
 *   node scripts/check-jbnews-회차-돌았나.mjs --자가시험
 */
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { 새탭에서, 자리잡기, 재기 } from './lib/cdp.mjs';

const 조직 = '953d4e54-f96e-4d6d-b33e-33311fbd09ad';
const 로그 = 'docs/고정업무-마커/중부매일-회차점검.log';
const 상태파일 = 'docs/고정업무-마커/중부매일-회차점검.json';
const 쉰다 = (ms) => new Promise((r) => setTimeout(r, ms));
const 두 = (n) => String(n).padStart(2, '0');
const 날글 = (d) => d.getFullYear() + '-' + 두(d.getMonth() + 1) + '-' + 두(d.getDate());
const 적기 = (s) => { const 줄 = '[' + new Date().toLocaleString('ko-KR') + '] ' + s; fs.appendFileSync(로그, 줄 + '\n', 'utf8'); console.log(줄); };

/** 「CRON_TZ=Asia/Seoul 0 9 * * *」에서 오늘 돌아야 할 시각(분 단위)을 읽는다. 오늘 도는 날이 아니면 null */
export function 오늘시각(cron, 오늘 = new Date()) {
  const 칸 = String(cron || '').replace(/^CRON_TZ=\S+\s+/, '').trim().split(/\s+/);
  if (칸.length < 5) return null;
  const [분, 시, , , 요일] = 칸;
  if (!/^\d+$/.test(분) || !/^\d+$/.test(시)) return null;
  if (요일 !== '*') {
    const 날 = 오늘.getDay();
    const 맞다 = 요일.split(',').some((p) => { const [a, b] = p.split('-').map(Number); return b === undefined ? (a % 7) === 날 : 날 >= a && 날 <= b; });
    if (!맞다) return null;
  }
  return Number(시) * 60 + Number(분);
}

if (process.argv.includes('--자가시험')) {
  const 금 = new Date(2026, 11, 4); const 토 = new Date(2026, 11, 5);
  const 본 = [['매일 9시', 오늘시각('CRON_TZ=Asia/Seoul 0 9 * * *', 금) === 540],
    ['로또는 토요일만', 오늘시각('CRON_TZ=Asia/Seoul 30 21 * * 6', 금) === null && 오늘시각('CRON_TZ=Asia/Seoul 30 21 * * 6', 토) === 1290],
    ['평일 범위', 오늘시각('CRON_TZ=Asia/Seoul 25 10 * * 1-5', 금) === 625 && 오늘시각('CRON_TZ=Asia/Seoul 25 10 * * 1-5', 토) === null]];
  for (const [이름, v] of 본) console.log((v ? '✅ ' : '🔴 ') + 이름);
  process.exit(본.every(([, v]) => v) ? 0 : 1);
}

let 상태 = {};
try { 상태 = JSON.parse(fs.readFileSync(상태파일, 'utf8')); } catch { 상태 = {}; }
const 지금 = new Date(); const 오늘 = 날글(지금); const 지금분 = 지금.getHours() * 60 + 지금.getMinutes();
if (상태.날 !== 오늘) 상태 = { 날: 오늘, 다시돌림: {}, 알림: {} };

const 탈 = [];
await 새탭에서('https://claude.ai/recents', async (c) => {
  await 자리잡기(c, { 최대: 45000 }); await 쉰다(4000);
  const 목록 = JSON.parse(String(await 재기(c, '(async () => { const r = await fetch("/api/organizations/' + 조직 + '/cowork/scheduled_tasks", { headers: { accept: "application/json" } }); const j = await r.json(); const a = Array.isArray(j) ? j : (j.data || j.scheduled_tasks || j.items || []); return JSON.stringify(a.map((t) => ({ id: t.id, 이름: t.name || "", cron: t.cron_expression || "", 켜짐: t.enabled, 마지막: t.last_fired_at || "" }))); })()', 60000)));
  for (const t of 목록.filter((x) => /^(스포츠|날씨|e스포츠|스토브리그|로또)/.test(x.이름))) {
    /* 사장님이 멈추신 회차(2026-12-04 「날씨 기사 일단 정지」 등)는 꺼진 채로 둔다 — 알리지 않는다 */
    if (!t.켜짐) continue;
    const 시각 = 오늘시각(t.cron);
    if (시각 === null || 지금분 < 시각 + 20) continue;
    const 마지막 = t.마지막 ? new Date(t.마지막) : null;
    const 돌았다 = 마지막 && 날글(마지막) === 오늘 && (마지막.getHours() * 60 + 마지막.getMinutes()) >= 시각 - 5;
    const 다시 = 상태.다시돌림[t.id];
    if (돌았다) { if (다시) 적기('✅ ' + t.이름 + ' — 다시 실행시킨 뒤 돌았다'); continue; }
    if (!다시) {
      await c.보내기('Page.navigate', { url: 'https://claude.ai/scheduled-task/' + t.id });
      await 자리잡기(c, { 최대: 45000 }); await 쉰다(9000);
      /* ⚠ [2026-12-04] 「지금 실행」으로 돈 것은 last_fired_at 을 바꾸지 않는다 — 화면 「기록」의 «· 수동» 줄로 확인한다 */
      const 눌 = String(await 재기(c, '(() => { const b = [...document.querySelectorAll("button")].find((e) => /지금 실행/.test(e.innerText || "")); if (!b) return "단추 없음"; b.click(); return "눌렀다"; })()', 20000));
      let 시작됐다 = false;
      for (let i = 0; i < 6 && !시작됐다; i += 1) {
        await 쉰다(5000);
        const 기록 = String(await 재기(c, 'document.body.innerText', 20000));
        const 지금시 = new Date(); const 오전오후 = 지금시.getHours() < 12 ? '오전' : '오후'; const 시12 = ((지금시.getHours() + 11) % 12) + 1;
        시작됐다 = new RegExp('오늘 ' + 오전오후 + ' ' + 시12 + ':' + 두(지금시.getMinutes()) + '\\s*·\\s*수동|오늘 ' + 오전오후 + ' ' + 시12 + ':' + 두((지금시.getMinutes() + 59) % 60) + '\\s*·\\s*수동').test(기록);
      }
      상태.다시돌림[t.id] = 지금분;
      if (시작됐다) 상태.알림[t.id] = 'started';
      적기('🔴 ' + t.이름 + ' — 예약 시각(' + 두(Math.floor(시각 / 60)) + ':' + 두(시각 % 60) + ')에 안 돌았다 → 지금 실행 ' + 눌 + (시작됐다 ? ' · 실행 시작 확인' : ' · 🔴 실행 기록이 안 보인다'));
      if (!시작됐다) { 탈.push(t.이름 + ' — 예약 시각에 안 돌았고, 다시 실행을 눌렀으나 실행 기록이 안 보인다'); 상태.알림[t.id] = true; }
      await c.보내기('Page.navigate', { url: 'https://claude.ai/recents' }); await 자리잡기(c, { 최대: 45000 }); await 쉰다(2000);
    }
    /* 이미 다시 실행시켰고(수동 실행이 시작된 것을 봤다) 알림도 정리됐으면 그날은 더 건드리지 않는다 */
  }
});
fs.writeFileSync(상태파일, JSON.stringify(상태, null, 1), 'utf8');
if (탈.length) {
  for (const x of 탈) 적기('🔴 ' + x);
  const 쪽지 = 'archive/tmp-회차점검.txt';
  fs.writeFileSync(쪽지, '사장님, 중부매일 계정 예약 작업에 문제가 있습니다.\n\n' + 탈.map((x) => '· ' + x).join('\n') + '\n\n바로 원인을 찾아 다시 돌리겠습니다.\n\n— 5번\n', 'utf8');
  try { execFileSync(process.execPath, ['scripts/send-mail.mjs', '--받는곳=parkintaek2@gmail.com', '--제목=[중부매일] 계정 예약 작업 실행 문제 ' + 탈.length + '건', '--글=' + 쪽지, '--보낸다'], { stdio: 'inherit' }); } catch { 적기('🔴 알림 메일을 못 보냈다'); }
} else 적기('점검 — 문제 없음');
