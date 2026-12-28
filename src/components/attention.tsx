// 이름 누르기에서 담임에게 올라온 내용. 누가 눌렀는지는 보여 주지 않고 몇 분인지만 보인다.
import { TAG_BY_ID } from "../config";
import type { Attention } from "../engine/attention";

export function AttentionFacts({ a }: { a: Attention }) {
  return (
    <ul>
      <li>
        {a.kept
          ? `선생님 ${a.teachers.length}명이 시간이 지난 뒤에도 마음에 걸린다고 함`
          : `선생님 ${a.teachers.length}명이 마음에 걸린다고 누름`}
      </li>
      {a.reasons.length > 0 && (
        <li>선생님이 고른 이유: {a.reasons.map((r) => (r.count > 1 ? `${r.label}(${r.count}명)` : r.label)).join(", ")}</li>
      )}
      <li>{a.records.length ? `기록에서 보이는 변화: ${a.records.join(", ")}` : "기록에서는 눈에 띄는 변화 없음"}</li>
      <li>쉬는 시간·점심시간 모습은 담임 선생님이 살펴 주세요</li>
      {a.answer && (
        <li>
          {a.answer.to} 선생님께 물은 '{TAG_BY_ID[a.answer.tag]?.label}': <strong>{a.answer.value}</strong>
        </li>
      )}
    </ul>
  );
}
