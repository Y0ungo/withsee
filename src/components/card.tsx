// 학생 카드. 순서는 설계안 '교사 화면 설계'를 따른다:
// 상태 배지 → 4개 영역 → 이유 한 줄 → 이미 받는 지원 → 추천 지원(맞음/아님/나중에) → [근거 보기]
import { AREA_LABEL, RESOURCES } from "../config";
import { recommend } from "../engine/recommend";
import { useStore } from "../state/store";
import type { Recommendation, RecFeedback, StudentJudgement } from "../types";
import { AreaChips, LevelBadge, Source, studentLabel, useStudents } from "./ui";

/** 이유 한 줄. 예: "학습·진로·복지 신호가 4주째 함께 보임 (지속성·복합성)" */
export function reasonLine(j: StudentJudgement): string {
  if (j.level === "crisis") return `${j.crisis.map((c) => c.label).join(", ")} 정황: 바로 확인이 필요함`;
  const on = j.areas.filter((a) => a.status === "on");
  if (!on.length) return "켜진 신호 없음";
  const weeks = Math.max(...on.map((a) => a.onWeeks.length));
  const met = Object.values(j.criteria)
    .filter((c) => c.value)
    .map((c) => c.label.replace(/ [A-Z]$/, ""));
  const areas = on.map((a) => AREA_LABEL[a.area]).join("·");
  const when = weeks > 0 ? `${weeks}주째 ` : "";
  return `${areas} 신호가 ${when}${on.length > 1 ? "함께 " : ""}보임${met.length ? ` (${met.join("·")})` : ""}`;
}

const FB_LABEL: Record<RecFeedback, string> = { agree: "맞음", disagree: "아님", later: "나중에" };

export function RecFeedbackButtons({ studentId, rec }: { studentId: string; rec: Recommendation }) {
  const { state, dispatch } = useStore();
  const key = `${studentId}:${rec.resourceId}`;
  const cur = state.recFeedback[key];
  if (cur)
    return (
      <span className="fb">
        <span className={`fb-done fb-${cur}`}>{FB_LABEL[cur]}</span>
        <button className="link small" onClick={() => dispatch({ type: "recFeedback", key, value: null })}>
          되돌리기
        </button>
      </span>
    );
  return (
    <span className="fb">
      {(["agree", "disagree", "later"] as const).map((v) => (
        <button key={v} className="mini" onClick={() => dispatch({ type: "recFeedback", key, value: v })}>
          {FB_LABEL[v]}
        </button>
      ))}
    </span>
  );
}

export function StudentCard({ j, onOpen, children }: { j: StudentJudgement; onOpen?: () => void; children?: React.ReactNode }) {
  const { state, rules } = useStore();
  const { byId } = useStudents();
  const s = byId.get(j.studentId);
  const recs = recommend(j, state.data, RESOURCES, state.asOf, state.marks[j.studentId]);
  const receiving = recs.filter((r) => r.alreadyReceiving);
  const suggested = recs.filter((r) => !r.alreadyReceiving).slice(0, 4);
  const onInds = j.areas.flatMap((a) => a.indicators.filter((i) => i.on));

  return (
    <article className={`card card-${j.level}`}>
      <header>
        <LevelBadge level={j.level} />
        <strong className="card-name">{studentLabel(s)}</strong>
        {onOpen && (
          <button className="link small" onClick={onOpen}>
            자세히
          </button>
        )}
      </header>
      <AreaChips j={j} />
      <p className="reason">{reasonLine(j)}</p>
      {receiving.length > 0 && <p className="small">이미 받는 지원: {receiving.map((r) => r.name).join(", ")}</p>}
      {suggested.length > 0 && (
        <ul className="recs">
          {suggested.map((r) => (
            <li key={r.resourceId}>
              <span>
                {r.tier === "school" ? "교내" : r.tier === "office" ? "교육지원청" : "지역(센터 통해)"} · {r.name}
              </span>
              <RecFeedbackButtons studentId={j.studentId} rec={r} />
            </li>
          ))}
        </ul>
      )}
      <Source>
        <span className="small">
          {j.crisis.map((c) => (
            <span key={c.id} className="block">
              {c.id} {c.label}: {c.basis} (교육청용 25쪽)
            </span>
          ))}
          {onInds.map((i) => {
            const def = rules.indicators.find((d) => d.id === i.id)!;
            return (
              <span key={i.id} className="block">
                {i.id} {i.label}: {i.basis}
                {i.onWeeks.length > 0 && ` · 켜진 주: ${[...i.onWeeks].reverse().join(", ")}`} · 근거 {def.source}
              </span>
            );
          })}
          <span className="block">결정 규칙: {j.levelReason} ({rules.decision.levels[j.level]?.source})</span>
        </span>
      </Source>
      {children}
    </article>
  );
}
