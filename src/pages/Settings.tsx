// 설정: 기준값(가이드북에 수치가 없는 값), 자원표, AI 연결.
import { BASE_RULES, RESOURCES, AREA_LABEL, ROLES, editableParams } from "../config";
import { useStore } from "../state/store";
import { indicatorFeedback } from "../engine/feedback";
import { Legend, SERIES_COLORS, StackBar } from "../components/charts";

// 지표·고위기 신호 번호 → 이름 (화면에는 번호 대신 이름)
const LABEL = new Map<string, string>([
  ...BASE_RULES.indicators.map((i) => [i.id, i.label] as [string, string]),
  ...BASE_RULES.crisis.signals.map((c) => [c.id, c.label] as [string, string]),
]);

export function Settings() {
  const { state, dispatch, rules, judgements } = useStore();
  const feedback = indicatorFeedback(judgements, state.marks).filter((f) => f.on > 0);
  const byName = ROLES.find((r) => r.id === state.role)?.label ?? "교감·교장";
  const base = new Map(editableParams(BASE_RULES).map((p) => [p.key, p.value]));

  return (
    <section>
      <h3>담임 확인으로 기준값 점검</h3>
      <p className="muted small">
        켜진 학생 중 담임이 협의를 요청한 수와 해당 없음으로 본 수입니다. '해당 없음'이 많은 지표는 기준값을 검토해 보세요.
      </p>
      {feedback.length === 0 ? (
        <p className="muted small">아직 켜진 지표가 없습니다.</p>
      ) : (
        <>
          <Legend
            items={[
              { label: "협의 요청", color: SERIES_COLORS[0] },
              { label: "해당 없음", color: SERIES_COLORS[3] },
              { label: "아직 답 없음", color: "#cdd1d5" },
            ]}
          />
          <div className="chart-list">
            {feedback.map((f) => (
              <StackBar
                key={f.id}
                label={f.label}
                parts={[
                  { name: "협의 요청", value: f.agree, color: SERIES_COLORS[0] },
                  { name: "해당 없음", value: f.disagree, color: SERIES_COLORS[3] },
                  { name: "답 없음", value: Math.max(f.on - f.agree - f.disagree, 0), color: "#cdd1d5" },
                ]}
              />
            ))}
          </div>
        </>
      )}

      <h3>판단 기준값</h3>
      <details>
        <summary>기준값 {editableParams(rules).length}개 보기·바꾸기</summary>
        <p className="muted small">값을 바꾸면 이 브라우저에서 바로 다시 판단합니다.</p>
      <table>
        <thead>
          <tr>
            <th>항목</th>
            <th>값</th>
            <th>기본값</th>
          </tr>
        </thead>
        <tbody>
          {editableParams(rules).map((p) => (
            <tr key={p.key} className={p.value !== base.get(p.key) ? "changed" : ""}>
              <td>{p.label}</td>
              <td>
                <input
                  type="number"
                  min={0}
                  value={p.value}
                  onChange={(e) => dispatch({ type: "changeParam", key: p.key, value: Number(e.target.value), by: byName, at: new Date().toISOString() })}
                />
              </td>
              <td className="small muted">{base.get(p.key)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <button className="secondary" onClick={() => dispatch({ type: "resetParams", by: byName, at: new Date().toISOString() })}>
        기본값으로 되돌리기
      </button>
      </details>

      <h3>기준값 변경 기록</h3>
      {state.overrideLog.length === 0 ? (
        <p className="muted small">아직 바꾼 기준값이 없습니다.</p>
      ) : (
        <table>
          <thead>
            <tr>
              <th>언제</th>
              <th>누가</th>
              <th>항목</th>
              <th>이전 → 새 값</th>
            </tr>
          </thead>
          <tbody>
            {[...state.overrideLog].reverse().map((e, i) => (
              <tr key={i}>
                <td className="small">{new Date(e.at).toLocaleString("ko-KR", { month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit" })}</td>
                <td className="small">{e.by}</td>
                <td>{e.label}</td>
                <td>
                  {e.from} → <strong>{e.to}</strong>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <h3>지원 자원표</h3>
      <p className="muted small">
        학교·지역별 실제 기관 이름과 연락처는 <code>src/config/resources.json</code>의 local.entries에 채웁니다.
      </p>
      <table>
        <thead>
          <tr>
            <th>신호</th>
            <th>교내</th>
            <th>교육지원청</th>
            <th>지역 기관 (새 연계는 센터를 통해)</th>
          </tr>
        </thead>
        <tbody>
          {RESOURCES.rows.map((r) => (
            <tr key={r.id}>
              <td>
                {r.triggers.map((t) => LABEL.get(t) ?? t.replace(/^O:/, "")).join(", ")}
                <div className="small muted">{AREA_LABEL[r.area]}</div>
              </td>
              <td className="small">{r.school.map((x) => x.name).join(", ") || "-"}</td>
              <td className="small">{r.office.map((x) => x.name).join(", ") || "-"}</td>
              <td className="small">
                {r.community.map((x) => x.name).join(", ") || "-"}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

    </section>
  );
}
