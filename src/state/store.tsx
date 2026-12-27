// 앱 상태. 지금은 서버 없이 이 브라우저(localStorage)에만 저장한다.
// 실제 학교에서 여러 사람이 같은 기록을 보려면 학교·교육청 서버가 필요하다 (README '향후 과제').
import { createContext, useContext, useEffect, useMemo, useReducer, type ReactNode } from "react";
import { BASE_RULES, applyOverrides, editableParams, type Overrides, type Rules } from "../config";
import { attentionOf, type Attention } from "../engine/attention";
import { judgeAll } from "../engine/judge";
import type {
  AgendaItem,
  Answer,
  Flag,
  Dataset,
  DecisionEntry,
  HumanMarks,
  Observation,
  RecFeedback,
  Role,
  SpecialistField,
  StudentJudgement,
} from "../types";
import { emptyDataset } from "../types";

export interface OverrideLogEntry {
  at: string; // ISO 시각
  by: string; // 역할 이름
  key: string;
  label: string;
  from: number;
  to: number;
}

export interface AppState {
  role: Role | null;
  specialistField: SpecialistField;
  menu: string;
  selectedStudent: string | null;
  asOf: string;
  data: Dataset;
  loadedFiles: string[];
  /** 지금 화면을 쓰는 교과·비교과 선생님 (로그인 대신 고른다) */
  me: string;
  /** 이름 누르기 기록과, 학생별 질문의 답 */
  flags: Flag[];
  answers: Record<string, Answer>;
  marks: Record<string, HumanMarks>;
  agenda: Record<string, AgendaItem>;
  /** 학생별 결정 기록 (언제, 누가, 무엇을, 왜) */
  decisionLog: Record<string, DecisionEntry[]>;
  overrides: Overrides;
  /** 기준값 변경 기록 (언제, 누가, 이전 값 → 새 값) */
  overrideLog: OverrideLogEntry[];
  /** 추천별 교사 피드백. 키: 학생id:자원id */
  recFeedback: Record<string, RecFeedback>;
}

type Action =
  | { type: "setRole"; role: Role | null }
  | { type: "setField"; field: SpecialistField }
  | { type: "go"; menu: string; student?: string | null }
  | { type: "setAsOf"; asOf: string }
  | { type: "setMe"; me: string }
  | { type: "tap"; studentId: string; by: string }
  | { type: "untap"; studentId: string; by: string }
  | { type: "keepFlag"; studentId: string; by: string }
  | { type: "toggleReason"; studentId: string; by: string; reason: string }
  | { type: "answer"; studentId: string; answer: Answer }
  | { type: "loadData"; data: Dataset; files: string[] }
  | { type: "addObservation"; obs: Observation }
  | { type: "updateObservation"; obs: Observation }
  | { type: "addOutsideSupport"; studentId: string; resourceId: string }
  | { type: "removeOutsideSupport"; studentId: string; resourceId: string }
  | { type: "mark"; studentId: string; patch: Partial<HumanMarks> }
  | { type: "requestAgenda"; studentId: string; by: string; urgent: boolean }
  | { type: "cancelAgenda"; studentId: string }
  | { type: "logDecision"; studentId: string; by: string; action: string; reason?: string }
  | { type: "updateAgenda"; studentId: string; patch: Partial<AgendaItem> }
  | { type: "setOverrides"; overrides: Overrides }
  | { type: "changeParam"; key: string; value: number; by: string; at: string }
  | { type: "resetParams"; by: string; at: string }
  | { type: "recFeedback"; key: string; value: RecFeedback | null }
  | { type: "reset" };

const STORE_KEY = "withsee.state.v1";
const today = () => new Date().toISOString().slice(0, 10);

const initial = (): AppState => ({
  role: null,
  specialistField: "counseling",
  menu: "",
  selectedStudent: null,
  asOf: today(),
  data: emptyDataset(),
  loadedFiles: [],
  me: "국어",
  flags: [],
  answers: {},
  marks: {},
  agenda: {},
  decisionLog: {},
  overrides: {},
  overrideLog: [],
  recFeedback: {},
});

