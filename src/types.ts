// 함께봄의 기본 자료형.
// 학생은 모두 임시번호(id)로 다루고, 이름은 화면에 보여 줄 때만 붙인다.

/** 가이드북(학교용 3쪽)의 4개 지원 영역 */
export type Area = "learning" | "emotion" | "health" | "welfare";
export const AREA_IDS: Area[] = ["learning", "emotion", "health", "welfare"];

export type Role = "teacher" | "homeroom" | "specialist" | "admin" | "data";
export type SpecialistField = "counseling" | "welfare" | "basicLiteracy" | "health";

// ---------- 입력 자료 (CSV 한 파일 = 아래 배열 하나) ----------

export interface Student {
  id: string; // 임시번호
  grade: number;
  classNo: number;
  number: number;
  name: string; // 가명. 외부 AI로는 보내지 않는다.
  flags: string[]; // 학적 표시: 전입, 이주배경, 북한배경, 특수교육대상, 경계선지능선별, 의학적진단
}

export interface AttendanceRecord {
  id: string;
  date: string; // YYYY-MM-DD
  kind: "결석" | "지각" | "조퇴" | "결과";
  reason: "질병" | "미인정" | "기타" | "출석인정";
}

export interface AssessmentRecord {
  id: string;
  basicLiteracy: "도달" | "미도달" | "미응시";
  emotionalScreening: "정상" | "관심군" | "우선관리군" | "미응시";
}

export interface AssignmentMissing {
  id: string;
  date: string;
  subject: string;
}

export interface HealthVisit {
  id: string;
  date: string;
}

/** Wee클래스 이용. 날짜만 받고 상담 내용·사유는 받지 않는다. */
export interface WeeVisit {
  id: string;
  date: string;
}

export interface ViolenceCase {
  id: string;
  date: string;
  role: "가해" | "피해" | "관련";
}

export interface WelfareRecord {
  id: string;
  type: string; // 교육급여, 교육비지원, 급식지원 등 (금액은 받지 않음)
}

export interface SupportRecord {
  id: string;
  resourceId: string; // config/resources.json의 자원 id
  start: string;
  end?: string;
  /** 담당자가 협의 전에 확인해 적은 날. 시작일을 모르므로 start에도 이 날을 넣는다 */
  confirmedOn?: string;
}

export interface Observation {
  obsId: string;
  id: string;
  date: string;
  authorRole: string; // 담임, 교과, 보건, 영양, 상담, 복지
  tag: string; // config/observation-tags.json의 id. 메모만 쓰면 "memo"
  note?: string;
  /** 생성형 AI가 메모에서 제안한 관찰 태그. 교사가 확인해야 tag에 반영된다. */
}

export interface Dataset {
  students: Student[];
  attendance: AttendanceRecord[];
  assessments: AssessmentRecord[];
  assignments: AssignmentMissing[];
  healthVisits: HealthVisit[];
  weeVisits: WeeVisit[];
  violence: ViolenceCase[];
  welfare: WelfareRecord[];
  supports: SupportRecord[];
  observations: Observation[];
}

export const emptyDataset = (): Dataset => ({
  students: [],
  attendance: [],
  assessments: [],
  assignments: [],
  healthVisits: [],
  weeVisits: [],
  violence: [],
  welfare: [],
  supports: [],
  observations: [],
});

// ---------- 이름 누르기와 질문 하나 ----------

/** 선생님이 '마음에 걸린다'고 학생 이름을 누른 것. 이유는 받지 않는다. */
export interface Flag {
  studentId: string;
  by: string; // 누른 선생님 (담임·담당자 화면에는 보이지 않는다)
  date: string;
  /** 선택으로 고른 이유. 담임에게만 보인다 */
  reasons?: string[];
  /** 다시 물었을 때 '아직 걸려요'라고 답한 날 */
  kept?: string;
}

export interface Answer {
  to: string; // 질문을 받은 선생님
  tag: string; // 관찰 항목 id
  value: "네" | "아니요" | "모름";
  date: string;
}

// ---------- 판단 결과 ----------

export interface IndicatorResult {
  id: string; // L1, E2 ...
  area: Area;
  label: string;
  on: boolean;
  /** 근거 한 줄 (켜졌을 때) 또는 확인한 내용 */
  basis: string;
  /** 최근 8주 중 이 지표가 켜진 주 (주 시작일) */
  onWeeks: string[];
}

export type AreaStatus = "on" | "off" | "unknown";

