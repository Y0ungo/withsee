// 담임 첫 화면: 우리 반 살펴볼 학생.
// 설계안 '교사 화면 설계': 맨 위 즉시 확인 띠는 있을 때만, 협의 후보 카드 최대 5개, 나머지 명단은 접어 둔다.
// 순서는 점수 대신 결정 규칙의 순서 (즉시 확인 → 협의 후보: 겹친 영역 많은 순, 같으면 이어진 주 긴 순 → 단일 사업).
import { useStore } from "../state/store";
import { AttentionFacts } from "../components/attention";
import { findGaps } from "../engine/gaps";
import { StudentCard, reasonLine } from "../components/card";
import { AreaChips, Empty, LevelBadge, useStudents } from "../components/ui";

const MAX_CARDS = 5;

export function HomeroomHome() {
  const { state, dispatch, rules, judgements, attention } = useStore();
  const { homeroom, byId } = useStudents();
  if (!homeroom.length)
    return (
      <Empty>
        아직 불러온 자료가 없습니다.{" "}
        <button className="link" onClick={() => dispatch({ type: "go", menu: "import" })}>
          자료 불러오기
        </button>
      </Empty>
    );
  const mine = new Set(homeroom.map((s) => s.id));
  const list = judgements.filter((j) => mine.has(j.studentId));
  const crisis = list.filter((j) => j.level === "crisis");
  const candidates = list.filter((j) => j.level === "candidate" || j.level === "referral");
  const single = list.filter((j) => j.level === "single");
  const gaps = list.map((j) => ({ j, items: findGaps(j, state.data, rules, state.asOf) })).filter((g) => g.items.length > 0);
  const noticed = [...attention].filter(([id, a]) => mine.has(id) && a.status === "ready");
  const open = (id: string) => dispatch({ type: "go", menu: "student", student: id });

  return (
    <section>
      <div className="stat-tiles">
        <div className="stat crisis">
          <span>즉시 확인</span>
          <strong>
            {crisis.length}
            <small>명</small>
          </strong>
        </div>
        <div className="stat candidate">
          <span>협의 후보</span>
          <strong>
            {candidates.length}
            <small>명</small>
          </strong>
        </div>
        <div className="stat">
          <span>기존 단일 사업</span>
          <strong>
            {single.length}
            <small>명</small>
          </strong>
        </div>
        <div className="stat">
          <span>우리 반 전체</span>
          <strong>
            {list.length}
            <small>명</small>
          </strong>
        </div>
      </div>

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

      {noticed.length > 0 && (
        <>
          <h3>선생님들이 마음에 걸려 하는 학생</h3>
          <div className="cards">
            {noticed.map(([id, a]) => (
              <article key={id} className="card">
                <header>
                  <strong className="card-name">
                    {byId.get(id)?.number}번 {byId.get(id)?.name}
                  </strong>
                </header>
                <AttentionFacts a={a} />
                {state.agenda[id] ? (
                  <p className="meta">✓ 협의 요청함</p>
                ) : state.marks[id]?.verdict === "watch" ? (
                  <p className="meta">더 지켜보는 중</p>
                ) : state.marks[id]?.verdict === "disagree" ? (
                  <p className="meta">해당 없음으로 답함</p>
                ) : null}
                <button className="secondary card-cta" onClick={() => open(id)}>
                  살펴보기
                </button>
              </article>
            ))}
          </div>
        </>
      )}

      <h3>협의 후보</h3>
      {candidates.length === 0 ? (
        <p className="muted">지금은 협의 후보가 없습니다.</p>
      ) : (
        <div className="cards">
          {candidates.slice(0, MAX_CARDS).map((j) => (
            <StudentCard key={j.studentId} j={j} simple onOpen={() => open(j.studentId)}>
              {state.agenda[j.studentId] ? (
                <p className="meta">✓ 협의 요청함</p>
              ) : state.marks[j.studentId]?.verdict === "watch" ? (
                <p className="meta">더 지켜보는 중</p>
              ) : null}
            </StudentCard>
          ))}
        </div>
      )}
      {candidates.length > MAX_CARDS && <p className="small muted">나머지 {candidates.length - MAX_CARDS}명은 아래 전체 명단에 있습니다.</p>}

      {gaps.length > 0 && (
        <details>
          <summary>놓친 지원 확인 ({gaps.length}명)</summary>
          <table>
            <thead>
              <tr>
                <th>학생</th>
                <th>확인할 지원</th>
              </tr>
            </thead>
            <tbody>
              {gaps.map(({ j, items }) => (
                <tr key={j.studentId} className="clickable" onClick={() => open(j.studentId)}>
                  <td>
                    {byId.get(j.studentId)?.number}번 {byId.get(j.studentId)?.name}
                  </td>
                  <td>{items.map((g) => g.label).join(", ")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </details>
      )}

      <details>
        <summary>기존 단일 사업으로 지원할 학생 ({single.length}명)</summary>
        <table>
          <thead>
            <tr>
              <th>학생</th>
              <th>상태</th>
              <th>영역</th>
            </tr>
          </thead>
          <tbody>
            {[...single]
              .sort((x, y) => byId.get(x.studentId)!.number - byId.get(y.studentId)!.number)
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

      <details>
        <summary>전체 명단 ({list.length}명)</summary>
        <table>
          <thead>
            <tr>
              <th>학생</th>
              <th>상태</th>
              <th>영역</th>
            </tr>
          </thead>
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
