// 안건 목록. 유관업무 담당자는 자기 영역에 신호가 있는 안건만, 교감·교장은 전체를 본다.
import { SPECIALIST_FIELDS } from "../config";
import { useStore } from "../state/store";
import { AreaChips, Empty, LevelBadge, studentLabel, useStudents } from "../components/ui";

const STATUS = { requested: "협의 대기", selected: "지원대상 선정", notSelected: "미선정" };

export function AgendaList() {
  const { state, dispatch, judgementOf } = useStore();
  const { byId } = useStudents();
  const field = SPECIALIST_FIELDS.find((f) => f.id === state.specialistField)!;
  const items = Object.values(state.agenda).filter((a) => {
    if (state.role !== "specialist") return true;
    const j = judgementOf(a.studentId);
    return !!j && (j.level === "crisis" || j.areas.some((x) => x.status === "on" && field.areas.includes(x.area)));
  });
  items.sort((a, b) => Number(b.urgent) - Number(a.urgent) || a.requestedAt.localeCompare(b.requestedAt));

  return (
    <section>
      <h2>{state.role === "specialist" ? `내 영역 안건 (${field.label})` : "안건 관리"}</h2>
      <p className="muted small">
        담임이 협의를 요청한 학생만 여기에 올라옵니다. 교장·교감이 논의절차를 운영하고, 관련 교직원이 유동적으로 참여합니다 (학교용 14쪽).
      </p>
      {items.length === 0 ? (
        <Empty>아직 올라온 안건이 없습니다.</Empty>
      ) : (
        <table>
          <thead>
            <tr>
              <th>학생</th>
              <th>요청</th>
              <th>함께봄 제안</th>
              <th>영역</th>
              <th>상태</th>
            </tr>
          </thead>
          <tbody>
            {items.map((a) => {
              const j = judgementOf(a.studentId);
              return (
                <tr key={a.studentId} className="clickable" onClick={() => dispatch({ type: "go", menu: "agendaDetail", student: a.studentId })}>
                  <td>
                    {a.urgent && <span className="badge level-crisis">긴급</span>} {studentLabel(byId.get(a.studentId))}
                  </td>
                  <td className="small">
                    {a.requestedAt} {a.requestedBy}
                  </td>
                  <td>{j && <LevelBadge level={j.level} />}</td>
                  <td>{j && <AreaChips j={j} />}</td>
                  <td>{STATUS[a.status]}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </section>
  );
}