export interface AreaResult {
  area: Area;
  status: AreaStatus; // D(d). unknown = 그 영역 자료가 하나도 없음
  indicators: IndicatorResult[];
  onWeeks: string[]; // 영역 지표 중 하나라도 켜진 주
}

export interface CrisisResult {
  id: string;
  label: string;
  basis: string;
}

export interface CriterionResult {
  key: "persistence" | "complexity" | "necessity" | "other";
  label: string;
  value: boolean;
  reasons: string[];
}

export type Level = "crisis" | "referral" | "candidate" | "single" | "none";

/** 사람이 남긴 표시 (담임·담당자·관리자) */
export interface HumanMarks {
  verdict?: "agree" | "disagree" | "watch"; // 담임 답: 협의 요청=agree, 해당 없음=disagree, 더 지켜보기=watch
  /** 교감·교장이 담임의 '해당 없음'을 확인했을 때의 판정 단계 */
  stopConfirmedLevel?: Level;
  noImprovement?: boolean;
  classImpact?: boolean;
  other?: string[]; // 기타 O 사유
  schoolResourceLacking?: boolean; // 담당자·관리자의 '학교 내 자원 없음·부족'
  memo?: string;
}

export interface StudentJudgement {
  studentId: string;
  areas: AreaResult[];
  crisis: CrisisResult[];
  criteria: Record<CriterionResult["key"], CriterionResult>;
  level: Level;
  levelReason: string;
  /** 정렬용: 켜진 영역 수, 신호가 이어진 최장 주 수 */
  areaCount: number;
  streakWeeks: number;
}

export interface Recommendation {
  rowId: string;
  resourceId: string;
  name: string;
  tier: "school" | "office" | "community";
  area: Area;
  law?: string;
  because: string; // 어떤 지표 때문인지
  alreadyReceiving: boolean;
  /** 대상이 겹치는 사업 가운데 이미 받는 것의 이름. 있으면 협의에서 겹침을 확인한다 */
  overlapsWith: string[];
  viaCenter: boolean; // 새 지역 기관 연계는 센터를 통해 (이미 연계해 오던 기관은 학교가 직접, 학교용 6·16·29쪽)
  source: string; // 가이드북 근거 쪽수
}

// ---------- 협의(안건) ----------

/** 협의 결정: 대기 / 선정 / 기존 단일 사업 / 교육(지원)청 의뢰 검토 / 보류 */
export type AgendaStatus = "requested" | "selected" | "single" | "referral" | "hold";

/** 추천 하나에 대한 교사 피드백. 저장만 하고 판단에는 쓰지 않는다. */
export type RecFeedback = "agree" | "disagree" | "later";

/** 학생별 결정 기록 한 줄 */
export interface DecisionEntry {
  at: string;
  by: string; // 역할 이름
  action: string;
  reason?: string;
}

/** 협의 요청 한 건. 요청은 교직원 누구나 할 수 있다 (법 제10조제2항, 학교용 14쪽) */
export interface AgendaRequest {
  by: string; // 담임, 교감, 또는 교사 이름표(국어, 보건 등)
  at: string;
  reason?: string;
}

export interface AgendaItem {
  studentId: string;
  requestedAt: string;
  requestedBy: string;
  /** 협의를 요청한 사람들. 예전에 저장한 안건에는 없다 (engine/request.ts의 requestsOf로 읽는다) */
  requests?: AgendaRequest[];
  urgent: boolean;
  status: AgendaStatus;
  opinions: { field: SpecialistField; text: string; at: string }[];
  decidedSupports: string[]; // resourceId
  consent: boolean; // 학생·보호자 동의 확인. 외부 의뢰 전 필수 (법 제11조제3항)
  supportLog: { field: SpecialistField; text: string; at: string }[];
  /** 겹치거나 몰린 지원을 어떻게 할지 협의에서 정한 내용 한 줄 (교육청용 37쪽 '협의 결과를 기록') */
  decisionNote?: string;
  /** 해당 영역 담당 교사가 학교에 없어 의견 없이 진행하기로 함 */
  noStaff?: boolean;
  /** 협의회 참석자. 교감이 결과와 함께 기록한다 */
  attendees?: string;
  /** 유관업무 담당자가 '지원 중'으로 표시한 분야 (현재 화면에서는 쓰지 않음) */
  supportingFields?: SpecialistField[];
  /** 교육(지원)청 센터에 의뢰서를 보낸 날 (교육청용 25쪽 '학교 접수': 의뢰서) */
  sentAt?: string;
  /** 센터가 접수했다고 학교가 확인한 날 */
  receivedAt?: string;
}
