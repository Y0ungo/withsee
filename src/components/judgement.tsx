// 판단 결과를 보여 주는 공용 화면 조각: 영역별 지표, 네 기준, 지원 추천, 협의 자료 초안.
// 조건·판단식·출처 쪽수는 rules.json / resources.json에 있다. 화면에는 학생의 사실과 결과만 보인다.
import { AREA_LABEL, type Rules } from "../config";
import { buildCaseSummary, summaryToText } from "../engine/summary";
import type { CurrentSupport, SupportCheck } from "../engine/support-check";
import { useStore } from "../state/store";
import type { Area, Recommendation, Student, StudentJudgement } from "../types";
import { LevelBadge } from "./ui";
import { plain } from "../engine/text";

export function AreasView({ j, rules, onlyAreas }: { j: StudentJudgement; rules: Rules; onlyAreas?: Area[] }) {
  const areas = onlyAreas ? j.areas.filter((a) => onlyAreas.includes(a.area)) : j.areas;
  return (
    <div className="areas">
      {areas.map((a) => {
        const on = a.indicators.filter((i) => i.on);
        return (
          <div key={a.area} className={`area-card area-${a.status}`}>
            <h4>
              {AREA_LABEL[a.area]}
              <span className={`badge ${a.status === "on" ? "warn" : ""}`}>
                {a.status === "on" ? `${a.onWeeks.length}/${rules.weeks.persistenceWindow}주` : a.status === "off" ? "신호 없음" : "정보 없음"}
              </span>
            </h4>
            {on.length > 0 && (
              <ul>
                {on.map((i) => (
                  <li key={i.id} className="on">
                    {i.label}
                    {i.basis && <div className="small muted">{plain(i.basis)}</div>}
                  </li>
                ))}
              </ul>
            )}
          </div>
        );
      })}
    </div>
  );
}

/** 네 선정 기준을 한 줄 알약으로 (학교용 15쪽 ➊~➍) */
export function CriteriaView({ j }: { j: StudentJudgement; rules?: Rules }) {
  return (
    <div className="criteria-pills" aria-label="선정 기준">
      {(["persistence", "complexity", "necessity", "other"] as const).map((k) => {
        const c = j.criteria[k];
        return (
          <span key={k} className={`pill ${c.value ? "met" : ""}`} title={c.reasons.map(plain).join(" / ") || undefined}>
            <span aria-hidden="true">{c.value ? "✓" : "–"}</span> {c.label.replace(/ [A-Z]$/, "")}
            <span className="sr-only">{c.value ? " 해당" : " 해당 없음"}</span>
          </span>
        );
      })}
    </div>
  );
}

// 학교가 이미 연계해 오던 지역 기관은 학교가 직접 활용할 수 있다 (학교용 6·16·29쪽). 새 기관 연계는 센터가 맡는다 (교육청용 25쪽).
const TIER_LABEL = { school: "교내", office: "교육(지원)청 학생맞춤통합지원센터", community: "지역 기관 (새 연계는 센터를 통해)" };

// 추천 지원은 읽기 전용. 어떤 지원을 할지는 교감·교장이 협의 결정에서 고른다 (학교용 7·14쪽).
export function RecommendationsView({ recs }: { recs: Recommendation[]; j?: StudentJudgement }) {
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
                  {r.overlapsWith.length > 0 && <span className="badge">겹침 확인: {r.overlapsWith.join(", ")} 받는 중</span>}
                  <span className="because">{r.because}</span>
                </li>
              ))}
          </ol>
        </div>
      ))}
    </div>
  );
}

/** 받고 있는 지원과 확인할 점. 근거는 engine/support-check.ts */
export function CurrentSupportsView({
  title,
  supports,
  checks,
  onRemove,
}: {
  title: string;
  supports: CurrentSupport[];
  checks: SupportCheck[];
  /** 담당자가 직접 적은 지원을 지울 때 */
  onRemove?: (resourceId: string) => void;
}) {
  if (!supports.length) return null;
  return (
    <div className="panel">
      <h4>
        {title} {supports.length}개
      </h4>
      <div className="row">
        {supports.map((s) => (
          <span key={s.resourceId} className="badge">
            {s.name}
            {s.tier && s.tier !== "school" && " · 학교 밖"}
            {onRemove && s.confirmedOn && (
              <button className="link" aria-label={`${s.name} 지우기`} onClick={() => onRemove(s.resourceId)}>
                지우기
              </button>
            )}
          </span>
        ))}
      </div>
      <SupportChecks checks={checks} />
    </div>
  );
}

export function SupportChecks({ checks }: { checks: SupportCheck[] }) {
  if (!checks.length) return null;
  return (
    <ul className="support-checks" role="status">
      {checks.map((c) => (
        <li key={c.text}>{c.text}</li>
      ))}
    </ul>
  );
}

// 협의 자료 초안. 항목은 교육청용 25쪽 의뢰서 내용(학생 정보, 변화양상, 지원 이력, 동의여부)을 따른다.
export function CaseSummaryView({ student, j, recs }: { student: Student; j: StudentJudgement; recs: Recommendation[] }) {
  const { state, rules } = useStore();
  const agenda = state.agenda[student.id];
  const sections = buildCaseSummary(student, j, recs, state.data, rules, state.asOf, agenda);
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