function load(): AppState {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) {
      const saved = JSON.parse(raw);
      // 예전에 저장한 자료에는 나중에 생긴 항목(위클래스 이용 등)이 없을 수 있어 빈 값으로 채운다.
      return { ...initial(), ...saved, data: { ...emptyDataset(), ...saved.data } };
    }
  } catch {
    /* 저장된 값이 깨졌으면 새로 시작 */
  }
  return initial();
}

function reducer(s: AppState, a: Action): AppState {
  switch (a.type) {
    case "setRole":
      return { ...s, role: a.role, menu: "", selectedStudent: null };
    case "setField":
      return { ...s, specialistField: a.field };
    case "go":
      return { ...s, menu: a.menu, selectedStudent: a.student === undefined ? s.selectedStudent : a.student };
    case "setAsOf":
      return { ...s, asOf: a.asOf };
    case "setMe":
      return { ...s, me: a.me };
    case "tap":
      if (s.flags.some((f) => f.studentId === a.studentId && f.by === a.by)) return s;
      return { ...s, flags: [...s.flags, { studentId: a.studentId, by: a.by, date: s.asOf }] };
    case "untap": {
      const flags = s.flags.filter((f) => !(f.studentId === a.studentId && f.by === a.by));
      if (flags.some((f) => f.studentId === a.studentId)) return { ...s, flags };
      // 누른 사람이 아무도 남지 않으면 질문의 답과 거기서 생긴 관찰도 지운다
      const answers = { ...s.answers };
      delete answers[a.studentId];
      const observations = s.data.observations.filter((o) => o.obsId !== `q-${a.studentId}`);
      return { ...s, flags, answers, data: { ...s.data, observations } };
    }
    case "toggleReason":
      return {
        ...s,
        flags: s.flags.map((f) => {
          if (f.studentId !== a.studentId || f.by !== a.by) return f;
          const had = f.reasons ?? [];
          return { ...f, reasons: had.includes(a.reason) ? had.filter((r) => r !== a.reason) : [...had, a.reason] };
        }),
      };
    case "keepFlag":
      return {
        ...s,
        flags: s.flags.map((f) => (f.studentId === a.studentId && f.by === a.by ? { ...f, kept: s.asOf } : f)),
      };
    case "answer": {
      const obsId = `q-${a.studentId}`;
      const observations = s.data.observations.filter((o) => o.obsId !== obsId);
      if (a.answer.value === "네")
        observations.push({ obsId, id: a.studentId, date: a.answer.date, authorRole: a.answer.to, tag: a.answer.tag });
      return { ...s, answers: { ...s.answers, [a.studentId]: a.answer }, data: { ...s.data, observations } };
    }
    case "loadData":
      return { ...s, data: a.data, loadedFiles: a.files };
    case "addObservation":
      return { ...s, data: { ...s.data, observations: [...s.data.observations, a.obs] } };
    case "updateObservation":
      return {
        ...s,
        data: { ...s.data, observations: s.data.observations.map((o) => (o.obsId === a.obs.obsId ? a.obs : o)) },
      };
    case "addOutsideSupport": {
      const rec = { id: a.studentId, resourceId: a.resourceId, start: s.asOf, confirmedOn: s.asOf };
      return { ...s, data: { ...s.data, supports: [...s.data.supports, rec] } };
    }
    case "removeOutsideSupport":
      // 담당자가 적은 것만 지운다. 파일로 불러온 이력은 그대로 둔다
      return {
        ...s,
        data: {
          ...s.data,
          supports: s.data.supports.filter((x) => !(x.confirmedOn && x.id === a.studentId && x.resourceId === a.resourceId)),
        },
      };
    case "mark":
      return { ...s, marks: { ...s.marks, [a.studentId]: { ...s.marks[a.studentId], ...a.patch } } };
    case "cancelAgenda": {
      const cur = s.agenda[a.studentId];
      if (!cur || cur.status !== "requested") return s;
      const agenda = { ...s.agenda };
      delete agenda[a.studentId];
      return { ...s, agenda };
    }
    case "requestAgenda": {
      if (s.agenda[a.studentId]) return s;
      const item: AgendaItem = {
        studentId: a.studentId,
        requestedAt: s.asOf,
        requestedBy: a.by,
        urgent: a.urgent,
        status: "requested",
        opinions: [],
        decidedSupports: [],
        consent: false,
        supportLog: [],
      };
      return { ...s, agenda: { ...s.agenda, [a.studentId]: item } };
    }
    case "logDecision": {
      const entry: DecisionEntry = { at: s.asOf, by: a.by, action: a.action, reason: a.reason };
      return { ...s, decisionLog: { ...s.decisionLog, [a.studentId]: [...(s.decisionLog[a.studentId] ?? []), entry] } };
    }
    case "updateAgenda":
      return { ...s, agenda: { ...s.agenda, [a.studentId]: { ...s.agenda[a.studentId], ...a.patch } } };
    case "recFeedback": {
      const next = { ...s.recFeedback };
      if (a.value) next[a.key] = a.value;
      else delete next[a.key];
      return { ...s, recFeedback: next };
    }
    case "setOverrides":
      return { ...s, overrides: a.overrides };
    case "changeParam": {
      const cur = editableParams(applyOverrides(BASE_RULES, s.overrides)).find((p) => p.key === a.key);
      if (!cur || !Number.isFinite(a.value) || a.value === cur.value) return s;
      const overrides = { ...s.overrides, [a.key]: a.value };
      const log = [...s.overrideLog];
      const last = log[log.length - 1];
      // 같은 사람이 1분 안에 같은 값을 계속 고치면 한 줄로 합친다
      if (last && last.key === a.key && last.by === a.by && Date.parse(a.at) - Date.parse(last.at) < 60_000) {
        if (last.from === a.value) log.pop();
        else log[log.length - 1] = { ...last, at: a.at, to: a.value };
      } else {
        log.push({ at: a.at, by: a.by, key: a.key, label: cur.label, from: cur.value, to: a.value });
      }
      return { ...s, overrides, overrideLog: log };
    }
    case "resetParams": {
      const now = editableParams(applyOverrides(BASE_RULES, s.overrides));
      const base = new Map(editableParams(BASE_RULES).map((p) => [p.key, p.value]));
      const added = now
        .filter((p) => p.value !== base.get(p.key))
        .map((p) => ({ at: a.at, by: a.by, key: p.key, label: p.label, from: p.value, to: base.get(p.key) as number }));
      return { ...s, overrides: {}, overrideLog: [...s.overrideLog, ...added] };
    }
    case "reset":
      return { ...initial(), role: s.role };
  }
}

