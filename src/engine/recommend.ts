// 지원 연계 추천: 켜진 지표 → 자원표(config/resources.json)의 행 → 교내 / 교육지원청 / 지역 기관.
// 추천 순서와 범위 (자원표 order._근거):
//  - 교내가 먼저 (학교용 6·16쪽)
//  - 교육(지원)청 열은 '의뢰 검토'(학교 내 자원 없음·부족)이거나 고위기일 때만 (학교용 16쪽, 교육청용 25쪽)
//  - 새 지역 기관은 교육지원청 센터가 선정·연계한다 (교육청용 25쪽). 학교가 이미 연계해 오던 기관은
//    학교가 직접 활용할 수 있으므로 (학교용 6·16·29쪽) '새 연계는 센터를 통해'로 표시
//  - 이미 받는 지원은 새로 추천하지 않고 '이미 받는 중'으로 표시 (학교용 16쪽 중복지원 최소화)
import type { Resources } from "../config";
import type { Dataset, HumanMarks, Recommendation, StudentJudgement } from "../types";

export function recommend(
  j: StudentJudgement,
  data: Dataset,
  resources: Resources,
  asOf: string,
  marks: HumanMarks = {},
): Recommendation[] {
  const onIds = new Set<string>();
  for (const a of j.areas) for (const i of a.indicators) if (i.on) onIds.add(i.id);
  for (const c of j.crisis) onIds.add(c.id);
  for (const o of marks.other ?? []) onIds.add(`O:${o}`);

  const receiving = new Set(
    data.supports
      .filter((s) => s.id === j.studentId && s.start <= asOf && (!s.end || s.end >= asOf))
      .map((s) => s.resourceId),
  );
  for (const w of data.welfare) {
    const rid = w.id === j.studentId ? resources.welfareTypeToResource[w.type] : undefined;
    if (rid) receiving.add(rid);
  }
  for (const f of data.students.find((s) => s.id === j.studentId)?.flags ?? []) {
    const rid = resources.flagToResource[f];
    if (rid) receiving.add(rid);
  }

  // 대상이 겹치는 사업(학업중단·이주배경·특수교육 묶음) 중 이미 받는 것
  const nameOf = new Map(
    resources.rows.flatMap((r) => [...r.school, ...r.office, ...r.community].map((x) => [x.id, x.name] as [string, string])),
  );
  const overlapsWith = (id: string) => [
    ...new Set(
      resources.overlapGroups.groups
        .filter((g) => g.resources.includes(id))
        .flatMap((g) => g.resources.filter((x) => x !== id && receiving.has(x)))
        .map((x) => nameOf.get(x) ?? x),
    ),
  ];

  const showOutside = j.level === "referral" || j.level === "crisis";
  const emotionOn = j.areas.some((a) => a.area === "emotion" && a.status === "on");

  const rows = resources.rows
    .filter((row) => row.triggers.some((t) => onIds.has(t)))
    .filter((row) => !row.onlyWithOtherAreas || j.areaCount >= 2)
    .sort((a, b) => {
      // 고위기 행이 맨 앞, 그다음 (설정에 따라) 정서 영역
      const ca = a.crisis ? 0 : 1;
      const cb = b.crisis ? 0 : 1;
      if (ca !== cb) return ca - cb;
      if (resources.order.emotionFirst && emotionOn) {
        const ea = a.area === "emotion" ? 0 : 1;
        const eb = b.area === "emotion" ? 0 : 1;
        if (ea !== eb) return ea - eb;
      }
      return 0;
    });

  const labelOf = new Map<string, string>([
    ...j.areas.flatMap((a) => a.indicators.map((i) => [i.id, i.label] as [string, string])),
    ...j.crisis.map((c) => [c.id, c.label] as [string, string]),
  ]);
  const out: Recommendation[] = [];
  const seen = new Set<string>();
  const tiers = ["school", "office", "community"] as const;
  for (const tier of tiers) {
    if (tier !== "school" && !showOutside) continue;
    for (const row of rows) {
      // 화면·자료에는 지표 이름으로 보여 준다 (지표 번호는 rules.json에 있다)
      const because = row.triggers
        .filter((t) => onIds.has(t))
        .map((t) => labelOf.get(t) ?? t)
        .join(", ");
      for (const item of row[tier]) {
        if (seen.has(item.id)) continue;
        seen.add(item.id);
        out.push({
          rowId: row.id,
          resourceId: item.id,
          name: resources.local.entries[item.id] ? `${item.name} (${resources.local.entries[item.id]})` : item.name,
          tier,
          area: row.area,
          law: item.law || undefined,
          because,
          alreadyReceiving: receiving.has(item.id),
          overlapsWith: receiving.has(item.id) ? [] : overlapsWith(item.id),
          viaCenter: tier === "community",
          source: row.source,
        });
      }
    }
  }
  return out;
}
