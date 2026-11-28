#!/usr/bin/env node
// draw-wangsang-five.mjs — one illustration: 왕·상·휴·수·사 in a row, mapped to 목·화·수·토·금 (order given by the boss, 2026-11-29).
// Hanji-colour ground, ink-wash style medallions. usage: node scripts/draw-wangsang-five.mjs <out.png>
import fs from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire('file:///C:/Users/User/Documents/GitHub/dataeconomics/package.json');
const sharp = require('sharp');
const out = process.argv[2] || 'docs/보고/왕상휴수사-목화수토금.png';
const W = 1760, H = 1520, CX = 880, CY0 = 750, RING = 460, R = 104;
// items order: 목(top) · 화(right) · 수(left) · 토(centre) · 금(bottom). lx/ly = where the two label lines start.
const FS = 54;
const pts = [
  { x: CX, y: CY0 - RING, lx: CX, ly: CY0 - RING - R - 100 },
  { x: CX + RING, y: CY0, lx: CX + RING + R + 115, ly: CY0 - 14 },
  { x: CX - RING, y: CY0, lx: CX - RING - R - 115, ly: CY0 - 14 },
  { x: CX + 180, y: CY0 + 180, lx: CX + 180 - R - 118, ly: CY0 + 180 - 14 },
  { x: CX, y: CY0 + RING, lx: CX, ly: CY0 + RING + R + 70 },
];
const items = [
  { top: '왕(旺)', el: '목(木)', ink: '#3F7A3A', wash: '#CFE3B4' },
  { top: '상(相)', el: '화(火)', ink: '#B5452F', wash: '#F6C9A8' },
  { top: '휴(休)', el: '수(水)', ink: '#26303A', wash: '#C5CED6' },
  { top: '수(囚)', el: '토(土)', ink: '#8A6A2C', wash: '#EBD79A' },
  { top: '사(死)', el: '금(金)', ink: '#6E7780', wash: '#E3E6E8' },
];
const tree = (x, y) => `
  <path d="M${x} ${y + 70} C${x - 6} ${y + 30} ${x + 6} ${y + 5} ${x} ${y - 30}" stroke="#4A3626" stroke-width="11" fill="none" stroke-linecap="round"/>
  <path d="M${x} ${y + 20} C${x - 25} ${y + 5} ${x - 40} ${y - 5} ${x - 52} ${y - 22}" stroke="#4A3626" stroke-width="6" fill="none" stroke-linecap="round"/>
  <path d="M${x + 2} ${y + 5} C${x + 22} ${y - 8} ${x + 36} ${y - 20} ${x + 48} ${y - 36}" stroke="#4A3626" stroke-width="6" fill="none" stroke-linecap="round"/>
  <path d="M${x - 30} ${y + 72} C${x - 10} ${y + 62} ${x + 10} ${y + 62} ${x + 30} ${y + 72}" stroke="#4A3626" stroke-width="5" fill="none" stroke-linecap="round"/>
  ${[[-52, -30, 30], [-22, -52, 34], [14, -62, 36], [48, -44, 30], [-4, -34, 30], [-34, -8, 22], [36, -12, 24]].map(([a, b, r], i) => `<circle cx="${x + a}" cy="${y + b}" r="${r}" fill="${i % 2 ? '#6FA354' : '#8DBB63'}" opacity="0.82"/>`).join('')}
  ${[[-40, -44], [8, -74], [40, -52], [-10, -30], [26, -24]].map(([a, b]) => `<circle cx="${x + a}" cy="${y + b}" r="5" fill="#F3EFA8"/>`).join('')}`;
