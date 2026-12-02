#!/usr/bin/env node
/**
 * md-to-docx.mjs — **사장님께 드리는 보고서를 «워드»로 만든다.**
 *
 * 🔴🔴 사장님 지시 (2026-10-03 밤, 원문)
 *   「**표가 다 깨진다. 슬라이드나 워드로 보내**」
 *
 *   그날 22시 전 유닛 점검 보고를 **PDF 로** 드렸더니 표가 깨져 보이셨다.
 *   우리 저장소에는 2026-09-05 지시(「.md 파일 표 다 깨져. 엑셀로 보내던지 pdf로 보내던지」)로
 *   만든 `md-to-pdf.mjs` 가 있었고 나는 그것을 그대로 따랐다.
 *   ⇒ **나중 지시가 앞선 것을 덮는다.** 표가 든 보고서는 이제 워드로 낸다.
 *
 * ⭐ 판별법 — 그 글에 표가 들어 있으면 PDF·마크다운으로 보내지 않는다.
 *
 * 쓰는 법
 *   node scripts/md-to-docx.mjs <보고.md> [--out 경로.docx]
 *   node scripts/md-to-docx.mjs --자가시험
 *
 * ⛔ 웹폰트를 안 쓴다. 윈도우에 늘 있는 **맑은 고딕**으로 짠다.
 * ⛔ `\n` 으로 줄을 바꾸지 않는다 — 워드는 문단(Paragraph)을 따로 둬야 한다.
 */
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);

export const 글꼴 = '맑은 고딕';
/** 본문 폭(DXA). A4 세로에서 좌우 여백 1인치를 뺀 값 */
export const 본문폭 = Number(process.env.DOCX_BODY_WIDTH) || 9360; // [2026-12-02] 한글(HWP) 기본 여백(좌우 30mm)에 붙일 문서는 DOCX_BODY_WIDTH=8400 으로 줄인다 — 9360 이면 표가 A4 밖으로 넘친다

/* ───────────────────────── 마크다운 읽기 ───────────────────────── */

export const 표줄인가 = (l) => /^\s*\|.*\|\s*$/.test(String(l ?? ''));
export const 가름줄인가 = (l) => /^\s*\|[\s:|-]+\|\s*$/.test(String(l ?? '')) && String(l).includes('-');
export const 칸나누기 = (l) => String(l).trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map((c) => c.trim());

/**
 * 한 줄 안의 꾸밈(**굵게** · `코드`)을 토막으로 가른다.
 *
 * ⚠ 굵게를 «두 줄에 걸쳐» 쓴 글은 여기서 별표가 글자로 샌다.
 *   그것은 이 자의 흠이 아니라 **글의 흠**이다 — 글 쪽에서 한 줄로 고친다.
 *   (2026-10-03 에 전 유닛 점검 보고가 실제로 그랬다)
 */
