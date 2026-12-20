// 담임 홈: 이번 주 살펴볼 학생.
// 순서는 점수 대신 결정 규칙의 순서 (즉시 확인 → 논의 후보: 겹친 영역 많은 순, 같으면 이어진 주 긴 순 → 단일 사업).
import { useState } from "react";
import { useStore } from "../state/store";
import { AreaChips, Empty, LevelBadge, Source, useStudents } from "../components/ui";

export function HomeroomHome() {
  const { state, dispatch, judgements, rules } = useStore();
  const { homeroom, byId } = useStudents();
  const [showAll, setShowAll] = useState(false);
  if (!homeroom.length)
    return (
      <Empty>
        아직 불러온 자료가 없습니다.{" "}
        <button className="link" onClick={() => dispatch({ type: "go", menu: "import" })}>
          데이터 불러오기
        </button>
      </Empty>
    );
  const mine = new Set(homeroom.map((s) => s.id));
  const list = judgements.filter((j) => mine.has(j.studentId) && (showAll || j.level !== "none"));
  const focus = list.filter((j) => ["crisis", "referral", "candidate"].includes(j.level)).length;

  return (
    <section>
      <h2>살펴볼 학생</h2>
      <p>
        우리 반 {homeroom.length}명 중 <strong>{focus}명</strong>을 먼저 살펴보세요. 기준일 {state.asOf}.{" "}
        <Source>
          {rules.decision.levels.crisis.label}: {rules.decision.levels.crisis.source} / {rules.decision.levels.candidate.label}:{" "}
          {rules.decision.levels.candidate.source} / {rules.decision.levels.single.label}: {rules.decision.levels.single.source}. 점수를 매기지
          않고 규칙 한 줄로 순서를 설명합니다.
        </Source>
      </p>
      <label className="small">
        <input type="checkbox" checked={showAll} onChange={(e) => setShowAll(e.target.checked)} /> 신호 없는 학생도 보기
      </label>
      <table>
        <thead>
          <tr>
            <th>학생</th>
            <th>함께봄 제안</th>
            <th>영역</th>
            <th>이유</th>
            <th>담임 확인</th>
          </tr>
        </thead>
        <tbody>
          {list.map((j) => {
            const s = byId.get(j.studentId)!;
            const v = state.marks[j.studentId]?.verdict;
            return (
              <tr key={j.studentId} className="clickable" onClick={() => dispatch({ type: "go", menu: "student", student: j.studentId })}>
                <td>
                  {s.number}번 {s.name}
                </td>
                <td>
                  <LevelBadge level={j.level} />
                </td>
                <td>
                  <AreaChips j={j} />
                </td>
                <td className="small">{j.levelReason}</td>
                <td className="small">{v === "agree" ? "맞음" : v === "disagree" ? "아님" : "-"}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {list.length === 0 && <Empty>켜진 신호가 있는 학생이 없습니다.</Empty>}
    </section>
  );
}
