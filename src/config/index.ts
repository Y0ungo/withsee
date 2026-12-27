// 설정 파일(JSON)을 읽어 형식을 붙이고, 설정 화면에서 바꾼 값(브라우저 저장)을 덮어씌운다.
import rulesJson from "./rules.json";
import resourcesJson from "./resources.json";
import tagsJson from "./observation-tags.json";
import rolesJson from "./roles.json";
import attentionJson from "./attention.json";
import type { Area, Role, SpecialistField } from "../types";

export type Window = number | "term";

export type Condition =
  | { type: "assessment"; field: "basicLiteracy" | "emotionalScreening"; values: string[] }
  | { type: "attendance"; reasons: string[]; kinds: string[]; windowWeeks: Window; min: number }
  | { type: "assignmentMissing"; windowWeeks: Window; min: number }
  | { type: "observation"; tags: string[]; windowWeeks: Window; min: number }
  | { type: "healthVisits"; windowWeeks: Window; min: number }
  | { type: "weeVisits"; windowWeeks: Window; min: number }
  | { type: "violenceCases"; windowWeeks: Window; min: number }
  | { type: "studentFlag"; flags: string[] }
  | { type: "welfareWithObservation"; welfareTypes: string[]; tags: string[]; windowWeeks: Window; min: number };

export interface IndicatorDef {
  id: string;
  area: Area;
  label: string;
  condition: string;
  question: string;
  data: string;
  persistentByNature?: boolean;
  /** 가이드북 근거 (쪽수) */
  source: string;
  /** 기준값의 근거. 가이드북에 수치가 없으면 '설정 가능한 기본값' */
  thresholdSource: string;
  anyOf: Condition[];
}

export interface CrisisDef {
  id: string;
  label: string;
  anyOf: Condition[];
}

export interface Rules {
  termStart: string;
  weeks: { signalWindow: number; persistenceWindow: number };
  stats: { minCell: number };
  /** 이름 누르기: 몇 분이 누르면 질문할지, 며칠 뒤 다시 물을지 */
  attention: { minTeachers: number; recheckDays: number };
  /** 학생이 참여하는 지원이 이 개수 이상이면 협의에서 확인하도록 알린다 */
  supportLoad: { reviewFrom: number };
  indicators: IndicatorDef[];
  crisis: { signals: CrisisDef[] };
  criteria: {
    persistence: { label: string; formula: string; minWeeks: number; source: string };
    complexity: { label: string; formula: string; minAreas: number; source: string };
    necessity: { label: string; formula: string; indicatorTriggers: string[]; source: string };
    other: {
      label: string;
      formula: string;
      options: string[];
      suggestFromFlags: Record<string, string>;
      source: string;
    };
  };
  teacherMarks: { id: "noImprovement" | "classImpact"; label: string }[];
  decision: { levels: Record<string, { label: string; source: string }> };
}

export interface ResourceItem {
  id: string;
  name: string;
  law?: string;
}

export interface ResourceRow {
  id: string;
  triggers: string[];
  area: Area;
  crisis?: boolean;
  onlyWithOtherAreas?: boolean;
  note?: string;
  /** 가이드북 근거 (쪽수) */
  source: string;
  school: ResourceItem[];
  office: ResourceItem[];
  community: ResourceItem[];
}

export interface Resources {
  order: { emotionFirst: boolean; emotionFirstNote: string };
  rows: ResourceRow[];
  local: { entries: Record<string, string> };
  /** 비용만 돕는 지원 (참여 시간이 들지 않아 개수에서 뺀다) */
  costOnly: { ids: string[] };
  welfareTypeToResource: Record<string, string>;
  flagToResource: Record<string, string>;
  overlapGroups: { groups: { id: string; resources: string[]; source: string }[] };
}

export interface ObservationTag {
  id: string;
  label: string;
  area: Area;
  place: string;
  crisis?: boolean;
  /** 메모에서 이 항목을 제안할 때 쓰는 낱말 (브라우저 안에서만 비교) */
  keywords?: string[];
}

export interface RoleDef {
  id: Role;
  label: string;
  who: string;
  sees: string;
  menus: { id: string; label: string }[];
  subPages?: Record<string, { label: string; parent: string }>;
}

export const BASE_RULES = rulesJson as unknown as Rules;
export const RESOURCES = resourcesJson as unknown as Resources;
export const OBSERVATION_TAGS = (tagsJson as { tags: ObservationTag[] }).tags;
export const TAG_BY_ID: Record<string, ObservationTag> = Object.fromEntries(
  OBSERVATION_TAGS.map((t) => [t.id, t]),
);
export const ROLES = rolesJson.roles as unknown as RoleDef[];
export const SPECIALIST_FIELDS = rolesJson.specialistFields as unknown as {
  id: SpecialistField;
  label: string;
  areas: Area[];
}[];
export const SCHOOL = rolesJson.school;

