// 내가 남긴 관찰. 모든 교사는 자기가 쓴 관찰만 보고, 다른 사람의 관찰이나 신호는 보지 않는다.
import { TAG_BY_ID } from "../config";
import { useStore } from "../state/store";
import { Empty, studentLabel, useStudents } from "../components/ui";

export function MyObservations() {
  const { state } = useStore();
  const { byId } = useStudents();
  // 시연본에는 로그인이 없으므로 '이 브라우저에서 남긴 관찰'을 내 관찰로 본다.
  const mine = state.data.observations.filter((o) => !o.obsId.startsWith("csv-")).reverse();
  if (!mine.length) return <Empty>아직 이 브라우저에서 남긴 관찰이 없습니다.</Empty>;
  return (
    <section>
      <h2>내가 남긴 관찰</h2>
      <table>
        <thead>
          <tr>
            <th>날짜</th>
            <th>학생</th>
            <th>항목</th>
            <th>메모</th>
          </tr>
        </thead>
        <tbody>
          {mine.map((o) => (
            <tr key={o.obsId}>
              <td>{o.date}</td>
              <td>{studentLabel(byId.get(o.id))}</td>
              <td>{TAG_BY_ID[o.tag]?.label ?? "메모"}</td>
              <td>{o.note}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
