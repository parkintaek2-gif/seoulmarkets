#!/usr/bin/env node
// chart-sns-followers.mjs — vertical bar chart (PNG) in the same layout as chart-kakao-channel-friends.mjs: Facebook or X follower counts of the eight Chungcheong outlets, as read on the public pages on 2026-11-30.
// usage: node scripts/chart-sns-followers.mjs <facebook|x> <out.png>
import { createRequire } from 'node:module';
const require = createRequire('file:///C:/Users/User/Documents/GitHub/klifemap/package.json');
const puppeteer = require('puppeteer-core');
const sets = {
  facebook: { title: '충청권 언론사 페이스북 팔로워 수', sub: '2026년 11월 30일, 각 언론사 페이스북 페이지 공개 화면에 표시된 팔로워 수 · 8곳 · 단위: 명', color: '#1B3F8B', top: 6000, tick: 1000, note1: '', note2: '',
    data: [['충북일보', 5153], ['중부매일', 5107], ['중도일보', 3997], ['충청투데이', 3012], ['동양일보', 2590], ['대전일보', 1766], ['세종의소리', 1007], ['금강일보', 883]] },
  x: { title: '충청권 언론사 X(옛 트위터) 팔로워 수', sub: '2026년 11월 30일, 각 언론사 X 계정 공개 화면에 표시된 팔로워 수 · 계정을 확인한 5곳 · 단위: 명', color: '#111111', top: 8000, tick: 1000, note1: 'X 계정을 찾지 못해 팔로워 수 미확인(3곳)', note2: '충북일보 · 금강일보 · 세종의소리',
    data: [['대전일보', 7056], ['중도일보', 5117], ['중부매일', 4880], ['충청투데이', 3114], ['동양일보', 557]] },
};
const S = sets[process.argv[2]]; if (!S || !process.argv[3]) { console.log('usage: <facebook|x> <out.png>'); process.exit(1); }
const data = S.data.sort((a, b) => b[1] - a[1]);
const W = 1600, H = 960, L = 120, R = 50, T = 190, B = 170, top = S.top;
const pw = W - L - R, ph = H - T - B, step = pw / data.length, bw = Math.min(step * 0.6, 120);
const y = (v) => T + ph - (v / top) * ph;
const num = (v) => String(v).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
let s = '';
for (let g = 0; g <= top; g += S.tick) s += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + y(g) + '" y2="' + y(g) + '" stroke="' + (g ? '#E3E6EA' : '#555') + '" stroke-width="' + (g ? 1 : 1.5) + '"/><text x="' + (L - 14) + '" y="' + (y(g) + 6) + '" text-anchor="end" font-size="18" fill="#555">' + num(g) + '</text>';
data.forEach(([n, v], i) => {
  const me = n === '중부매일', x = L + step * i + (step - bw) / 2, c = me ? S.color : '#8A99AD';
  s += '<rect x="' + x + '" y="' + y(v) + '" width="' + bw + '" height="' + Math.max(2, T + ph - y(v)) + '" fill="' + c + '" rx="3"/>';
  s += '<text x="' + (x + bw / 2) + '" y="' + (y(v) - 14) + '" text-anchor="middle" font-size="' + (me ? 30 : 24) + '" font-weight="' + (me ? 800 : 600) + '" fill="' + (me ? S.color : '#333') + '">' + num(v) + '</text>';
  s += '<text x="' + (x + bw / 2) + '" y="' + (T + ph + 40) + '" text-anchor="middle" font-size="' + (me ? 26 : 23) + '" font-weight="' + (me ? 800 : 500) + '" fill="' + (me ? S.color : '#222') + '">' + n + '</text>';
});
const html = '<html><body style="margin:0;background:#fff"><svg xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + H + '" style="font-family:\'Malgun Gothic\',sans-serif">'
  + '<rect width="100%" height="100%" fill="#fff"/><text x="' + W / 2 + '" y="78" text-anchor="middle" font-size="46" font-weight="800" fill="#111">' + S.title + '</text>'
  + '<text x="' + W / 2 + '" y="124" text-anchor="middle" font-size="21" fill="#555">' + S.sub + '</text>'
  + s + '<text x="' + W / 2 + '" y="' + (H - 62) + '" text-anchor="middle" font-size="19" fill="#555">' + S.note1 + '</text>'
  + '<text x="' + W / 2 + '" y="' + (H - 32) + '" text-anchor="middle" font-size="19" fill="#555">' + S.note2 + '</text></svg></body></html>';
const b = await puppeteer.connect({ browserURL: 'http://127.0.0.1:9222', defaultViewport: null });
const p = await b.newPage();
try { await p.setViewport({ width: W, height: H, deviceScaleFactor: 2 }); await p.setContent(html); await p.screenshot({ path: process.argv[3], clip: { x: 0, y: 0, width: W, height: H } }); console.log('wrote ' + process.argv[3]); }
finally { await p.close().catch(() => {}); b.disconnect(); }
