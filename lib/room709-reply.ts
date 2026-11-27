/**
 * 709호 '셔니' 답장 — 서버에서만 쓴다.
 *
 * 규칙
 *  - 일상 톡(talk)에서는 **아무 답장도 만들지 않는다**.
 *  - 묻기(ask) 모드일 때만, 준형님 캘린더의 '비는 시간'으로만 답한다.
 *  - 일정 제목·장소·상대는 절대 꺼내지 않는다. 빈 시간만 말한다.
 *  - LLM을 부르지 않는다(키·비용·지연 없이 규칙으로 답한다).
 */

import {
  AVAILABILITY_NOTE,
  type Room709FreeSlot,
  upcomingSlots,
} from "@/lib/room709";

const WEEKDAY_OF = ["일", "월", "화", "수", "목", "금", "토"];

function kstDate(now: Date): string {
  return new Date(now.getTime() + 9 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

function addDays(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00+09:00`);
  d.setUTCDate(d.getUTCDate() + days);
  return kstDate(d);
}

function weekdayOf(date: string): string {
  const d = new Date(`${date}T00:00:00+09:00`);
  return WEEKDAY_OF[d.getUTCDay()];
}

function slotLine(s: Room709FreeSlot): string {
  return `${s.dateLabel} ${s.timeLabel}`;
}

/** 문장에서 가리키는 날짜들(YYYY-MM-DD)을 뽑는다. */
function resolveDates(text: string, now: Date): string[] {
  const today = kstDate(now);
  const found = new Set<string>();

  if (/오늘/.test(text)) found.add(today);
  if (/내일/.test(text)) found.add(addDays(today, 1));
  if (/모레/.test(text)) found.add(addDays(today, 2));

  const upcoming = upcomingSlots(now);

  // 11/29, 11월 29일, 12/5 같은 표기
  const explicit = text.matchAll(/(\d{1,2})\s*[\/월]\s*(\d{1,2})\s*일?/g);
  for (const m of explicit) {
    const month = Number(m[1]);
    const day = Number(m[2]);
    if (month < 1 || month > 12 || day < 1 || day > 31) continue;
    const mm = String(month).padStart(2, "0");
    const dd = String(day).padStart(2, "0");
    const year = Number(today.slice(0, 4));
    for (const y of [year, year + 1]) {
      const candidate = `${y}-${mm}-${dd}`;
      if (upcoming.some((s) => s.date === candidate)) found.add(candidate);
    }
  }

  // 요일 (월요일 … 일요일, 또는 '토' '일' 한 글자)
  const weekdays: [RegExp, string][] = [
    [/월요일|월욜|(?<![가-힣])월(?![가-힣])/, "월"],
    [/화요일|화욜|(?<![가-힣])화(?![가-힣])/, "화"],
    [/수요일|수욜|(?<![가-힣])수(?![가-힣])/, "수"],
    [/목요일|목욜|(?<![가-힣])목(?![가-힣])/, "목"],
    [/금요일|금욜|(?<![가-힣])금(?![가-힣])/, "금"],
    [/토요일|토욜|(?<![가-힣])토(?![가-힣])/, "토"],
    [/일요일|일욜|(?<![가-힣])일(?![가-힣])/, "일"],
  ];
  for (const [re, day] of weekdays) {
    if (!re.test(text)) continue;
    for (const s of upcoming) {
      if (weekdayOf(s.date) === day) found.add(s.date);
    }
  }

  if (/주말/.test(text)) {
    const near = upcoming.filter(
      (s) => s.kind === "weekend" && s.date <= addDays(today, 6),
    );
    const pool = near.length
      ? near
      : upcoming.filter((s) => s.kind === "weekend").slice(0, 2);
    for (const s of pool) found.add(s.date);
  }

  if (/다음\s*주(?!말)/.test(text)) {
    const monday = mondayOfNextWeek(today);
    for (const s of upcoming) {
      if (s.date >= monday && s.date <= addDays(monday, 6)) found.add(s.date);
    }
  } else if (/이번\s*주(?!말)/.test(text)) {
    for (const s of upcoming) {
      if (s.date <= addDays(today, 6)) found.add(s.date);
    }
  }

  return [...found].sort();
}

function mondayOfNextWeek(today: string): string {
  const d = new Date(`${today}T00:00:00+09:00`);
  const wd = d.getUTCDay(); // 0=일 … 6=토
  const daysToNextMonday = wd === 1 ? 7 : (8 - wd) % 7 || 7;
  return addDays(today, daysToNextMonday);
}

function joinLines(slots: Room709FreeSlot[], max = 3): string {
  return slots
    .slice(0, max)
    .map((s) => `· ${slotLine(s)}`)
    .join("\n");
}

/**
 * 묻기 모드 답장. 일상 대화·인사는 짧게만 받고, 일정은 빈 시간만 안내한다.
 */
export function buildShinyReply(
  rawText: string,
  askerName: string,
  now: Date = new Date(),
): string {
  const text = rawText.replace(/^@셔니\s*/, "").trim();
  const upcoming = upcomingSlots(now);

  if (!text) {
    return `${askerName} 님, 무엇이 궁금하세요? 일정은 준형님이 비는 시간만 알려드릴 수 있어요.`;
  }

  if (upcoming.length === 0) {
    return "지금은 잡아둔 빈 시간이 없어요. 준형님 캘린더가 비면 다시 알려드릴게요.";
  }

  if (/고마워|고맙|감사|땡큐|thank/i.test(text)) {
    return "언제든 말씀하세요 😊 일정 잡을 때 또 불러주세요.";
  }

  const dates = resolveDates(text, now);

  if (dates.length > 0) {
    const matched = upcoming.filter((s) => dates.includes(s.date));
    if (matched.length > 0) {
      if (matched.length === 1) {
        const only = matched[0];
        return `${only.dateLabel} — ${only.timeLabel}가 비어 있어요.\n그 시간으로 709호 일정에 올려둘까요?`;
      }
      return `말씀하신 날은 이렇게 비어 있어요:\n${joinLines(matched)}\n어느 쪽이 좋으세요?`;
    }
    return "그날은 아직 비는 시간이 없어요. 다른 날짜로 볼까요?\n지금 비는 시간은 이렇습니다:\n" +
      joinLines(upcoming, 2);
  }

  if (/언제|시간|가능|돼\?|되나|비어|약속|만나|볼까|볼래|스케줄|일정/.test(text)) {
    return `준형님이 비는 시간이에요:\n${joinLines(upcoming, 3)}\n날짜를 말해주시면 그날만 골라 알려드릴게요.`;
  }

  return `저는 일정만 도와드려요 — 준형님이 비는 시간은 ${upcoming[0]?.dateLabel ?? ""} ${upcoming[0]?.timeLabel ?? ""}부터예요.\n${AVAILABILITY_NOTE}`;
}
