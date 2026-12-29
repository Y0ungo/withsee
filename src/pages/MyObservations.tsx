// 내가 남긴 기록(협의 요청·이름 누름·관찰·답). 모든 교사는 자기가 남긴 것만 보고, 다른 사람의 관찰이나 신호는 보지 않는다.
// 관찰을 남기거나 협의를 요청한 학생은 운영 단계 이름만 보여 준다. 다음 할 일, 결과, 의견은 보이지 않는다 (보스 결정, 2026-12-26).
// 근거: 관찰·발견과 사후관리의 관찰은 모든 구성원의 일 (학교용 7쪽), 최소·필요 범위 정보 공유 (교육청용 23쪽).
import { useState } from "react";
import { TAG_BY_ID } from "../config";
import { ReasonForm } from "../components/decision-log";
import { canCancel, requesterLabel, requestsOf } from "../engine/request";
import { STAGES, stageOf } from "../engine/stage";
import { useStore } from "../state/store";
import { useMe } from "./Observe";
import { Empty, studentLabel, useStudents } from "../components/ui";

export function MyObservations() {
  const { state, dispatch, judgementOf } = useStore();
  const [canceling, setCanceling] = useState("");
  const stageName = (id: string) => {
    const j = judgementOf(id);
    return j ? STAGES[stageOf(j.level, state.agenda[id], state.marks[id]).current] : "";
  };
  const { byId } = useStudents();
  const me = useMe();
  // 로그인이 없으므로 '지금 고른 선생님 이름으로 이 브라우저에서 남긴 것'을 내 기록으로 본다.
  const mine = [
    ...Object.values(state.agenda).flatMap((a) =>
      requestsOf(a)
        .filter((r) => r.by === me)
        .map((r) => ({ key: `r-${a.studentId}`, date: r.at, id: a.studentId, item: "협의 요청", note: r.reason ?? "" })),
    ),
    ...state.flags
      .filter((f) => f.by === me)
      .map((f) => ({ key: `f-${f.studentId}`, date: f.date, id: f.studentId, item: "마음에 걸림", note: "" })),
    ...state.data.observations
      .filter((o) => !o.obsId.startsWith("csv-") && o.authorRole === me)
      .map((o) => ({ key: o.obsId, date: o.date, id: o.id, item: TAG_BY_ID[o.tag]?.label ?? "메모", note: o.note ?? "" })),
  ].sort((a, b) => b.date.localeCompare(a.date));
  if (!mine.length) return <Empty>아직 남긴 기록이 없습니다.</Empty>;
  return (
    <section>
      <table>
        <thead>
          <tr>
            <th>날짜</th>
            <th>학생</th>
            <th>항목</th>
            <th>메모</th>
            <th>학생의 지금 단계</th>
          </tr>
        </thead>
        <tbody>
          {mine.map((o) => (
            <tr key={o.key}>
              <td>{o.date}</td>
              <td>{studentLabel(byId.get(o.id))}</td>
              <td>{o.item}</td>
              <td>{o.note}</td>
              <td>
                {stageName(o.id)}{" "}
                {o.key.startsWith("r-") && canCancel(state.agenda[o.id], me) && (
                  <button className="link" onClick={() => setCanceling(o.id)}>
                    요청 취소
                  </button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {state.agenda[canceling] && canCancel(state.agenda[canceling], me) && (
        <ReasonForm
          key={canceling}
          title={`${byId.get(canceling)?.name} 학생의 협의 요청을 취소하는 이유`}
          action="요청 취소하기"
          onSubmit={(reason) => {
            dispatch({ type: "cancelAgenda", studentId: canceling, by: me });
            dispatch({ type: "logDecision", studentId: canceling, by: requesterLabel(me), action: "협의 요청 취소", reason });
            setCanceling("");
          }}
          onCancel={() => setCanceling("")}
        />
      )}
    </section>
  );
}
