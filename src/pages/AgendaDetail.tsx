// 안건 상세.
//  - 유관업무 담당자: 자기 영역 신호를 보고 진단 의견, '학교 내 자원 없음·부족' 표시, 지원 기록을 남긴다.
//  - 교감·교장: 협의 결정(선정 여부, 지원 확정, 동의 확인). 함께봄은 초안만 내고 결정은 사람이 한다.
import { useState } from "react";
import { RESOURCES, SPECIALIST_FIELDS } from "../config";
import { recommend } from "../engine/recommend";
import { useStore } from "../state/store";
import { AreasView, CaseSummaryView, CriteriaView, RecommendationsView } from "../components/judgement";
import { Empty, LevelBadge, Notice, Source, studentLabel, useStudents } from "../components/ui";

export function AgendaDetail() {
  const { state, dispatch, rules, judgementOf } = useStore();
  const { byId } = useStudents();
  const [opinion, setOpinion] = useState("");
  const [log, setLog] = useState("");
  const items = Object.values(state.agenda);
  const sid = state.selectedStudent && state.agenda[state.selectedStudent] ? state.selectedStudent : items[0]?.studentId;
  if (!sid) return <Empty>아직 올라온 안건이 없습니다. 담임 화면에서 협의를 요청하면 여기에 보입니다.</Empty>;

  const a = state.agenda[sid];
  const s = byId.get(sid)!;
  const j = judgementOf(sid)!;
  const marks = state.marks[sid] ?? {};
  const recs = recommend(j, state.data, RESOURCES, state.asOf, marks);
  const isAdmin = state.role === "admin";
  const field = SPECIALIST_FIELDS.find((f) => f.id === state.specialistField)!;
  const update = (patch: Partial<typeof a>) => dispatch({ type: "updateAgenda", studentId: sid, patch });
  const outsideChosen = a.decidedSupports.some((id) => recs.find((r) => r.resourceId === id && r.tier !== "school"));

  return (
    <section>
      <h2>
        {isAdmin ? "협의 결정" : "진단 의견·지원 추천"}{" "}
        <select value={sid} onChange={(e) => dispatch({ type: "go", menu: "agendaDetail", student: e.target.value })}>
          {items.map((x) => (
            <option key={x.studentId} value={x.studentId}>
              {studentLabel(byId.get(x.studentId))}
            </option>
          ))}
        </select>
      </h2>
      <div className="headline">
        <strong>{studentLabel(s)}</strong> <LevelBadge level={j.level} /> <span className="small">{j.levelReason}</span>
      </div>
      {j.crisis.length > 0 && <Notice>고위기 신호: {j.crisis.map((c) => `${c.label}(${c.basis})`).join(", ")}. 수시 협의회 대상입니다.</Notice>}

      <h3>{isAdmin ? "영역별 지표" : `내 영역 신호 (${field.label})`}</h3>
      <AreasView j={j} rules={rules} onlyAreas={isAdmin ? undefined : field.areas} />
      <CriteriaView j={j} rules={rules} />

      <h3>학교 내 자원</h3>
      <label className="block">
        <input
          type="checkbox"
          checked={!!marks.schoolResourceLacking}
          onChange={(e) => dispatch({ type: "mark", studentId: sid, patch: { schoolResourceLacking: e.target.checked } })}
        />{" "}
        학교 내 지원할 수 있는 자원이 없거나 부족함 → 교육(지원)청 의뢰 검토{" "}
        <Source>{rules.decision.levels.referral.source}</Source>
      </label>

      <h3>지원 연계 추천 (초안)</h3>
      <RecommendationsView recs={recs} j={j} />

      {!isAdmin && (
        <>
          <h3>진단 의견</h3>
          <div className="row">
            <input value={opinion} onChange={(e) => setOpinion(e.target.value)} placeholder="예: Wee클래스 초기 상담 결과 정서 지원 우선 필요" />
            <button
              className="primary"
              onClick={() => {
                if (!opinion) return;
                update({ opinions: [...a.opinions, { field: field.id, text: opinion, at: state.asOf }] });
                setOpinion("");
              }}
            >
              의견 남기기
            </button>
          </div>
          <h3>지원 기록</h3>
          <div className="row">
            <input value={log} onChange={(e) => setLog(e.target.value)} placeholder="예: 12/20 1차 상담 실시" />
            <button
              className="secondary"
              onClick={() => {
                if (!log) return;
                update({ supportLog: [...a.supportLog, { field: field.id, text: log, at: state.asOf }] });
                setLog("");
              }}
            >
              기록 추가
            </button>
          </div>
        </>
      )}
      {(a.opinions.length > 0 || a.supportLog.length > 0) && (
        <ul className="small">
          {a.opinions.map((o, i) => (
            <li key={`o${i}`}>
              [의견·{SPECIALIST_FIELDS.find((f) => f.id === o.field)?.label}] {o.at} {o.text}
            </li>
          ))}
          {a.supportLog.map((o, i) => (
            <li key={`l${i}`}>
              [지원·{SPECIALIST_FIELDS.find((f) => f.id === o.field)?.label}] {o.at} {o.text}
            </li>
          ))}
        </ul>
      )}

      {isAdmin && (
        <>
          <h3>협의 결정</h3>
          <p className="small muted">
            지원대상학생 선정과 지원 여부는 학교 구성원 간 협의로 결정합니다 (학교용 14쪽). 함께봄은 기록만 합니다.
          </p>
          <div className="decision">
            {(
              [
                ["selected", "선정"],
                ["single", "단일 사업"],
                ["referral", "의뢰 검토"],
                ["hold", "보류"],
              ] as const
            ).map(([id, label]) => (
              <button key={id} className={a.status === id ? "primary" : "secondary"} onClick={() => update({ status: a.status === id ? "requested" : id })}>
                {a.status === id ? "✓ " : ""}
                {label}
              </button>
            ))}
          </div>
          {(a.status === "selected" || a.status === "referral") && (
            <>
              <h4>확정한 지원</h4>
              {recs.map((r) => (
                <label key={r.resourceId} className="block">
                  <input
                    type="checkbox"
                    checked={a.decidedSupports.includes(r.resourceId)}
                    onChange={(e) =>
                      update({
                        decidedSupports: e.target.checked
                          ? [...a.decidedSupports, r.resourceId]
                          : a.decidedSupports.filter((x) => x !== r.resourceId),
                      })
                    }
                  />{" "}
                  {r.name} <span className="small muted">({r.tier === "school" ? "교내" : r.tier === "office" ? "교육지원청" : "센터를 통해 지역 연계"})</span>
                </label>
              ))}
              <label className="block">
                <input type="checkbox" checked={a.consent} onChange={(e) => update({ consent: e.target.checked })} /> 학생·보호자 동의서
                확인 (개인정보 수집·이용 동의 포함)
              </label>
              {outsideChosen && !a.consent && (
                <Notice>
                  교육(지원)청·센터 등 외부에 의뢰하려면 먼저 학생·보호자 동의가 필요합니다. 동의 전에는 의뢰 자료를 '미완료'로 둡니다. (학교용 16쪽,
                  법 제11조제3항. 아동학대 신고 등 법정 의무는 예외)
                </Notice>
              )}
              <label className="block">
                협의 메모
                <input value={a.decisionNote ?? ""} onChange={(e) => update({ decisionNote: e.target.value })} />
              </label>
            </>
          )}
        </>
      )}

      <h3>{isAdmin ? "회의록·의뢰 자료 초안" : "협의 자료 초안"}</h3>
      <CaseSummaryView student={s} j={j} recs={recs} />
    </section>
  );
}
