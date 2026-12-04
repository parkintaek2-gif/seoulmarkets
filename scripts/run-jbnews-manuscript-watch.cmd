@echo off
chcp 65001 >nul
set "CLAUDE_SEAT=5"
set "CDP_ROOT=http://[::1]:9222"
set "MAIL_USER=1"
rem  중부매일 계정 원고 도착 감시 — 사장님 2026-12-04 「너도 메일 받으면 실시간으로 알 수 있도록 조치해」
rem  PC 작업 「SeoulMarkets-중부매일-원고도착」 이 매일 08:00~24:00 5분마다 부른다.
cd /d "C:\Users\User\Documents\GitHub\dataeconomics"
node "scripts\watch-jbnews-원고도착.mjs" >> "docs\고정업무-마커\중부매일-원고도착-감시.log" 2>&1
