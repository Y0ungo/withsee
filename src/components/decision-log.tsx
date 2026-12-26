// 이유 한 줄 입력과 결정 기록. 로그인이 없는 시연본이라 사람 이름 대신 역할을 남긴다.
import { useState } from "react";
import { useStore } from "../state/store";

export function ReasonForm({ title, action, onSubmit, onCancel }: { title: string; action: string; onSubmit: (reason: string) => void; onCancel: () => void }) {
  const [reason, setReason] = useState("");
  return (
    <div className="panel">
      <h4>{title}</h4>
      <div className="row">
        <input aria-label={title} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="한 줄로 적어 주세요" />
        <button className="primary" disabled={!reason.trim()} onClick={() => onSubmit(reason.trim())}>
          {action}
        </button>
        <button onClick={onCancel}>닫기</button>
      </div>
    </div>
  );
}

export function DecisionLog({ studentId }: { studentId: string }) {
  const { state } = useStore();
  const log = state.decisionLog[studentId] ?? [];
  if (!log.length) return null;
  return (
    <details>
      <summary>결정 기록 ({log.length}건)</summary>
      <ul className="obs-list">
        {[...log].reverse().map((e, i) => (
          <li key={i}>
            <span className="date">{e.at}</span>
            <span className="badge">{e.by}</span>
            <span>
              {e.action}
              {e.reason ? `: ${e.reason}` : ""}
            </span>
          </li>
        ))}
      </ul>
    </details>
  );
}
