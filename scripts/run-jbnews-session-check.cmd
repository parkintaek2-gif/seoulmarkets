@echo off
chcp 65001 >nul
set "CLAUDE_SEAT=5"
set "CDP_ROOT=http://127.0.0.1:9222"
rem  중부매일 계정 예약 작업이 제때 돌았나 — 사장님 2026-12-04 「정확히 예약 작업이 하루도 빠짐없이 완료되도록 조치해」
rem  PC 작업 「SeoulMarkets-중부매일-회차점검」 이 매일 09:25~23:25 매시 25분에 부른다.
cd /d "C:\Users\User\Documents\GitHub\dataeconomics"
node "scripts\check-jbnews-회차-돌았나.mjs" >> "docs\고정업무-마커\중부매일-회차점검-실행.log" 2>&1
