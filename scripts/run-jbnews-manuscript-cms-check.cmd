@echo off
chcp 65001 >nul
set "CLAUDE_SEAT=5"
set "CDP_ROOT=http://[::1]:9222"
set "MAIL_USER=1"
rem  중부매일 계정 원고가 CMS에 다 들어갔나 — 사장님 2026-12-04 「제대로 예약 기능 작동하게 만들어」
rem  PC 작업 스케줄러 「SeoulMarkets-중부매일-원고CMS대조」 가 매일 10:50부터 2시간마다 21:00까지 부른다.
rem  빠진 원고가 있으면 사장님께 메일로 알린다(그 뒤 5번이 바로 미승인 입력).
cd /d "C:\Users\User\Documents\GitHub\dataeconomics"
node "scripts\check-jbnews-원고가-CMS에-들어갔나.mjs" --알린다 >> "docs\고정업무-마커\중부매일-원고CMS대조.log" 2>&1
