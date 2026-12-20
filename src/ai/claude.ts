// 생성형 AI(Claude) 연결. 함께봄에서 AI가 하는 일은 하나뿐이다:
//  교사의 자유 메모를 관찰 항목(가이드북 학교용 13쪽, 영역이 정해져 있음) 중에서 고르기 → 교사가 확인해야 반영.
// 판단(지표, 네 기준, 결정 규칙, 지원 매칭)과 협의 자료 작성은 규칙 코드가 하고, AI는 따로 학습시키지 않는다.
// AI 연결을 꺼도 모든 판단은 그대로 동작한다.
//
// 개인정보: 이름은 보내지 않는다. 메모 속 학생 이름은 '학생'으로 바꾼다.
// 시연용: API 키는 사용자가 입력하고 이 브라우저(sessionStorage)에만 둔다. 실제 학교 운영에서는
// 교육청이 승인한 서버를 거쳐야 한다 (README '향후 과제').
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";
import { OBSERVATION_TAGS } from "../config";

export const DEFAULT_MODEL = "claude-opus-5-5";
const KEY_STORE = "withsee.claudeKey";
const MODEL_STORE = "withsee.claudeModel";

export function getApiKey(): string {
  return sessionStorage.getItem(KEY_STORE) ?? "";
}
export function setApiKey(key: string) {
  if (key) sessionStorage.setItem(KEY_STORE, key);
  else sessionStorage.removeItem(KEY_STORE);
}
export function getModel(): string {
  return sessionStorage.getItem(MODEL_STORE) || DEFAULT_MODEL;
}
export function setModel(model: string) {
  sessionStorage.setItem(MODEL_STORE, model);
}
export const aiEnabled = () => getApiKey().length > 0;

function client() {
  return new Anthropic({ apiKey: getApiKey(), dangerouslyAllowBrowser: true });
}

/** 이름을 지운다. names: 학급 학생 이름(가명) 목록 */
export function anonymize(text: string, names: string[]): string {
  let out = text;
  for (const n of names) {
    if (!n) continue;
    out = out.split(n).join("학생");
    // 성을 뺀 이름(예: 민준)도 지운다
    if (n.length >= 3) out = out.split(n.slice(1)).join("학생");
  }
  return out;
}

const TAG_IDS = OBSERVATION_TAGS.map((t) => t.id) as [string, ...string[]];

const ClassifySchema = z.object({
  tags: z.array(z.enum(TAG_IDS)).describe("메모에 해당하는 관찰 항목 id. 해당 없으면 빈 배열"),
  reason: z.string().describe("왜 그 항목인지 한 문장"),
});

export type ClassifyResult = z.infer<typeof ClassifySchema>;

export async function classifyMemo(memo: string, names: string[]): Promise<ClassifyResult> {
  const safe = anonymize(memo, names);
  const list = OBSERVATION_TAGS.map((t) => `- ${t.id}: ${t.label} (${t.place})`).join("\n");
  const res = await client().beta.messages.parse({
    model: getModel(),
    max_tokens: 1024,
    output_config: { effort: "low", format: betaZodOutputFormat(ClassifySchema) },
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    system:
      "당신은 중학교 교사의 짧은 관찰 메모를 정해진 관찰 항목으로 분류하는 도우미입니다. " +
      "아래 목록의 id 중에서만 고르고, 메모에 사실로 적힌 것만 고르세요. 추측해서 항목을 늘리지 마세요. " +
      "학생을 진단하거나 평가하는 말은 하지 마세요.\n\n관찰 항목(「2026 학생맞춤통합지원 가이드북(학교용)」 13쪽):\n" +
      list,
    messages: [{ role: "user", content: `메모: ${safe}` }],
  });
  if (res.stop_reason === "refusal" || !res.parsed_output) {
    throw new Error("AI가 이 메모를 분류하지 못했습니다. 버튼으로 직접 기록해 주세요.");
  }
  return res.parsed_output;
}
