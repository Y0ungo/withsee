// 판단 결과를 보여 주는 공용 화면 조각: 영역별 지표, 네 기준, 지원 추천, 협의 자료 초안.
import { AREA_LABEL, RESOURCES, type Rules } from "../config";
import { buildCaseSummary, summaryToText } from "../engine/summary";
import { useStore } from "../state/store";
import type { Area, Recommendation, Student, StudentJudgement } from "../types";
import { LevelBadge, Source } from "./ui";
import { RecFeedbackButtons } from "./card";

export function AreasView({ j, rules, onlyAreas }: { j: StudentJudgement; rules: Rules; onlyAreas?: Area[] }) {
  const areas = onlyAreas ? j.areas.filter((a) => onlyAreas.includes(a.area)) : j.areas;
  return (
    <div className="areas">
      {areas.map((a) => (
        <div key={a.area} className={`area-card area-${a.status}`}>
          <h4>
            {AREA_LABEL[a.area]}{" "}
            <span className="small">
              {a.status === "on" ? "신호 있음" : a.status === "off" ? "신호 없음" : "정보 없음"}
              {a.onWeeks.length > 0 && ` · 최근 ${rules.weeks.persistenceWindow}주 중 ${a.onWeeks.length}주`}
            </span>
          </h4>
          <ul>
            {a.indicators.map((i) => {
              const def = rules.indicators.find((d) => d.id === i.id)!;
              return (
                <li key={i.id} className={i.on ? "on" : "off"}>
                  <span className="ind-id">{i.id}</span> {i.label}: {i.on ? "켜짐" : "꺼짐"}
                  <div className="small muted">{i.basis}</div>
                  <Source>
                    켜지는 조건: {def.condition} ({def.thresholdSource}). 가이드북 문항: "{def.question}". 근거: {def.source}
                  </Source>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </div>
  );
}

export function CriteriaView({ j, rules }: { j: StudentJudgement; rules: Rules }) {
  const defs = rules.criteria;
  return (
    <div className="criteria">
      {(["persistence", "complexity", "necessity", "other"] as const).map((k) => {
        const c = j.criteria[k];
        return (
          <div key={k} className={`criterion ${c.value ? "met" : ""}`}>
            <strong>
              {c.label}: {c.value ? "1" : "0"}
            </strong>
            <div className="small">{c.reasons.length ? c.reasons.join(" / ") : "해당 없음"}</div>
            <Source>
              판단식: {defs[k].formula}. 근거: {defs[k].source}
            </Source>
          </div>
        );
      })}
    </div>
  );
}

const TIER_LABEL = { school: "교내", office: "교육(지원)청 학생맞춤통합지원센터", community: "지역 기관 (센터를 통해 연계)" };

export function RecommendationsView({ recs, j }: { recs: Recommendation[]; j: StudentJudgement }) {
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
                  {r.name}
                  {r.law && <span className="small muted"> ({r.law})</span>}
                  {r.alreadyReceiving && <span className="badge">이미 받는 중</span>}
                  <span className="small"> ← {r.because}</span> <Source>{r.source}</Source>
                  {!r.alreadyReceiving && <RecFeedbackButtons studentId={j.studentId} rec={r} />}
                </li>
              ))}
          </ol>
        </div>
      ))}
      {j.level !== "referral" && j.level !== "crisis" && (
        <p className="small muted">
          교내 지원을 먼저 보여 줍니다. 학교 내 자원이 없거나 부족하면 담당자·관리자가 표시할 때 교육(지원)청 열이 열립니다.{" "}
          <Source>{RESOURCES.order.emotionFirstNote}. 학교용 16쪽 "중복 지원 최소화".</Source>
        </p>
      )}
    </div>
  );
}

export function CaseSummaryView({ student, j, recs }: { student: Student; j: StudentJudgement; recs: Recommendation[] }) {
  const { state, rules } = useStore();
  const agenda = state.agenda[student.id];
  const sections = buildCaseSummary(student, j, recs, state.data, rules, agenda);
  return (
    <div className="summary">
      <div className="summary-head">
        <LevelBadge level={j.level} />
        <span className="small muted">
          항목은 의뢰서 내용 "학생 정보, 변화양상, 지원 이력, 동의여부"(교육청용 25쪽)를 따릅니다. 학교 안 협의에도 같은 내용을 씁니다.
        </span>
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
