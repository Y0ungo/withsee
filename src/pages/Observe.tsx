// 관찰 남기기: 학생을 고르고 눈에 띈 항목 버튼을 누르면 끝. 한 줄 메모는 선택.
// 버튼은 가이드북 학교용 13쪽 「주요 관찰 항목(예시)」. 매번 모든 항목을 체크하게 하지 않는다(같은 쪽 '체크리스트 지양').
import { useState } from "react";
import { AREA_LABEL, OBSERVATION_TAGS, findCrisisWords } from "../config";
import { AREA_IDS, type Area } from "../types";
import { aiEnabled, classifyMemo } from "../ai/claude";
import { useStore } from "../state/store";
import { Empty, Notice, useStudents } from "../components/ui";

const AUTHORS = ["담임", "교과", "보건", "영양", "상담", "진로", "복지"];

export function Observe() {
  const { state, dispatch } = useStore();
  const { homeroom, taught, all } = useStudents();
  const students = state.role === "homeroom" ? homeroom : taught;
  const [sid, setSid] = useState("");
  const [author, setAuthor] = useState(state.role === "homeroom" ? "담임" : "교과");
  const [picked, setPicked] = useState<string[]>([]);
  const [memo, setMemo] = useState("");
  const [ai, setAi] = useState<{ tags: string[]; reason: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [area, setArea] = useState<Area | null>(null);

  if (students.length === 0) return <Empty>아직 불러온 학생 명단이 없습니다. 담임 화면의 '데이터 불러오기'에서 시연 데이터를 불러오세요.</Empty>;

  const crisisWords = findCrisisWords(memo);
  const toggle = (id: string) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));

  async function askAi() {
    setBusy(true);
    setMsg("");
    try {
      const r = await classifyMemo(memo, all.map((s) => s.name));
      setAi(r);
    } catch (e) {
      setMsg(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  function save() {
    if (!sid) return setMsg("학생을 골라 주세요.");
    const tags = picked.length ? picked : memo ? ["memo"] : [];
    if (!tags.length) return setMsg("항목 버튼을 누르거나 메모를 남겨 주세요.");
    tags.forEach((tag, i) =>
      dispatch({
        type: "addObservation",
        obs: {
          obsId: `${Date.now()}-${i}`,
          id: sid,
          date: state.asOf,
          authorRole: author,
          tag,
          note: i === 0 && memo ? memo : undefined,
          aiSuggestion: ai ?? undefined,
        },
      }),
    );
    const crisis = tags.some((t) => OBSERVATION_TAGS.find((x) => x.id === t)?.crisis);
    setMsg(crisis ? "저장했습니다. 고위기 항목이라 교감·교장 화면의 '고위기 경보'에 바로 올라갑니다." : "저장했습니다.");
    setPicked([]);
    setMemo("");
    setAi(null);
  }

  return (
    <section>
      {/* 버튼은 학교용 13쪽 주요 관찰 항목(예시). 고위기 버튼은 교육청용 25쪽 즉시 대응. */}
      <ol className="steps" aria-label="입력 순서">
        <li className={sid ? "done" : ""}>학생 고르기</li>
        <li className={area || picked.length ? "done" : ""}>영역 고르기</li>
        <li className={picked.length || memo ? "done" : ""}>본 것 누르기</li>
        <li>저장</li>
      </ol>

      <div className="panel">
      <div className="row">
        <label>
          학생
          <select value={sid} onChange={(e) => setSid(e.target.value)}>
            <option value="">고르세요</option>
            {students.map((s) => (
              <option key={s.id} value={s.id}>
                {s.grade}-{s.classNo} {s.number}번 {s.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          기록자
          <select value={author} onChange={(e) => setAuthor(e.target.value)}>
            {AUTHORS.map((a) => (
              <option key={a}>{a}</option>
            ))}
          </select>
        </label>
      </div>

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
              <span className="small muted"> · {t.place}</span>
            </button>
          ))}
        </div>
      )}
      {picked.length > 0 && (
        <p className="small">
          고른 항목: {picked.map((id) => OBSERVATION_TAGS.find((t) => t.id === id)?.label).join(", ")}
        </p>
      )}
      </div>
      <div className="panel danger">
      <div className="tag-group crisis">
        <span className="tag-place danger-text">고위기 (즉시 알림)</span>
        {OBSERVATION_TAGS.filter((t) => t.crisis).map((t) => (
          <button key={t.id} className={`tag danger ${picked.includes(t.id) ? "on" : ""}`} onClick={() => toggle(t.id)}>
            {t.label}
          </button>
        ))}
      </div>

      </div>
      <label className="block">
        한 줄 메모 (선택)
        <input value={memo} onChange={(e) => setMemo(e.target.value)} placeholder="예: 요즘 점심에 혼자 있음" />
      </label>
      {crisisWords.length > 0 && (
        <Notice tone="warn">
          메모에 '{crisisWords.join(", ")}' 낱말이 있습니다. 고위기 상황이면 위의 고위기 버튼을 눌러 주세요.
        </Notice>
      )}
      {memo && aiEnabled() && (
        <button className="secondary" disabled={busy} onClick={askAi}>
          {busy ? "분류 중…" : "AI로 항목 제안받기 (이름은 보내지 않음)"}
        </button>
      )}
      {ai && (
        <div className="ai-box">
          <strong>AI 제안</strong> {ai.reason}
          <div>
            {ai.tags.length === 0 && <span className="muted">해당 항목 없음</span>}
            {ai.tags.map((t) => {
              const tag = OBSERVATION_TAGS.find((x) => x.id === t);
              return (
                <button key={t} className={`tag ${picked.includes(t) ? "on" : ""}`} onClick={() => toggle(t)}>
                  {picked.includes(t) ? "✓ " : "+ "}
                  {tag?.label ?? t}
                </button>
              );
            })}
          </div>
          <span className="muted small">제안은 누르기 전까지 반영되지 않습니다. 맞는 것만 골라 주세요.</span>
        </div>
      )}

      <div className="actions">
        <button className="primary" onClick={save}>
          저장
        </button>
        {msg && <span className="msg">{msg}</span>}
      </div>
    </section>
  );
}
