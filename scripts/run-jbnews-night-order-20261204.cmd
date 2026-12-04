@echo off
chcp 65001 >nul
set "CLAUDE_SEAT=5"
rem  사장님 2026-12-04 「오늘 여자배구, 프로농구 경기 끝나면 그 때 기사나 써」 — 한 번만 도는 예약(21:40)
cd /d "C:\Users\User\Documents\GitHub\dataeconomics"
node "scripts\시킨다-중부매일-기사.mjs" --회차 09 --글 "docs\지시-중부매일-20261204-밤경기.txt" >> "docs\고정업무-마커\중부매일-밤경기-지시.log" 2>&1
