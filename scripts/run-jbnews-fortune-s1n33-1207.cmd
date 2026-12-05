@echo off
chcp 65001 >nul
set "CLAUDE_SEAT=5"
rem  사장님 2026-12-05 「월요일 오후 2시에 분류 자동생성으로 바꿔」 — 12-07 14:00 한 번
cd /d "C:\Users\User\Documents\GitHub\dataeconomics"
node "scripts\중부매일-운세S1N33-월요일.mjs" >> "docs\고정업무-마커\중부매일-운세S1N33-1207.log" 2>&1
