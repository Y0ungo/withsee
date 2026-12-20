import { ROLES, SPECIALIST_FIELDS } from "./config";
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

export function App() {
  const { state, dispatch } = useStore();
  const role = ROLES.find((r) => r.id === state.role);

  if (!role) return <Start />;

  const menu = state.menu || role.menus[0].id;
  const Page = PAGES[menu] ?? (() => <p>준비 중인 화면입니다.</p>);

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand" onClick={() => dispatch({ type: "go", menu: role.menus[0].id })}>
          함께봄
        </div>
        <div className="who">
          <strong>{role.label}</strong>
          {role.id === "specialist" && (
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
          )}
          <span className="muted">· 기준일 {state.asOf}</span>
        </div>
        <button className="switch" onClick={() => dispatch({ type: "setRole", role: null })}>
          역할 바꾸기
        </button>
      </header>
      <div className="layout">
        <nav className="side">
          {role.menus.map((m) => (
            <button
              key={m.id}
              className={m.id === menu ? "active" : ""}
              onClick={() => dispatch({ type: "go", menu: m.id })}
            >
              {m.label}
            </button>
          ))}
          <p className="scope">볼 수 있는 범위: {role.sees}</p>
        </nav>
        <main className="content">
          <Page />
        </main>
      </div>
      <footer className="foot">
        시연용 가상 데이터만 사용합니다. 함께봄은 찾고, 근거를 보여 주고, 초안을 제안할 뿐 결정하지 않습니다. 선정과 지원 결정은
        학교 내 논의절차가 합니다.
      </footer>
    </div>
  );
}
