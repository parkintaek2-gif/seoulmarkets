#!/usr/bin/env node
// jb-s3-xlsx.mjs — schedule 3 (2026-12-01): the 33 culture-column rows in one Excel sheet,
// from the state read before the work, the work log and the verification file read after it.
import fs from 'node:fs';
import { 통만든다, 적는다 } from './lib/xlsx-쓴다.mjs';
import { 잰다 } from './lib/xlsx-읽어본다.mjs';

const 전들 = JSON.parse(fs.readFileSync('docs/자국/중부매일-일정3-상태-20261201-작업전.json', 'utf8'));
const 일지 = JSON.parse(fs.readFileSync('docs/자국/중부매일-일정3-일지-20261201.json', 'utf8'));
const 검수 = JSON.parse(fs.readFileSync('docs/자국/중부매일-검수-문화.json', 'utf8'));
const 검수줄 = Array.isArray(검수) ? 검수 : (검수.결과 || Object.values(검수).find(Array.isArray));
const 분류 = (s) => (s ? [s.섹션1글, s.섹션2글, s.연재글 === '연재' ? '' : s.연재글].filter(Boolean).join(' > ') : '');

const 통 = 통만든다();
const s = 통.새장('일정3 문화 33건');
s.너비([11, 56, 30, 34, 44, 30, 28, 8, 18, 18, 58]);
s.틀고정('C2');
s.줄(['기사번호', '제목', '작업 전 분류', '지금 분류', '결과', '기자명', '기자메일', '승인', '작업 전 노출시간', '지금 노출시간', '공개 주소'].map((v) => ({ v, 꼴: '머리' })));
const 셈 = {};
for (const 줄 of 전들) {
  const 전 = 줄.상태; const 뒤 = 검수줄.find((x) => String(x.번호) === String(줄.번호));
  if (!뒤) { console.error('BAD no verification row for ' + 줄.번호); process.exit(1); }
  const 오늘바꿈 = 일지.find((x) => String(x.번호) === String(줄.번호) && x.된것);
  const 시각달라짐 = 전.노출날 + ' ' + 전.노출시각 !== 뒤.노출날 + ' ' + 뒤.노출시각;
  const 결과 = 오늘바꿈 ? (시각달라짐 ? '12-01 변경 완료 · 노출시각이 1분 달라짐' : '12-01 변경 완료') : '이전 일정(①·②)에서 이미 변경됨';
  셈[결과] = (셈[결과] || 0) + 1;
  s.줄([
    { v: Number(줄.번호), 꼴: '수' }, { v: 뒤.제목실물 || 줄.제목, 꼴: '글왼쪽' },
    { v: 분류(전), 꼴: '글왼쪽' }, { v: 분류(뒤), 꼴: '글왼쪽' }, { v: 결과, 꼴: 시각달라짐 ? '빨강글' : '글왼쪽' },
    { v: 뒤.기자명, 꼴: '글' }, { v: 뒤.기자메일, 꼴: '글왼쪽' }, { v: 뒤.승인 ? '승인' : '미승인', 꼴: '글' },
    { v: 전.노출날 + ' ' + 전.노출시각, 꼴: '글' }, { v: 뒤.노출날 + ' ' + 뒤.노출시각, 꼴: 시각달라짐 ? '빨강글' : '글' },
    { v: 'https://www.jbnews.com/news/articleView.html?idxno=' + 줄.번호, 꼴: '글왼쪽' },
  ]);
}
s.빈줄();
s.줄([{ v: '출처: 중부매일 CMS 기사 수정 화면. 작업 전(2026-12-01 05:45~05:48)과 작업 뒤(06:13~06:16) 두 번 읽었습니다.', 꼴: '주석' }]);
s.줄([{ v: '대상 33건: 문화 목록 32건 + 1499701. 「작업 전 분류」는 12-01 작업 직전의 분류입니다.', 꼴: '주석' }]);
s.줄([{ v: '기자명·제목·본문·사진은 바꾸지 않았습니다. 시민기자 24건은 저장도 수정도 하지 않았습니다.', 꼴: '주석' }]);
s.줄([{ v: '빨간 글씨는 저장 뒤 노출시각이 1분 앞당겨진 기사입니다. 사장님이 2026-11-28에 괜찮다고 하셔서 되돌리지 않았습니다.', 꼴: '빨강주석' }]);

const 낼곳 = 'docs/보고/중부매일-일정3-목록-20261201.xlsx';
적는다(통, 낼곳);
const { 탈 } = 잰다(낼곳);
if (탈.length) { for (const t of 탈) console.error('BAD ' + t); process.exit(1); }
console.log('wrote ' + 낼곳 + ' · ' + 전들.length + ' rows · ' + JSON.stringify(셈));
