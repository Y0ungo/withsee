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

  const pct = (n: number) => `${Math.round((n / total) * 100)}%`;
  const STAT_CLASS: Partial<Record<Level, string>> = { crisis: "crisis", candidate: "candidate" };

  return (
    <section>
      <div className="stat-tiles">
        {levels.map((l) => (
          <div key={l} className={`stat ${STAT_CLASS[l] ?? ""}`}>
            <span>{LEVEL_TEXT[l]}</span>
            <strong>
              {judgements.filter((j) => j.level === l).length}
              <small>명</small>
            </strong>
          </div>
        ))}
      </div>
      <p className="small muted">전체 {total}명 · 이름 없이 숫자만 보여 줍니다.</p>

      <h3>영역별 신호</h3>
      <div>
        {AREA_IDS.map((a) => {
          const n = judgements.filter((j) => j.areas.find((x) => x.area === a)?.status === "on").length;
          return (
            <div key={a} className="bar-row">
              <span>{AREA_LABEL[a]}</span>
              <span className="bar" aria-hidden="true">
                <span style={{ width: pct(n) }} />
              </span>
              <strong>{n}명</strong>
            </div>
          );
        })}
      </div>

      <h3>공정성 점검</h3>
      <p className="muted small">협의 후보 이상 비율을 집단별로 비교합니다.</p>
      <table>
        <thead>
          <tr>
            <th>집단</th>
            <th>협의 후보 이상 / 인원</th>
          </tr>
        </thead>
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