interface Ctx {
  state: AppState;
  dispatch: (a: Action) => void;
  rules: Rules;
  judgements: StudentJudgement[];
  judgementOf: (id: string) => StudentJudgement | undefined;
  /** 이름이 눌린 학생의 지금 상태 */
  attention: Map<string, Attention>;
}

const StoreContext = createContext<Ctx | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, load);

  useEffect(() => {
    localStorage.setItem(STORE_KEY, JSON.stringify(state));
  }, [state]);

  const rules = useMemo(() => applyOverrides(BASE_RULES, state.overrides), [state.overrides]);
  const judgements = useMemo(
    () => judgeAll({ data: state.data, rules, asOf: state.asOf, marks: state.marks }),
    [state.data, rules, state.asOf, state.marks],
  );
  const byId = useMemo(() => new Map(judgements.map((j) => [j.studentId, j])), [judgements]);

  const attention = useMemo(() => {
    const out = new Map<string, Attention>();
    for (const student of state.data.students) {
      const a = attentionOf(student, {
        data: state.data,
        rules,
        asOf: state.asOf,
        flags: state.flags,
        answer: state.answers[student.id],
      });
      if (a) out.set(student.id, a);
    }
    return out;
  }, [state.data, rules, state.asOf, state.flags, state.answers]);

  const value = useMemo(
    () => ({ state, dispatch, rules, judgements, judgementOf: (id: string) => byId.get(id), attention }),
    [state, rules, judgements, byId, attention],
  );
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): Ctx {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("StoreProvider 밖에서 useStore를 썼습니다.");
  return ctx;
}
