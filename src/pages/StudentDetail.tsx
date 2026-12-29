// 담임의 '학생 살펴보기'.
// 담임이 정할 것은 하나: "이 학생을 협의에 올릴까요?" → [협의 요청] [더 지켜보기] [해당 없음].
//  - 모든 교사가 협의를 요청할 수 있고(담임은 여기, 다른 교사는 '관찰 남기기'), 선정·지원은 협의에서 정한다 (학교용 14쪽).
//  - 답은 교사 확인 기록(verdict)으로도 쓴다: 협의 요청=agree, 해당 없음=disagree, 더 지켜보기=watch. 기준값 점검 표에 모인다.
//  - 지원 필요성(N)·기타(O)는 사람만 아는 사정이라 (학교용 15쪽 ➌➍), 함께봄이 협의 후보로 보지 않은 학생을
//    담임이 올리려 할 때만 묻는다. 그 밖에는 '담임이 아는 사정'에 접어 둔다.
//  - 추천 지원은 읽기 전용. 지원 평가는 협의에 참여하는 담당자·관리자가 한다.
import { useState } from "react";
import { RESOURCES, TAG_BY_ID } from "../config";
import type { HumanMarks } from "../types";
import { recommend } from "../engine/recommend";
import { maskForHomeroom } from "../engine/sensitive";
import { useStore } from "../state/store";
import { reasonLine } from "../components/card";
import { TREND_ICON, TREND_TEXT, trendOf } from "../engine/trend";
import { AreasView, CriteriaView, RecommendationsView } from "../components/judgement";
import { DecisionLog, ReasonForm } from "../components/decision-log";
import { canCancel, requesterLabel, requestsOf } from "../engine/request";
import { isFlagged } from "../engine/review";
import { StageBar } from "../components/stage";
import { AttentionFacts } from "../components/attention";
import { Empty, LevelBadge, Notice, useStudents } from "../components/ui";

const STATUS_TEXT = { requested: "협의 대기", selected: "지원대상 선정", single: "기존 단일 사업", referral: "교육(지원)청 의뢰 검토", hold: "보류" };

