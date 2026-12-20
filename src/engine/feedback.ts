// 교사 피드백으로 기준값 점검하기 (사람이 확인하고 고치는 방식, 모델 학습 아님).
// 담임이 '맞음/아님'을 누른 결과를 지표별로 모아, 어느 지표가 '아님'을 많이 만드는지 보여 준다.
// 기준값을 바꿀지는 학교가 협의에서 정하고, 바꾸는 것은 '설정'의 숫자다.
import type { HumanMarks, StudentJudgement } from "../types";

export interface IndicatorFeedback {
  id: string;
  label: string;
  on: number; // 이 지표가 켜진 학생 수
  agree: number;
  disagree: number;
}

export function indicatorFeedback(judgements: StudentJudgement[], marks: Record<string, HumanMarks>): IndicatorFeedback[] {
  const map = new Map<string, IndicatorFeedback>();
  for (const j of judgements) {
    const v = marks[j.studentId]?.verdict;
    for (const a of j.areas)
      for (const i of a.indicators) {
        const f = map.get(i.id) ?? { id: i.id, label: i.label, on: 0, agree: 0, disagree: 0 };
        if (i.on) {
          f.on++;
          if (v === "agree") f.agree++;
          if (v === "disagree") f.disagree++;
        }
        map.set(i.id, f);
      }
  }
  return [...map.values()];
}
