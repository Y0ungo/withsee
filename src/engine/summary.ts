// 협의 자료 초안 (규칙 기반, 생성형 AI 없이 만든다).
// 항목은 교육청용 25쪽 연계 지원 흐름의 의뢰서 내용 "학생 정보, 변화양상, 지원 이력, 동의여부"를 그대로 따른다.
// 학교 안 협의에서도 같은 내용을 쓰므로 새 서식을 늘리지 않는다 (학교용 13쪽 '불필요한 서류 절차 지양').
import { AREA_LABEL, type Rules } from "../config";
import type { AgendaItem, Dataset, Recommendation, Student, StudentJudgement } from "../types";

export interface SummarySection {
  title: string;
  lines: string[];
}

export function buildCaseSummary(
  student: Student,
  j: StudentJudgement,
  recs: Recommendation[],
  data: Dataset,
  rules: Rules,
  agenda?: AgendaItem,
  opts: { anonymous?: boolean } = {},
): SummarySection[] {
  const who = opts.anonymous ? `임시번호 ${student.id}` : `${student.grade}학년 ${student.classNo}반 ${student.number}번 ${student.name}`;
  const level = rules.decision.levels[j.level]?.label ?? j.level;

  const change: string[] = [];
  for (const c of j.crisis) change.push(`[고위기] ${c.label}: ${c.basis}`);
  for (const a of j.areas) {
    if (a.status === "unknown") {
      change.push(`${AREA_LABEL[a.area]}: 정보 없음`);
      continue;
    }
    const on = a.indicators.filter((i) => i.on);
    if (on.length === 0) continue;
    change.push(
      `${AREA_LABEL[a.area]} (최근 ${rules.weeks.persistenceWindow}주 중 ${a.onWeeks.length}주): ` +
        on.map((i) => `${i.label}(${i.basis})`).join("; "),
    );
  }
  for (const c of Object.values(j.criteria)) {
    change.push(`${c.label.replace(/ [A-Z]$/, "")}: ${c.value ? "충족" : "미충족"}${c.reasons.length ? ` - ${c.reasons.join(" / ")}` : ""}`);
  }

  const history = data.supports
    .filter((s) => s.id === student.id)
    .map((s) => `${s.resourceId} (${s.start}~${s.end ?? "진행 중"})`);
  const opinions = agenda?.opinions.map((o) => `${o.field}: ${o.text}`) ?? [];

  return [
    { title: "학생 정보", lines: [who, `함께봄 제안: ${level}`, j.levelReason] },
    { title: "변화양상 (근거 기록)", lines: change.length ? change : ["켜진 지표 없음"] },
    {
      title: "지원 이력",
      lines: [...(history.length ? history : ["기존 지원 기록 없음"]), ...opinions.map((o) => `담당자 의견 - ${o}`)],
    },
    {
      title: "지원 조합·순서 초안",
      lines: recs.length
        ? recs.map(
            (r, i) =>
              `${i + 1}. [${r.tier === "school" ? "교내" : r.tier === "office" ? "교육지원청" : "지역(센터 통해 연계)"}] ${r.name}` +
              `${r.alreadyReceiving ? " - 이미 받는 중" : ""} (${r.because})`,
          )
        : ["추천 없음"],
    },
    {
      title: "동의 여부",
      lines: [
        agenda?.consent
          ? "학생·보호자 동의 확인됨"
          : "미확인: 교육(지원)청·센터 등 외부 의뢰 전 학생맞춤통합지원 동의서(개인정보 수집·이용 동의 포함) 필요",  // 학교용 16쪽, 법 제11조제3항
      ],
    },
  ];
}

export function summaryToText(sections: SummarySection[]): string {
  return sections.map((s) => `■ ${s.title}\n${s.lines.map((l) => `- ${l}`).join("\n")}`).join("\n\n");
}
