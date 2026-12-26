import { ROLES, SPECIALIST_FIELDS, TEACHERS } from "./config";
import { useStore } from "./state/store";
import { Start } from "./pages/Start";
import { Observe } from "./pages/Observe";
import { MyObservations } from "./pages/MyObservations";
import { HomeroomHome } from "./pages/HomeroomHome";
import { Import } from "./pages/Import";
import { StudentDetail } from "./pages/StudentDetail";
import { AgendaList } from "./pages/AgendaList";
import { AgendaDetail } from "./pages/AgendaDetail";
import { Alerts } from "./pages/Alerts";
import { Stats } from "./pages/Stats";
import { Settings } from "./pages/Settings";
import { LogoMark } from "./components/logo";
import { Footer } from "./components/footer";
import type { SpecialistField } from "./types";

const PAGES: Record<string, () => React.JSX.Element> = {
  observe: Observe,
  myObservations: MyObservations,
  home: HomeroomHome,
  import: Import,
  student: StudentDetail,
  agenda: AgendaList,
  agendaDetail: AgendaDetail,
  alerts: Alerts,
  stats: Stats,
  settings: Settings,
};

// 화면 틀: 유틸리티 바 → 헤더(로고 + 주 메뉴) → 페이지 머리(위치 표시 + 제목) → 본문 → 푸터 (KRDS 헤더·브레드크럼·푸터 구성)
export function App() {
  const { state, dispatch } = useStore();
  const role = ROLES.find((r) => r.id === state.role);

  if (!role) return <Start />;

  const menu = state.menu || role.menus[0].id;
  // 메뉴에 없는 하위 화면(예: 담임의 학생 살펴보기)은 부모 메뉴 아래에 표시한다
  const sub = role.subPages?.[menu];
  const current = role.menus.find((m) => m.id === (sub?.parent ?? menu)) ?? role.menus[0];
  const title = sub?.label ?? current.label;
  const Page = PAGES[menu] ?? (() => <p>준비 중인 화면입니다.</p>);

  return (
    <div className="app">
      <a className="skip" href="#main">
        본문 바로가기
      </a>
      <div className="utility">
        <div className="inner">
          <span>기준일 {state.asOf}</span>
          {role.id === "teacher" && (
            <label>
              선생님
              <select value={state.me} onChange={(e) => dispatch({ type: "setMe", me: e.target.value })}>
                {TEACHERS.filter((t) => t !== "담임").map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
            </label>
          )}
          {role.id === "specialist" && (
            <label>
              담당 영역
              <select
                value={state.specialistField}
                onChange={(e) => dispatch({ type: "setField", field: e.target.value as SpecialistField })}
              >
                {SPECIALIST_FIELDS.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.label}
                  </option>
                ))}
              </select>
            </label>
          )}
          <button className="link" onClick={() => dispatch({ type: "setRole", role: null })}>
            역할 바꾸기
          </button>
        </div>
      </div>
      <header className="header">
        <div className="inner">
          <button className="logo" onClick={() => dispatch({ type: "go", menu: role.menus[0].id })}>
            <LogoMark />
            함께봄
          </button>
          <nav className="gnb" aria-label="주 메뉴">
            {role.menus.map((m) => (
              <button
                key={m.id}
                className={m.id === current.id ? "active" : ""}
                aria-current={m.id === current.id ? "page" : undefined}
                onClick={() => dispatch({ type: "go", menu: m.id })}
              >
                {m.label}
              </button>
            ))}
          </nav>
          <span className="role-chip">{role.label}</span>
        </div>
      </header>
      <div className="page-head">
        <div className="inner">
          <ol className="breadcrumb" aria-label="현재 위치">
            <li>홈</li>
            <li>{role.label}</li>
            {sub ? (
              <li>
                <button className="link" onClick={() => dispatch({ type: "go", menu: current.id })}>
                  {current.label}
                </button>
              </li>
            ) : null}
            <li aria-current="page">{title}</li>
          </ol>
          <h1>{title}</h1>
        </div>
      </div>
      <main id="main" className="content inner">
        <Page />
      </main>
      <Footer />
    </div>
  );
}
