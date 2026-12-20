// 학교 집계: 이름 없이 숫자만, 그래프로 보여 준다. 인원이 설정값(기본 5명) 미만인 칸은 숫자를 가린다.
// 근거: 학교용 15쪽 ➍ '학교 현안(특정 학년에서 반복 등)'. 판단식은 바꾸지 않고 이미 나온 판단을 모아 센다.
import { AREA_LABEL } from "../config";
import { useStore } from "../state/store";
import { Empty } from "../components/ui";
import { HBar, Legend, LineChart, SERIES_COLORS } from "../components/charts";
import { countByGrade, maskSmall, monthlyCounts } from "../engine/trend";
import { AREA_IDS } from "../types";

export function Stats() {
  const { state, rules, judgements } = useStore();
  if (!judgements.length) return <Empty>불러온 자료가 없습니다.</Empty>;
  const min = rules.stats.minCell;
  const total = judgements.length;
  const grades = countByGrade(state.data.students, judgements);
  const months = monthlyCounts(state.data, rules, state.asOf, state.marks);
  const lastCounts = months[months.length - 1].counts;
  const maxGrade = Math.max(1, ...grades.flatMap((g) => AREA_IDS.map((a) => g.counts.byArea[a])));
  const maxMonth = Math.max(1, ...months.flatMap((m) => [m.counts.any, ...AREA_IDS.map((a) => m.counts.byArea[a])]));

  const totalSeries = {
    name: "신호가 있는 학생(전체)",
    color: "#53565a",
    points: months.map((m) => ({ label: m.label.replace(" (기준일)", ""), value: maskSmall(m.counts.any, min) })),
  };
  const areaSeries = [totalSeries, ...AREA_IDS.map((a, i) => ({
    name: AREA_LABEL[a],
    color: SERIES_COLORS[i],
    points: months.map((m) => ({ label: m.label.replace(" (기준일)", ""), value: maskSmall(m.counts.byArea[a], min) })),
  }))];

  // 공정성 점검: 집단별 협의 후보 이상 비율 (집단 인원이 적으면 가림)
  const welfareIds = new Set(state.data.welfare.map((w) => w.id));
  const flagIds = new Set(state.data.students.filter((s) => s.flags.length).map((s) => s.id));
  const all = new Set(judgements.map((j) => j.studentId));
  const others = new Set([...all].filter((id) => !welfareIds.has(id) && !flagIds.has(id)));
  const groups: [string, Set<string>][] = [
    ["교육복지 대상", welfareIds],
    ["학적 표시 있음", flagIds],
    ["그 밖의 학생", others],
  ];
  const share = (ids: Set<string>) => {
    const sub = judgements.filter((j) => ids.has(j.studentId));
    if (sub.length < min) return null;
    return Math.round((sub.filter((j) => j.level !== "none" && j.level !== "single").length / sub.length) * 100);
  };

  return (
    <section>
      <div className="stat-tiles">
        <div className="stat">
          <span>전체 학생</span>
          <strong>
            {total}
            <small>명</small>
          </strong>
        </div>
        <div className="stat candidate">
          <span>신호가 있는 학생</span>
          <strong>
            {maskSmall(lastCounts.any, min) ?? "-"}
            {maskSmall(lastCounts.any, min) !== null && <small>명</small>}
          </strong>
          {maskSmall(lastCounts.any, min) === null && <span className="small">{min}명 미만</span>}
        </div>
      </div>
      <p className="small muted">이름 없이 숫자만 보여 주고, {min}명 미만인 칸은 숫자를 가립니다.</p>

      <h3>학년·영역별 신호가 켜진 학생</h3>
      <Legend items={AREA_IDS.map((a, i) => ({ label: AREA_LABEL[a], color: SERIES_COLORS[i] }))} />
      {grades.map((g) => (
        <div key={g.grade} className="panel">
          <h4>
            {g.grade}학년 <span className="muted small">({g.counts.total}명)</span>
          </h4>
          {AREA_IDS.map((a, i) => (
            <HBar key={a} label={AREA_LABEL[a]} value={maskSmall(g.counts.byArea[a], min)} max={maxGrade} color={SERIES_COLORS[i]} hiddenText={`${min}명 미만`} />
          ))}
        </div>
      ))}

      <h3>월별 추이</h3>
      <Legend items={areaSeries.map((s) => ({ label: s.name, color: s.color }))} />
      <div className="panel">
        <LineChart series={areaSeries} max={maxMonth} />
        <p className="small muted">각 월말(마지막은 기준일)에 같은 규칙으로 다시 판단해 센 값입니다. {min}명 미만인 달은 점을 그리지 않습니다.</p>
      </div>

      <h3>공정성 점검</h3>
      <p className="muted small">집단별로 협의 후보 이상인 학생의 비율입니다.</p>
      <div className="panel">
        {groups.map(([name, ids]) => (
          <HBar key={name} label={name} value={share(ids)} max={100} suffix="%" hiddenText={`${min}명 미만`} />
        ))}
      </div>
    </section>
  );
}