export function StudentDetail() {
  const { state, dispatch, rules, judgementOf, attention } = useStore();
  const { homeroom, byId } = useStudents();
  const [escalating, setEscalating] = useState(false);
  /** 이유를 묻는 중인 일: '해당 없음' 답 또는 요청 취소 */
  const [stopping, setStopping] = useState<"disagree" | "cancel" | null>(null);
  const sid = state.selectedStudent && byId.has(state.selectedStudent) ? state.selectedStudent : "";
  const back = (
    <button className="link" onClick={() => dispatch({ type: "go", menu: "home" })}>
      ← 우리 반으로
    </button>
  );
  const picker = (
    <select
      aria-label="학생 고르기"
      value={sid}
      onChange={(e) => {
        setEscalating(false);
        setStopping(null);
        dispatch({ type: "go", menu: "student", student: e.target.value });
      }}
    >
      <option value="">학생 고르기</option>
      {homeroom.map((s) => (
        <option key={s.id} value={s.id}>
          {s.number}번 {s.name}
        </option>
      ))}
    </select>
  );
  if (!sid)
    return (
      <section>
        {homeroom.length ? (
          <div className="toolbar">
            {back}
            {picker}
          </div>
        ) : (
          <Empty>먼저 자료를 불러오세요.</Empty>
        )}
      </section>
    );

  const s = byId.get(sid)!;
  const j = judgementOf(sid)!;
  const trend = trendOf(j, state.asOf);
  const marks = state.marks[sid] ?? {};
  const view = maskForHomeroom(j);
  // 추천은 사업 이름만 보여 준다. 근거와 '받는 중' 표시는 원자료를 드러내므로 뺀다
  const recs = recommend(j, state.data, RESOURCES, state.asOf, marks).map((r) => ({ ...r, because: "", alreadyReceiving: false, overlapsWith: [] }));
  const agenda = state.agenda[sid];
  const mark = (patch: Partial<HumanMarks>) => dispatch({ type: "mark", studentId: sid, patch });
  const suggestedOther = s.flags
    .map((f) => rules.criteria.other.suggestFromFlags[f])
    .filter((x): x is string => !!x && !(marks.other ?? []).includes(x));
  const obs = state.data.observations.filter((o) => o.id === sid).sort((a, b) => b.date.localeCompare(a.date));

  // 함께봄이 협의 후보 이상으로 본 학생은 바로 요청, 아니면 담임이 아는 사정을 하나 이상 고른 뒤 요청
  const flagged = isFlagged(j.level);
  // 선생님들의 마음에 걸림이 올라온 학생은 그것이 이유이므로 바로 요청할 수 있다
  const noticed = attention.get(sid)?.status === "ready" ? attention.get(sid) : undefined;
  const log = (action: string, reason?: string) => dispatch({ type: "logDecision", studentId: sid, by: "담임", action, reason });
  const hasOwnReason = !!marks.noImprovement || !!marks.classImpact || (marks.other ?? []).length > 0 || !!marks.memo;
  const request = () => {
    mark({ verdict: "agree" });
    dispatch({ type: "requestAgenda", studentId: sid, by: "담임", urgent: j.level === "crisis" });
    log(j.level === "crisis" ? "긴급 협의 요청" : "협의 요청");
    setEscalating(false);
    setStopping(null);
  };

  const extraMarks = (
    <>
      {rules.teacherMarks.map((m) => (
        <label key={m.id} className="check-row">
          <input type="checkbox" checked={!!marks[m.id]} onChange={(e) => mark({ [m.id]: e.target.checked })} /> {m.label}
        </label>
      ))}
      <div className="tag-group">
        <span className="tag-place">기타 사유</span>
        {rules.criteria.other.options.map((o) => {
          const on = (marks.other ?? []).includes(o);
          return (
            <button
              key={o}
              className={`tag ${on ? "on" : ""}`}
              aria-pressed={on}
              onClick={() => mark({ other: on ? (marks.other ?? []).filter((x) => x !== o) : [...(marks.other ?? []), o] })}
            >
              {o}
            </button>
          );
        })}
      </div>
      {suggestedOther.length > 0 && (
        <p className="small muted">
          학적 표시({s.flags.join(", ")}): '{suggestedOther.join(", ")}'에 해당하는지 확인해 보세요.
        </p>
      )}
      <label className="block">
        메모
        <input value={marks.memo ?? ""} onChange={(e) => mark({ memo: e.target.value })} placeholder="예: 보호자가 최근 야간 근무를 시작함" />
      </label>
    </>
  );

  return (
    <section>
      <div className="toolbar">
        {back}
        <span className="spacer" />
        {picker}
      </div>

      <div className="headline">
        <strong>
          {s.grade}-{s.classNo} {s.number}번 {s.name}
        </strong>
        <LevelBadge level={j.level} />
        <span className="muted">{reasonLine(j)}</span>
        {trend && (
          <span className="small muted">
            최근 4주 {TREND_ICON[trend]} 앞선 4주보다 {TREND_TEXT[trend]}
          </span>
        )}
      </div>
      <StageBar j={j} />

      {/* 근거: 교육청용 25쪽 고위기 즉시 대응, 학교용 14쪽 긴급 사안 수시 협의회, 학교용 33쪽 아동복지법 제3조 */}
      {j.crisis.length > 0 && (
        <Notice tone="warn">
          <strong>즉시 확인이 필요합니다.</strong> {j.crisis.map((c) => c.label).join(", ")}. 교감·담당자와 바로 확인하세요.
        </Notice>
      )}

      {noticed && (
        <div className="panel">
          <h4>선생님들이 마음에 걸려 함</h4>
          <AttentionFacts a={noticed} />
        </div>
      )}

      <div className="ask">
        {agenda ? (
          <>
            <h2>{requestsOf(agenda).some((r) => r.by === "담임") ? "✓ 협의를 요청했습니다" : "✓ 협의 안건에 올라 있습니다"}</h2>
            <p>
              {agenda.requestedAt} 요청 · 현재 <strong>{STATUS_TEXT[agenda.status]}</strong>
            </p>
            {requestsOf(agenda)
              .filter((r) => r.by !== "담임")
              .map((r) => (
                <p key={r.by} className="small">
                  {requesterLabel(r.by)} 요청{r.reason ? `: ${r.reason}` : ""}
                </p>
              ))}
            {/* 담당자 의견이 달린 뒤에는 담임 혼자 안건과 의견을 지울 수 없다 (선정은 협의로 결정, 학교용 14쪽) */}
            {canCancel(agenda, "담임") && (
              <button className="link" onClick={() => setStopping("cancel")}>
                요청 취소
              </button>
            )}
            {stopping === "cancel" && canCancel(agenda, "담임") && (
              <ReasonForm
                key={sid}
                title="요청을 취소하는 이유"
                action="요청 취소하기"
                onSubmit={(reason) => {
                  dispatch({ type: "cancelAgenda", studentId: sid, by: "담임" });
                  log("협의 요청 취소", reason);
                  setStopping(null);
                }}
                onCancel={() => setStopping(null)}
              />
            )}
          </>
        ) : (
          <>
            <h2>이 학생을 협의에 올릴까요?</h2>
            <div className="ask-buttons">
              <button
                className="primary large"
                onClick={() => {
                  setStopping(null);
                  if (flagged || noticed) request();
                  else setEscalating(true);
                }}
              >
                {j.level === "crisis" ? "긴급 협의 요청" : "협의 요청"}
              </button>
              <button
                className={`large ${marks.verdict === "watch" ? "secondary" : ""}`}
                aria-pressed={marks.verdict === "watch"}
                onClick={() => {
                  setEscalating(false);
                  setStopping(null);
                  if (marks.verdict !== "watch") log("더 지켜보기");
                  mark({ verdict: "watch", stopConfirmedLevel: undefined });
                }}
              >
                {marks.verdict === "watch" ? "✓ " : ""}더 지켜보기
              </button>
              <button
                className={`large ${marks.verdict === "disagree" ? "secondary" : ""}`}
                aria-pressed={marks.verdict === "disagree"}
                onClick={() => {
                  setEscalating(false);
                  if (marks.verdict !== "disagree") setStopping("disagree");
                }}
              >
                {marks.verdict === "disagree" ? "✓ " : ""}해당 없음
              </button>
            </div>
            {stopping === "disagree" && (
              <ReasonForm
                key={sid}
                title={flagged ? "해당 없음으로 보는 이유 (교감·교장이 확인합니다)" : "해당 없음으로 보는 이유"}
                action="남기기"
                onSubmit={(reason) => {
                  mark({ verdict: "disagree", stopConfirmedLevel: undefined });
                  log("해당 없음", reason);
                  setStopping(null);
                }}
                onCancel={() => setStopping(null)}
              />
            )}
            {escalating && (
              <div className="panel">
                <h4>협의에 올리는 이유를 하나 이상 골라 주세요</h4>
                {extraMarks}
                <div className="actions">
                  <button className="primary" disabled={!hasOwnReason} onClick={request}>
                    이 내용으로 협의 요청
                  </button>
                  <button onClick={() => setEscalating(false)}>닫기</button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {!escalating && (
        <details>
          <summary>담임이 아는 사정 (선택)</summary>
          {extraMarks}
        </details>
      )}

      <DecisionLog studentId={sid} />

      <h3>영역별 신호</h3>
      <p className="small muted">교육급여·위클래스·보건실·학교폭력·검사 원자료는 보이지 않습니다. 필요하면 담당자와 확인하세요.</p>
      <AreasView j={view} rules={rules} />
      <CriteriaView j={view} rules={rules} />

      <h3>추천 지원 <span className="badge">협의에서 결정</span></h3>
      <RecommendationsView recs={recs} />

      <h3>관찰 기록</h3>
      {obs.length ? (
        <ul className="obs-list">
          {obs.map((o) => (
            <li key={o.obsId}>
              <span className="date">{o.date}</span>
              <span className="badge">{o.authorRole}</span>
              <span>
                {TAG_BY_ID[o.tag]?.label ?? "메모"}
                {o.note ? `: ${o.note}` : ""}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <Empty>관찰 기록이 없습니다.</Empty>
      )}
    </section>
  );
}
