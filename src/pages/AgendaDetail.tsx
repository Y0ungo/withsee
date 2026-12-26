// 안건 화면. 역할마다 할 일을 최소로 둔다.
//  - 유관업무 담당자: 의견 한 줄 + [학교 자원 부족] + 학교 밖에서 받는 지원(12/26 보스 결정: 담당자가 협의 전에 기록). 진단·지원은 협의에서 함께 정한다 (학교용 14쪽).
//  - 교감·교장: 결정 하나(선정 / 단일 사업 / 센터 의뢰 / 보류). 교장 총괄·교감 조정 (학교용 7·14쪽).
//      선정 → 할 지원에 체크.
//      센터 의뢰 → ① 동의서 확인(학교용 16쪽, 법 제11조제3항) ② 의뢰서 확인(학생 정보·변화양상·지원 이력·동의 여부, 교육청용 25쪽)
//                 ③ [센터에 보내기] → '센터 접수 대기' → [센터 접수됨]. 접수 뒤 선정·연계는 센터가 한다 (교육청용 18·25쪽).
//  - 실제 전송은 하지 않는다. 의뢰서는 인쇄·복사로 기관 절차에 따라 보내고, 함께봄은 상태만 기록한다.
import { useState } from "react";
import { RESOURCES, SPECIALIST_FIELDS } from "../config";
import { recommend } from "../engine/recommend";
import { checkSupports, currentSupports, outsideOptions } from "../engine/support-check";
import { useStore } from "../state/store";
import { reasonLine } from "../components/card";
import { AreasView, CaseSummaryView, CriteriaView, CurrentSupportsView, RecommendationsView, SupportChecks } from "../components/judgement";
import { Empty, LevelBadge, Notice, studentLabel, useStudents } from "../components/ui";
import { statusText } from "./AgendaList";
import type { AgendaStatus } from "../types";

const DECISIONS: [AgendaStatus, string][] = [
  ["selected", "선정"],
  ["single", "단일 사업"],
  ["referral", "센터 의뢰"],
  ["hold", "보류"],
];

