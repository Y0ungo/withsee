// 시연용 가상 학급 데이터 생성기 (중학교 2학년 3반, 30명).
// 모든 인물과 기록은 가상이다. 특정 학교·지역·개인과 관계없다.
// 실행: npm run sample  →  public/sample/*.csv
//
// 일부러 섞은 사례
//  - S2307 '민준': 학습·진로(수업 결손, 과제 미제출) + 복지(교육급여 + 준비물 미비)가 여러 주 겹침 → 논의 후보
//  - S2318 '서연': 학대 의심 관찰 + 연락 없는 연속 결석 → 고위기 즉시 확인
//  - S2325 '하은': 기초학력 미도달 + 정서 관찰 반복, 이미 Wee클래스와 학교 밖 상담 이용 중 → 논의 후보, 지원 겹침 확인
//  - S2312 '지호': 정서·행동 관심군만 → 기존 단일 사업
//  - S2309 '현우': 보건실 잦은 방문만 → 기존 단일 사업 (보건 상담은 다른 영역과 겹칠 때만 추천)
//  - S2321 '수아': 교육급여 대상이지만 학습 영향 기록 없음 → 신호 없음 (수급 사실만으로 켜지지 않음)
//  - S2303 '도윤': 미인정 지각 2회 (기준 미만) → 신호 없음 (오탐 방지 확인용)
//  - S2320: 준비물 미비 관찰, 교육비 명단에 없음 → 놓친 지원 확인(교육비)
//  - S2328: 학교폭력 피해 1건, 지원 기록 없음 → 놓친 지원 확인(학교폭력)
//  - S2315 '유나': 전입·이주배경 학적 표시 → 신호 없음, '기타' 사유 제안만
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const out = join(dirname(fileURLToPath(import.meta.url)), "..", "public", "sample");
mkdirSync(out, { recursive: true });

// 결정적 난수 (매번 같은 데이터)
let seed = 20261218;
const rand = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);

const NAMES = [
  "김서준", "이하준", "박도윤", "최시우", "정주원", "강하율", "조민준", "윤지안", "장현우", "임지호",
  "한건우", "오지유", "서우진", "신선우", "유나연", "권예준", "황은우", "안서연", "송유준", "전시윤",
  "홍수아", "고채원", "문지민", "양다은", "손하은", "배윤서", "백지우", "허서아", "남예린", "노하린",
];

const AS_OF = "2026-12-18";
const day = (offset) => {
  const t = Date.parse(`${AS_OF}T00:00:00Z`) - offset * 86400000;
  return new Date(t).toISOString().slice(0, 10);
};
// offset일 전이 주말이면 금요일로 당긴다
const schoolDay = (offset) => {
  let o = offset;
  for (;;) {
    const d = new Date(Date.parse(`${day(o)}T00:00:00Z`)).getUTCDay();
    if (d !== 0 && d !== 6) return day(o);
    o++;
  }
};

const students = NAMES.map((name, i) => ({
  id: `S23${String(i + 1).padStart(2, "0")}`,
  grade: 2,
  classNo: 3,
  number: i + 1,
  name,
  flags: [],
}));
const S = (n) => `S23${String(n).padStart(2, "0")}`;
students[14].flags = ["전입", "이주배경"]; // S2315

const attendance = [];
const assessments = students.map((s) => ({ id: s.id, basicLiteracy: "도달", emotionalScreening: "정상" }));
const assignments = [];
const health = [];
const wee = [];
const violence = [];
const welfare = [];
const supports = [];
const observations = [];

// 배경 잡음: 몇몇 학생의 질병 결석, 가끔 지각
for (const s of students) {
  if (rand() < 0.3) attendance.push({ id: s.id, date: schoolDay(Math.floor(rand() * 55)), kind: "결석", reason: "질병" });
  if (rand() < 0.2) attendance.push({ id: s.id, date: schoolDay(Math.floor(rand() * 55)), kind: "지각", reason: "미인정" });
  if (rand() < 0.15) health.push({ id: s.id, date: schoolDay(Math.floor(rand() * 55)) });
  if (rand() < 0.1) assignments.push({ id: s.id, date: schoolDay(Math.floor(rand() * 55)), subject: "영어" });
}

// --- 민준 S2307 ---
for (const o of [3, 10, 17, 24, 38]) attendance.push({ id: S(7), date: schoolDay(o), kind: "지각", reason: "미인정" });
attendance.push({ id: S(7), date: day(11), kind: "결석", reason: "미인정" }); // 월요일
attendance.push({ id: S(7), date: day(25), kind: "결석", reason: "미인정" }); // 월요일
for (const [o, subj] of [[2, "수학"], [9, "영어"], [16, "수학"], [22, "과학"]])
  assignments.push({ id: S(7), date: schoolDay(o), subject: subj });
welfare.push({ id: S(7), type: "교육급여" });
observations.push({ id: S(7), date: schoolDay(8), authorRole: "체육", tag: "supplies_missing", note: "체육복을 계속 안 가져옴" });
observations.push({ id: S(7), date: schoolDay(22), authorRole: "체육", tag: "supplies_missing", note: "" });
observations.push({ id: S(7), date: schoolDay(5), authorRole: "담임", tag: "isolated", note: "점심시간에 혼자 엎드려 있음" });

