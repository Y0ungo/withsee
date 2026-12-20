// 담임 첫 화면: 우리 반 살펴볼 학생.
// 설계안 '교사 화면 설계': 맨 위 즉시 확인 띠는 있을 때만, 협의 후보 카드 최대 5개, 나머지 명단은 접어 둔다.
// 순서는 점수 대신 결정 규칙의 순서 (즉시 확인 → 협의 후보: 겹친 영역 많은 순, 같으면 이어진 주 긴 순 → 단일 사업).
import { useStore } from "../state/store";
import { StudentCard, reasonLine } from "../components/card";
import { AreaChips, Empty, LevelBadge, Source, useStudents } from "../components/ui";

const MAX_CARDS = 5;

export function HomeroomHome() {
  const { state, dispatch, judgements, rules } = useStore();
  const { homeroom, byId } = useStudents();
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
  const list = judgements.filter((j) => mine.has(j.studentId));
  const crisis = list.filter((j) => j.level === "crisis");
  const candidates = list.filter((j) => j.level === "candidate" || j.level === "referral");
  const single = list.filter((j) => j.level === "single");
  const open = (id: string) => dispatch({ type: "go", menu: "student", student: id });

  return (
    <section>
      <h2>우리 반 살펴볼 학생</h2>
      <p className="muted small">
        기준일 {state.asOf}. 함께봄은 순서와 근거만 보여 주고, 협의에 올릴지는 담임이 정합니다.{" "}
        <Source>
          순서: {rules.decision.levels.crisis.label} → 협의 후보(겹친 영역이 많은 순, 같으면 신호가 이어진 주가 긴 순) → {rules.decision.levels.single.label}. 점수를
          매기지 않습니다. 근거: {rules.decision.levels.candidate.source}
        </Source>
      </p>

      {crisis.length > 0 && (
        <div className="crisis-strip" role="alert">
          <strong>⚠ 즉시 확인</strong>
          {crisis.map((j) => (
            <button key={j.studentId} className="link" onClick={() => open(j.studentId)}>
              {byId.get(j.studentId)?.name}: {reasonLine(j)}
            </button>
          ))}
        </div>
      )}

      <h3>협의 후보 {candidates.length > 0 && <span className="muted small">({Math.min(candidates.length, MAX_CARDS)}명)</span>}</h3>
      {candidates.length === 0 ? (
        <p className="muted">지금은 협의 후보가 없습니다.</p>
      ) : (
        <div className="cards">
          {candidates.slice(0, MAX_CARDS).map((j) => (
            <StudentCard key={j.studentId} j={j} onOpen={() => open(j.studentId)} />
          ))}
        </div>
      )}
      {candidates.length > MAX_CARDS && <p className="small muted">나머지 {candidates.length - MAX_CARDS}명은 아래 전체 명단에 있습니다.</p>}

      <details>
        <summary>기존 단일 사업으로 지원할 학생 ({single.length}명)</summary>
        <ul>
          {single.map((j) => (
            <li key={j.studentId}>
              <button className="link" onClick={() => open(j.studentId)}>
                {byId.get(j.studentId)?.number}번 {byId.get(j.studentId)?.name}
              </button>{" "}
              <span className="small">{reasonLine(j)}</span>
            </li>
          ))}
        </ul>
      </details>

      <details>
        <summary>전체 명단 ({list.length}명)</summary>
        <table>
          <tbody>
            {[...list]
              .sort((a, b) => byId.get(a.studentId)!.number - byId.get(b.studentId)!.number)
              .map((j) => (
                <tr key={j.studentId} className="clickable" onClick={() => open(j.studentId)}>
                  <td>
                    {byId.get(j.studentId)?.number}번 {byId.get(j.studentId)?.name}
                  </td>
                  <td>
                    <LevelBadge level={j.level} />
                  </td>
                  <td>
                    <AreaChips j={j} />
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
      </details>
    </section>
  );
}
