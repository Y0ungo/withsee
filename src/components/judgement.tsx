// 판단 결과를 보여 주는 공용 화면 조각: 영역별 지표, 네 기준, 지원 추천, 협의 자료 초안.
// 조건·판단식·출처 쪽수는 rules.json / resources.json에 있다. 화면에는 학생의 사실과 결과만 보인다.
import { AREA_LABEL, type Rules } from "../config";
import { buildCaseSummary, summaryToText } from "../engine/summary";
import { useStore } from "../state/store";
import type { Area, Recommendation, Student, StudentJudgement } from "../types";
import { LevelBadge } from "./ui";
import { RecFeedbackButtons } from "./card";

export function AreasView({ j, rules, onlyAreas }: { j: StudentJudgement; rules: Rules; onlyAreas?: Area[] }) {
  const areas = onlyAreas ? j.areas.filter((a) => onlyAreas.includes(a.area)) : j.areas;
  return (
    <div className="areas">
      {areas.map((a) => (
        <div key={a.area} className={`area-card area-${a.status}`}>
          <h4>
            {AREA_LABEL[a.area]}
            <span className={`badge ${a.status === "on" ? "warn" : ""}`}>
              {a.status === "on" ? "신호 있음" : a.status === "off" ? "신호 없음" : "정보 없음"}
            </span>
          </h4>
          {a.onWeeks.length > 0 && (
            <p className="small muted">
              최근 {rules.weeks.persistenceWindow}주 중 {a.onWeeks.length}주
            </p>
          )}
          <ul>
            {a.indicators.map((i) => (
              <li key={i.id} className={i.on ? "on" : "off"}>
                {i.on ? "● " : "○ "}
                {i.label}
                {i.on && <div className="small muted">{i.basis}</div>}
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

export function CriteriaView({ j }: { j: StudentJudgement; rules?: Rules }) {
  return (
    <div className="criteria">
      {(["persistence", "complexity", "necessity", "other"] as const).map((k) => {
        const c = j.criteria[k];
        return (
          <div key={k} className={`criterion ${c.value ? "met" : ""}`}>
            <strong>
              {c.label.replace(/ [A-Z]$/, "")}
              <span className={`badge ${c.value ? "level-candidate" : "level-none"}`}>{c.value ? "해당" : "해당 없음"}</span>
            </strong>
            {c.reasons.length > 0 && <div className="small">{c.reasons.join(" / ")}</div>}
          </div>
        );
      })}
    </div>
  );
}

const TIER_LABEL = { school: "교내", office: "교육(지원)청 학생맞춤통합지원센터", community: "지역 기관 (센터를 통해 연계)" };

export function RecommendationsView({ recs, j, readOnly = false }: { recs: Recommendation[]; j: StudentJudgement; readOnly?: boolean }) {
  if (!recs.length) return <p className="muted">추천할 지원이 없습니다.</p>;
  const tiers = (["school", "office", "community"] as const).filter((t) => recs.some((r) => r.tier === t));
  return (
    <div>
      {tiers.map((t) => (
        <div key={t} className="tier">
          <h4>{TIER_LABEL[t]}</h4>
          <ol>
            {recs
              .filter((r) => r.tier === t)
              .map((r) => (
                <li key={r.resourceId} className={r.alreadyReceiving ? "receiving" : ""}>
                  <strong>{r.name}</strong>
                  {r.alreadyReceiving && <span className="badge receiving">이미 받는 중</span>}
                  <span className="because">{r.because}</span>
                  {!readOnly && !r.alreadyReceiving && <RecFeedbackButtons studentId={j.studentId} rec={r} />}
                </li>
              ))}
          </ol>
        </div>
      ))}
    </div>
  );
}

// 협의 자료 초안. 항목은 교육청용 25쪽 의뢰서 내용(학생 정보, 변화양상, 지원 이력, 동의여부)을 따른다.
export function CaseSummaryView({ student, j, recs }: { student: Student; j: StudentJudgement; recs: Recommendation[] }) {
  const { state, rules } = useStore();
  const agenda = state.agenda[student.id];
  const sections = buildCaseSummary(student, j, recs, state.data, rules, agenda);
  return (
    <div className="summary">
      <div className="summary-head">
        <LevelBadge level={j.level} />
      </div>
      {sections.map((s) => (
        <div key={s.title}>
          <h4>{s.title}</h4>
          <ul>
            {s.lines.map((l, i) => (
              <li key={i}>{l}</li>
            ))}
          </ul>
        </div>
      ))}
      <div className="actions">
        <button className="secondary" onClick={() => navigator.clipboard?.writeText(summaryToText(sections))}>
          복사
        </button>
        <button className="secondary" onClick={() => window.print()}>
          인쇄
        </button>
      </div>
    </div>
  );
}
