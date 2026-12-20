// 학생 추세 표시와 학교 집계. 판단식은 바꾸지 않고, 이미 계산된 결과를 다르게 보여 주기만 한다.
//  - 학생 추세: 최근 4주와 그 전 4주에서 신호가 켜진 주 수를 비교한다.
//  - 학교 집계: 학년·영역별로 신호가 켜진 학생 수와 월별 추이. 이름 없이 숫자만, 기본값 미만 칸은 가린다.
//    근거: 학교용 15쪽 ➍ '학교 현안(특정 학년에서 반복 등)'. 가리는 기준(기본 3명)은 가이드북에 수치가 없어 설정 가능한 기본값이다.
import type { Rules } from "../config";
import type { Area, Dataset, HumanMarks, Student, StudentJudgement } from "../types";
import { AREA_IDS } from "../types";
import { addDays, recentWeeks } from "./dates";
import { judgeAll } from "./judge";

export type Trend = "up" | "same" | "down";

export const TREND_TEXT: Record<Trend, string> = { up: "늘어남", same: "같음", down: "줄어듦" };
export const TREND_ICON: Record<Trend, string> = { up: "↗", same: "→", down: "↘" };

/** 최근 4주와 그 전 4주의 '신호가 켜진 주 수' 비교. 둘 다 0이면 표시할 것이 없어 null. */
export function trendOf(j: StudentJudgement, asOf: string): Trend | null {
  const weeks = recentWeeks(asOf, 8);
  const starts = new Set(j.areas.flatMap((a) => a.onWeeks));
  const on = (from: number, to: number) => weeks.slice(from, to).filter((w) => starts.has(w.start)).length;
  const recent = on(0, 4);
  const before = on(4, 8);
  if (recent === 0 && before === 0) return null;
  return recent > before ? "up" : recent < before ? "down" : "same";
}

/** 기본값(3명) 미만이면 숫자를 가린다 (null). */
export function maskSmall(n: number, min: number): number | null {
  return n < min ? null : n;
}

export interface AreaCounts {
  total: number;
  any: number;
  byArea: Record<Area, number>;
}

function countOn(list: StudentJudgement[]): AreaCounts {
  const byArea = Object.fromEntries(AREA_IDS.map((a) => [a, 0])) as Record<Area, number>;
  let any = 0;
  for (const j of list) {
    let hit = false;
    for (const a of j.areas) if (a.status === "on") (byArea[a.area]++, (hit = true));
    if (hit) any++;
  }
  return { total: list.length, any, byArea };
}

/** 학년별 집계 (기준일 기준) */
export function countByGrade(students: Student[], judgements: StudentJudgement[]): { grade: number; counts: AreaCounts }[] {
  const gradeOf = new Map(students.map((s) => [s.id, s.grade]));
  const grades = [...new Set(students.map((s) => s.grade))].sort();
  return grades.map((g) => ({ grade: g, counts: countOn(judgements.filter((j) => gradeOf.get(j.studentId) === g)) }));
}

/** 월말 시점(마지막은 기준일)마다 같은 규칙으로 다시 판단해 영역별 인원을 센다. 최근 몇 달만. */
export function monthlyCounts(
  data: Dataset,
  rules: Rules,
  asOf: string,
  marks: Record<string, HumanMarks>,
  months = 4,
): { label: string; date: string; counts: AreaCounts }[] {
  const dates: string[] = [asOf];
  let cursor = asOf.slice(0, 7);
  for (let i = 1; i < months; i++) {
    const first = `${cursor}-01`;
    const lastOfPrev = addDays(first, -1);
    if (lastOfPrev < rules.termStart) break;
    dates.unshift(lastOfPrev);
    cursor = lastOfPrev.slice(0, 7);
  }
  return dates.map((date) => ({
    label: `${Number(date.slice(5, 7))}월${date === asOf ? " (기준일)" : ""}`,
    date,
    counts: countOn(judgeAll({ data, rules, asOf: date, marks })),
  }));
}
