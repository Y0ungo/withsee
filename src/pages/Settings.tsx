// 설정: 기준값(가이드북에 수치가 없는 값), 자원표, AI 연결.
import { useState } from "react";
import { BASE_RULES, RESOURCES, AREA_LABEL, editableParams } from "../config";
import { DEFAULT_MODEL, getApiKey, getModel, setApiKey, setModel } from "../ai/claude";
import { useStore } from "../state/store";
import { indicatorFeedback } from "../engine/feedback";

// 지표·고위기 신호 번호 → 이름 (화면에는 번호 대신 이름)
const LABEL = new Map<string, string>([
  ...BASE_RULES.indicators.map((i) => [i.id, i.label] as [string, string]),
  ...BASE_RULES.crisis.signals.map((c) => [c.id, c.label] as [string, string]),
]);

export function Settings() {
  const { state, dispatch, rules, judgements } = useStore();
  const feedback = indicatorFeedback(judgements, state.marks).filter((f) => f.on > 0);
  const base = new Map(editableParams(BASE_RULES).map((p) => [p.key, p.value]));
  const [key, setKey] = useState(getApiKey());
  const [model, setModelState] = useState(getModel());
  const [saved, setSaved] = useState("");

  return (
    <section>
      <h3>교사 피드백으로 기준값 점검</h3>
      <p className="muted small">
        담임이 누른 '맞음/아님'을 지표별로 모았습니다. '아님'이 많은 지표는 기준값을 검토해 보세요.
      </p>
      {feedback.length === 0 ? (
        <p className="muted small">아직 켜진 지표가 없습니다.</p>
      ) : (
        <table>
          <thead>
            <tr>
              <th>지표</th>
              <th>켜진 학생</th>
              <th>맞음</th>
              <th>아님</th>
            </tr>
          </thead>
          <tbody>
            {feedback.map((f) => (
              <tr key={f.id} className={f.disagree > f.agree ? "changed" : ""}>
                <td>{f.label}</td>
                <td>{f.on}</td>
                <td>{f.agree}</td>
                <td>{f.disagree}</td>
              </tr>
            ))}
          </tbody>
        </table>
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
                  onChange={(e) => dispatch({ type: "setOverrides", overrides: { ...state.overrides, [p.key]: Number(e.target.value) } })}
                />
              </td>
              <td className="small muted">{base.get(p.key)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <button className="secondary" onClick={() => dispatch({ type: "setOverrides", overrides: {} })}>
        기본값으로 되돌리기
      </button>
      </details>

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
            <th>지역 기관 (센터를 통해)</th>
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

      <h3>생성형 AI 연결 (선택)</h3>
      <p className="muted small">
        관찰 메모를 항목으로 분류할 때만 씁니다. 학생 이름은 보내지 않고, 키는 이 브라우저 탭에만 저장됩니다.
      </p>
      <div className="row">
        <input type="password" value={key} onChange={(e) => setKey(e.target.value)} placeholder="Claude API 키" />
        <input value={model} onChange={(e) => setModelState(e.target.value)} placeholder={DEFAULT_MODEL} />
        <button
          className="primary"
          onClick={() => {
            setApiKey(key.trim());
            setModel(model.trim() || DEFAULT_MODEL);
            setSaved(key.trim() ? "저장했습니다." : "AI 연결을 껐습니다.");
          }}
        >
          저장
        </button>
        {saved && <span className="msg">{saved}</span>}
      </div>
    </section>
  );
}
