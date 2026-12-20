// 판단 엔진: 지표(1단계) → 네 기준(2단계) → 결정 규칙 → 목록 순서.
// 설계안 '판단 기준과 판단 모델' 섹션을 그대로 코드로 옮긴 것이다. 점수나 가중치는 쓰지 않는다.
import type { IndicatorDef, Rules } from "../config";
import { AREA_LABEL, RESOURCES } from "../config";
import type {
  Area,
  AreaResult,
  CrisisResult,
  CriterionResult,
  Dataset,
  HumanMarks,
  IndicatorResult,
  Level,
  Student,
  StudentJudgement,
} from "../types";
import { AREA_IDS } from "../types";
import { inRange, longestRun, recentWeeks, type Week } from "./dates";
import { evaluateCondition, type EvalContext } from "./conditions";

export interface JudgeInput {
  data: Dataset;
  rules: Rules;
  asOf: string;
  marks?: Record<string, HumanMarks>;
}

function indicatorAt(ind: IndicatorDef, ctx: EvalContext) {
  const outcomes = ind.anyOf.map((c) => evaluateCondition(c, ctx));
  const met = outcomes.find((o) => o.met);
  return {
    on: !!met,
    basis: met ? met.text : outcomes.map((o) => o.text).join(" / "),
    dates: outcomes.flatMap((o) => (o.met ? o.dates : [])),
    hasData: outcomes.some((o) => o.hasData),
  };
}

/** 한 지표를 최근 몇 주에 걸쳐 계산한다. */
function evaluateIndicator(
  ind: IndicatorDef,
  student: Student,
  input: JudgeInput,
  weeks: Week[],
): IndicatorResult & { hasData: boolean } {
  const base = { data: input.data, student, termStart: input.rules.termStart };
  const now = indicatorAt(ind, { ...base, end: input.asOf });
  const onWeeks: string[] = [];
  const onWeekIdx: number[] = [];
  for (const w of weeks) {
    const at = indicatorAt(ind, { ...base, end: w.end });
    if (!at.on) continue;
    // 그 주에 근거 기록이 있어야 '켜진 주'. 성격상 지속되는 지표(진단·검사·학적)는 예외.
    const evidenceThisWeek = ind.persistentByNature || at.dates.some((d) => inRange(d, w.start, w.end));
    if (evidenceThisWeek) {
      onWeeks.push(w.start);
      onWeekIdx.push(w.index);
    }
  }
  // D(d)는 '최근 signalWindow주 안에 하나라도 켜지면'이므로, 지금 꺼져 있어도 최근 몇 주 안에 켜졌으면 켠다.
  const recentlyOn = weeks
    .slice(0, input.rules.weeks.signalWindow)
    .some((w) => indicatorAt(ind, { ...base, end: w.end }).on);
  return {
    id: ind.id,
    area: ind.area,
    label: ind.label,
    on: now.on || recentlyOn,
    basis: now.basis,
    onWeeks,
    hasData: now.hasData,
  };
}

function evaluateCrisis(student: Student, input: JudgeInput): CrisisResult[] {
  const ctx: EvalContext = { data: input.data, student, end: input.asOf, termStart: input.rules.termStart };
  const out: CrisisResult[] = [];
  for (const sig of input.rules.crisis.signals) {
    const hit = sig.anyOf.map((c) => evaluateCondition(c, ctx)).find((o) => o.met);
    if (hit) out.push({ id: sig.id, label: sig.label, basis: hit.text });
  }
  return out;
}

