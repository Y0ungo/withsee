// 살펴보기: 마음에 걸리는 학생의 이름을 누른다(이유는 선택, 담임만 봄). 함께봄은 겹칠 때만 다른 선생님 한 분께 한 가지를 묻는다.
// 모든 교사는 협의가 필요하다고 보면 교감·교장에게 바로 협의를 요청할 수 있다.
// 본 것을 자세히 적는 것은 선택이다. 급한 일은 기다리지 않고 바로 알린다.
// 항목 버튼은 가이드북 학교용 13쪽 「주요 관찰 항목(예시)」를 줄인 것(일부는 15·32쪽). 모든 항목을 체크하게 하지 않는다(같은 쪽 '체크리스트 지양').
import { useState } from "react";
import { AREA_LABEL, OBSERVATION_TAGS, TAP_REASONS, findCrisisWords } from "../config";
import { AREA_IDS, type Answer, type Area } from "../types";
import { suggestTags } from "../engine/memo";
import { requesterLabel, requestsOf } from "../engine/request";
import { useStore } from "../state/store";
import { Empty, Notice, studentLabel, useStudents } from "../components/ui";

const ANSWERS: Answer["value"][] = ["네", "아니요", "모름"];

export function useMe() {
  const { state } = useStore();
  return state.role === "homeroom" ? "담임" : state.me;
}

export function Observe() {
  const { state, dispatch, rules, attention } = useStore();
  const { homeroom, taught, byId } = useStudents();
  const me = useMe();
  const students = state.role === "homeroom" ? homeroom : taught;
  const [msg, setMsg] = useState("");
  /** 방금 누른 학생. 이 학생의 이유 버튼만 보여 준다 */
  const [last, setLast] = useState("");

  if (students.length === 0) return <Empty>아직 불러온 학생 명단이 없습니다. '자료 담당자' 화면에서 먼저 불러옵니다.</Empty>;

  const mine = new Set(state.flags.filter((f) => f.by === me).map((f) => f.studentId));
  const questions = [...attention].filter(([, a]) => a.status === "asking" && a.question?.to === me);
  const rechecks = [...attention].filter(([id, a]) => a.status === "recheck" && mine.has(id));
  const classes = [...new Set(students.map((s) => `${s.grade}-${s.classNo}`))];

  function tap(studentId: string) {
    const on = mine.has(studentId);
    dispatch({ type: on ? "untap" : "tap", studentId, by: me });
    setLast(on ? "" : studentId);
    const name = byId.get(studentId)?.name;
    // 누른 선생님에게 다른 사람이 눌렀는지, 기록에 변화가 있는지는 알려 주지 않는다
    setMsg(
      on
        ? `${name} 학생 표시를 지웠습니다.`
        : `${name} 학생을 기억해 두겠습니다. 필요하면 다른 선생님께 한 가지를 여쭤보거나, ${rules.attention.recheckDays}일 뒤 다시 여쭤볼게요.`,
    );
  }

  return (
    <section>
      {questions.map(([id, a]) => (
        <div key={id} className="panel ask">
          <p className="muted">{me} 선생님께 드리는 질문 하나</p>
          <h2>
            {byId.get(id)?.name} 학생, {a.question!.text}
          </h2>
          <div className="ask-buttons">
            {ANSWERS.map((value) => (
              <button
                key={value}
                className="large"
                onClick={() => {
                  dispatch({ type: "answer", studentId: id, answer: { to: me, tag: a.question!.tag, value, date: state.asOf } });
                  setMsg("답해 주셔서 고맙습니다. 담임 선생님께 전했습니다.");
                }}
              >
                {value}
              </button>
            ))}
          </div>
          <p className="small muted">잘 모르면 '모름'을 누르세요.</p>
        </div>
      ))}

      {rechecks.map(([id]) => (
        <div key={id} className="panel ask">
          <h2>{studentLabel(byId.get(id))} 학생이 아직 마음에 걸리나요?</h2>
          <div className="ask-buttons">
            <button
              className="primary large"
              onClick={() => {
                dispatch({ type: "keepFlag", studentId: id, by: me });
                setMsg("담임 선생님께 전했습니다.");
              }}
            >
              네, 아직 걸려요
            </button>
            <button
              className="large"
              onClick={() => {
                dispatch({ type: "untap", studentId: id, by: me });
                setMsg("표시를 지웠습니다.");
              }}
            >
              이제 괜찮아요
            </button>
          </div>
        </div>
      ))}

      <div className="panel">
        <h2>마음에 걸리는 학생이 있으면 이름만 눌러 주세요</h2>
        <p className="muted">이유는 골라도 되고 안 골라도 됩니다. 매일 누를 필요도 없습니다. 다시 누르면 취소됩니다.</p>
        {classes.map((c) => (
          <div key={c} className="tag-group">
            <span className="tag-place">{c}</span>
            {students
              .filter((s) => `${s.grade}-${s.classNo}` === c)
              .map((s) => (
                <button key={s.id} className={`tag ${mine.has(s.id) ? "on" : ""}`} aria-pressed={mine.has(s.id)} onClick={() => tap(s.id)}>
                  {s.name}
                </button>
              ))}
          </div>
        ))}
        {mine.has(last) && (
          <div className="tag-group" role="group" aria-label="이유 (선택)">
            <span className="tag-place">{byId.get(last)?.name} · 이유 (선택)</span>
            {TAP_REASONS.map((reason) => {
              const on = state.flags.some((f) => f.studentId === last && f.by === me && f.reasons?.includes(reason));
              return (
                <button
                  key={reason}
                  className={`tag ${on ? "on" : ""}`}
                  aria-pressed={on}
                  onClick={() => dispatch({ type: "toggleReason", studentId: last, by: me, reason })}
                >
                  {reason}
                </button>
              );
            })}
            <span className="hint small muted">안 골라도 저장됩니다. 고른 이유는 담임 선생님만 봅니다.</span>
          </div>
        )}
        <p className="msg" role="status">
          {msg}
        </p>
      </div>

      {state.role === "teacher" && <RequestForm key={me} tapped={mine.has(last) ? last : ""} />}

      <details>
        <summary>본 것을 자세히 남기기 (선택)</summary>
        <DetailForm />
      </details>
      <details className="urgent">
        <summary className="danger-text">자해·학대 의심처럼 급한 일</summary>
        <UrgentForm />
      </details>
    </section>
  );
}

