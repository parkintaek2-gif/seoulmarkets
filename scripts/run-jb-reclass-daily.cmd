@echo off
chcp 65001 >nul
set "CLAUDE_SEAT=5"
rem  중부매일 월 70건 초과분 변경(스포츠 기자명 73 + 분류) — 사장님 2026-12-04 지시
rem  PC 작업 스케줄러 「SeoulMarkets-중부매일-분류변경」 이 12월 5일~22일 매일 06:07, 12:07 에 부른다.
rem  등록: schtasks /create /tn "SeoulMarkets-중부매일-분류변경" /tr "\"C:\Users\User\Documents\GitHub\dataeconomics\scripts\run-jb-reclass-daily.cmd\"" /sc daily /st 06:07 /ri 360 /du 0006:10 /sd 2026/12/05 /ed 2026/12/22 /f
rem  🔴 2026-12-05 — 출력을 중부매일-분류변경.log 로 붙이면 스크립트의 appendFileSync 와 부딪혀 EBUSY 로 죽었다(06:07·12:07 실패). 출력은 따로 둔다.
rem  해제: schtasks /delete /tn "SeoulMarkets-중부매일-분류변경" /f
cd /d "C:\Users\User\Documents\GitHub\dataeconomics"
node "scripts\중부매일-분류변경-오늘몫.mjs" >> "docs\고정업무-마커\중부매일-분류변경-실행출력.log" 2>&1