export function judgeStudent(student: Student, input: JudgeInput): StudentJudgement {
  const { rules } = input;
  const marks = input.marks?.[student.id] ?? {};
  const weeks = recentWeeks(input.asOf, rules.weeks.persistenceWindow);
  const weekIndexByStart = new Map(weeks.map((w) => [w.start, w.index]));

  // ---- 1단계: 지표 ----
  const indicators = rules.indicators.map((ind) => evaluateIndicator(ind, student, input, weeks));
  const areas: AreaResult[] = AREA_IDS.map((area) => {
    const list = indicators.filter((i) => i.area === area);
    const on = list.some((i) => i.on);
    const anyData = list.some((i) => i.hasData);
    const onWeeks = [...new Set(list.flatMap((i) => i.onWeeks))].sort().reverse();
    return {
      area,
      status: on ? "on" : anyData ? "off" : "unknown",
      indicators: list.map(({ hasData: _h, ...rest }) => rest),
      onWeeks,
    };
  });

  // ---- 고위기 R: 아래 계산을 하지 않고 바로 즉시 확인 ----
  const crisis = evaluateCrisis(student, input);

  // ---- 2단계: 네 기준 ----
  const onAreas = areas.filter((a) => a.status === "on");
  const pMin = rules.criteria.persistence.minWeeks;
  const persistentAreas = areas.filter((a) => a.onWeeks.length >= pMin);
  const P: CriterionResult = {
    key: "persistence",
    label: rules.criteria.persistence.label,
    value: persistentAreas.length > 0,
    reasons: persistentAreas.map(
      (a) => `${AREA_LABEL[a.area]}: 최근 ${rules.weeks.persistenceWindow}주 중 ${a.onWeeks.length}주 켜짐 (기준 ${pMin}주)`,
    ),
  };

  const C: CriterionResult = {
    key: "complexity",
    label: rules.criteria.complexity.label,
    value: onAreas.length >= rules.criteria.complexity.minAreas,
    reasons: [`켜진 영역 ${onAreas.length}개: ${onAreas.map((a) => AREA_LABEL[a.area]).join(", ") || "없음"} (기준 ${rules.criteria.complexity.minAreas}개)`],
  };

  const nReasons: string[] = [];
  if (marks.noImprovement) nReasons.push("담임 표시: 개별 지도했으나 개선 없음");
  if (marks.classImpact) nReasons.push("담임 표시: 학급 전체에 영향");
  for (const id of rules.criteria.necessity.indicatorTriggers) {
    const ind = indicators.find((i) => i.id === id && i.on);
    if (ind) nReasons.push(`${ind.id} ${ind.label} 켜짐`);
  }
  const activeSupports = input.data.supports.filter(
    (s) => s.id === student.id && s.start <= input.asOf && (!s.end || s.end >= input.asOf),
  );
  for (const a of persistentAreas) {
    const supportInArea = activeSupports.find((s) => supportArea(s.resourceId, rules) === a.area);
    if (supportInArea) nReasons.push(`${AREA_LABEL[a.area]} 지원(${supportInArea.resourceId})을 받는데도 신호 지속`);
  }
  const N: CriterionResult = {
    key: "necessity",
    label: rules.criteria.necessity.label,
    value: nReasons.length > 0,
    reasons: nReasons,
  };

  const O: CriterionResult = {
    key: "other",
    label: rules.criteria.other.label,
    value: (marks.other?.length ?? 0) > 0,
    reasons: marks.other ?? [],
  };

  // ---- 결정 규칙 ----
  let level: Level;
  let levelReason: string;
  const candidate = (P.value && C.value) || (C.value && N.value) || O.value;
  if (crisis.length > 0) {
    level = "crisis";
    levelReason = `고위기 신호(${crisis.map((c) => c.label).join(", ")}): 점수 계산 없이 즉시 확인`;
  } else if (candidate && marks.schoolResourceLacking) {
    level = "referral";
    levelReason = "논의 후보이면서 '학교 내 자원 없음·부족' 표시 → 교육(지원)청 의뢰 검토";
  } else if (candidate) {
    level = "candidate";
    const why = [P.value && C.value && "지속성+복합성", C.value && N.value && "복합성+지원 필요성", O.value && "기타 사유"]
      .filter(Boolean)
      .join(", ");
    levelReason = `통합지원 논의 후보 (${why})`;
  } else if (onAreas.length > 0) {
    level = "single";
    levelReason = `${onAreas.map((a) => AREA_LABEL[a.area]).join(", ")} 신호만 있음 → 기존 단일 사업으로 지원`;
  } else {
    level = "none";
    levelReason = "켜진 지표 없음";
  }

  const streakWeeks = Math.max(
    0,
    ...areas.map((a) => longestRun(a.onWeeks.map((s) => weekIndexByStart.get(s) ?? -99))),
  );

  return {
    studentId: student.id,
    areas,
    crisis,
    criteria: { persistence: P, complexity: C, necessity: N, other: O },
    level,
    levelReason,
    areaCount: onAreas.length,
    streakWeeks,
  };
}

/** 지원 자원 id가 어느 영역의 사업인지 (자원표에서 찾음) */
function supportArea(resourceId: string, _rules: Rules): Area | undefined {
  for (const row of RESOURCES.rows) {
    const all = [...row.school, ...row.office, ...row.community];
    if (all.some((r) => r.id === resourceId)) return row.area as Area;
  }
  return undefined;
}

const LEVEL_ORDER: Record<Level, number> = { crisis: 0, referral: 1, candidate: 2, single: 3, none: 4 };

/** 목록 순서: 즉시 확인 → (의뢰 검토) → 논의 후보(겹친 영역 많은 순, 같으면 이어진 주 긴 순) → 단일 사업 */
export function sortJudgements(list: StudentJudgement[]): StudentJudgement[] {
  return [...list].sort(
    (a, b) =>
      LEVEL_ORDER[a.level] - LEVEL_ORDER[b.level] ||
      b.areaCount - a.areaCount ||
      b.streakWeeks - a.streakWeeks ||
      a.studentId.localeCompare(b.studentId),
  );
}

export function judgeAll(input: JudgeInput, students = input.data.students): StudentJudgement[] {
  return sortJudgements(students.map((s) => judgeStudent(s, input)));
}