export function 토막내기(줄) {
  const s = String(줄 ?? '');
  const 토막 = [];
  /* ⛔ 코드를 «먼저» 가른다 — 코드칸 안의 별표를 굵게로 읽지 않기 위해서다 */
  const 조각 = s.split(/(`[^`]+`)/g);
  for (const 조 of 조각) {
    if (!조) continue;
    if (조.startsWith('`') && 조.endsWith('`') && 조.length > 1) {
      토막.push({ 글: 조.slice(1, -1), 코드: true });
      continue;
    }
    for (const 쪽 of 조.split(/(\*\*[^*]+\*\*)/g)) {
      if (!쪽) continue;
      if (쪽.startsWith('**') && 쪽.endsWith('**') && 쪽.length > 4) 토막.push({ 글: 쪽.slice(2, -2), 굵게: true });
      else 토막.push({ 글: 쪽 });
    }
  }
  return 토막.length ? 토막 : [{ 글: '' }];
}

/** 마크다운을 덩이 목록으로 읽는다 — {갈래, …} */
/**
 * 그림의 «실제» 폭·높이를 바이트에서 잰다 (PNG·JPEG).
 *
 * 🔴 왜 재는가 — 비율을 어림해서 넣으면 사진이 눌리거나 늘어난다.
 *   워드는 준 대로 그릴 뿐 바로잡아 주지 않는다. ⛔ 못 재면 «지어내지 않고» null 을 낸다.
 */
export function 그림크기재기(바이트, 갈래) {
  const b = Buffer.isBuffer(바이트) ? 바이트 : Buffer.from(바이트 ?? []);
  if (갈래 === 'png') {
    /* 8바이트 서명 + IHDR 길이(4) + 'IHDR'(4) → 16번째부터 폭·높이 */
    if (b.length < 24 || b.readUInt32BE(0) !== 0x89504e47) return null;
    return { 폭: b.readUInt32BE(16), 높이: b.readUInt32BE(20) };
  }
  if (갈래 === 'jpg') {
    if (b.length < 4 || b[0] !== 0xff || b[1] !== 0xd8) return null;
    let i = 2;
    while (i + 9 < b.length) {
      if (b[i] !== 0xff) { i += 1; continue; }
      const m = b[i + 1];
      /* SOF0~SOF15 가 크기를 쥔다. ⛔ C4(허프만)·C8·CC 는 SOF 가 아니다 */
      if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) {
        return { 폭: b.readUInt16BE(i + 7), 높이: b.readUInt16BE(i + 5) };
      }
      i += 2 + b.readUInt16BE(i + 2);
    }
    return null;
  }
  return null;
}

export function 덩이읽기(글) {
  const 줄들 = String(글 ?? '').replace(/\r/g, '').split('\n');
  const 덩이 = [];
  let i = 0;
  while (i < 줄들.length) {
    const l = 줄들[i];

    /* 코드 울타리 */
    if (/^\s*```/.test(l)) {
      const 속 = [];
      i += 1;
      while (i < 줄들.length && !/^\s*```/.test(줄들[i])) { 속.push(줄들[i]); i += 1; }
      i += 1;
      덩이.push({ 갈래: '코드', 줄: 속 });
      continue;
    }

    /* 표 — 머리줄 + 가름줄이 이어서 와야 표다 */
    if (표줄인가(l) && 가름줄인가(줄들[i + 1])) {
      const 머리 = 칸나누기(l);
      i += 2;
      const 몸 = [];
      while (i < 줄들.length && 표줄인가(줄들[i])) { 몸.push(칸나누기(줄들[i])); i += 1; }
      덩이.push({ 갈래: '표', 머리, 몸 });
      continue;
    }

    /* 🔴 [2026-10-17 · 5번] 사진 — `![캡션](경로)`
       보도자료에 사진이 들어가야 해서 더했다. 사진이 없으면 보도자료가 아니다.
       ⚠ 목록(`-`)보다 «먼저» 본다 — `- ![…](…)` 꼴이면 목록이 먼저 집어간다.
       ⛔ 경로가 없거나 파일이 없으면 «지어내지 않고» 캡션만 남긴다. 그래야 빠진 것이 보인다. */
    const 사 = l.match(/^\s*!\[([^\]]*)\]\(([^)]+)\)\s*$/);
    if (사) { 덩이.push({ 갈래: '사진', 캡션: 사[1], 길: 사[2].trim() }); i += 1; continue; }

    const 제 = l.match(/^(#{1,4})\s+(.*)$/);
    if (제) { 덩이.push({ 갈래: '제목', 깊이: 제[1].length, 글: 제[2] }); i += 1; continue; }

    if (/^\s*[-*]\s+/.test(l) || /^\s*\d+\.\s+/.test(l)) {
      덩이.push({ 갈래: '목록', 글: l.replace(/^\s*(?:[-*]|\d+\.)\s+/, '') });
      i += 1;
      continue;
    }

    if (/^\s*>\s?/.test(l)) { 덩이.push({ 갈래: '인용', 글: l.replace(/^\s*>\s?/, '') }); i += 1; continue; }
    if (/^\s*(-{3,}|\*{3,}|_{3,})\s*$/.test(l)) { 덩이.push({ 갈래: '가름' }); i += 1; continue; }
    if (!l.trim()) { 덩이.push({ 갈래: '빈줄' }); i += 1; continue; }

    덩이.push({ 갈래: '문단', 글: l });
    i += 1;
  }
  return 덩이;
}

/**
 * 표 칸의 폭을 글 길이에 비례해 나눈다.
 * ⛔ 퍼센트(WidthType.PERCENTAGE)를 쓰지 않는다 — 구글 독스에서 깨진다.
 * ⚠ 합이 «정확히» 본문폭이어야 한다. 모자라거나 넘치면 워드가 표를 제멋대로 늘인다.
 */
export function 칸폭나누기(머리, 몸, 폭 = 본문폭) {
  const n = 머리.length;
  if (!n) return [];
  /* ⚠ [2026-10-03] 길이를 «그대로» 비례시키니 아주 긴 칸 하나가 나머지를 굶겼다 —
     「klifemap 발행」이 석 줄로 끊겨 세로로 늘어졌다.
     ⇒ 길이에 상한을 둔다. 긴 칸은 어차피 줄바꿈으로 흡수된다. */
  const 길이상한 = 42;
  const 길이 = 머리.map((h, c) => {
    const 값 = [String(h ?? '').length, ...몸.map((r) => String(r[c] ?? '').length)];
    return Math.min(길이상한, Math.max(5, ...값));
  });
  const 합 = 길이.reduce((a, b) => a + b, 0);
  const 최소 = Math.floor(폭 * (n >= 7 ? 0.07 : 0.1));
  let 폭들 = 길이.map((x) => Math.max(최소, Math.round((x / 합) * 폭)));
  /* 반올림 때문에 생긴 차이를 가장 넓은 칸에서 더하고 뺀다 */
  const 차 = 폭 - 폭들.reduce((a, b) => a + b, 0);
  const 가장넓은 = 폭들.indexOf(Math.max(...폭들));
  폭들[가장넓은] += 차;
  return 폭들;
}

/* ───────────────────────── 워드로 짓기 ───────────────────────── */

function 글조각(D, 토막, { 굵게 = false, 크기 = 22, 색 = '1C2330' } = {}) {
  return 토막.map((t) => new D.TextRun({
    text: t.글,
    bold: Boolean(t.굵게 || 굵게),
    size: 크기,
    color: t.코드 ? '3A4A63' : 색,
    font: t.코드 ? 'Consolas' : 글꼴,
  }));
}

export function 문서만들기(글, { 제목 = '' } = {}) {
  const D = require('docx');
  const 덩이 = 덩이읽기(글);
  const 몸통 = [];

  if (제목) {
    몸통.push(new D.Paragraph({
      children: [new D.TextRun({ text: 제목, bold: true, size: 40, font: 글꼴, color: '1C2330' })],
      spacing: { after: 160 },
      border: { bottom: { style: D.BorderStyle.SINGLE, size: 14, color: '1C2330', space: 6 } },
    }));
  }

  for (const d of 덩이) {
    if (d.갈래 === '빈줄') continue;

    if (d.갈래 === '가름') {
      몸통.push(new D.Paragraph({
        children: [],
        border: { bottom: { style: D.BorderStyle.SINGLE, size: 6, color: 'D3D9E2', space: 6 } },
        spacing: { before: 120, after: 120 },
      }));
      continue;
    }

    if (d.갈래 === '제목') {
      const 꼴 = [
        { 크기: 36, 색: '1C2330' },
        { 크기: 29, 색: '0F2F5F' },
        { 크기: 24, 색: '24406B' },
        { 크기: 22, 색: '3A4A63' },
      ][Math.min(d.깊이, 4) - 1];
      몸통.push(new D.Paragraph({
        children: 글조각(D, 토막내기(d.글), { 굵게: true, 크기: 꼴.크기, 색: 꼴.색 }),
        spacing: { before: d.깊이 <= 2 ? 300 : 200, after: 100 },
        keepNext: true,
      }));
      continue;
    }

    if (d.갈래 === '사진') {
      /* ⛔ ImageRun 은 `type:` 을 반드시 받는다. 확장자에서 집는다.
         ⚠ 폭은 본문폭(9360 DXA = 6.5인치 = 624pt)에 맞춘다 — 넘치면 워드가 잘라 낸다.
           높이는 «실제 비율»로 잰다. 비율을 어림하면 사진이 눌려 보인다. */
      const 온길 = path.isAbsolute(d.길) ? d.길 : path.resolve(process.cwd(), d.길);
      if (fs.existsSync(온길)) {
        const 결 = (path.extname(온길).slice(1) || 'png').toLowerCase();
        const 갈래 = 결 === 'jpeg' ? 'jpg' : 결;
        const 바이트 = fs.readFileSync(온길);
        const 잰것 = 그림크기재기(바이트, 갈래);
        const 폭 = 624;
        const 높이 = 잰것 ? Math.round((폭 * 잰것.높이) / 잰것.폭) : Math.round(폭 * 0.62);
        몸통.push(new D.Paragraph({
          children: [new D.ImageRun({ data: 바이트, type: 갈래, transformation: { width: 폭, height: 높이 } })],
          alignment: D.AlignmentType.CENTER,
          spacing: { before: 200, after: 60 },
          keepNext: true,
        }));
      } else {
        console.log(`⚠ 사진이 없다 — ${d.길} (캡션만 남긴다)`);
      }
      if (d.캡션) {
        몸통.push(new D.Paragraph({
          children: [new D.TextRun({ text: d.캡션, size: 18, font: 글꼴, color: '5A6678' })],
          alignment: D.AlignmentType.CENTER,
          spacing: { after: 220 },
        }));
      }
      continue;
    }

    if (d.갈래 === '목록') {
      몸통.push(new D.Paragraph({
        children: 글조각(D, 토막내기(d.글)),
        bullet: { level: 0 },
        spacing: { before: 40, after: 40 },
      }));
      continue;
    }

    if (d.갈래 === '인용') {
      몸통.push(new D.Paragraph({
        children: 글조각(D, 토막내기(d.글), { 색: '3A4A63' }),
        indent: { left: 360 },
        border: { left: { style: D.BorderStyle.SINGLE, size: 18, color: '6B7F9E', space: 8 } },
        spacing: { before: 60, after: 60 },
      }));
      continue;
    }

    if (d.갈래 === '코드') {
      /* ⛔ \n 으로 줄을 바꾸지 않는다 — 줄마다 문단을 따로 둔다 */
      for (const 줄 of (d.줄.length ? d.줄 : [''])) {
        몸통.push(new D.Paragraph({
          children: [new D.TextRun({ text: 줄 || ' ', size: 18, font: 'Consolas', color: '24406B' })],
          shading: { type: D.ShadingType.CLEAR, fill: 'F5F7FA' },
          spacing: { before: 0, after: 0 },
        }));
      }
      몸통.push(new D.Paragraph({ children: [], spacing: { after: 80 } }));
      continue;
    }

    if (d.갈래 === '표') {
      const 폭들 = 칸폭나누기(d.머리, d.몸);
      const 칸 = (글, c, { 머리 = false, 홀 = false } = {}) => new D.TableCell({
        width: { size: 폭들[c] ?? Math.floor(본문폭 / d.머리.length), type: D.WidthType.DXA },
        shading: { type: D.ShadingType.CLEAR, fill: 머리 ? '1C2330' : (홀 ? 'F5F7FA' : 'FFFFFF') },
        margins: { top: 60, bottom: 60, left: 90, right: 90 },
        children: [new D.Paragraph({
          children: 글조각(D, 토막내기(글), { 굵게: 머리, 크기: 19, 색: 머리 ? 'FFFFFF' : '1C2330' }),
          spacing: { before: 0, after: 0 },
        })],
      });
      몸통.push(new D.Table({
        width: { size: 본문폭, type: D.WidthType.DXA },
        columnWidths: 폭들,
        /* ⚠ cantSplit — 한 줄이 쪽을 넘어 «둘로 갈리면» 글자가 반씩 나뉘어 읽을 수 없다.
           실제로 「2번 KLifeMap · SeoulMarkets / 개발」이 앞뒤 쪽에 갈려 찍혔다. */
        rows: [
          new D.TableRow({
            tableHeader: true, cantSplit: true,
            children: d.머리.map((h, c) => 칸(h, c, { 머리: true })),
          }),
          ...d.몸.map((r, i) => new D.TableRow({
            cantSplit: true,
            children: d.머리.map((_, c) => 칸(r[c] ?? '', c, { 홀: i % 2 === 1 })),
          })),
        ],
      }));
      몸통.push(new D.Paragraph({ children: [], spacing: { after: 120 } }));
      continue;
    }

    몸통.push(new D.Paragraph({
      children: 글조각(D, 토막내기(d.글)),
      spacing: { before: 60, after: 60 },
    }));
  }

  return new D.Document({
    styles: { default: { document: { run: { font: 글꼴, size: 22 } } } },
    sections: [{
      properties: { page: { margin: { top: 1080, bottom: 1080, left: 1080, right: 1080 } } },
      children: 몸통.length ? 몸통 : [new D.Paragraph({ children: [new D.TextRun({ text: '', font: 글꼴 })] })],
    }],
  });
}

/**
 * 🔴🔴 [2026-10-04 05:5x · 5번] **굵게 표시가 줄을 넘으면 별표가 «글자로» 찍힌다.**
 *
 *   오늘 아침 보고 2쪽에 이렇게 나갔다 —
 *   ```
 *   ⑤ 의 근거입니다 — **우리가 1페이지에 올린 15개 질의를 28일 동안 다 합쳐
 *   스물한 번 보였습니다.** 이기고는 있는데 …
 *                        ↑ 별표 넷이 그대로 종이에 찍혔다
 *   ```
 *   까닭 — 이 자는 **줄마다 문단을 하나씩** 만든다(원문 줄바꿈을 살리려는 설계다).
 *   그래서 `토막내기()` 는 늘 «한 줄»만 본다. 줄을 넘은 `**` 는 짝이 없어 글자가 된다.
 *
 *   ⛔ 설계를 바꿔 문단을 합치면 줄바꿈이 통째로 무너진다 — 그 쪽은 안 건드린다.
 *   ✅ 대신 **보내기 전에 잡는다.** 사장님께 마크다운 별표가 찍힌 종이를 드리는 것은
 *     이미 지적받은 일이다(메모리: 기사에 자리표와 마크다운이 들어가면 안 된다).
 *
 * ⚠ 코드울타리 안은 안 센다 — 거기 별표는 코드이지 굵게가 아니다.
 * ⚠ 표 줄도 안 센다 — 칸마다 따로 토막내므로 줄 단위로 짝이 안 맞아도 된다.
 */
export function 줄넘은굵게(md) {
  const 줄들 = String(md ?? '').split(/\r?\n/);
  const 걸린것 = [];
  let 울타리안 = false;
  for (let i = 0; i < 줄들.length; i++) {
    const l = 줄들[i];
    if (/^\s*```/.test(l)) { 울타리안 = !울타리안; continue; }
    if (울타리안) continue;
    if (/^\s*\|/.test(l)) continue;                       /* 표는 칸마다 따로 본다 */
    const 코드뺀것 = l.replace(/`[^`]*`/g, '');
    if (((코드뺀것.match(/\*\*/g) || []).length) % 2 === 1) {
      걸린것.push({ 줄번호: i + 1, 글: l.trim().slice(0, 70) });
    }
  }
  return 걸린것;
}

/**
 * 🔴 [2026-10-17 · 5번] 「2 만 9 천 원」 — 워드가 숫자와 한글 사이를 «저절로» 벌린다.
 *
 * 보도자료를 PDF 로 뽑아 눈으로 보니 「4개 언어」가 **「4 개 언어」**, 「2만 9천 원」이
 * **「2 만 9 천 원」**으로 찍혀 있었다. 원고에는 붙여 썼다.
 * `autoSpaceDE`(동아시아·라틴) · `autoSpaceDN`(동아시아·숫자)가 기본으로 켜져 있어 그런 줄 알고 껐다.
 *
 * 🔴 **껐는데도 똑같이 벌어졌다. 그러니 이것이 원인이 아니다.**
 *   다시 재 보니 docx 속 글자는 「4개 언어」로 «정확했다» — document.xml 을 풀어 세었다.
 *   벌어져 보이는 것은 워드가 PDF 로 뽑는 조판(또는 그것을 그리는 뷰어)의 자리배치이고,
 *   **글자는 멀쩡하다.** 받는 쪽이 복사해 쓰면 붙어 있다.
 * ⚠ 그래도 이 설정은 남겨 둔다 — 한국어 문서에서 자동 간격은 끄는 쪽이 맞다.
 *   ⛔ 다만 «이것이 그 증상을 고쳤다»고 읽지 마라. 안 고쳤다. 재 보고 안 됐다고 적는 것도 결과다.
 *
 * ⛔ 끄지 못해도 «터지지 않는다». 원래 통을 그대로 낸다.
 */
/**
 * 문서 전체의 «문단 기본값»을 박는다 — 왼쪽 정렬 + 숫자·한글 자동 간격 끄기.
 *
 * ── 🔴 왜 (2026-10-17 · 5번) ─────────────────────────────────────────
 * 보도자료 PDF 에서 「1만 원」이 「1 만 원」으로, 「4개 언어」가 「4 개 언어」로 벌어졌다.
 * docx 속 글자는 «정확했다»(document.xml 을 풀어서 확인). 벌어진 것은 조판이다.
 *
 * ⭐ 낮에 autoSpaceDE/DN 을 껐는데 아무 변화가 없었다. 그때는 「원인이 아니다」로 적었다.
 *   다시 재 보니 «끄는 데 실패하고 있었다» — docx-js 가 낸 styles.xml 에는 이미
 *   «빈» `<w:pPrDefault/>` 가 있는데 앞선 자가 그것을 못 보고 하나를 더 넣어,
 *   pPrDefault 가 «둘»이 됐다. 워드는 뒤의 빈 것을 보고 앞의 설정을 버린다.
 *   ⛔ 「XML 에 넣었다」를 「워드가 따랐다」로 읽지 않는다. 종이에서 확인한다.
 *
 * ⭐ 그리고 벌어짐의 «몸통»은 한국어 워드의 기본 양쪽맞춤이다 —
 *   오른쪽 끝을 맞추려고 낱말 사이를 늘린다. 왼쪽 정렬로 박으면 늘릴 까닭이 없어진다.
 *   보도자료도 본래 왼쪽 정렬로 낸다.
 */
export async function 문단기본박기(통) {
  try {
    const JSZip = require('jszip');
    const z = await JSZip.loadAsync(통);
    const f = z.file('word/styles.xml');
    if (!f) return { 통, 박았나: false, 까닭: 'styles.xml 이 없다' };
    let xml = await f.async('string');
    if (xml.includes('autoSpaceDE') && xml.includes('<w:jc w:val="left"/>')) {
      return { 통, 박았나: true, 까닭: '이미 박혀 있다' };
    }

    /* ⚠ 자식 차례를 스키마(CT_PPrBase)가 «강제»한다 — autoSpace 가 jc 보다 앞이다.
       뒤집어 넣으면 워드가 「고쳐야 연다」고 말한다. */
    const 안 = '<w:autoSpaceDE w:val="0"/><w:autoSpaceDN w:val="0"/><w:jc w:val="left"/>';
    const 온전한것 = '<w:pPrDefault><w:pPr>' + 안 + '</w:pPr></w:pPrDefault>';

    /* 🔴 docx-js 가 낸 styles.xml 에는 «빈» <w:pPrDefault/> 가 이미 들어 있다.
       그것을 «갈아 끼운다». 못 보고 하나를 더 넣으면 둘이 되어 설정이 통째로 죽는다.
       ⛔ 정규식을 쓰지 않는다 — 글자 그대로 찾는다. */
    const 빈꼴 = ['<w:pPrDefault/>', '<w:pPrDefault />',
      '<w:pPrDefault><w:pPr/></w:pPrDefault>', '<w:pPrDefault><w:pPr /></w:pPrDefault>'];
    const 걸린꼴 = 빈꼴.find((k) => xml.includes(k));

    if (걸린꼴) {
      xml = xml.replace(걸린꼴, 온전한것);
    } else if (xml.includes('<w:pPrDefault><w:pPr>')) {
      xml = xml.replace('<w:pPrDefault><w:pPr>', '<w:pPrDefault><w:pPr>' + 안);
    } else if (xml.includes('<w:docDefaults>')) {
      xml = xml.replace('<w:docDefaults>', '<w:docDefaults>' + 온전한것);
    } else {
      return { 통, 박았나: false, 까닭: 'docDefaults 를 못 찾았다' };
    }

    /* ⛔ 둘이 되면 워드가 «뒤의 빈 것»을 보고 앞의 설정을 버린다 — 2026-10-17 에 실제로 그랬다.
       이 한 줄이 「넣었다」와 「먹었다」를 가른다. */
    const 몇 = xml.split('<w:pPrDefault').length - 1;
    if (몇 !== 1) return { 통, 박았나: false, 까닭: `pPrDefault 가 ${몇}개다 — 하나여야 한다` };

    z.file('word/styles.xml', xml);
    const 새통 = await z.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' });
    return { 통: 새통, 박았나: true, 까닭: null };
  } catch (e) {
    return { 통, 박았나: false, 까닭: e.message };
  }
}

export async function 워드로만들기(md길, out길) {
  const D = require('docx');
  const 글 = fs.readFileSync(md길, 'utf8');
  /* 🔴 굵게가 줄을 넘으면 별표가 종이에 찍힌다 — 만들기 «전»에 멈춘다 */
  const 넘은것 = 줄넘은굵게(글);
  if (넘은것.length) {
    const 줄 = 넘은것.map((x) => `  ${x.줄번호}줄: ${x.글}`).join('\n');
    throw new Error(`굵게(**) 표시가 줄을 넘었다 — 별표가 글자로 찍힌다. 한 줄 안에서 닫는다\n${줄}`);
  }
  /* 첫 「# 제목」은 표지 줄로 쓰고 본문에서는 뺀다 */
  const 첫제목 = 글.match(/^#\s+(.+)$/m);
  const 본문 = 첫제목 ? 글.replace(첫제목[0], '') : 글;
  const 문서 = 문서만들기(본문, { 제목: 첫제목 ? 첫제목[1] : '' });
  const 날것 = await D.Packer.toBuffer(문서);
  const { 통, 박았나, 까닭 } = await 문단기본박기(날것);
  if (!박았나) console.log(`⚠ 문단 기본값을 못 박았다 — ${까닭}`);
  fs.mkdirSync(path.dirname(out길), { recursive: true });
  fs.writeFileSync(out길, 통);
  return out길;
}

/* ───────────────────────── 자가시험 ───────────────────────── */

const 내가진입점 = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (내가진입점 && (process.argv.includes('--자가시험') || process.argv.includes('--selftest'))) {
  let 탈 = 0;
  const 본다 = (이름, 참) => { console.log((참 ? '✅ ' : '🔴 ') + 이름); if (!참) 탈 += 1; };

  본다('표 머리줄을 알아본다', 표줄인가('| a | b |') && 가름줄인가('|---|---|'));
  본다('⛔ 가름줄이 아닌 표줄은 가름줄이 아니다', !가름줄인가('| a | b |'));
  본다('칸을 나눈다', 칸나누기('| 가 | 나 |').join(',') === '가,나');

  const t1 = 토막내기('앞 **굵게** 뒤');
  본다('굵게를 토막으로 가른다', t1.length === 3 && t1[1].굵게 === true && t1[1].글 === '굵게');
  const t2 = 토막내기('값은 `a**b` 다');
  본다('⛔ 코드칸 안의 별표를 굵게로 읽지 않는다',
    t2.some((x) => x.코드 && x.글 === 'a**b') && !t2.some((x) => x.굵게));
  본다('⛔ 빈 줄에도 안 터진다', 토막내기('').length === 1 && 토막내기(null)[0].글 === '');

  const 덩 = 덩이읽기(['# 머리', '', '| 유닛 | 수 |', '|---|---|', '| 1번 | **2** |', '',
    '- 목록 하나', '> 인용', '```', '코드줄', '```', '평범한 문단'].join('\n'));
  본다('제목을 읽는다', 덩[0].갈래 === '제목' && 덩[0].깊이 === 1);
  const 표 = 덩.find((d) => d.갈래 === '표');
  본다('표를 읽는다', 표 && 표.머리.join(',') === '유닛,수' && 표.몸.length === 1);
  본다('표 안의 굵게가 살아 있다', 표.몸[0][1] === '**2**');
  본다('목록·인용·코드·문단을 가른다',
    덩.some((d) => d.갈래 === '목록') && 덩.some((d) => d.갈래 === '인용')
    && 덩.some((d) => d.갈래 === '코드') && 덩.some((d) => d.갈래 === '문단'));
  const 코 = 덩.find((d) => d.갈래 === '코드');
  본다('코드 울타리 속을 줄 목록으로 갖는다', Array.isArray(코.줄) && 코.줄[0] === '코드줄');

  /* 🔴 [2026-10-17] 사진 — 보도자료에 넣으려고 더한 갈래 */
  const 사덩 = 덩이읽기('![첫 화면입니다](사진/1-첫화면.jpg)');
  본다('사진을 읽는다', 사덩[0].갈래 === '사진' && 사덩[0].길 === '사진/1-첫화면.jpg');
  본다('사진 캡션을 읽는다', 사덩[0].캡션 === '첫 화면입니다');
  본다('캡션이 비어도 사진이다', 덩이읽기('![](a.png)')[0].갈래 === '사진');
  본다('⛔ 사진이 아닌 대괄호는 사진이 아니다', 덩이읽기('[그냥 링크](a.png)')[0].갈래 === '문단');

  /* ⛔ 그림 크기를 «실제로» 재는가 — 어림하면 사진이 눌린다 */
  const png = Buffer.alloc(24);
  png.writeUInt32BE(0x89504e47, 0); png.writeUInt32BE(1200, 16); png.writeUInt32BE(800, 20);
  const 잰png = 그림크기재기(png, 'png');
  본다('PNG 크기를 잰다', 잰png && 잰png.폭 === 1200 && 잰png.높이 === 800);

  const jpg = Buffer.from([0xff, 0xd8, 0xff, 0xc0, 0x00, 0x11, 0x08, 0x02, 0x58, 0x03, 0x20,
    0x03, 0x01, 0x22, 0x00, 0x02, 0x11, 0x01, 0x03, 0x11, 0x01]);
  const 잰jpg = 그림크기재기(jpg, 'jpg');
  본다('JPEG 크기를 잰다 — 높이가 폭보다 먼저 온다', 잰jpg && 잰jpg.높이 === 600 && 잰jpg.폭 === 800);
  본다('⛔ 못 재면 지어내지 않고 null 을 낸다',
    그림크기재기(Buffer.from([1, 2, 3]), 'png') === null && 그림크기재기(Buffer.alloc(0), 'jpg') === null);

  /* 🔴 [2026-10-04] 굵게가 줄을 넘어 별표가 종이에 찍히던 자리 */
  본다('🔴 굵게가 줄을 넘으면 잡는다',
    줄넘은굵게('앞 **여기서 열고\n다음 줄에서 닫는다** 뒤').length === 2);
  본다('⛔ 한 줄 안에서 닫으면 안 잡는다', 줄넘은굵게('이것은 **굵게**입니다').length === 0);
  본다('⛔ 코드 울타리 안의 별표는 굵게가 아니다',
    줄넘은굵게('```\n a ** b\n```').length === 0);
  본다('⛔ 코드칸 안의 별표도 안 센다', 줄넘은굵게('보기: `a ** b` 입니다').length === 0);
  본다('⛔ 표 줄은 안 센다 — 칸마다 따로 토막낸다',
    줄넘은굵게('| **가 | 나** |').length === 0);
  본다('🔴 잡으면 «몇 줄»인지 알려 준다', 줄넘은굵게('가\n나 **열림').some((x) => x.줄번호 === 2));
  본다('⛔ 빈 것·null 에 안 터진다', 줄넘은굵게('').length === 0 && 줄넘은굵게(null).length === 0);
  본다('⛔ 별표 셋(굵게+기울임)도 짝이 맞으면 안 잡는다',
    줄넘은굵게('**굵게** 그리고 **또** 있다').length === 0);

  /* 🔴 칸폭 — 합이 «정확히» 본문폭이어야 한다. 아니면 워드가 표를 제멋대로 늘인다 */
  for (const [머리, 몸] of [
    [['가', '나'], [['짧다', '아주 아주 아주 긴 글이 들어간다']]],
    [['a', 'b', 'c', 'd', 'e'], [['1', '2', '3', '4', '5']]],
    [['하나'], [['둘']]],
  ]) {
    const w = 칸폭나누기(머리, 몸);
    본다(`칸폭 합이 본문폭과 같다 (${머리.length}칸)`, w.reduce((a, b) => a + b, 0) === 본문폭);
    본다(`칸폭이 다 양수다 (${머리.length}칸)`, w.every((x) => x > 0));
  }
  const w2 = 칸폭나누기(['짧다', '아주 아주 아주 긴 머리글'], [['a', 'b']]);
  본다('긴 칸이 더 넓다', w2[1] > w2[0]);
  본다('⛔ 칸이 없으면 빈 배열이다', 칸폭나누기([], []).length === 0);

  /* 실제로 워드 통을 하나 지어 본다 — 열리는 파일인지까지 */
  const 통로 = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'tmp', '_자가시험.docx');
  try {
    const D = require('docx');
    const 문서 = 문서만들기('# 제목\n\n| 가 | 나 |\n|---|---|\n| **1** | `코드` |\n\n문단입니다.', { 제목: '제목' });
    const 통 = await D.Packer.toBuffer(문서);
    fs.mkdirSync(path.dirname(통로), { recursive: true });
    fs.writeFileSync(통로, 통);
    const 머리 = fs.readFileSync(통로).subarray(0, 2).toString('latin1');
    본다('진짜 docx(zip) 를 짓는다', 머리 === 'PK' && fs.statSync(통로).size > 3000);
    fs.unlinkSync(통로);
  } catch (e) {
    본다('진짜 docx 를 짓는다 — ' + String(e.message).slice(0, 60), false);
  }

  /* 🔴 문단 기본값이 «하나»로 들어갔나 — 둘이면 워드가 뒤의 빈 것을 보고 버린다 (2026-10-17) */
  try {
    const D2 = require('docx');
    const 문서2 = 문서만들기('문단입니다.', { 제목: '제목' });
    const { 통: 통2, 박았나, 까닭: 까닭2 } = await 문단기본박기(await D2.Packer.toBuffer(문서2));
    본다('문단 기본값을 박는다' + (박았나 ? '' : ' — ' + 까닭2), 박았나);
    const JSZip2 = require('jszip');
    const xml2 = await (await JSZip2.loadAsync(통2)).file('word/styles.xml').async('string');
    const 몇 = xml2.split('<w:pPrDefault').length - 1;
    본다(`🔴 pPrDefault 가 하나뿐이다 (${몇}개)`, 몇 === 1);
    본다('왼쪽 정렬을 박았다', xml2.includes('<w:jc w:val="left"/>'));
    본다('자동 간격을 껐다', xml2.includes('autoSpaceDE'));
    /* ⚠ 차례가 어긋나면 워드가 「고쳐야 연다」고 말한다 — autoSpace 가 jc «앞»이다 */
    본다('⚠ 스키마 차례를 지킨다 (autoSpace → jc)',
      xml2.indexOf('autoSpaceDN') < xml2.indexOf('<w:jc w:val="left"/>'));
  } catch (e) {
    본다('문단 기본값 검사 — ' + String(e.message).slice(0, 60), false);
  }

  console.log(탈 ? `\n🔴 ${탈}개 떨어졌다` : '\n✅ 자가시험 통과');
  process.exit(탈 ? 1 : 0);
}

if (내가진입점) {
  const 인자 = process.argv.slice(2).filter((x) => !x.startsWith('--'));
  const md길 = 인자[0];
  if (!md길) {
    console.log('사용법: node scripts/md-to-docx.mjs <보고.md> [--out 경로.docx]');
    process.exit(1);
  }
  const out지정 = process.argv.find((x) => x.startsWith('--out='));
  const i = process.argv.indexOf('--out');
  const out길 = out지정 ? out지정.slice(6)
    : (i >= 0 && process.argv[i + 1] ? process.argv[i + 1] : md길.replace(/\.md$/i, '.docx'));
  await 워드로만들기(md길, out길);
  const kb = Math.round(fs.statSync(out길).size / 1024);
  console.log(`✅ 워드로 냈다 — ${path.basename(out길)} (${kb}KB)`);
}