function StudentSelect({ value, onChange }: { value: string; onChange: (id: string) => void }) {
  const { state } = useStore();
  const { homeroom, taught } = useStudents();
  return (
    <label>
      학생{" "}
      <select value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">고르세요</option>
        {(state.role === "homeroom" ? homeroom : taught).map((s) => (
          <option key={s.id} value={s.id}>
            {studentLabel(s)}
          </option>
        ))}
      </select>
    </label>
  );
}

/** 모든 교사의 협의 요청. 교감·교장의 협의 안건으로 바로 간다 (법 제10조제2항, 학교용 14쪽).
 *  이미 다른 사람이 올렸는지, 어떤 신호가 있는지는 알려 주지 않는다. */
function RequestForm({ tapped }: { tapped: string }) {
  const { state, dispatch, judgementOf } = useStore();
  const { byId } = useStudents();
  const me = useMe();
  const [open, setOpen] = useState(false);
  const [sid, setSid] = useState("");
  const [picked, setPicked] = useState<string[]>([]);
  const [text, setText] = useState("");
  const [msg, setMsg] = useState("");
  const crisisWords = findCrisisWords(text);
  const reason = [...picked, text.trim()].filter(Boolean).join(", ");
  const already = !!state.agenda[sid] && requestsOf(state.agenda[sid]).some((r) => r.by === me);

  function send() {
    dispatch({ type: "requestAgenda", studentId: sid, by: me, urgent: judgementOf(sid)?.level === "crisis", reason });
    dispatch({ type: "logDecision", studentId: sid, by: requesterLabel(me), action: "협의 요청", reason });
    setMsg(`${byId.get(sid)?.name} 학생의 협의를 교감·교장에게 요청했습니다.`);
    setOpen(false);
    setSid("");
    setPicked([]);
    setText("");
  }

  return (
    <div className="panel">
      <h2>협의가 필요한 학생이 있나요?</h2>
      <p className="muted">담임이 아니어도 요청할 수 있습니다. 교감·교장에게 바로 갑니다.</p>
      {!open ? (
        <div className="actions">
          <button
            className="primary large"
            onClick={() => {
              setSid(tapped);
              setMsg("");
              setOpen(true);
            }}
          >
            협의 요청
          </button>
          <span className="msg" role="status">
            {msg}
          </span>
        </div>
      ) : (
        <>
          <StudentSelect value={sid} onChange={setSid} />
          <div className="tag-group" role="group" aria-label="요청하는 이유">
            <span className="tag-place">이유</span>
            {TAP_REASONS.map((r) => (
              <button
                key={r}
                className={`tag ${picked.includes(r) ? "on" : ""}`}
                aria-pressed={picked.includes(r)}
                onClick={() => setPicked((p) => (p.includes(r) ? p.filter((x) => x !== r) : [...p, r]))}
              >
                {r}
              </button>
            ))}
          </div>
          <label className="block">
            한 줄 설명
            <input value={text} onChange={(e) => setText(e.target.value)} placeholder="예: 수업에 두 주째 참여하지 않고 과제도 내지 않음" />
          </label>
          {crisisWords.length > 0 && (
            <Notice tone="warn">'{crisisWords.join(", ")}' 낱말이 있습니다. 급한 일이면 아래 '급한 일'로 알려 주세요.</Notice>
          )}
          <p className="small muted">이유를 고르거나 적어 주세요. 요청한 사람과 이유는 교감·교장, 담임, 협의에 참여하는 담당자가 봅니다.</p>
          <div className="actions">
            <button className="primary" disabled={!sid || !reason || already} onClick={send}>
              요청하기
            </button>
            <button onClick={() => setOpen(false)}>닫기</button>
            {already && <span className="msg">이미 요청한 학생입니다.</span>}
          </div>
        </>
      )}
    </div>
  );
}

