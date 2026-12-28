// CSV 불러오기. 학교에 이미 있는 기록을 파일로 올리는 방식 (NEIS 직접 연동 없음).
// 파일마다 첫 줄은 한국어 머리글. 양식은 docs/data-format.md 참고.
import Papa from "papaparse";
import type { Dataset } from "../types";

export type DatasetKey = Exclude<keyof Dataset, "observations"> | "observations";

export interface CsvSchema {
  key: DatasetKey;
  file: string; // 예시 파일 이름
  title: string;
  source: string; // 학교에서 이 자료가 있는 곳
  columns: { name: string; field: string; required?: boolean; example: string }[];
}

export const CSV_SCHEMAS: CsvSchema[] = [
  {
    key: "students",
    file: "students.csv",
    title: "학생 명단",
    source: "NEIS 학적 (임시번호로 바꿔서)",
    columns: [
      { name: "임시번호", field: "id", required: true, example: "S2301" },
      { name: "학년", field: "grade", required: true, example: "2" },
      { name: "반", field: "classNo", required: true, example: "3" },
      { name: "번호", field: "number", required: true, example: "1" },
      { name: "이름", field: "name", required: true, example: "김민준" },
      { name: "학적표시", field: "flags", example: "전입;이주배경" },
    ],
  },
  {
    key: "attendance",
    file: "attendance.csv",
    title: "출결",
    source: "NEIS 출결",
    columns: [
      { name: "임시번호", field: "id", required: true, example: "S2301" },
      { name: "날짜", field: "date", required: true, example: "2026-11-02" },
      { name: "구분", field: "kind", required: true, example: "지각" },
      { name: "사유", field: "reason", required: true, example: "미인정" },
    ],
  },
  {
    key: "assessments",
    file: "assessments.csv",
    title: "기초학력 진단·정서행동특성검사(1학년 결과)",
    source: "기초학력 진단 결과, 1학년 때 실시한 학생정서·행동특성검사 (등급만)",
    columns: [
      { name: "임시번호", field: "id", required: true, example: "S2301" },
      { name: "기초학력", field: "basicLiteracy", required: true, example: "도달" },
      { name: "정서행동검사", field: "emotionalScreening", required: true, example: "정상" },
    ],
  },
  {
    key: "assignments",
    file: "assignments.csv",
    title: "과제 미제출 (선택)",
    source: "과제 미제출을 모아 기록하는 학교만",
    columns: [
      { name: "임시번호", field: "id", required: true, example: "S2301" },
      { name: "날짜", field: "date", required: true, example: "2026-11-05" },
      { name: "교과", field: "subject", required: true, example: "수학" },
    ],
  },
  {
    key: "healthVisits",
    file: "health.csv",
    title: "보건실 방문",
    source: "보건일지 (증상·진단명 제외, 날짜만)",
    columns: [
      { name: "임시번호", field: "id", required: true, example: "S2301" },
      { name: "날짜", field: "date", required: true, example: "2026-11-05" },
    ],
  },
  {
    key: "weeVisits",
    file: "wee.csv",
    title: "위클래스 이용",
    source: "위클래스 이용 기록 (상담 내용·사유 제외, 날짜만)",
    columns: [
      { name: "임시번호", field: "id", required: true, example: "S2301" },
      { name: "이용일", field: "date", required: true, example: "2026-11-05" },
    ],
  },
  {
    key: "violence",
    file: "violence.csv",
    title: "학교폭력 사안",
    source: "학교폭력 사안 기록 (사안 내용 제외)",
    columns: [
      { name: "임시번호", field: "id", required: true, example: "S2301" },
      { name: "날짜", field: "date", required: true, example: "2026-10-01" },
      { name: "관련", field: "role", required: true, example: "피해" },
    ],
  },
  {
    key: "welfare",
    file: "welfare.csv",
    title: "교육복지 대상",
    source: "교육급여·교육비 지원 명단 (금액 제외)",
    columns: [
      { name: "임시번호", field: "id", required: true, example: "S2301" },
      { name: "지원유형", field: "type", required: true, example: "교육급여" },
    ],
  },
  {
    key: "supports",
    file: "supports.csv",
    title: "기존 지원 이력",
    source: "사업별 대상 학생 명단",
    columns: [
      { name: "임시번호", field: "id", required: true, example: "S2301" },
      { name: "자원ID", field: "resourceId", required: true, example: "wee_class" },
      { name: "시작일", field: "start", required: true, example: "2026-09-01" },
      { name: "종료일", field: "end", example: "" },
    ],
  },
  {
    key: "observations",
    file: "observations.csv",
    title: "교직원 관찰",
    source: "함께봄 '관찰 남기기'에서 쌓임 (처음 불러오는 기록)",
    columns: [
      { name: "임시번호", field: "id", required: true, example: "S2301" },
      { name: "날짜", field: "date", required: true, example: "2026-11-05" },
      { name: "기록자", field: "authorRole", required: true, example: "담임" },
      { name: "관찰태그", field: "tag", required: true, example: "face_dark" },
      { name: "메모", field: "note", example: "" },
    ],
  },
];

const NUMERIC = new Set(["grade", "classNo", "number"]);

export interface ParseResult {
  key: DatasetKey;
  rows: unknown[];
  errors: string[];
}

export function parseCsv(schema: CsvSchema, text: string): ParseResult {
  const parsed = Papa.parse<Record<string, string>>(text.replace(/^\uFEFF/, ""), {
    header: true,
    skipEmptyLines: true,
    transformHeader: (h) => h.trim(),
  });
  const errors: string[] = parsed.errors.map((e) => `${e.row !== undefined ? `${e.row + 2}행: ` : ""}${e.message}`);
  const headers = parsed.meta.fields ?? [];
  for (const col of schema.columns) {
    if (col.required && !headers.includes(col.name)) errors.push(`'${col.name}' 열이 없습니다.`);
  }
  if (errors.length && !headers.length) return { key: schema.key, rows: [], errors };

  const rows = parsed.data.map((raw, idx) => {
    const row: Record<string, unknown> = {};
    for (const col of schema.columns) {
      const v = (raw[col.name] ?? "").trim();
      if (col.field === "flags") row.flags = v ? v.split(/[;|]/).map((s) => s.trim()).filter(Boolean) : [];
      else if (NUMERIC.has(col.field)) row[col.field] = Number(v);
      else if (v !== "" || col.required) row[col.field] = v;
    }
    if (schema.key === "observations") row.obsId = `csv-${idx}`;
    return row;
  });
  return { key: schema.key, rows, errors };
}

/** 파일 이름으로 어떤 양식인지 맞춘다 (모르면 머리글로) */
export function detectSchema(fileName: string, text: string): CsvSchema | undefined {
  const byName = CSV_SCHEMAS.find((s) => fileName.toLowerCase().includes(s.file.replace(".csv", "")));
  if (byName) return byName;
  const header = text.replace(/^\uFEFF/, "").split(/\r?\n/)[0] ?? "";
  return CSV_SCHEMAS.find((s) => s.columns.filter((c) => c.required).every((c) => header.includes(c.name)));
}

export function mergeInto(data: Dataset, result: ParseResult): Dataset {
  return { ...data, [result.key]: result.rows } as Dataset;
}
