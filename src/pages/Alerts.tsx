// 고위기 경보: 고위기 신호(R)가 켜진 학생. 점수 계산 없이 바로 교감·담당자에게 보인다.
import { useStore } from "../state/store";
import { Empty, LevelBadge, studentLabel, useStudents } from "../components/ui";

export function Alerts() {
  const { state, dispatch, judgements } = useStore();
  const { byId } = useStudents();
  const list = judgements.filter((j) => j.level === "crisis");
  return (
    <section>
      {/* 교육청용 25쪽 고위기 즉시 대응, 학교용 14쪽 긴급 사안 수시 협의회 */}
      {list.length === 0 && <Empty>현재 고위기 신호가 없습니다.</Empty>}
      {list.map((j) => {
        const a = state.agenda[j.studentId];
        return (
          <article key={j.studentId} className="alert-card">
            <header>
              <LevelBadge level="crisis" />
              <strong>{studentLabel(byId.get(j.studentId))}</strong>
            </header>
            <ul>
              {j.crisis.map((c) => (
                <li key={c.id}>{c.label}</li>
              ))}
            </ul>
            {/* 확인할 일: 교육청용 25쪽 즉시 대응, 학교용 14쪽 수시 협의회 */}
            <ol className="todo">
              <li>담임·담당자와 사실 확인</li>
              <li>신고 의무 판단</li>
              <li>수시 협의회·센터 연계</li>
            </ol>
            {a ? (
              <button className="secondary" onClick={() => dispatch({ type: "go", menu: "agendaDetail", student: j.studentId })}>
                안건 보기
              </button>
            ) : (
              <button
                className="primary"
                onClick={() => {
                  dispatch({ type: "requestAgenda", studentId: j.studentId, by: "교감", urgent: true });
                  dispatch({ type: "logDecision", studentId: j.studentId, by: "교감·교장", action: "긴급 협의에 올림" });
                  dispatch({ type: "go", menu: "agendaDetail", student: j.studentId });
                }}
              >
                수시 협의회 안건으로 올리기
              </button>
            )}
          </article>
        );
      })}
    </section>
  );
}
