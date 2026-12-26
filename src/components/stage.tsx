// 단계 표시줄. 이 학생을 볼 수 있는 역할의 화면에만 둔다 (열람 범위는 roles.json 그대로).
import { STAGES, stageOf } from "../engine/stage";
import { useStore } from "../state/store";
import type { StudentJudgement } from "../types";

export function StageBar({ j }: { j: StudentJudgement }) {
  const { state, attention } = useStore();
  const { current, who, todo } = stageOf(j.level, state.agenda[j.studentId], state.marks[j.studentId], attention.get(j.studentId)?.status === "ready");
  return (
    <div className="stage">
      <ol className="steps" aria-label="운영 단계">
        {STAGES.map((name, i) => (
          <li key={name} className={i < current ? "done" : i === current ? "current" : ""} aria-current={i === current ? "step" : undefined}>
            {name}
            {i < current && <span className="sr-only"> 마침</span>}
          </li>
        ))}
      </ol>
      <p className="stage-next">
        {who ? (
          <>
            다음 할 일 <strong>{who}</strong> {todo}
          </>
        ) : (
          todo
        )}
      </p>
    </div>
  );
}
