// 지표의 '켜지는 조건' 하나를 계산한다.
// 조건의 종류와 기준값은 config/rules.json에 있고, 여기는 계산 방법만 담는다.
import type { Condition, Window } from "../config";
import { TAG_BY_ID } from "../config";
import type { Dataset, Student } from "../types";
import { inRange, windowStart } from "./dates";

export interface ConditionOutcome {
  met: boolean;
  /** 조건에 쓰인 기록의 날짜 (주별 지속성 계산용). 날짜 없는 자료(검사·학적)는 빈 배열 */
  dates: string[];
  /** 사람이 읽는 근거 한 줄 */
  text: string;
  /** 이 조건을 판단할 자료가 있었는지 */
  hasData: boolean;
}

export interface EvalContext {
  data: Dataset;
  student: Student;
  /** 이 날짜까지의 기록으로 판단 */
  end: string;
  termStart: string;
}

function rangeStart(ctx: EvalContext, w: Window): string {
  return w === "term" ? ctx.termStart : windowStart(ctx.end, w);
}

function periodText(w: Window): string {
  return w === "term" ? "이번 학기" : `최근 ${w}주`;
}

export function evaluateCondition(cond: Condition, ctx: EvalContext): ConditionOutcome {
  const { data, student, end } = ctx;
  const sid = student.id;

  switch (cond.type) {
    case "assessment": {
      const row = data.assessments.find((a) => a.id === sid);
      if (!row) return { met: false, dates: [], text: "검사 기록 없음", hasData: false };
      const value = row[cond.field];
      const name = cond.field === "basicLiteracy" ? "기초학력 진단" : "1학년 정서·행동특성검사";
      return { met: cond.values.includes(value), dates: [], text: `${name} ${value}`, hasData: value !== "미응시" };
    }

    case "attendance": {
      const start = rangeStart(ctx, cond.windowWeeks);
      const rows = data.attendance.filter(
        (a) =>
          a.id === sid &&
          cond.reasons.includes(a.reason) &&
          cond.kinds.includes(a.kind) &&
          inRange(a.date, start, end),
      );
      const byKind = cond.kinds
        .map((k) => [k, rows.filter((r) => r.kind === k).length] as const)
        .filter(([, n]) => n > 0)
        .map(([k, n]) => `${k} ${n}`)
        .join("·");
      return {
        met: rows.length >= cond.min,
        dates: rows.map((r) => r.date),
        text: `${periodText(cond.windowWeeks)} ${cond.reasons.join("/")} ${byKind || "0"}회 (기준 ${cond.min}회)`,
        hasData: data.attendance.length > 0,
      };
    }

    case "assignmentMissing": {
      const start = rangeStart(ctx, cond.windowWeeks);
      const rows = data.assignments.filter((a) => a.id === sid && inRange(a.date, start, end));
      return {
        met: rows.length >= cond.min,
        dates: rows.map((r) => r.date),
        text: `${periodText(cond.windowWeeks)} 과제 미제출 ${rows.length}회 (기준 ${cond.min}회)`,
        hasData: data.assignments.length > 0,
      };
    }

    case "observation": {
      const start = rangeStart(ctx, cond.windowWeeks);
      const rows = data.observations.filter(
        (o) => o.id === sid && cond.tags.includes(o.tag) && inRange(o.date, start, end),
      );
      const labels = [...new Set(rows.map((r) => TAG_BY_ID[r.tag]?.label ?? r.tag))].join(", ");
      return {
        met: rows.length >= cond.min,
        dates: rows.map((r) => r.date),
        text: `${periodText(cond.windowWeeks)} 관찰 ${rows.length}건${labels ? ` (${labels})` : ""} (기준 ${cond.min}건)`,
        hasData: rows.length > 0, // 관찰은 의무가 아니므로, 관찰이 없는 것은 '문제없음'이 아니라 '모름'이다
      };
    }

    case "healthVisits": {
      const start = rangeStart(ctx, cond.windowWeeks);
      const rows = data.healthVisits.filter((h) => h.id === sid && inRange(h.date, start, end));
      return {
        met: rows.length >= cond.min,
        dates: rows.map((r) => r.date),
        text: `${periodText(cond.windowWeeks)} 보건실 방문 ${rows.length}회 (기준 ${cond.min}회)`,
        hasData: data.healthVisits.length > 0,
      };
    }

    case "weeVisits": {
      const start = rangeStart(ctx, cond.windowWeeks);
      // 이미 Wee클래스 지원을 받는 기간의 이용은 새 신호가 아니라 지원의 결과이므로 세지 않는다.
      const supported = data.supports.filter((s) => s.id === sid && s.resourceId === "wee_class");
      const visits = data.weeVisits.filter((v) => v.id === sid);
      const rows = visits.filter(
        (v) => inRange(v.date, start, end) && !supported.some((s) => inRange(v.date, s.start, s.end || end)),
      );
      return {
        met: rows.length >= cond.min,
        dates: rows.map((r) => r.date),
        // 담임 화면에도 보이는 글이라 '위클래스'·'상담'이라고 쓰지 않는다.
        text: `${periodText(cond.windowWeeks)} 정서 지원 이용 ${rows.length}회 (기준 ${cond.min}회)`,
        hasData: visits.length > 0,
      };
    }

    case "violenceCases": {
      const start = rangeStart(ctx, cond.windowWeeks);
      const rows = data.violence.filter((v) => v.id === sid && inRange(v.date, start, end));
      return {
        met: rows.length >= cond.min,
        dates: rows.map((r) => r.date),
        text: `${periodText(cond.windowWeeks)} 학교폭력 사안 ${rows.length}건 (기준 ${cond.min}건)`,
        hasData: data.violence.length > 0,
      };
    }

    case "studentFlag": {
      const hit = student.flags.filter((f) => cond.flags.includes(f));
      return {
        met: hit.length > 0,
        dates: [],
        text: hit.length ? `학적 표시: ${hit.join(", ")}` : "해당 학적 표시 없음",
        hasData: hit.length > 0, // 표시가 비어 있는 것만으로 그 영역을 확인했다고 보지 않는다
      };
    }

    case "welfareWithObservation": {
      const types = data.welfare.filter((w) => w.id === sid && cond.welfareTypes.includes(w.type)).map((w) => w.type);
      const start = rangeStart(ctx, cond.windowWeeks);
      const obs = data.observations.filter(
        (o) => o.id === sid && cond.tags.includes(o.tag) && inRange(o.date, start, end),
      );
      // 지원 대상이라는 사실만으로는 켜지지 않는다 (설계안 판단 원칙: W1은 학습 영향이 함께 있어야 켜짐)
      return {
        met: types.length > 0 && obs.length >= cond.min,
        dates: types.length > 0 ? obs.map((o) => o.date) : [],
        text:
          types.length === 0
            ? "교육급여·교육비 지원 대상 아님"
            : `${[...new Set(types)].join(", ")} 대상 + ${periodText(cond.windowWeeks)} 관련 관찰 ${obs.length}건 (기준 ${cond.min}건)`,
        hasData: data.welfare.length > 0,
      };
    }
  }
}
