// 화면에 보이는 글을 짧게: 규칙의 기준값 괄호 "(기준 3회)" 같은 것은 화면에서 뺀다 (기준값은 설정 화면에 있다).
export function plain(text: string): string {
  return text.replace(/\s*\(기준[^)]*\)/g, "").trim();
}
