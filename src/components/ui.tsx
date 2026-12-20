// 여러 화면에서 같이 쓰는 작은 조각들
import { useState, type ReactNode } from "react";
import { AREA_LABEL, DEMO } from "../config";
import { useStore } from "../state/store";
import type { Area, Level, Student, StudentJudgement } from "../types";

export const LEVEL_TEXT: Record<Level, string> = {
  crisis: "즉시 확인",
  referral: "교육(지원)청 의뢰 검토",
  candidate: "협의 후보",
  single: "기존 단일 사업",
  none: "신호 없음",
};

// 색만으로 뜻을 전하지 않도록 아이콘과 글자를 같이 쓴다 (설계안 '교사 화면 설계')
export const LEVEL_ICON: Record<Level, string> = {
  crisis: "⚠",
  referral: "↗",
  candidate: "●",
  single: "○",
  none: "–",
};

export function LevelBadge({ level }: { level: Level }) {
  return (
    <span className={`badge level-${level}`}>
      <span aria-hidden="true">{LEVEL_ICON[level]}</span> {LEVEL_TEXT[level]}
    </span>
  );
}

export function AreaChips({ j }: { j: StudentJudgement }) {
  return (
    <span className="chips">
      {j.areas.map((a) => (
        <span key={a.area} className={`chip area-${a.status}`} title={a.status === "unknown" ? "정보 없음" : undefined}>
          <span aria-hidden="true">{a.status === "on" ? "●" : a.status === "unknown" ? "?" : "○"}</span> {AREA_LABEL[a.area as Area]}
          <span className="sr-only">{a.status === "on" ? " 신호 있음" : a.status === "unknown" ? " 정보 없음" : " 신호 없음"}</span>
        </span>
      ))}
    </span>
  );
}

/** 접었다 펴는 '근거 보기' */
export function Source({ children, label = "근거 보기" }: { children: ReactNode; label?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <span className="source">
      <button type="button" className="link" onClick={() => setOpen(!open)}>
        {open ? "근거 닫기" : label}
      </button>
      {open && <span className="source-body">{children}</span>}
    </span>
  );
}

export function studentLabel(s: Student | undefined, opts: { anonymous?: boolean } = {}) {
  if (!s) return "";
  if (opts.anonymous) return `임시번호 ${s.id}`;
  return `${s.grade}-${s.classNo} ${s.number}번 ${s.name}`;
}

export function useStudents() {
  const { state } = useStore();
  const all = state.data.students;
  const byId = new Map(all.map((s) => [s.id, s]));
  const homeroom = all.filter((s) => s.grade === DEMO.homeroomClass.grade && s.classNo === DEMO.homeroomClass.classNo);
  const taught = all.filter((s) => DEMO.teacherClasses.some((c) => c.grade === s.grade && c.classNo === s.classNo));
  return { all, byId, homeroom, taught };
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className="empty">{children}</div>;
}

export function Notice({ children }: { children: ReactNode }) {
  return <div className="notice">{children}</div>;
}
