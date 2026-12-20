// 담임의 학생 상세: 근거를 먼저 보여 주고, 담임이 맞음/아님·개선 없음 등을 표시하고, 협의를 요청한다.
// 지원 필요성 N과 기타 O는 사람만 알 수 있는 사정이라 함께봄은 묻기만 한다 (학교용 15쪽 ➌➍).
import { RESOURCES, TAG_BY_ID } from "../config";
import type { HumanMarks } from "../types";
import { recommend } from "../engine/recommend";
import { useStore } from "../state/store";
import { AreasView, CaseSummaryView, CriteriaView, RecommendationsView } from "../components/judgement";
import { Empty, LevelBadge, Notice, Source, useStudents } from "../components/ui";

export function StudentDetail() {
  const { state, dispatch, rules, judgementOf } = useStore();
  const { homeroom, byId } = useStudents();
  const sid = state.selectedStudent && byId.has(state.selectedStudent) ? state.selectedStudent : "";
  const picker = (
    <select value={sid} onChange={(e) => dispatch({ type: "go", menu: "student", student: e.target.value })}>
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
        <h2>학생 상세</h2>
        {homeroom.length ? picker : <Empty>먼저 데이터를 불러오세요.</Empty>}
      </section>
    );

  const s = byId.get(sid)!;
  const j = judgementOf(sid)!;
  const marks = state.marks[sid] ?? {};
  const recs = recommend(j, state.data, RESOURCES, state.asOf, marks);
  const agenda = state.agenda[sid];
  const mark = (patch: Partial<HumanMarks>) => dispatch({ type: "mark", studentId: sid, patch });
  const suggestedOther = s.flags
    .map((f) => rules.criteria.other.suggestFromFlags[f])
    .filter((x): x is string => !!x && !(marks.other ?? []).includes(x));
  const obs = state.data.observations.filter((o) => o.id === sid).sort((a, b) => b.date.localeCompare(a.date));

  return (
    <section>
      <h2>
        학생 상세 {picker}
      </h2>
      <div className="headline">
        <strong>
          {s.grade}-{s.classNo} {s.number}번 {s.name}
        </strong>{" "}
        <LevelBadge level={j.level} /> <span className="small">{j.levelReason}</span>
      </div>

      {j.crisis.length > 0 && (
        <Notice>
          <strong>즉시 확인이 필요합니다.</strong> {j.crisis.map((c) => `${c.label}(${c.basis})`).join(", ")}. 이 학생은 점수 분석을 하지
          않았습니다. 학교의 대응 절차와 신고 의무에 따라 교감·담당자와 바로 확인하세요.{" "}
          <Source>교육청용 25쪽 "고위기(자해·학대의심·가출 등)의 경우, 즉시 대응", 학교용 14쪽 "긴급한 사안의 경우 수시 협의회 개최", 학교용 33쪽 아동학대 예방(아동복지법 제3조)</Source>
        </Notice>
      )}

      <h3>1단계: 영역별 지표</h3>
      <AreasView j={j} rules={rules} />

      <h3>2단계: 네 기준</h3>
      <CriteriaView j={j} rules={rules} />

      <h3>담임 확인</h3>
      <div className="marks">
        <div className="row">
          <span>함께봄 제안이</span>
          <button className={marks.verdict === "agree" ? "primary" : "secondary"} onClick={() => mark({ verdict: "agree" })}>
            맞음
          </button>
          <button className={marks.verdict === "disagree" ? "primary" : "secondary"} onClick={() => mark({ verdict: "disagree" })}>
            아님
          </button>
        </div>
        {rules.teacherMarks.map((m) => (
          <label key={m.id} className="block">
            <input type="checkbox" checked={!!marks[m.id]} onChange={(e) => mark({ [m.id]: e.target.checked })} /> {m.label}{" "}
            <span className="small muted">(지원 필요성 N)</span>
          </label>
        ))}
        <div className="block">
          기타 사유 (교사가 직접 지정, 기타 O):{" "}
          {rules.criteria.other.options.map((o) => {
            const on = (marks.other ?? []).includes(o);
            return (
              <button
                key={o}
                className={`tag ${on ? "on" : ""}`}
                onClick={() =>
                  mark({ other: on ? (marks.other ?? []).filter((x) => x !== o) : [...(marks.other ?? []), o] })
                }
              >
                {o}
              </button>
            );
          })}
          {suggestedOther.length > 0 && (
            <div className="small muted">학적 표시({s.flags.join(", ")})로 보아 '{suggestedOther.join(", ")}'에 해당하는지 확인해 보세요. 표시만으로 지정하지 않습니다.</div>
          )}
        </div>
        <label className="block">
          아는 사정 메모
          <input value={marks.memo ?? ""} onChange={(e) => mark({ memo: e.target.value })} placeholder="예: 보호자가 최근 야간 근무를 시작함" />
        </label>
      </div>

      <h3>지원 연계 추천 (초안)</h3>
      <RecommendationsView recs={recs} j={j} />

      <h3>협의 요청</h3>
      {agenda ? (
        <p>
          {agenda.requestedAt}에 협의를 요청했습니다. 현재 상태: {{ requested: "협의 대기", selected: "지원대상 선정", single: "기존 단일 사업", referral: "교육(지원)청 의뢰 검토", hold: "보류" }[agenda.status]}
        </p>
      ) : (
        <div className="actions">
          <button
            className="primary"
            disabled={j.level === "none"}
            onClick={() => dispatch({ type: "requestAgenda", studentId: sid, by: "담임", urgent: j.level === "crisis" })}
          >
            {j.level === "crisis" ? "긴급 협의 요청 (수시 협의회)" : "교감에게 협의 요청"}
          </button>
          <span className="small muted">
            모든 학교 구성원은 선정 요청을 할 수 있습니다. 선정은 교장이 총괄하는 협의에서 합니다.{" "}
            <Source>학교용 14쪽 "모든 학교 구성원이 학생맞춤통합지원이 필요하다고 판단되는 경우 학생 선정 요청 가능", "학교 구성원 간 협의를 통해 지원대상학생 선정 및 지원 여부 결정"</Source>
          </span>
        </div>
      )}

      {j.level !== "none" && (
        <>
          <h3>협의 자료 초안</h3>
          <CaseSummaryView student={s} j={j} recs={recs} />
        </>
      )}

      <h3>관찰 기록</h3>
      {obs.length ? (
        <ul className="small">
          {obs.map((o) => (
            <li key={o.obsId}>
              {o.date} [{o.authorRole}] {TAG_BY_ID[o.tag]?.label ?? "메모"}
              {o.note ? `: ${o.note}` : ""}
            </li>
          ))}
        </ul>
      ) : (
        <p className="muted">관찰 기록 없음</p>
      )}
    </section>
  );
}