function UrgentForm() {
  const { state, dispatch } = useStore();
  const me = useMe();
  const [sid, setSid] = useState("");
  const [tag, setTag] = useState("");
  const [msg, setMsg] = useState("");
  return (
    <div className="panel danger">
      {/* 고위기 버튼은 교육청용 25쪽 즉시 대응 */}
      <p>다른 확인을 기다리지 않고 교감·교장에게 바로 알립니다.</p>
      <StudentSelect value={sid} onChange={setSid} />
      <div className="tag-group crisis">
        {OBSERVATION_TAGS.filter((t) => t.crisis).map((t) => (
          <button key={t.id} className={`tag danger ${tag === t.id ? "on" : ""}`} aria-pressed={tag === t.id} onClick={() => setTag(t.id)}>
            {t.label}
          </button>
        ))}
      </div>
      <div className="actions">
        <button
          className="primary"
          disabled={!sid || !tag}
          onClick={() => {
            dispatch({ type: "addObservation", obs: { obsId: `${Date.now()}-u`, id: sid, date: state.asOf, authorRole: me, tag } });
            setMsg("교감·교장 화면의 '고위기 경보'에 올렸습니다.");
            setSid("");
            setTag("");
          }}
        >
          바로 알리기
        </button>
        {msg && <span className="msg">{msg}</span>}
      </div>
    </div>
  );
}

function DetailForm() {
  const { state, dispatch } = useStore();
  const me = useMe();
  const [sid, setSid] = useState("");
  const [picked, setPicked] = useState<string[]>([]);
  const [memo, setMemo] = useState("");
  const [msg, setMsg] = useState("");
  const [area, setArea] = useState<Area | null>(null);

  const crisisWords = findCrisisWords(memo);
  const memoTags = suggestTags(memo);
  const toggle = (id: string) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));

  function save() {
    if (!sid) return setMsg("학생을 골라 주세요.");
    const tags = picked.length ? picked : memo ? ["memo"] : [];
    if (!tags.length) return setMsg("항목 버튼을 누르거나 메모를 남겨 주세요.");
    tags.forEach((tag, i) =>
      dispatch({
        type: "addObservation",
        obs: { obsId: `${Date.now()}-${i}`, id: sid, date: state.asOf, authorRole: me, tag, note: i === 0 && memo ? memo : undefined },
      }),
    );
    setMsg("저장했습니다.");
    setPicked([]);
    setMemo("");
  }

  return (
    <div className="panel">
      <StudentSelect value={sid} onChange={setSid} />
      <div className="tag-group">
        <span className="tag-place">영역</span>
        {AREA_IDS.map((a) => (
          <button key={a} className={`tag area-btn ${area === a ? "on" : ""}`} onClick={() => setArea(area === a ? null : a)}>
            {AREA_LABEL[a]}
          </button>
        ))}
      </div>
      {area && (
        <div className="tag-group">
          <span className="tag-place">본 것</span>
          {OBSERVATION_TAGS.filter((t) => t.area === area && !t.crisis).map((t) => (
            <button key={t.id} className={`tag ${picked.includes(t.id) ? "on" : ""}`} onClick={() => toggle(t.id)}>
              {t.label}
            </button>
          ))}
        </div>
      )}
      {picked.length > 0 && <p className="small">고른 항목: {picked.map((id) => OBSERVATION_TAGS.find((t) => t.id === id)?.label).join(", ")}</p>}
      <label className="block">
        한 줄 메모 (선택)
        <input value={memo} onChange={(e) => setMemo(e.target.value)} placeholder="예: 요즘 점심에 혼자 있음" />
      </label>
      {crisisWords.length > 0 && (
        <Notice tone="warn">메모에 '{crisisWords.join(", ")}' 낱말이 있습니다. 급한 일이면 아래 '급한 일'로 알려 주세요.</Notice>
      )}
      {memoTags.length > 0 && (
        <div className="tag-group">
          <span className="tag-place">메모에서 찾은 항목</span>
          {memoTags.map((t) => (
            <button key={t} className={`tag ${picked.includes(t) ? "on" : ""}`} aria-pressed={picked.includes(t)} onClick={() => toggle(t)}>
              {picked.includes(t) ? "✓ " : "+ "}
              {OBSERVATION_TAGS.find((x) => x.id === t)?.label ?? t}
            </button>
          ))}
        </div>
      )}
      <div className="actions">
        <button className="primary" onClick={save}>
          저장
        </button>
        {msg && <span className="msg">{msg}</span>}
      </div>
    </div>
  );
}
