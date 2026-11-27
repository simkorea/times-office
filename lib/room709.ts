/**
 * 709호 — 위시현 님과 둘만 쓰는 채팅 · 일정 공유의 공용 타입과 공개 데이터.
 *
 * 이 파일은 클라이언트 번들에도 실린다. 그래서 **밖으로 나가도 되는 것만** 둔다:
 * 준형님 캘린더에서 뽑은 '비는 시간'(제목 없는 가용 시간표)과 709호 관련 문구뿐이고,
 * 일정 제목·고객 이름·광고 수치는 한 줄도 들어가지 않는다.
 */

export type Room709Sender = "junhyung" | "wisihyeon" | "shiny";

/** 채팅 두 모드 — 일상 톡은 셔니가 끼어들지 않고, 묻기 모드에서만 셔니가 답한다. */
export type Room709ChatMode = "talk" | "ask";

export type Room709Message = {
  id: string;
  sender: Room709Sender;
  role: "user" | "assistant";
  mode: Room709ChatMode;
  content: string;
  createdAt: string;
};

export type Room709EventStatus = "proposed" | "confirmed";

export type Room709Event = {
  id: string;
  title: string;
  date: string;
  dateLabel: string;
  timeLabel: string;
  author: Room709Sender;
  status: Room709EventStatus;
  memo?: string;
  createdAt: string;
};

export const SENDER_NAME: Record<Room709Sender, string> = {
  junhyung: "준형",
  wisihyeon: "위시현",
  shiny: "셔니",
};

export const SENDER_GLYPH: Record<Room709Sender, string> = {
  junhyung: "ㅅ",
  wisihyeon: "ㅇ",
  shiny: "ㅅ",
};

/** 채팅을 보낼 수 있는 사람 — 셔니는 서버가 답할 때만 쓴다. */
export const CHAT_PARTICIPANTS = ["junhyung", "wisihyeon"] as const;

export type Room709Viewer = (typeof CHAT_PARTICIPANTS)[number];

/* ── 준형님이 비는 시간 (제목 없는 가용 시간표) ──────────────
 *
 * 출처: 준형님 Google 캘린더(wnsgud86@gmail.com) 2026-11-28 ~ 12-07 조회.
 *   - 11/28(토) 12:00~13:00 · 13:30~14:30 · 20:30~21:30 에 다른 일정이 있음
 *   - 11/29(일) 11:00~12:00 에 일정이 있음
 *   - 그 뒤 12/07 까지 등록된 일정 없음
 *   - 평일은 근무(09:00~18:00) 뒤를 비는 시간으로 본다
 * 여기에는 **일정 제목을 쓰지 않는다.** '비는 시간'만 남긴다.
 */
export type Room709FreeSlot = {
  key: string;
  /** YYYY-MM-DD (KST) */
  date: string;
  dateLabel: string;
  timeLabel: string;
  /** 종일 비는 날 */
  allDay?: boolean;
  /** 이 날짜를 가리키는 말들 — 셔니가 문장에서 날짜를 알아볼 때 쓴다 */
  aliases: string[];
  /** 평일 저녁인지 주말인지 */
  kind: "weekend" | "weeknight";
};

export const AVAILABILITY_UPDATED_AT = "2026-11-28 00:20";
export const AVAILABILITY_SOURCE = "준형님 캘린더 (제목 없이 빈 시간만)";
export const AVAILABILITY_NOTE =
  "일정 제목은 보여주지 않아요. 준형님이 비는 시간만 확인합니다.";

export const FREE_SLOTS: Room709FreeSlot[] = [
  {
    key: "2026-11-28-pm",
    date: "2026-11-28",
    dateLabel: "11/28(토)",
    timeLabel: "14:30~20:30",
    aliases: ["오늘", "토", "토요일", "이번주", "이번 주말", "주말"],
    kind: "weekend",
  },
  {
    key: "2026-11-29-afternoon",
    date: "2026-11-29",
    dateLabel: "11/29(일)",
    timeLabel: "12:00 이후",
    aliases: ["내일", "일", "일요일", "이번주", "이번 주말", "주말"],
    kind: "weekend",
  },
  {
    key: "2026-11-30-evening",
    date: "2026-11-30",
    dateLabel: "11/30(월)",
    timeLabel: "19:00 이후",
    aliases: ["월", "월요일", "다음주", "다음 주"],
    kind: "weeknight",
  },
  {
    key: "2026-12-01-evening",
    date: "2026-12-01",
    dateLabel: "12/01(화)",
    timeLabel: "19:00 이후",
    aliases: ["화", "화요일", "다음주", "다음 주"],
    kind: "weeknight",
  },
  {
    key: "2026-12-02-evening",
    date: "2026-12-02",
    dateLabel: "12/02(수)",
    timeLabel: "19:00 이후",
    aliases: ["수", "수요일", "다음주", "다음 주"],
    kind: "weeknight",
  },
  {
    key: "2026-12-03-evening",
    date: "2026-12-03",
    dateLabel: "12/03(목)",
    timeLabel: "19:00 이후",
    aliases: ["목", "목요일", "다음주", "다음 주"],
    kind: "weeknight",
  },
  {
    key: "2026-12-04-evening",
    date: "2026-12-04",
    dateLabel: "12/04(금)",
    timeLabel: "19:00 이후",
    aliases: ["금", "금요일", "다음주", "다음 주"],
    kind: "weeknight",
  },
  {
    key: "2026-12-05-allday",
    date: "2026-12-05",
    dateLabel: "12/05(토)",
    timeLabel: "10:00~22:00",
    allDay: true,
    aliases: ["토", "토요일", "다음주", "다음 주말", "주말"],
    kind: "weekend",
  },
  {
    key: "2026-12-06-allday",
    date: "2026-12-06",
    dateLabel: "12/06(일)",
    timeLabel: "10:00~22:00",
    allDay: true,
    aliases: ["일", "일요일", "다음주", "다음 주말", "주말"],
    kind: "weekend",
  },
];

/** 오늘(KST) 이후로 남은 빈 시간만. */
export function upcomingSlots(now: Date = new Date()): Room709FreeSlot[] {
  const kst = new Date(now.getTime() + 9 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 10);
  return FREE_SLOTS.filter((s) => s.date >= kst);
}

/** 말풍선·목록에 쓰는 짧은 요약 (기본 22자). */
export function previewText(text: string, max = 22): string {
  const flat = text.replace(/\s+/g, " ").replace(/^@셔니\s*/, "").trim();
  return flat.length > max ? `${flat.slice(0, max - 1)}…` : flat;
}

export function modeLabel(mode: Room709ChatMode): string {
  return mode === "ask" ? "@셔니 일정/질문" : "일상 톡";
}

/** 방이 비어 있을 때 화면과 API가 함께 쓰는 기본 환영 문구. */
export const WELCOME_LINES = [
  "709호 채팅이 열렸어요",
  "일상 톡은 그대로 저장하고, 셔니는 부를 때만 대답해요",
];

export const QUICK_LINES = [
  "뭐 해?",
  "ㅋㅋㅋㅋ",
  "오늘 한강 갈래?",
  "이번 주말에 시간 돼?",
];