export function AgendaDetail() {
  const { state, dispatch, rules, judgementOf } = useStore();
  const { byId } = useStudents();
  const [opinion, setOpinion] = useState("");
  const items = Object.values(state.agenda);
  const sid = state.selectedStudent && state.agenda[state.selectedStudent] ? state.selectedStudent : items[0]?.studentId;
  if (!sid) return <Empty>아직 올라온 안건이 없습니다.</Empty>;

  const a = state.agenda[sid];
  const s = byId.get(sid)!;
  const j = judgementOf(sid)!;
  const marks = state.marks[sid] ?? {};
  const recs = recommend(j, state.data, RESOURCES, state.asOf, marks);
  const isAdmin = state.role === "admin";
  const field = SPECIALIST_FIELDS.find((f) => f.id === state.specialistField)!;
  // 담당자에게는 자기 영역의 지원만 보인다 (내 영역 신호와 같은 열람 범위)
  const current = currentSupports(sid, state.data, RESOURCES, state.asOf).filter((x) => isAdmin || (!!x.area && field.areas.includes(x.area)));
  const checks = checkSupports(j, current, a.status === "selected" ? a.decidedSupports : [], RESOURCES, rules);
  const update = (patch: Partial<typeof a>) => dispatch({ type: "updateAgenda", studentId: sid, patch });
  const decide = (st: AgendaStatus) => {
    const next = a.status === st ? "requested" : st;
    update({ status: next });
    dispatch({ type: "mark", studentId: sid, patch: { schoolResourceLacking: next === "referral" || (next !== "requested" && !!marks.schoolResourceLacking) } });
  };
  const fieldLabel = (id: string) => SPECIALIST_FIELDS.find((f) => f.id === id)?.label ?? "담당자";

  return (
    <section>
      <div className="toolbar">
        <span className="muted">안건</span>
        <select aria-label="안건 고르기" value={sid} onChange={(e) => dispatch({ type: "go", menu: "agendaDetail", student: e.target.value })}>
          {items.map((x) => (
            <option key={x.studentId} value={x.studentId}>
              {studentLabel(byId.get(x.studentId))}
            </option>
          ))}
        </select>
        <span className="spacer" />
        <span className="badge">{statusText(a)}</span>
      </div>

      <div className="headline">
        <strong>{studentLabel(s)}</strong> <LevelBadge level={j.level} /> <span className="muted">{reasonLine(j)}</span>
      </div>
      {j.crisis.length > 0 && <Notice tone="warn">고위기: {j.crisis.map((c) => c.label).join(", ")}. 수시 협의회 대상입니다.</Notice>}

      <CurrentSupportsView
        title={isAdmin ? "받고 있는 지원" : "내 영역에서 받고 있는 지원"}
        supports={current}
        checks={isAdmin && a.status === "selected" ? [] : checks}
        onRemove={isAdmin ? undefined : (resourceId) => dispatch({ type: "removeOutsideSupport", studentId: sid, resourceId })}
      />

      {/* ───── 담당자: 의견 + 학교 자원 부족 ───── */}
      {!isAdmin && (
        <div className="ask">
          <h2>{field.label} 의견</h2>
          <div className="row">
            <input value={opinion} onChange={(e) => setOpinion(e.target.value)} placeholder="예: 초기 상담 결과 정서 지원이 먼저 필요" />
            <button
              className="primary"
              disabled={!opinion}
              onClick={() => {
                update({ opinions: [...a.opinions, { field: field.id, text: opinion, at: state.asOf }] });
                setOpinion("");
              }}
            >
              남기기
            </button>
          </div>
          <label className="check-row">
            <input
              type="checkbox"
              checked={!!marks.schoolResourceLacking}
              onChange={(e) => dispatch({ type: "mark", studentId: sid, patch: { schoolResourceLacking: e.target.checked } })}
            />
            학교 안에서 지원할 자원이 없거나 부족함
          </label>
          <label className="block">
            학교 밖에서 받는 지원이 있으면 골라 주세요
            <select
              value=""
              onChange={(e) => e.target.value && dispatch({ type: "addOutsideSupport", studentId: sid, resourceId: e.target.value })}
            >
              <option value="">없음 또는 모름</option>
              {outsideOptions(field.areas, current, RESOURCES).map((o) => (
                <option key={o.id} value={o.id}>
                  {o.name}
                </option>
              ))}
            </select>
          </label>
        </div>
      )}

      {/* ───── 교감·교장: 결정 하나 ───── */}
      {isAdmin && (
        <div className="ask">
          <h2>협의 결과</h2>
          <div className="segmented" role="radiogroup" aria-label="협의 결과">
            {DECISIONS.map(([id, label]) => (
              <button key={id} role="radio" aria-checked={a.status === id} className={a.status === id ? "on" : ""} onClick={() => decide(id)}>
                {label}
              </button>
            ))}
          </div>
          {marks.schoolResourceLacking && a.status === "requested" && <p className="small">담당자가 '학교 자원 부족'을 표시했습니다.</p>}

          {a.status === "selected" && (
            <div className="panel">
              <h4>할 지원 고르기</h4>
              {recs
                .filter((r) => r.tier === "school")
                .map((r) => (
                  <label key={r.resourceId} className="check-row">
                    <input
                      type="checkbox"
                      checked={a.decidedSupports.includes(r.resourceId)}
                      onChange={(e) =>
                        update({
                          decidedSupports: e.target.checked ? [...a.decidedSupports, r.resourceId] : a.decidedSupports.filter((x) => x !== r.resourceId),
                        })
                      }
                    />
                    {r.name}
                    {r.alreadyReceiving && <span className="badge receiving">이미 받는 중</span>}
                  </label>
                ))}
              {checks.length > 0 && (
                <>
                  <SupportChecks checks={checks} />
                  <label className="block">
                    겹치거나 많은 지원을 어떻게 할지 (선택)
                    <input
                      value={a.decisionNote ?? ""}
                      onChange={(e) => update({ decisionNote: e.target.value })}
                      placeholder="예: 상담은 한 곳으로 합치고 기초학력 지원은 다음 달부터"
                    />
                  </label>
                </>
              )}
            </div>
          )}

          {a.status === "referral" && (
            <div className="panel">
              <ol className="steps" aria-label="센터 의뢰 순서">
                <li className={a.consent ? "done" : ""}>동의서 확인</li>
                <li className={a.consent ? "done" : ""}>의뢰서 확인</li>
                <li className={a.sentAt ? "done" : ""}>센터에 보내기</li>
                <li className={a.receivedAt ? "done" : ""}>센터 접수</li>
              </ol>
              <label className="check-row">
                <input type="checkbox" checked={a.consent} disabled={!!a.sentAt} onChange={(e) => update({ consent: e.target.checked })} />
                학생·보호자 동의서를 받았습니다
              </label>
              <details>
                <summary>의뢰서 보기</summary>
                <CaseSummaryView student={s} j={j} recs={recs} />
              </details>
              <div className="actions">
                {!a.sentAt ? (
                  <button className="primary large" disabled={!a.consent} onClick={() => update({ sentAt: state.asOf })}>
                    센터에 보내기
                  </button>
                ) : !a.receivedAt ? (
                  <>
                    <span className="badge">{a.sentAt} 보냄 · 접수 대기</span>
                    <button className="secondary" onClick={() => update({ receivedAt: state.asOf })}>
                      센터 접수됨
                    </button>
                  </>
                ) : (
                  <span className="badge receiving">✓ {a.receivedAt} 센터 접수</span>
                )}
              </div>
              {!a.consent && <p className="small muted">동의서를 받은 뒤 보낼 수 있습니다. 아동학대 신고 등 법정 의무는 예외입니다.</p>}
            </div>
          )}
        </div>
      )}

      {a.opinions.length > 0 && (
        <>
          <h3>담당자 의견</h3>
          <ul className="obs-list">
            {a.opinions.map((o, i) => (
              <li key={i}>
                <span className="date">{o.at}</span>
                <span className="badge">{fieldLabel(o.field)}</span>
                <span>{o.text}</span>
              </li>
            ))}
          </ul>
        </>
      )}

      <h3>{isAdmin ? "영역별 신호" : `내 영역 신호`}</h3>
      <AreasView j={j} rules={rules} onlyAreas={isAdmin ? undefined : field.areas} />
      <CriteriaView j={j} rules={rules} />

      <h3>
        추천 지원 <span className="badge">참고</span>
      </h3>
      <RecommendationsView recs={recs} />

      {isAdmin && a.status !== "referral" && (
        <details>
          <summary>회의록 초안 보기</summary>
          <CaseSummaryView student={s} j={j} recs={recs} />
        </details>
      )}
    </section>
  );
}
