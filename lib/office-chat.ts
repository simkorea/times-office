/**
 * 대표님 오피스 '업무실' 채팅 — 공용 타입과 표시용 상수.
 *
 * 이 파일은 브라우저 번들에도 실린다. **내부 수치·고객 이름은 한 줄도 넣지 않는다.**
 * 실제 답변 문장은 서버(`lib/office-reply.ts`)가 `lib/data.ts`를 보고 만든다.
 */

export type OfficeChatSender = "junhyung" | "shiny" | "flta";

/** 말풍선·목록에 쓰는 짧은 요약 (기본 22자). */
export type OfficeChatKind = "talk" | "question" | "order" | "report";

export type OfficeChatBadge = "지시 접수" | "질문 답변" | "보고";

export type OfficeChatMessage = {
  id: string;
  sender: OfficeChatSender;
  role: "user" | "assistant";
  kind: OfficeChatKind;
  content: string;
  createdAt: string;
  badge?: OfficeChatBadge;
  /** 지시가 향한 비서 */
  to?: "shiny" | "flta";
};

export type OfficeOrderStatus = "open" | "done";

export type OfficeOrder = {
  id: string;
  text: string;
  to: "shiny" | "flta";
  status: OfficeOrderStatus;
  createdAt: string;
  /** 이 지시를 만든 채팅 메시지 id */
  messageId: string;
};

export const OFFICE_SENDER_NAME: Record<OfficeChatSender, string> = {
  junhyung: "대표님",
  shiny: "셔니",
  flta: "플타",
};

export const OFFICE_QUICK_LINES = [
  "오늘 광고 어때?",
  "오늘 일정 알려줘",
  "플타에게 청약 공고 확인 시켜줘",
  "미업데이트 고객 재터치 문구 정리해줘",
];

/** 말풍선에 올릴 최근 메시지 — 6분 안에 온 것만. */
export function recentOfficeBubble(
  messages: OfficeChatMessage[],
  sender: OfficeChatSender | OfficeChatSender[],
  now = Date.now(),
): { text: string; fresh: boolean } | null {
  const senders = Array.isArray(sender) ? sender : [sender];
  for (let i = messages.length - 1; i >= 0; i -= 1) {
    const m = messages[i];
    if (!senders.includes(m.sender)) continue;
    const age = now - new Date(m.createdAt).getTime();
    if (age > 6 * 60 * 1000) return null;
    return { text: officePreview(m.content), fresh: age < 90 * 1000 };
  }
  return null;
}

/** 22자 요약 — 말풍선용. */
export function officePreview(text: string, max = 22): string {
  const flat = text
    .replace(/^\[[^\]]+\]\s*/, "")
    .replace(/\s+/g, " ")
    .trim();
  return flat.length > max ? `${flat.slice(0, max - 1)}…` : flat;
}

export function officeKstTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleTimeString("ko-KR", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "Asia/Seoul",
  });
}
