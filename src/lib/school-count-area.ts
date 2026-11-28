/**
 * 학교 수를 시도·시군구로 세는 지면들이 같이 쓰는 셈 (2026-11-29 · 1번)
 *
 * 출처  NEIS 교육정보 개방 포털 학교기본정보 — 초등학교 elementary.json, 중학교 middle.json, 고등학교 pages-school.json
 *       학교알리미 2024 공시 「학년별·학급별 학생수」 — school-class-size.json (고등학교 학생 수, 학교 코드로 이음)
 * 시도·시군구는 «주소»에서 가른다(school-area.ts 의 지역가르기 한 곳).
 * ⚠ 초등학교 한 곳(해창초)은 주소에 시·도가 빠져 «평택시 고덕국제5로 …» 로 적혀 있다. 평택시는 경기도에만 있으므로
 *   경기도 평택시로 센다. 지면 아래에 이 사실을 적는다.
 * ⛔ 못 가른 학교는 «기타» 로 뭉치지 않고 빼고, 몇 곳을 뺐는지 센다.
 */
import schools from '../data/100yearmap/pages-school.json';
import 초등자료 from '../data/100yearmap/elementary.json';
import 중등자료 from '../data/100yearmap/middle.json';
import 학급자료 from '../data/100yearmap/school-class-size.json';
import { 단위 as 전체지역 } from '../data/100yearmap/areas.json';
import { 지역가르기, 지역슬러그 } from './school-area';
import { 초등지역목록, 초등지역주소 } from './elementary-area';
import { 중등지역목록, 중등지역주소 } from './middle-area';

export type 학교줄 = {
  code: string;
  이름: string;
  시도: string;
  구: string;
  열쇠: string;
  유형: string;
  학생: number | null;
};

const 가르다 = (주소: string) => {
  const g = 지역가르기(주소);
  if (!g) return null;
  if (g.시도 === '평택시' && g.이름 === '평택시') {
    return { 시도: '경기도', 구: '평택시', 열쇠: '경기도 평택시' };
  }
  return { 시도: g.시도, 구: g.이름, 열쇠: g.열쇠 };
};

const 학생표 = new Map(((학급자료 as any).자료 as any[]).map((r) => [String(r.code), r.학생 as number]));

const 줄만들기 = (x: any, 학생있음 = false): 학교줄 | null => {
  const g = 가르다(String(x.주소 ?? ''));
  if (!g) return null;
  const v = 학생있음 ? 학생표.get(String(x.code)) : undefined;
  return {
    code: String(x.code),
    이름: String(x.title),
    시도: g.시도,
    구: g.구,
    열쇠: g.열쇠,
    유형: String(x.고교유형 ?? ''),
    학생: v == null ? null : v,
  };
};

const 고등원본 = (schools as any[]).filter((x) => x.종류 === '고등학교');
export const 고등줄: 학교줄[] = 고등원본.map((x) => 줄만들기(x, true)).filter(Boolean) as 학교줄[];
export const 고등못가름 = 고등원본.length - 고등줄.length;

const 초등원본 = ((초등자료 as any).자료 as any[]);
export const 초등줄: 학교줄[] = 초등원본.map((x) => 줄만들기(x)).filter(Boolean) as 학교줄[];
export const 초등못가름 = 초등원본.length - 초등줄.length;

const 중등원본 = ((중등자료 as any).자료 as any[]);
export const 중등줄: 학교줄[] = 중등원본.map((x) => 줄만들기(x)).filter(Boolean) as 학교줄[];
export const 중등못가름 = 중등원본.length - 중등줄.length;

export const 수 = (n: number) => Number(n).toLocaleString('ko-KR');
export const 퍼글 = (a: number, b: number) => `${(b ? (a / b) * 100 : 0).toFixed(1)}%`;
export const 중앙 = (a: number[]) => {
  if (!a.length) return null;
  const b = [...a].sort((x, y) => x - y);
  const m = b.length >> 1;
  return b.length % 2 ? b[m] : (b[m - 1] + b[m]) / 2;
};

export type 구셈 = {
  열쇠: string;
  시도: string;
  구: string;
  줄들: 학교줄[];
  곳: number;
};

export function 구로묶기(줄들: 학교줄[]): 구셈[] {
  const 맵 = new Map<string, 구셈>();
  for (const r of 줄들) {
    const a = 맵.get(r.열쇠) ?? { 열쇠: r.열쇠, 시도: r.시도, 구: r.구, 줄들: [], 곳: 0 };
    a.줄들.push(r);
    a.곳 += 1;
    맵.set(r.열쇠, a);
  }
  return [...맵.values()];
}

export type 시도셈 = { 시도: string; 줄들: 학교줄[]; 곳: number; 구수: number };
export function 시도로묶기(줄들: 학교줄[]): 시도셈[] {
  const 맵 = new Map<string, 시도셈>();
  const 구들 = new Map<string, Set<string>>();
  for (const r of 줄들) {
    const a = 맵.get(r.시도) ?? { 시도: r.시도, 줄들: [], 곳: 0, 구수: 0 };
    a.줄들.push(r);
    a.곳 += 1;
    맵.set(r.시도, a);
    const s = 구들.get(r.시도) ?? new Set<string>();
    s.add(r.열쇠);
    구들.set(r.시도, s);
  }
  for (const [k, a] of 맵) a.구수 = 구들.get(k)!.size;
  return [...맵.values()];
}

/** 각 지면의 시군구 이름 옆에 거는 링크 — 그 지역 지면이 실제로 있는 열쇠만 */
const 고등슬러그 = new Map((전체지역 as any[]).map((a) => [a.열쇠, a.slug as string]));
export const 고등링크 = (열쇠: string) => (고등슬러그.get(열쇠) ? `/report/area/${고등슬러그.get(열쇠)}` : null);

const 초등슬러그 = new Map(초등지역목록(초등자료 as any).map((a) => [a.열쇠, a.slug]));
export const 초등링크 = (열쇠: string) => (초등슬러그.get(열쇠) ? 초등지역주소(초등슬러그.get(열쇠)!) : null);

const 중등슬러그 = new Map(중등지역목록(중등자료 as any).map((a) => [a.열쇠, a.slug]));
export const 중등링크 = (열쇠: string) => (중등슬러그.get(열쇠) ? 중등지역주소(중등슬러그.get(열쇠)!) : null);

export const 가나다 = (a: string, b: string) => a.localeCompare(b, 'ko');
export const 시도순 = (a: { 시도: string; 구: string }, b: { 시도: string; 구: string }) =>
  가나다(a.시도, b.시도) || 가나다(a.구, b.구);

export const 출처NEIS = 'NEIS 교육정보 개방 포털 학교기본정보';
export const 공시출처 = (학급자료 as any).출처 as { 이름: string; 공시항목: string; 공시연도: string; 이용허락범위: string };
export const 공시받은때 = (학급자료 as any).통계.받은때 as string;
export { 지역슬러그 };