const fire = (x, y) => `
  <path d="M${x} ${y - 82} C${x + 20} ${y - 46} ${x + 62} ${y - 22} ${x + 54} ${y + 28} C${x + 48} ${y + 64} ${x + 20} ${y + 78} ${x} ${y + 78} C${x - 22} ${y + 78} ${x - 52} ${y + 62} ${x - 56} ${y + 26} C${x - 60} ${y - 6} ${x - 34} ${y - 14} ${x - 30} ${y - 44} C${x - 14} ${y - 34} ${x - 8} ${y - 58} ${x} ${y - 82} Z" fill="#D8432B"/>
  <path d="M${x + 2} ${y - 40} C${x + 16} ${y - 14} ${x + 38} ${y + 4} ${x + 34} ${y + 34} C${x + 30} ${y + 58} ${x + 14} ${y + 68} ${x} ${y + 68} C${x - 16} ${y + 68} ${x - 34} ${y + 56} ${x - 34} ${y + 30} C${x - 34} ${y + 8} ${x - 16} ${y + 2} ${x - 12} ${y - 16} C${x - 4} ${y - 12} ${x} ${y - 24} ${x + 2} ${y - 40} Z" fill="#F0892E"/>
  <path d="M${x} ${y + 4} C${x + 10} ${y + 20} ${x + 20} ${y + 30} ${x + 16} ${y + 46} C${x + 12} ${y + 60} ${x + 4} ${y + 62} ${x} ${y + 62} C${x - 8} ${y + 62} ${x - 18} ${y + 56} ${x - 16} ${y + 42} C${x - 14} ${y + 28} ${x - 4} ${y + 22} ${x} ${y + 4} Z" fill="#FAD35A"/>`;
const water = (x, y) => [-50, -22, 6, 34, 60].map((d, i) => `
  <path d="M${x - 78 + i * 4} ${y + d} C${x - 44} ${y + d - 26} ${x - 14} ${y + d + 24} ${x + 16} ${y + d} C${x + 40} ${y + d - 20} ${x + 58} ${y + d + 10} ${x + 78 - i * 4} ${y + d - 6}" stroke="${i % 2 ? '#3D4A56' : '#1E262E'}" stroke-width="${16 - i * 2}" fill="none" stroke-linecap="round" opacity="${0.92 - i * 0.08}"/>`).join('');
const earth = (x, y) => `
  <path d="M${x - 84} ${y + 62} C${x - 54} ${y + 8} ${x - 24} ${y - 8} ${x} ${y - 8} C${x + 26} ${y - 8} ${x + 56} ${y + 10} ${x + 84} ${y + 62} Z" fill="#B98A3A"/>
  <path d="M${x - 60} ${y + 62} C${x - 36} ${y + 26} ${x - 14} ${y + 14} ${x + 4} ${y + 14} C${x + 26} ${y + 14} ${x + 44} ${y + 30} ${x + 62} ${y + 62} Z" fill="#8A5F24" opacity="0.75"/>
  <path d="M${x} ${y - 6} C${x - 2} ${y - 30} ${x + 2} ${y - 46} ${x} ${y - 66}" stroke="#4E6B2E" stroke-width="6" fill="none" stroke-linecap="round"/>
  <path d="M${x} ${y - 46} C${x - 18} ${y - 70} ${x - 40} ${y - 66} ${x - 46} ${y - 52} C${x - 30} ${y - 40} ${x - 12} ${y - 40} ${x} ${y - 46} Z" fill="#6FA354"/>
  <path d="M${x} ${y - 58} C${x + 16} ${y - 84} ${x + 40} ${y - 82} ${x + 46} ${y - 68} C${x + 32} ${y - 54} ${x + 12} ${y - 52} ${x} ${y - 58} Z" fill="#8DBB63"/>
  ${[[-40, 40], [-10, 30], [24, 38], [48, 50], [-56, 54], [4, 50]].map(([a, b]) => `<circle cx="${x + a}" cy="${y + b}" r="3.5" fill="#5E3F16"/>`).join('')}`;
