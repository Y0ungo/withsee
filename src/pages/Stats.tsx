// 학교 통계: 이름 없이 숫자만. 공정성 점검(학적·복지 표시별 비율 비교)도 함께 본다.
import { AREA_LABEL } from "../config";
import { useStore } from "../state/store";
import { Empty } from "../components/ui";
import { LEVEL_TEXT } from "../components/ui";
import type { Level } from "../types";
import { AREA_IDS } from "../types";

export function Stats() {
  const { state, judgements } = useStore();
  if (!judgements.length) return <Empty>불러온 자료가 없습니다.</Empty>;
  const total = judgements.length;
  const levels: Level[] = ["crisis", "referral", "candidate", "single", "none"];
  const flagged = (ids: Set<string>) => {
    const sub = judgements.filter((j) => ids.has(j.studentId));
    const n = sub.filter((j) => j.level !== "none" && j.level !== "single").length;
    return sub.length ? `${n}/${sub.length} (${Math.round((n / sub.length) * 100)}%)` : "-";
  };
  const welfareIds = new Set(state.data.welfare.map((w) => w.id));
  const flagIds = new Set(state.data.students.filter((s) => s.flags.length).map((s) => s.id));
  const all = new Set(judgements.map((j) => j.studentId));
  const others = new Set([...all].filter((id) => !welfareIds.has(id) && !flagIds.has(id)));

  return (
    <section>
      <h2>학교 통계 (이름 없음)</h2>
      <table>
        <tbody>
          {levels.map((l) => (
            <tr key={l}>
              <td>{LEVEL_TEXT[l]}</td>
              <td>{judgements.filter((j) => j.level === l).length}명</td>
            </tr>
          ))}
          <tr>
            <td>전체</td>
            <td>{total}명</td>
          </tr>
        </tbody>
      </table>
      <h3>영역별 신호</h3>
      <table>
        <tbody>
          {AREA_IDS.map((a) => (
            <tr key={a}>
              <td>{AREA_LABEL[a]}</td>
              <td>{judgements.filter((j) => j.areas.find((x) => x.area === a)?.status === "on").length}명</td>
            </tr>
          ))}
        </tbody>
      </table>
      <h3>공정성 점검</h3>
      <p className="muted small">
        논의 후보 이상 비율이 특정 집단에 치우치지 않는지 봅니다. 교육급여 수급이나 이주배경 같은 조건만으로는 신호를 켜지 않도록 규칙을 만들었습니다.
      </p>
      <table>
        <tbody>
          <tr>
            <td>교육복지 대상</td>
            <td>{flagged(welfareIds)}</td>
          </tr>
          <tr>
            <td>학적 표시 있음 (전입·이주배경 등)</td>
            <td>{flagged(flagIds)}</td>
          </tr>
          <tr>
            <td>그 밖의 학생</td>
            <td>{flagged(others)}</td>
          </tr>
        </tbody>
      </table>
    </section>
  );
}
