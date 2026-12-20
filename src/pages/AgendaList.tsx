// 협의 안건 첫 화면.
//  - 유관업무 담당자 '내 영역 요청': 자기 영역에 신호가 있는 안건만. [지원 중] [학교 자원 부족] 한 번 누르기.
//  - 교감·교장 '협의 안건': 카드마다 [선정] [단일 사업] [의뢰 검토] [보류]. 회의록 초안은 안건 상세에서 자동으로 만든다.
// 결정은 협의에서 사람이 하고, 함께봄은 누른 결과를 기록만 한다 (학교용 14쪽).
import { SPECIALIST_FIELDS } from "../config";
import { useStore } from "../state/store";
import { StudentCard, reasonLine } from "../components/card";
import { Empty, Source, useStudents } from "../components/ui";
import type { AgendaStatus } from "../types";

const DECISIONS: { id: AgendaStatus; label: string; hint: string }[] = [
  { id: "selected", label: "선정", hint: "지원대상학생으로 선정 (학교용 14쪽)" },
  { id: "single", label: "단일 사업", hint: "교내 단일사업 지원으로 해결 가능한 경우 기존 절차로 (학교용 14쪽)" },
  { id: "referral", label: "의뢰 검토", hint: "학교 노력만으로 해결이 어려우면 교육(지원)청 센터 의뢰 검토 (학교용 16쪽)" },
  { id: "hold", label: "보류", hint: "추가 관찰 후 다시 논의" },
];

export function AgendaList() {
  const { state, dispatch, judgementOf } = useStore();
  const { byId } = useStudents();
  const isAdmin = state.role === "admin";
  const field = SPECIALIST_FIELDS.find((f) => f.id === state.specialistField)!;
  const items = Object.values(state.agenda).filter((a) => {
    if (isAdmin) return true;
    const j = judgementOf(a.studentId);
    return !!j && (j.level === "crisis" || j.areas.some((x) => x.status === "on" && field.areas.includes(x.area)));
  });
  items.sort((a, b) => Number(b.urgent) - Number(a.urgent) || a.requestedAt.localeCompare(b.requestedAt));
  const crisisNotOnAgenda = isAdmin
    ? [...byId.keys()].map((id) => judgementOf(id)!).filter((j) => j?.level === "crisis" && !state.agenda[j.studentId])
    : [];

  const open = (id: string) => dispatch({ type: "go", menu: "agendaDetail", student: id });

  return (
    <section>
      <h2>{isAdmin ? "협의 안건" : `내 영역 요청 (${field.label})`}</h2>
      <p className="muted small">
        담임 등 학교 구성원이 협의를 요청한 학생만 올라옵니다. 교장·교감이 논의절차를 운영하고 관련 교직원이 유동적으로 참여합니다.{" "}
        <Source>학교용 14쪽 "교장･교감이 학생맞춤통합지원 논의절차 운영, 학생의 학습참여를 어렵게 하는 문제와 관련된 교직원 등이 유동적으로 참여"</Source>
      </p>

      {crisisNotOnAgenda.length > 0 && (
        <div className="crisis-strip" role="alert">
          <strong>⚠ 즉시 확인 (아직 안건 아님)</strong>
          {crisisNotOnAgenda.map((j) => (
            <button
              key={j.studentId}
              className="link"
              onClick={() => {
                dispatch({ type: "requestAgenda", studentId: j.studentId, by: "교감", urgent: true });
                open(j.studentId);
              }}
            >
              {byId.get(j.studentId)?.name}: {reasonLine(j)} → 수시 협의회 안건으로
            </button>
          ))}
        </div>
      )}

      {items.length === 0 ? (
        <Empty>아직 올라온 안건이 없습니다.</Empty>
      ) : (
        <div className="cards">
          {items.map((a) => {
            const j = judgementOf(a.studentId);
            if (!j) return null;
            const marks = state.marks[a.studentId] ?? {};
            const supporting = a.supportingFields ?? [];
            return (
              <StudentCard key={a.studentId} j={j} onOpen={() => open(a.studentId)}>
                <p className="small muted">
                  {a.urgent ? "긴급 · " : ""}
                  {a.requestedAt} {a.requestedBy} 요청
                </p>
                {isAdmin ? (
                  <div className="decision" role="group" aria-label="협의 결정">
                    {DECISIONS.map((d) => (
                      <button
                        key={d.id}
                        title={d.hint}
                        className={a.status === d.id ? "primary" : "secondary"}
                        onClick={() => {
                          dispatch({ type: "updateAgenda", studentId: a.studentId, patch: { status: a.status === d.id ? "requested" : d.id } });
                          if (d.id === "referral")
                            dispatch({ type: "mark", studentId: a.studentId, patch: { schoolResourceLacking: a.status !== "referral" } });
                        }}
                      >
                        {a.status === d.id ? "✓ " : ""}
                        {d.label}
                      </button>
                    ))}
                    <button className="link small" onClick={() => open(a.studentId)}>
                      회의록 초안
                    </button>
                  </div>
                ) : (
                  <div className="decision">
                    <button
                      className={supporting.includes(field.id) ? "primary" : "secondary"}
                      onClick={() =>
                        dispatch({
                          type: "updateAgenda",
                          studentId: a.studentId,
                          patch: {
                            supportingFields: supporting.includes(field.id)
                              ? supporting.filter((f) => f !== field.id)
                              : [...supporting, field.id],
                          },
                        })
                      }
                    >
                      {supporting.includes(field.id) ? "✓ " : ""}지원 중
                    </button>
                    <button
                      className={marks.schoolResourceLacking ? "primary" : "secondary"}
                      title="학교 내 지원할 수 있는 자원이 없거나 부족한 경우 (학교용 16쪽)"
                      onClick={() =>
                        dispatch({ type: "mark", studentId: a.studentId, patch: { schoolResourceLacking: !marks.schoolResourceLacking } })
                      }
                    >
                      {marks.schoolResourceLacking ? "✓ " : ""}학교 자원 부족
                    </button>
                  </div>
                )}
              </StudentCard>
            );
          })}
        </div>
      )}
    </section>
  );
}
