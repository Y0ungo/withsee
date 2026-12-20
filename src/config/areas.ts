import type { Area } from "../types";

// 4개 지원 영역: 가이드북 학교용 3쪽 「학생맞춤통합지원의 영역」
export const AREAS: { id: Area; label: string; scope: string }[] = [
  { id: "learning", label: "학습·진로", scope: "기초학력 지원, 학업중단 예방, 진로교육, 이주배경 학생 학습지원" },
  { id: "emotion", label: "심리·정서", scope: "Wee 프로젝트 등을 통한 심리·정서 안정, 치유 및 회복 지원" },
  { id: "health", label: "건강·안전", scope: "학교폭력·성폭력·아동학대 피해학생 지원, 건강개선, 특수교육대상자 지원" },
  { id: "welfare", label: "복지", scope: "교육복지우선지원사업, 교육복지안전망, 교육비·교육급여 지원" },
];

export const AREA_LABEL: Record<Area, string> = Object.fromEntries(
  AREAS.map((a) => [a.id, a.label]),
) as Record<Area, string>;
