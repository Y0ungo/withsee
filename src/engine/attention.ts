// 이름 누르기 → 겹칠 때만 질문 하나 → 담임.
// 새로 저장하는 것은 누른 기록(Flag)과 질문의 답(Answer)뿐이고, 지금 상태는 여기서 계산한다.
import { QUESTIONS, type QuestionDef, type Rules } from "../config";
import type { Answer, Area, Dataset, Flag, Student } from "../types";
import { judgeStudent } from "./judge";
import { SENSITIVE_IDS, maskedLabel } from "./sensitive";

export interface Attention {
  /** waiting: 지켜봄 / recheck: 누른 선생님께 다시 묻기 / asking: 다른 선생님 답 기다림 / ready: 담임이 볼 차례 */
  status: "waiting" | "recheck" | "asking" | "ready";
  teachers: string[];
  /** 누른 선생님들이 선택으로 남긴 이유와 그 이유를 고른 분 수 (담임 화면 전용) */
  reasons: { label: string; count: number }[];
  /** 관찰이 아닌 기록(출결·과제·보건 등)에서 보이는 변화 */
  records: string[];
  question?: QuestionDef;
  answer?: Answer;
  kept: boolean;
}

export const daysBetween = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000);

/** 검사·진단·학적처럼 늘 켜져 있는 것은 '변화'가 아니므로 뺀다. */
export function recordChanges(student: Student, data: Dataset, rules: Rules, asOf: string): { id: string; label: string; area: Area }[] {
  const j = judgeStudent(student, { data: { ...data, observations: [] }, rules, asOf });
  const persistent = new Set(rules.indicators.filter((i) => i.persistentByNature).map((i) => i.id));
  return j.areas.flatMap((a) => a.indicators.filter((i) => i.on && !persistent.has(i.id)));
}

/** 누르지 않은 선생님 가운데 한 분께 물을 질문. 기록에 변화가 있는 영역에 맞춘 질문을 먼저 고른다. */
export function pickQuestion(teachers: string[], areas: Area[]): QuestionDef | undefined {
  const open = QUESTIONS.filter((q) => !teachers.includes(q.to));
  return (
    open.find((q) => q.recordAreas?.some((a) => areas.includes(a))) ?? open.find((q) => !q.recordAreas) ?? open[0]
  );
}

export function attentionOf(
  student: Student,
  input: { data: Dataset; rules: Rules; asOf: string; flags: Flag[]; answer?: Answer },
): Attention | undefined {
  const { data, rules, asOf, answer } = input;
  const flags = input.flags.filter((f) => f.studentId === student.id && f.date <= asOf);
  if (!flags.length) return undefined;
  const teachers = [...new Set(flags.map((f) => f.by))];
  const changes = recordChanges(student, data, rules, asOf);
  const kept = flags.some((f) => f.kept);
  const counts = new Map<string, number>();
  flags.flatMap((f) => f.reasons ?? []).forEach((r) => counts.set(r, (counts.get(r) ?? 0) + 1));
  const reasons = [...counts].map(([label, count]) => ({ label, count }));
  const base = { teachers, reasons, records: [...new Set(changes.map((c) => (SENSITIVE_IDS.has(c.id) ? maskedLabel(c.area) : c.label)))], kept };

  if (answer) {
    const question = QUESTIONS.find((q) => q.tag === answer.tag);
    return { ...base, status: "ready", question, answer };
  }
  if (teachers.length >= rules.attention.minTeachers || changes.length > 0) {
    const question = pickQuestion(teachers, changes.map((c) => c.area));
    return { ...base, status: question ? "asking" : "ready", question };
  }
  if (kept) return { ...base, status: "ready" };
  const first = flags.map((f) => f.date).sort()[0];
  return { ...base, status: daysBetween(first, asOf) >= rules.attention.recheckDays ? "recheck" : "waiting" };
}