const metal = (x, y) => `
  <path d="M${x - 78} ${y + 34} L${x - 56} ${y - 16} L${x + 56} ${y - 16} L${x + 78} ${y + 34} Z" fill="#C9CED3" stroke="#3B4046" stroke-width="5" stroke-linejoin="round"/>
  <path d="M${x - 78} ${y + 34} L${x + 78} ${y + 34} L${x + 70} ${y + 56} L${x - 70} ${y + 56} Z" fill="#9AA2AA" stroke="#3B4046" stroke-width="5" stroke-linejoin="round"/>
  <ellipse cx="${x}" cy="${y - 20}" rx="40" ry="26" fill="#F4F5F6" stroke="#3B4046" stroke-width="5"/>
  <path d="M${x - 22} ${y - 30} C${x - 10} ${y - 38} ${x + 6} ${y - 38} ${x + 16} ${y - 32}" stroke="#FFFFFF" stroke-width="5" fill="none" stroke-linecap="round"/>
  <path d="M${x - 60} ${y + 6} L${x - 46} ${y - 8}" stroke="#FFFFFF" stroke-width="4" stroke-linecap="round"/>`;
const draw = [tree, fire, water, earth, metal];
const mount = (x, base, w, h, c, o) => `<path d="M${x - w} ${base} C${x - w * 0.5} ${base - h * 0.5} ${x - w * 0.2} ${base - h} ${x} ${base - h} C${x + w * 0.25} ${base - h} ${x + w * 0.6} ${base - h * 0.4} ${x + w} ${base} Z" fill="${c}" opacity="${o}"/>`;
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <defs>
    <filter id="wash" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="14"/></filter>
    <filter id="soft" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="22"/></filter>
    <filter id="grain"><feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="2" seed="7"/><feColorMatrix values="0 0 0 0 0.45  0 0 0 0 0.38  0 0 0 0 0.28  0 0 0 0.07 0"/></filter>
  </defs>
  <rect width="${W}" height="${H}" fill="#F3ECDC"/>
  <g filter="url(#soft)">
    ${mount(1500, 430, 300, 220, '#9AA39A', 0.3)}${mount(220, 450, 280, 170, '#B8B39F', 0.26)}
    <ellipse cx="880" cy="1475" rx="860" ry="70" fill="#D9CFB6" opacity="0.5"/>
    <circle cx="170" cy="130" r="54" fill="#E9B98A" opacity="0.4"/>
  </g>
  <rect width="${W}" height="${H}" filter="url(#grain)"/>
  <circle cx="${CX}" cy="${CY0}" r="${RING}" fill="none" stroke="#C9B37A" stroke-width="3" opacity="0.85"/>
  <circle cx="${pts[3].x}" cy="${pts[3].y}" r="${R + 36}" fill="none" stroke="#C9B37A" stroke-width="2" opacity="0.7"/>
  ${items.map((it, i) => { const p = pts[i]; const lx = p.lx, ly = p.ly; return `
    <circle cx="${p.x}" cy="${p.y}" r="${R + 22}" fill="${it.wash}" filter="url(#wash)" opacity="0.95"/>
    <circle cx="${p.x}" cy="${p.y}" r="${R}" fill="#FBF6EA"/>
    <circle cx="${p.x}" cy="${p.y}" r="${R}" fill="none" stroke="${it.ink}" stroke-width="3" opacity="0.55"/>
    ${draw[i](p.x, p.y)}
    <text x="${lx}" y="${ly}" text-anchor="middle" font-family="'Nanum Myeongjo','Batang','Malgun Gothic',serif" font-size="${FS}" font-weight="700" fill="#2A2724">${it.top}</text>
    <text x="${lx}" y="${ly + 64}" text-anchor="middle" font-family="'Nanum Myeongjo','Batang','Malgun Gothic',serif" font-size="${FS}" font-weight="700" fill="${it.ink}">${it.el}</text>`; }).join('')}
</svg>`;
await sharp(Buffer.from(svg)).png().toFile(out);
console.log('wrote ' + out + ' ' + fs.statSync(out).size + ' bytes');
