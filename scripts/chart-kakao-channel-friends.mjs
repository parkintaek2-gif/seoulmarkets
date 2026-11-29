#!/usr/bin/env node
// chart-kakao-channel-friends.mjs — vertical bar chart (PNG): Kakao channel friend counts of Chungcheong news outlets, as read on the public channel pages.
// usage: node scripts/chart-kakao-channel-friends.mjs <out.png>
import { createRequire } from 'node:module';
const require = createRequire('file:///C:/Users/User/Documents/GitHub/klifemap/package.json');
const puppeteer = require('puppeteer-core');
const data = [['중부매일', 3932], ['충청투데이', 1988], ['충북일보', 1776], ['중도일보', 1743], ['대전일보', 1573], ['동양일보', 737], ['금강일보', 205], ['세종의소리', 8]].sort((a, b) => b[1] - a[1]);
const missing = ['충남일보', '충청신문', '대전투데이', '굿모닝충청', '충청일보', '충청매일', '충청타임즈', '충청리뷰', '중앙매일', '세종매일'];
const W = 1600, H = 960, L = 120, R = 50, T = 190, B = 170, top = 4500;
const pw = W - L - R, ph = H - T - B, step = pw / data.length, bw = step * 0.6;
const y = (v) => T + ph - (v / top) * ph;
const num = (v) => String(v).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
let s = '';
for (let g = 0; g <= top; g += 500) s += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + y(g) + '" y2="' + y(g) + '" stroke="' + (g ? '#E3E6EA' : '#555') + '" stroke-width="' + (g ? 1 : 1.5) + '"/><text x="' + (L - 14) + '" y="' + (y(g) + 6) + '" text-anchor="end" font-size="18" fill="#555">' + num(g) + '</text>';
data.forEach(([n, v], i) => {
  const me = n === '중부매일', x = L + step * i + (step - bw) / 2, c = me ? '#B3131B' : '#8A99AD';
  s += '<rect x="' + x + '" y="' + y(v) + '" width="' + bw + '" height="' + Math.max(2, T + ph - y(v)) + '" fill="' + c + '" rx="3"/>';
  s += '<text x="' + (x + bw / 2) + '" y="' + (y(v) - 14) + '" text-anchor="middle" font-size="' + (me ? 30 : 24) + '" font-weight="' + (me ? 800 : 600) + '" fill="' + (me ? '#B3131B' : '#333') + '">' + num(v) + '</text>';
  s += '<text x="' + (x + bw / 2) + '" y="' + (T + ph + 40) + '" text-anchor="middle" font-size="' + (me ? 26 : 23) + '" font-weight="' + (me ? 800 : 500) + '" fill="' + (me ? '#B3131B' : '#222') + '">' + n + '</text>';
});
const html = '<html><body style="margin:0;background:#fff"><svg xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + H + '" style="font-family:\'Malgun Gothic\',sans-serif">'
  + '<rect width="100%" height="100%" fill="#fff"/><text x="' + W / 2 + '" y="78" text-anchor="middle" font-size="46" font-weight="800" fill="#111">충청권 언론사 카카오채널 친구수</text>'
  + '<text x="' + W / 2 + '" y="124" text-anchor="middle" font-size="21" fill="#555">2026년 11월 30일, 각 언론사 카카오톡 채널 공개 화면에 표시된 친구 수 · 채널을 확인한 8곳 · 단위: 명</text>'
  + s + '<text x="' + W / 2 + '" y="' + (H - 62) + '" text-anchor="middle" font-size="19" fill="#555">채널을 찾지 못해 친구 수 미확인(10곳)</text>'
  + '<text x="' + W / 2 + '" y="' + (H - 32) + '" text-anchor="middle" font-size="19" fill="#555">' + missing.join(' · ') + '</text></svg></body></html>';
const b = await puppeteer.connect({ browserURL: 'http://127.0.0.1:9222', defaultViewport: null });
const p = await b.newPage();
try { await p.setViewport({ width: W, height: H, deviceScaleFactor: 2 }); await p.setContent(html); await p.screenshot({ path: process.argv[2], clip: { x: 0, y: 0, width: W, height: H } }); console.log('wrote ' + process.argv[2]); }
finally { await p.close().catch(() => {}); b.disconnect(); }
