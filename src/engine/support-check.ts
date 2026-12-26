// 받고 있는 지원 점검: 한 학생에게 지원이 겹치거나 몰리지 않았는지 협의 전에 보여 준다.
// 근거
//  - 학교장은 사업 간 중복이나 누락 없이 집행되도록 관리 (학교용 11쪽), 중복 지원 최소화 (학교용 16쪽)
//  - 통합진단에서 '현재 학생이 받고 있는 지원이 무엇인지'를 검토하고, 중복지원은 정리한다 (학교용 28쪽 Q&A 9·10)
//  - 목적과 전문 영역이 다르면 병행할 수 있고, 중복 여부보다 학생의 요구와 지원 효과로 판단한다 (교육청용 37쪽 Q&A 8)
//    → 그래서 막거나 빼지 않고 확인할 점만 알린다. 줄일지 이어 갈지는 협의에서 사람이 정한다.
//  - 어려움이 해결되면 논의를 거쳐 종결할 수 있다 (학교용 17쪽)
import { RESOURCES, type Resources, type Rules } from "../config";
import { AREA_LABEL } from "../config/areas";
import type { Area, Dataset, StudentJudgement } from "../types";

export interface CurrentSupport {
  resourceId: string;
  name: string;
  area?: Area;
  tier?: "school" | "office" | "community";
  start?: string;
  /** 담당자가 협의 전에 확인해 적은 지원 */
  confirmedOn?: string;
  /** 학생이 시간을 내어 참여하는 지원인지. 교육급여처럼 비용만 돕는 지원은 false */
  takesTime: boolean;
}

export interface SupportCheck {
  kind: "overlap" | "many" | "quiet";
  text: string;
}

function describe(resourceId: string, resources: Resources, start?: string): CurrentSupport {
  const takesTime = !resources.costOnly.ids.includes(resourceId);
  for (const row of resources.rows) {
    for (const tier of ["school", "office", "community"] as const) {
      const item = row[tier].find((x) => x.id === resourceId);
      if (item) return { resourceId, name: item.name, area: row.area, tier, start, takesTime };
    }
  }
  return { resourceId, name: resourceId, start, takesTime };
}

export const supportName = (id: string, resources: Resources = RESOURCES) => describe(id, resources).name;

/** 기준일에 받고 있는 지원 (지원 이력 + 교육복지 명단 + 학적 표시. recommend.ts의 '이미 받는 중'과 같은 기준). 같은 지원은 한 번만 센다. */
export function currentSupports(studentId: string, data: Dataset, resources: Resources, asOf: string): CurrentSupport[] {
  const out = new Map<string, CurrentSupport>();
  for (const s of data.supports) {
    if (s.id !== studentId || s.start > asOf || (s.end && s.end < asOf)) continue;
    if (!out.has(s.resourceId)) out.set(s.resourceId, { ...describe(s.resourceId, resources, s.start), confirmedOn: s.confirmedOn });
  }
  for (const w of data.welfare) {
    const rid = w.id === studentId ? resources.welfareTypeToResource[w.type] : undefined;
    if (rid && !out.has(rid)) out.set(rid, describe(rid, resources));
  }
  for (const f of data.students.find((x) => x.id === studentId)?.flags ?? []) {
    const rid = resources.flagToResource[f];
    if (rid && !out.has(rid)) out.set(rid, describe(rid, resources));
  }
  return [...out.values()];
}

/** 담당자가 '학교 밖에서 받는 지원'으로 고를 수 있는 목록: 자기 영역의 교육지원청·지역 기관 지원 가운데 아직 기록이 없는 것 */
export function outsideOptions(areas: Area[], current: CurrentSupport[], resources: Resources): { id: string; name: string }[] {
  const have = new Set(current.map((s) => s.resourceId));
  const out = new Map<string, string>();
  for (const row of resources.rows) {
    if (row.crisis || !areas.includes(row.area)) continue; // 고위기 행은 신고·긴급 연계 절차라 뺀다
    for (const item of [...row.office, ...row.community]) if (!have.has(item.id) && !out.has(item.id)) out.set(item.id, item.name);
  }
  return [...out].map(([id, name]) => ({ id, name }));
}

/** 받고 있는 지원에 협의에서 고른 지원(planned)을 더했을 때 확인할 점 */
export function checkSupports(
  j: StudentJudgement,
  current: CurrentSupport[],
  planned: string[],
  resources: Resources,
  rules: Rules,
): SupportCheck[] {
  const have = new Set(current.map((s) => s.resourceId));
  const added = [...new Set(planned)].filter((id) => !have.has(id)).map((id) => describe(id, resources));
  const all = [...current, ...added].filter((s) => s.takesTime);
  const out: SupportCheck[] = [];

  for (const area of j.areas.map((a) => a.area)) {
    const same = all.filter((s) => s.area === area);
    if (same.length >= 2)
      out.push({ kind: "overlap", text: `${AREA_LABEL[area]} 지원 ${same.length}개: ${same.map((s) => s.name).join(", ")}. 하는 일이 겹치는지 확인하세요.` });
  }
  if (all.length >= rules.supportLoad.reviewFrom)
    out.push({ kind: "many", text: `학생이 참여하는 지원이 모두 ${all.length}개가 됩니다. 순서를 나누거나 줄일 것이 있는지 학생과 확인하세요.` });

  const quiet = current.filter((s) => s.takesTime && j.areas.some((a) => a.area === s.area && a.status === "off"));
  if (quiet.length)
    out.push({ kind: "quiet", text: `지금 신호가 없는 영역의 지원: ${quiet.map((s) => s.name).join(", ")}. 이어 갈지 마칠지 확인하세요.` });
  return out;
}
