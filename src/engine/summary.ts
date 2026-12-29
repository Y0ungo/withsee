// 협의 자료 초안 (규칙 기반, 생성형 AI 없이 만든다).
// 항목은 교육청용 25쪽 연계 지원 흐름의 의뢰서 내용 "학생 정보, 변화양상, 지원 이력, 동의여부"를 그대로 따른다.
// 학교 안 협의에서도 같은 내용을 쓰므로 새 서식을 늘리지 않는다 (학교용 13쪽 '불필요한 서류 절차 지양').
import { AREA_LABEL, RESOURCES, SPECIALIST_FIELDS, type Rules } from "../config";
import { currentSupports, supportName } from "./support-check";
import { requesterLabel, requestsOf } from "./request";
import { plain } from "./text";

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
  asOf: string,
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
  const met = Object.values(j.criteria)
    .filter((c) => c.value)
    .map((c) => c.label.replace(/ [A-Z]$/, ""));
  change.push(`선정 기준: ${met.length ? `${met.join("·")} 해당` : "해당 없음"}`);

  for (const r of agenda ? requestsOf(agenda) : []) if (r.reason) change.push(`협의 요청 이유 (${requesterLabel(r.by)}): ${r.reason}`);

  const current = currentSupports(student.id, data, RESOURCES, asOf);
  const history = current.map((s) => `${s.name}${s.tier && s.tier !== "school" ? " [학교 밖]" : ""} (${s.confirmedOn ? `${s.confirmedOn} 담당자 확인` : s.start ? `${s.start}~진행 중` : "받는 중"})`);
  // 끝난 지원도 이력에 남긴다
  for (const s of data.supports)
    if (s.id === student.id && s.end && s.end < asOf) history.push(`${supportName(s.resourceId)} (${s.start}~${s.end})`);
  const opinions = agenda?.opinions.map((o) => `${SPECIALIST_FIELDS.find((f) => f.id === o.field)?.label ?? "담당자"}: ${o.text}`) ?? [];

  return [
    { title: "학생 정보", lines: [who, `함께봄 제안: ${level}`] },
    { title: "변화양상", lines: change.length ? change.map(plain) : ["신호 없음"] },
    {
      title: "지원 이력",
      lines: [...(history.length ? history : ["기존 지원 기록 없음"]), ...(agenda?.decisionNote ? [`겹친 지원 협의 결과 - ${agenda.decisionNote}`] : []), ...opinions.map((o) => `담당자 의견 - ${o}`), ...(agenda?.noStaff && !agenda.opinions.length ? ["담당 교사가 없어 담당자 의견 없음"] : []), ...(agenda?.attendees ? [`협의회 참석 - ${agenda.attendees}`] : [])],
    },
    {
      title: "지원 조합·순서 초안",
      lines: recs.length
        ? recs.map(
            (r, i) =>
              `${i + 1}. [${r.tier === "school" ? "교내" : r.tier === "office" ? "교육지원청" : "지역(새 연계는 센터 통해)"}] ${r.name}` +
              `${r.alreadyReceiving ? " - 이미 받는 중" : r.overlapsWith.length ? ` - 겹침 확인: ${r.overlapsWith.join(", ")} 받는 중` : ""} (${r.because})`,
          )
        : ["추천 없음"],
    },
    {
      title: "동의 여부",
      lines: [
        agenda?.consent
          ? "학생·보호자 동의 확인됨"
          : "미확인: 지원 전 학생·보호자 동의 필요. 교육(지원)청·센터 의뢰는 학생맞춤통합지원 동의서(개인정보 수집·이용 동의 포함) 필요", // 학교용 6·16·30쪽, 법 제11조제3항
      ],
    },
  ];
}

export function summaryToText(sections: SummarySection[]): string {
  return sections.map((s) => `■ ${s.title}\n${s.lines.map((l) => `- ${l}`).join("\n")}`).join("\n\n");
}
