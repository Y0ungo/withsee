// 협의 요청. 담임뿐 아니라 모든 교사가 할 수 있고, 요청은 교감·교장의 협의 안건으로 바로 간다.
// 근거: 교직원은 지원이 필요한 학생의 선정을 학교장에게 요청할 수 있다 (법 제10조제2항, 학교용 14쪽).
// 여러 사람이 같은 학생을 요청하면 안건은 하나로 두고 요청만 더한다.
import type { AgendaItem, AgendaRequest } from "../types";

/** 안건의 요청 목록. 예전에 저장한 안건은 requestedBy 한 건으로 본다 */
export const requestsOf = (a: AgendaItem): AgendaRequest[] => a.requests ?? [{ by: a.requestedBy, at: a.requestedAt }];

/** 요청한 사람 이름표: 담임·교감은 그대로, 나머지는 '국어 교사'처럼 */
export const requesterLabel = (by: string) => (by === "담임" || by === "교감" ? by : `${by} 교사`);

export const requesters = (a: AgendaItem) => requestsOf(a).map((r) => requesterLabel(r.by)).join(", ");

export function addRequest(a: AgendaItem | undefined, studentId: string, req: AgendaRequest, urgent: boolean): AgendaItem {
  if (a) return requestsOf(a).some((r) => r.by === req.by) ? a : { ...a, requests: [...requestsOf(a), req] };
  return {
    studentId,
    requestedAt: req.at,
    requestedBy: req.by,
    requests: [req],
    urgent,
    status: "requested",
    opinions: [],
    decidedSupports: [],
    consent: false,
    supportLog: [],
  };
}

/** 내 요청을 취소할 수 있는가. 담당자 의견이 달리거나 결정된 뒤에는 요청한 사람 혼자 되돌릴 수 없다 */
export const canCancel = (a: AgendaItem, by: string) =>
  a.status === "requested" && a.opinions.length === 0 && requestsOf(a).some((r) => r.by === by);

/** 내 요청만 뺀다. 다른 사람의 요청이 남으면 안건은 그대로 두고, 아무도 남지 않으면 undefined */
export function cancelRequest(a: AgendaItem, by: string): AgendaItem | undefined {
  if (!canCancel(a, by)) return a;
  const requests = requestsOf(a).filter((r) => r.by !== by);
  return requests.length ? { ...a, requests, requestedBy: requests[0].by, requestedAt: requests[0].at } : undefined;
}
