// 메모 → 관찰 항목 제안. 규칙(낱말 비교)만 쓰고, 이 브라우저 밖으로 아무것도 보내지 않는다.
// 낱말 목록은 observation-tags.json의 keywords. 항목 자체는 학교용 13쪽 「주요 관찰 항목(예시)」.
// 제안은 교사가 눌러야 반영된다. 고위기 낱말은 config의 findCrisisWords가 따로 확인한다.
import { OBSERVATION_TAGS } from "../config";

export function suggestTags(memo: string): string[] {
  const text = memo.replace(/\s+/g, " ");
  if (!text.trim()) return [];
  return OBSERVATION_TAGS.filter((t) => !t.crisis && (t.keywords ?? []).some((k) => text.includes(k))).map((t) => t.id);
}
