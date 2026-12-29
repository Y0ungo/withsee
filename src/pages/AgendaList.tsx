// 협의 안건 첫 화면. 카드마다 버튼 하나: 담당자는 [의견 남기기], 교감·교장은 [협의하기].
// 결정(선정·단일 사업·센터 의뢰·보류)과 센터 의뢰 보내기는 안건 화면에서 한다.
// 결정은 협의에서 사람이 하고, 함께봄은 누른 결과를 기록만 한다 (학교용 14쪽).
import { SPECIALIST_FIELDS } from "../config";
import { useStore } from "../state/store";
import { needsStopReview } from "../engine/review";
import { requesters } from "../engine/request";
import { StudentCard, reasonLine } from "../components/card";
import { Empty, studentLabel, useStudents } from "../components/ui";
import type { AgendaItem } from "../types";

/** 안건 상태 한 단어 */
export function statusText(a: AgendaItem): string {
  if (a.status === "referral") return a.receivedAt ? "센터 접수됨" : a.sentAt ? "센터 접수 대기" : "센터 의뢰 준비";
  return { requested: "협의 대기", selected: "선정", single: "단일 사업", hold: "보류" }[a.status];
}

/** 지금 역할이 볼 수 있는 안건. 담당자는 자기 영역 신호가 있거나 고위기인 안건만 본다 (교육청용 23쪽 최소·필요 범위 정보 공유).
 *  켜진 영역이 없는 안건(교사가 아는 사정으로 올린 학생)은 담당 영역을 정할 수 없어 모든 담당자가 본다. */
export function useVisibleAgenda(): AgendaItem[] {
  const { state, judgementOf } = useStore();
  const field = SPECIALIST_FIELDS.find((f) => f.id === state.specialistField)!;
  return Object.values(state.agenda).filter((a) => {
    if (state.role === "admin") return true;
    const j = judgementOf(a.studentId);
    if (!j) return false;
    const on = j.areas.filter((x) => x.status === "on");
    return j.level === "crisis" || on.length === 0 || on.some((x) => field.areas.includes(x.area));
  });
}

export function AgendaList() {
  const { state, dispatch, judgementOf } = useStore();
  const { byId } = useStudents();
  const isAdmin = state.role === "admin";
  const field = SPECIALIST_FIELDS.find((f) => f.id === state.specialistField)!;
  const items = useVisibleAgenda();
  items.sort((a, b) => Number(b.urgent) - Number(a.urgent) || a.requestedAt.localeCompare(b.requestedAt));
  const crisisNotOnAgenda = isAdmin
    ? [...byId.keys()].map((id) => judgementOf(id)!).filter((j) => j?.level === "crisis" && !state.agenda[j.studentId])
    : [];

  const stopReviews = isAdmin
    ? [...byId.keys()].map((id) => judgementOf(id)!).filter((j) => j && !state.agenda[j.studentId] && needsStopReview(j.level, state.marks[j.studentId]))
    : [];
  const stopReason = (id: string) => [...(state.decisionLog[id] ?? [])].reverse().find((e) => e.action === "해당 없음")?.reason;

  const open = (id: string) => dispatch({ type: "go", menu: "agendaDetail", student: id });

  return (
    <section>
      {!isAdmin && (
        <div className="toolbar">
          <strong>{field.label}</strong>
          <span className="muted">영역 신호가 있는 안건</span>
        </div>
      )}

      {crisisNotOnAgenda.length > 0 && (
        <div className="crisis-strip" role="alert">
          <strong>⚠ 즉시 확인 (아직 안건 아님)</strong>
          {crisisNotOnAgenda.map((j) => (
            <button
              key={j.studentId}
              className="link"
              onClick={() => {
                dispatch({ type: "requestAgenda", studentId: j.studentId, by: "교감", urgent: true });
                dispatch({ type: "logDecision", studentId: j.studentId, by: "교감·교장", action: "긴급 협의에 올림" });
                open(j.studentId);
              }}
            >
              {byId.get(j.studentId)?.name}: {reasonLine(j)} → 수시 협의회 안건으로
            </button>
          ))}
        </div>
      )}

      {/* 이름, 신호 한 줄, 담임의 이유까지만 보인다. 상세 기록은 안건에 오른 뒤 본다 (교육청용 23쪽 최소·필요 범위) */}
      {stopReviews.length > 0 && (
        <div className="panel">
          <h4>담임이 '해당 없음'으로 답한 학생 확인</h4>
          {stopReviews.map((j) => (
            <div key={j.studentId} className="review-row">
              <p>
                <strong>{studentLabel(byId.get(j.studentId))}</strong> {reasonLine(j)}
                <br />
                <span className="muted">담임의 이유: {stopReason(j.studentId) ?? "적지 않음"}</span>
              </p>
              <button
                onClick={() => {
                  dispatch({ type: "mark", studentId: j.studentId, patch: { stopConfirmedLevel: j.level } });
                  dispatch({ type: "logDecision", studentId: j.studentId, by: "교감·교장", action: "'해당 없음' 확인" });
                }}
              >
                확인
              </button>
              <button
                onClick={() => {
                  dispatch({ type: "requestAgenda", studentId: j.studentId, by: "교감", urgent: j.level === "crisis" });
                  dispatch({ type: "logDecision", studentId: j.studentId, by: "교감·교장", action: "협의에 올림" });
                }}
              >
                협의에 올리기
              </button>
            </div>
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
            return (
              <StudentCard key={a.studentId} j={j} simple cta={isAdmin ? "협의하기" : "의견 남기기"} onOpen={() => open(a.studentId)}>
                <p className="meta">
                  <span className={`badge ${a.status === "requested" ? "" : "receiving"}`}>{statusText(a)}</span> {a.urgent ? "긴급 · " : ""}
                  {requesters(a)} 요청
                </p>
              </StudentCard>
            );
          })}
        </div>
      )}
    </section>
  );
}
