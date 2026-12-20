// 학생 카드. 순서는 설계안 '교사 화면 설계'를 따른다:
// 상태 배지 → 4개 영역 → 이유 한 줄. 카드 하나에 메시지 하나: 추천 지원과 평가 버튼은 상세 화면에만 둔다.
// 지표별 근거 쪽수는 rules.json·resources.json에 있고 화면에는 띄우지 않는다.
import { AREA_LABEL } from "../config";
import { useStore } from "../state/store";
import { TREND_ICON, TREND_TEXT, trendOf } from "../engine/trend";
import type { StudentJudgement } from "../types";
import { AreaChips, LevelBadge, studentLabel, useStudents } from "./ui";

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

export function StudentCard({
  j,
  onOpen,
  children,
  simple = false,
  cta = "살펴보기",
}: {
  j: StudentJudgement;
  onOpen?: () => void;
  children?: React.ReactNode;
  /** 담임용 카드: 아래쪽에 [살펴보기] 버튼과 요청 상태를 보인다 */
  simple?: boolean;
  cta?: string;
}) {
  const { byId } = useStudents();
  const { state } = useStore();
  const trend = trendOf(j, state.asOf);
  const s = byId.get(j.studentId);
  return (
    <article className={`card card-${j.level}`}>
      <header>
        <LevelBadge level={j.level} />
        <strong className="card-name">{studentLabel(s)}</strong>
        {onOpen && !simple && (
          <button className="mini" onClick={onOpen}>
            자세히
          </button>
        )}
      </header>
      <AreaChips j={j} />
      <p className="reason">{reasonLine(j)}</p>
      {trend && (
        <p className="small muted">
          최근 4주 신호: {TREND_ICON[trend]} 앞선 4주보다 {TREND_TEXT[trend]}
        </p>
      )}
      {children}
      {simple && onOpen && (
        <button className="secondary card-cta" onClick={onOpen}>
          {cta}
        </button>
      )}
    </article>
  );
}
