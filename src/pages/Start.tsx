// 시작 화면: 역할 고르기. 역할과 메뉴는 roles.json (가이드북 학교용 7쪽 구성원별 역할).
import { ROLES } from "../config";
import { useStore } from "../state/store";
import { Footer } from "../components/footer";
import { LogoMark, RoleIcon } from "../components/logo";

export function Start() {
  const { dispatch } = useStore();
  return (
    <>
      <section className="hero">
        <div className="inner">
          <h1>
            <LogoMark inverse />
            함께봄
          </h1>
          <p>학생맞춤통합지원 업무 도우미</p>
        </div>
      </section>
      <main className="inner start-body">
        <div className="role-grid">
          {ROLES.map((r) => (
            <button key={r.id} className="role-card" onClick={() => dispatch({ type: "setRole", role: r.id })}>
              <span className="ico">
                <RoleIcon role={r.id} />
              </span>
              <strong>{r.label}</strong>
              <span className="who">{r.who}</span>
              <span className="menus">
                {r.menus.map((m) => (
                  <span key={m.id}>{m.label}</span>
                ))}
              </span>
              <span className="go">시작하기 →</span>
            </button>
          ))}
        </div>
      </main>
      <Footer />
    </>
  );
}