// --- 서연 S2318 ---
for (const o of [1, 2, 3]) attendance.push({ id: S(18), date: schoolDay(o), kind: "결석", reason: "미인정" });
observations.push({ id: S(18), date: schoolDay(6), authorRole: "담임", tag: "abuse_suspect", note: "팔에 멍이 있었는데 넘어졌다고 함" });
observations.push({ id: S(18), date: schoolDay(1), authorRole: "담임", tag: "guardian_unreachable", note: "" });
observations.push({ id: S(18), date: schoolDay(2), authorRole: "담임", tag: "guardian_unreachable", note: "" });
observations.push({ id: S(18), date: schoolDay(9), authorRole: "영양", tag: "memo", note: "급식을 두 번씩 받음" });
for (const o of [5, 8, 12, 15, 20]) health.push({ id: S(18), date: schoolDay(o) });

// --- 하은 S2325 ---
assessments[24].basicLiteracy = "미도달";
observations.push({ id: S(25), date: schoolDay(4), authorRole: "국어", tag: "face_dark", note: "" });
observations.push({ id: S(25), date: schoolDay(12), authorRole: "담임", tag: "withdrawn", note: "" });
observations.push({ id: S(25), date: schoolDay(30), authorRole: "담임", tag: "face_dark", note: "" });
supports.push({ id: S(25), resourceId: "wee_class", start: "2026-09-14", end: "" });
// 학교 밖 상담도 함께 받는 중 → 같은 영역 지원이 겹쳐 협의에서 확인할 점으로 뜬다
supports.push({ id: S(25), resourceId: "youth_counsel", start: "2026-10-12", end: "" });

// 지원으로 받는 정기 상담이라 신호로 세지 않는다
for (const o of [3, 10, 17, 24]) wee.push({ id: S(25), date: schoolDay(o) });

// --- 지호 S2312 ---
assessments[11].emotionalScreening = "관심군";
for (const o of [2, 7, 14, 21]) wee.push({ id: S(12), date: schoolDay(o) });

// --- 현우 S2309 ---
for (const o of [2, 6, 13, 19]) health.push({ id: S(9), date: schoolDay(o) });

// --- 수아 S2321 ---
welfare.push({ id: S(21), type: "교육급여" });

// --- 도윤 S2303 ---
attendance.push({ id: S(3), date: schoolDay(4), kind: "지각", reason: "미인정" });
attendance.push({ id: S(3), date: schoolDay(18), kind: "지각", reason: "미인정" });

// --- 놓친 지원 확인 예시 (판단 단계는 '신호 없음' 그대로) ---
observations.push({ id: S(20), date: schoolDay(7), authorRole: "미술", tag: "supplies_missing", note: "" });
violence.push({ id: S(28), date: schoolDay(26), role: "피해" });

// --- CSV 쓰기 ---
const esc = (v) => {
  const s = String(v ?? "");
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
const write = (file, header, rows) => {
  const body = [header.join(","), ...rows.map((r) => r.map(esc).join(","))].join("\n") + "\n";
  writeFileSync(join(out, file), body);
};
const byIdDate = (a, b) => a.id.localeCompare(b.id) || (a.date ?? "").localeCompare(b.date ?? "");

write("students.csv", ["임시번호", "학년", "반", "번호", "이름", "학적표시"],
  students.map((s) => [s.id, s.grade, s.classNo, s.number, s.name, s.flags.join(";")]));
write("attendance.csv", ["임시번호", "날짜", "구분", "사유"],
  attendance.sort(byIdDate).map((a) => [a.id, a.date, a.kind, a.reason]));
write("assessments.csv", ["임시번호", "기초학력", "정서행동검사"],
  assessments.map((a) => [a.id, a.basicLiteracy, a.emotionalScreening]));
write("assignments.csv", ["임시번호", "날짜", "교과"], assignments.sort(byIdDate).map((a) => [a.id, a.date, a.subject]));
write("health.csv", ["임시번호", "날짜"], health.sort(byIdDate).map((h) => [h.id, h.date]));
write("wee.csv", ["임시번호", "이용일"], wee.sort(byIdDate).map((w) => [w.id, w.date]));
write("violence.csv", ["임시번호", "날짜", "관련"], violence.map((v) => [v.id, v.date, v.role]));
write("welfare.csv", ["임시번호", "지원유형"], welfare.map((w) => [w.id, w.type]));
write("supports.csv", ["임시번호", "자원ID", "시작일", "종료일"], supports.map((s) => [s.id, s.resourceId, s.start, s.end]));
write("observations.csv", ["임시번호", "날짜", "기록자", "관찰태그", "메모"],
  observations.sort(byIdDate).map((o) => [o.id, o.date, o.authorRole, o.tag, o.note]));
writeFileSync(join(out, "README.txt"), `가상 데이터입니다. 학생 이름은 모두 가명이며 실존 인물이 아닙니다. 특정 학교·지역과도 관계없습니다. 기준일 ${AS_OF}. scripts/generate-sample.mjs로 다시 만들 수 있습니다.\n`);
console.log(`가상 데이터를 ${out}에 만들었습니다.`);
