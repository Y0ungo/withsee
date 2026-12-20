import { ROLES } from "../config";
import { useStore } from "../state/store";

export function Start() {
  const { dispatch } = useStore();
  return (
    <div className="start">
      <h1>함께봄</h1>
      <p className="lead">
        흩어진 학생 기록을 모아 복합적 어려움의 신호를 찾고, 학생맞춤통합지원 논의에 올릴 학생과 연계할 지원을 제안합니다.
      </p>
      <p className="muted">시연본은 로그인 대신 역할을 골라 각 역할의 화면을 봅니다. 화면 위 '역할 바꾸기'로 언제든 바꿀 수 있습니다.</p>
      <div className="role-grid">
        {ROLES.map((r) => (
          <button key={r.id} className="role-card" onClick={() => dispatch({ type: "setRole", role: r.id })}>
            <strong>{r.label}</strong>
            <span>{r.who}</span>
            <span className="muted small">{r.menus.map((m) => m.label).join(" · ")}</span>
          </button>
        ))}
      </div>
      <p className="muted small">
        근거: 「2026 학생맞춤통합지원 가이드북(학교용)」 7쪽 구성원별 역할. 운영 단계 중 관찰·발견, 통합진단, 통합지원을 다룹니다.
      </p>
    </div>
  );
}
