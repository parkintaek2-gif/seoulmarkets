/**
 * 시도별 학교 개황 2024 (KOSIS 공표값) 를 지면들이 같이 읽는 한 곳 (2026-11-30 · 1번)
 * 자료 src/data/100yearmap/school-kosis-2024.json — 만든 스크립트 scripts/build-100y-school-kosis-2024.mjs
 * ⛔ 합계를 여기서 더해 만들지 않는다. 전국은 KOSIS 총계 행 값 그대로다.
 */
import 원본 from '../data/100yearmap/school-kosis-2024.json';

export type 칸 = {
  이름: string;
  학교: number | null;
  학급?: number | null;
  학생?: number | null;
  재적학생?: number | null;
  교원?: number | null;
  설립별학교: Record<string, number | null>;
  [k: string]: unknown;
};
export type 단계키 = '초등학교' | '중학교' | '고등학교' | '특수학교' | '전문대학' | '대학';

const 표들 = (원본 as any).표들 as Record<단계키, { 전국: 칸; 시도: 칸[] }>;
export const 단계 = (k: 단계키) => 표들[k];
export const 기준연도 = (원본 as any).기준연도 as number;
export const KOSIS출처 = '교육부·한국교육개발원 교육통계(국가데이터처 KOSIS, 2024년 기준)';
export const KOSIS표 = (k: 단계키) => `KOSIS 334/${표들[k].표}`;

export const 수 = (n: number | null | undefined) => (n == null ? '-' : Number(n).toLocaleString('ko-KR'));
export const 나눔 = (a: number | null | undefined, b: number | null | undefined, 자리 = 1) =>
  a == null || b == null || b === 0 ? null : Number((a / b).toFixed(자리));
export const 소수 = (n: number | null) => (n == null ? '-' : n.toLocaleString('ko-KR', { minimumFractionDigits: 1, maximumFractionDigits: 1 }));
export const 가나다 = (a: string, b: string) => a.localeCompare(b, 'ko');
/** 시도 줄임말 — 지면 문장에 쓴다 */
export const 짧게 = (s: string) =>
  s.replace('특별자치시', '').replace('특별자치도', '').replace('특별시', '').replace('광역시', '').replace('경기도', '경기').replace('충청북도', '충북').replace('충청남도', '충남').replace('전라남도', '전남').replace('경상북도', '경북').replace('경상남도', '경남').replace('전북', '전북');
