#!/usr/bin/env node
/**
 * watch-jbnews-원고도착.mjs — 중부매일 계정이 보낸 「[중부매일 원고]」가 새로 왔는지 5분마다 본다.
 *
 * 🔴 사장님 2026-12-04 — 「메일로 받으면 실시간으로 확인할 수 있잖아. admin으로 메일 보내게 다시 조치해.
 *    너도 메일 받으면 실시간으로 알 수 있도록 조치해」
 *   계정은 원고를 admin@klifedesign.net 과 계정 메일함(업무용 크롬 u/1)에 함께 보낸다(12-04 받는 곳 확인).
 *   업무용 크롬에는 admin 메일함이 열려 있지 않으므로 u/1 의 보낸 편지로 «도착»을 잰다 — 같은 메일이다.
 *   새 원고가 보이면 docs/고정업무-마커/중부매일-새원고.log 에 한 줄 적는다. 5번 세션은 그 줄을 지켜보다
 *   바로 데스킹·미승인 입력을 한다.
 *
 *   node scripts/watch-jbnews-원고도착.mjs        (CDP_ROOT=http://[::1]:9222, MAIL_USER=1)
 * ⛔ 읽기만 한다.
 */
import fs from 'node:fs';
import { 새탭에서, 자리잡기, 재기 } from './lib/cdp.mjs';

const 본것파일 = 'docs/고정업무-마커/중부매일-원고-본것.json';
const 새원고로그 = 'docs/고정업무-마커/중부매일-새원고.log';
const 쉰다 = (ms) => new Promise((r) => setTimeout(r, ms));
let 본것 = [];
try { 본것 = JSON.parse(fs.readFileSync(본것파일, 'utf8')); } catch { 본것 = []; }
const 처음 = !본것.length;

let 줄 = [];
/* ⚠ [2026-12-04 18:12] 처음 판은 18:10 부터 「원고 0건」만 냈다 — 따옴표 검색과 6초 기다림 탓으로 보고
   mail-look-any 와 같은 검색어(따옴표 없음)로 바꾸고, 줄이 뜰 때까지 30초까지 기다린다.
   ⛔ 0건을 그대로 믿지 않는다 — 0건이면 «못 읽었다»로 남기고 본것 목록을 건드리지 않는다 */
let 읽었나 = false;
await 새탭에서('https://mail.google.com/mail/u/' + (process.env.MAIL_USER || '1') + '/#search/' + encodeURIComponent('subject:중부매일 원고 newer_than:1d'), async (c) => {
  await 자리잡기(c, { 최대: 60000 });
  for (let i = 0; i < 10; i += 1) {
    await 쉰다(3000);
    줄 = JSON.parse(String(await 재기(c, 'JSON.stringify([...document.querySelectorAll("div[role=main] tr.zA")].filter((e) => e.offsetWidth).map((r) => ({ 제목: (r.querySelector(".bog") || {}).innerText || "", 때: (r.querySelector(".xW span") || {}).title || "" })))', 20000)));
    if (줄.length) { 읽었나 = true; break; }
  }
});
if (!읽었나) { console.log(new Date().toLocaleString('ko-KR') + ' ⚠ 원고 목록을 못 읽었다(0줄) — 다음 회에 다시 본다'); process.exit(0); }
const 열쇠 = (x) => x.제목 + '|' + x.때;
const 새것 = 줄.filter((x) => /중부매일 원고/.test(x.제목) && !본것.includes(열쇠(x)));
for (const x of 새것) {
  /* 처음 돌 때는 이미 있던 것을 «새것»으로 알리지 않는다 — 기준선만 잡는다 */
  if (!처음) fs.appendFileSync(새원고로그, 'NEW ' + new Date().toLocaleString('ko-KR') + ' | ' + x.제목.replace(/^\[중부매일 원고\]\s*/, '') + ' | 도착 ' + x.때 + '\n', 'utf8');
  본것.push(열쇠(x));
}
fs.writeFileSync(본것파일, JSON.stringify(본것.slice(-300), null, 1), 'utf8');
console.log(new Date().toLocaleString('ko-KR') + ' 원고 ' + 줄.length + '건 · 새것 ' + (처음 ? 0 : 새것.length) + '건' + (처음 ? ' (기준선)' : ''));
