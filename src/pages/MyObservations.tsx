// 내가 남긴 기록(이름 누름·관찰·답). 모든 교사는 자기가 남긴 것만 보고, 다른 사람의 관찰이나 신호는 보지 않는다.
// 관찰을 남긴 학생은 운영 단계 이름만 보여 준다. 다음 할 일, 결과, 의견은 보이지 않는다 (보스 결정, 2026-12-26).
// 근거: 관찰·발견과 사후관리의 관찰은 모든 구성원의 일 (학교용 7쪽), 최소·필요 범위 정보 공유 (교육청용 23쪽).
import { TAG_BY_ID } from "../config";
import { STAGES, stageOf } from "../engine/stage";
import { useStore } from "../state/store";
import { useMe } from "./Observe";
import { Empty, studentLabel, useStudents } from "../components/ui";

export function MyObservations() {
  const { state, judgementOf } = useStore();
  const stageName = (id: string) => {
    const j = judgementOf(id);
    return j ? STAGES[stageOf(j.level, state.agenda[id], state.marks[id]).current] : "";
  };
  const { byId } = useStudents();
  const me = useMe();
  // 로그인이 없으므로 '지금 고른 선생님 이름으로 이 브라우저에서 남긴 것'을 내 기록으로 본다.
  const mine = [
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
              <td>{stageName(o.id)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
