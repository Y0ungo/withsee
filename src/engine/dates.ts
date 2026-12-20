// 날짜 계산. 시간대 문제를 피하려고 'YYYY-MM-DD' 문자열을 UTC 자정으로 다룬다.

const DAY = 24 * 60 * 60 * 1000;

export function toTime(date: string): number {
  return Date.parse(`${date}T00:00:00Z`);
}

export function toDate(time: number): string {
  return new Date(time).toISOString().slice(0, 10);
}

export function addDays(date: string, days: number): string {
  return toDate(toTime(date) + days * DAY);
}

/** 기준일(asOf)에서 끝나는 7일 단위 주. index 0 = 가장 최근 주. */
export interface Week {
  index: number;
  start: string;
  end: string;
}

export function recentWeeks(asOf: string, count: number): Week[] {
  const weeks: Week[] = [];
  for (let i = 0; i < count; i++) {
    const end = addDays(asOf, -7 * i);
    weeks.push({ index: i, start: addDays(end, -6), end });
  }
  return weeks;
}

/** end를 끝으로 하는 n주 기간의 시작일 */
export function windowStart(end: string, weeks: number): string {
  return addDays(end, -7 * weeks + 1);
}

export function inRange(date: string, start: string, end: string): boolean {
  return date >= start && date <= end;
}

/** 가장 긴 연속 구간 길이 (주 index 목록에서) */
export function longestRun(indices: number[]): number {
  const set = new Set(indices);
  let best = 0;
  for (const i of set) {
    if (set.has(i - 1)) continue;
    let len = 1;
    while (set.has(i + len)) len++;
    best = Math.max(best, len);
  }
  return best;
}