export interface QuestionDef {
  tag: string;
  to: string;
  text: string;
  recordAreas?: Area[];
}
export const TEACHERS: string[] = attentionJson.teachers;
export const QUESTIONS = attentionJson.questions as QuestionDef[];
export const TAP_REASONS: string[] = attentionJson.reasons;

export const AREA_LABEL: Record<Area, string> = {
  learning: "학습·진로",
  emotion: "심리·정서",
  health: "건강·안전",
  welfare: "복지",
};

// ---------- 설정 화면에서 바꾼 기준값 ----------
// 키 형식: "L2.0.min" (지표 id . 조건 순번 . 항목), "persistence.minWeeks", "complexity.minAreas", "weeks.signalWindow"
export type Overrides = Record<string, number>;

export function applyOverrides(base: Rules, overrides: Overrides): Rules {
  const rules: Rules = structuredClone(base);
  for (const [key, value] of Object.entries(overrides)) {
    if (!Number.isFinite(value)) continue;
    const parts = key.split(".");
    if (parts[0] === "persistence") rules.criteria.persistence.minWeeks = value;
    else if (parts[0] === "complexity") rules.criteria.complexity.minAreas = value;
    else if (parts[0] === "weeks" && parts[1] === "signalWindow") rules.weeks.signalWindow = value;
    else if (parts[0] === "weeks" && parts[1] === "persistenceWindow") rules.weeks.persistenceWindow = value;
    else if (parts[0] === "stats" && parts[1] === "minCell") rules.stats.minCell = value;
    else if (parts[0] === "attention" && (parts[1] === "minTeachers" || parts[1] === "recheckDays")) rules.attention[parts[1]] = value;
    else if (parts[0] === "supportLoad" && parts[1] === "reviewFrom") rules.supportLoad.reviewFrom = value;
    else {
      const ind = rules.indicators.find((i) => i.id === parts[0]);
      const cond = ind?.anyOf[Number(parts[1])] as Record<string, unknown> | undefined;
      if (cond && (parts[2] === "min" || parts[2] === "windowWeeks") && typeof cond[parts[2]] === "number") {
        cond[parts[2]] = value;
      }
    }
  }
  return rules;
}

/** 설정 화면에 보여 줄, 바꿀 수 있는 숫자 목록 */
export function editableParams(rules: Rules): { key: string; label: string; value: number }[] {
  const out: { key: string; label: string; value: number }[] = [
    { key: "weeks.signalWindow", label: "영역 신호: 최근 몇 주 안에 켜졌는지", value: rules.weeks.signalWindow },
    { key: "weeks.persistenceWindow", label: "지속성: 살펴볼 기간(주)", value: rules.weeks.persistenceWindow },
    { key: "persistence.minWeeks", label: "지속성: 신호가 켜진 주 수 이상", value: rules.criteria.persistence.minWeeks },
    { key: "complexity.minAreas", label: "복합성: 신호가 켜진 영역 수 이상", value: rules.criteria.complexity.minAreas },
    { key: "stats.minCell", label: "학교 집계: 이 인원 미만은 숫자 숨김", value: rules.stats.minCell },
    { key: "supportLoad.reviewFrom", label: "받는 지원 점검: 참여하는 지원이 몇 개 이상이면 알릴지", value: rules.supportLoad.reviewFrom },
    { key: "attention.minTeachers", label: "이름 누르기: 몇 분이 누르면 다른 선생님께 물을지", value: rules.attention.minTeachers },
    { key: "attention.recheckDays", label: "이름 누르기: 한 분만 눌렀을 때 며칠 뒤 다시 물을지", value: rules.attention.recheckDays },
  ];
  for (const ind of rules.indicators) {
    ind.anyOf.forEach((c, i) => {
      const cond = c as Record<string, unknown>;
      if (typeof cond.min === "number")
        out.push({ key: `${ind.id}.${i}.min`, label: `${ind.label}: 기준${i + 1} 최소 횟수`, value: cond.min });
      if (typeof cond.windowWeeks === "number")
        out.push({ key: `${ind.id}.${i}.windowWeeks`, label: `${ind.label}: 기준${i + 1} 기간(주)`, value: cond.windowWeeks });
    });
  }
  return out;
}

export const CRISIS_KEYWORDS: string[] = (tagsJson as { crisisKeywords?: { words: string[] } }).crisisKeywords?.words ?? [];
export function findCrisisWords(text: string): string[] {
  return CRISIS_KEYWORDS.filter((w) => text.includes(w));
}
