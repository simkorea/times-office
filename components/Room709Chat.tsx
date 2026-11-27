"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  QUICK_LINES,
  SENDER_NAME,
  modeLabel,
  previewText,
  type Room709ChatMode,
  type Room709Sender,
  type Room709Viewer,
} from "@/lib/room709";
import type { Room709Hook } from "@/lib/use-room709";
import { cn } from "@/lib/cn";
import { SendIcon, SparkIcon } from "@/components/icons";

function kstTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleTimeString("ko-KR", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "Asia/Seoul",
  });
}

/* ── 채팅 ─────────────────────────────────────────────── */

export function Room709Chat({
  me,
  room,
  compact = false,
  embedded = false,
  onPickle,
  pickleBusy = false,
  highlightId,
}: {
  me: Room709Viewer;
  room: Room709Hook;
  compact?: boolean;
  /** 다른 카드 안에 넣을 때 — 바깥 card 테두리 없이 */
  embedded?: boolean;
  /** 피클끼리 대화 실행 (없으면 버튼을 숨긴다) */
  onPickle?: () => void;
  pickleBusy?: boolean;
  /** 지금 말하는 중인 메시지 — 살짝 강조 */
  highlightId?: string | null;
}) {
  const [mode, setMode] = useState<Room709ChatMode>("talk");
  const [draft, setDraft] = useState("");
  const listRef = useRef<HTMLDivElement | null>(null);
  const messages = room.messages;

  useEffect(() => {
    const el = listRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  }, [messages.length]);

  const submit = async () => {
    const text = draft.trim();
    if (!text || room.sending) return;
    setDraft("");
    await room.send(text, mode);
  };

  return (
    <section
      className={cn(
        "relative overflow-hidden p-0",
        embedded
          ? "rounded-none border-0 bg-transparent"
          : "card",
      )}
      data-testid="room709-chat"
      aria-label="709호 채팅"
    >
      <div className="pointer-events-none absolute -right-12 -top-14 h-32 w-32 rounded-full bg-sky-400/[0.14] blur-2xl" />

      <header
        className={cn(
          "relative flex items-center justify-between gap-2 border-b border-white/[0.06] px-3",
          compact ? "py-1.5" : "py-2 md:px-4",
        )}
      >
        <div className="flex min-w-0 items-center gap-2">
          <span className="grid h-6 w-6 shrink-0 place-items-center rounded-lg border border-sky-400/30 bg-sky-400/[0.12] text-[11px]">
            💬
          </span>
          <div className="min-w-0 leading-tight">
            <p className="truncate text-[12px] font-extrabold text-slate-100">
              709호 채팅
            </p>
            <p className="truncate text-[9px] text-slate-500">
              위시현 · 준형 둘만의 대화 · 셔니는 부를 때만
            </p>
          </div>
        </div>
        <span
          className={cn(
            "flex shrink-0 items-center gap-1 rounded-full border px-2 py-[3px] text-[9px] font-semibold",
            room.error
              ? "border-amber-400/40 bg-amber-400/[0.12] text-amber-200"
              : "border-emerald-400/30 bg-emerald-400/10 text-emerald-300",
          )}
        >
          <span
            className={cn(
              "h-1.5 w-1.5 rounded-full",
              room.error ? "bg-amber-400" : "animate-blink-dot bg-emerald-400",
            )}
          />
          {room.error ?? "실시간"}
        </span>
      </header>

      <div
        ref={listRef}
        className={cn(
          "relative space-y-2 overflow-y-auto px-3 py-2.5 md:px-4",
          compact ? "max-h-[148px] md:max-h-[190px]" : "max-h-[300px]",
        )}
        data-testid="room709-messages"
      >
        {!room.loaded && (
          <p className="py-6 text-center text-[10.5px] text-slate-500">
            대화를 불러오는 중…
          </p>
        )}

        {room.loaded && messages.length === 0 && (
          <div className="rounded-xl border border-sky-400/20 bg-sky-400/[0.05] px-3 py-2.5">
            <p className="text-[11px] font-semibold text-sky-100">
              오늘부터 여기서 이야기해요
            </p>
            <p className="mt-1 text-[10px] leading-relaxed text-slate-400">
              기본은 <b className="text-slate-200">일상 톡</b> — 장난도 수다도
              그대로 저장되고 셔니는 끼어들지 않아요.
              <br />
              시간을 물어볼 때만 <b className="text-[#DDD6FE]">@셔니 일정/질문</b>{" "}
              칩을, 피클끼리 놀게 할 때는{" "}
              <b className="text-[#DDD6FE]">🤖 피클끼리 대화</b>를 눌러 주세요.
            </p>
          </div>
        )}

        {messages.map((m) => {
          const auto = Boolean(m.auto);
          const mine = !auto && m.sender === me;
          const assistant = m.sender === "shiny";
          const tone = auto
            ? m.sender === "wisihyeon"
              ? "border-sky-400/45 bg-sky-400/[0.12] text-sky-50"
              : m.sender === "flta"
                ? "border-emerald-400/45 bg-emerald-400/[0.12] text-emerald-50"
                : "border-[#8B5CF6]/45 bg-[#170F2C]/90 text-[#E9D5FF]"
            : mine
              ? "border-sky-400/40 bg-sky-400/[0.14] text-sky-50"
              : "border-white/10 bg-white/[0.05] text-slate-200";
          return (
            <div
              key={m.id}
              className={cn(
                "flex animate-chat-in",
                mine ? "justify-end" : "justify-start",
              )}
              data-testid={`room709-msg-${m.sender}`}
            >
              <div
                className={cn(
                  "max-w-[85%] rounded-2xl border px-2.5 py-1.5 transition",
                  tone,
                  highlightId === m.id &&
                    "ring-1 ring-inset ring-white/40 shadow-[0_0_18px_-6px_rgba(255,255,255,0.45)]",
                )}
                data-auto={auto ? "on" : undefined}
              >
                <div className="mb-0.5 flex items-center gap-1 text-[8.5px] font-semibold uppercase tracking-[0.08em] opacity-70">
                  <span>{assistant && !auto ? "셔니" : SENDER_NAME[m.sender]}</span>
                  {auto && (
                    <span className="rounded-full bg-white/15 px-1 text-[7.5px] normal-case">
                      🤖 피클
                    </span>
                  )}
                  {m.mode === "ask" && !assistant && (
                    <span className="rounded-full bg-[#8B5CF6]/25 px-1 text-[7.5px] text-[#DDD6FE]">
                      일정
                    </span>
                  )}
                  <span className="num text-[8px] opacity-70">
                    {kstTime(m.createdAt)}
                  </span>
                </div>
                <p className="whitespace-pre-line break-keep text-[11.5px] leading-relaxed">
                  {m.content.replace(/^@셔니\s*/, "")}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      <div className="relative border-t border-white/[0.06] px-3 py-2 md:px-4">
        <div
          className="flex flex-wrap items-center gap-1"
          role="group"
          aria-label="채팅 모드"
        >
          {(["talk", "ask"] as Room709ChatMode[]).map((m) => (
            <button
              key={m}
              onClick={() => setMode(m)}
              aria-pressed={mode === m}
              data-testid={`room709-mode-${m}`}
              className={cn(
                "flex items-center gap-1 rounded-full border px-2.5 py-[4px] text-[9.5px] font-bold transition",
                mode === m
                  ? m === "ask"
                    ? "border-[#8B5CF6]/60 bg-[#8B5CF6]/[0.22] text-[#DDD6FE]"
                    : "border-sky-400/55 bg-sky-400/[0.18] text-sky-100"
                  : "border-white/[0.08] bg-white/[0.03] text-slate-500 hover:text-slate-300",
              )}
            >
              {m === "ask" ? "@셔니 일정/질문" : "일상 톡"}
            </button>
          ))}
          {onPickle && (
            <button
              onClick={onPickle}
              disabled={pickleBusy}
              data-testid="room709-pickle-talk"
              aria-label="피클끼리 대화 시키기"
              className={cn(
                "flex items-center gap-1 rounded-full border px-2.5 py-[4px] text-[9.5px] font-bold transition active:scale-[0.97]",
                pickleBusy
                  ? "border-white/[0.08] bg-white/[0.03] text-slate-500"
                  : "border-[#A78BFA]/55 bg-gradient-to-r from-[#8B5CF6]/[0.25] to-sky-400/[0.18] text-[#F5F3FF] hover:from-[#8B5CF6]/[0.35]",
              )}
            >
              <span aria-hidden>{pickleBusy ? "…" : "🤖"}</span>
              피클끼리 대화
            </button>
          )}
          <span className="ml-1 hidden truncate text-[9px] text-slate-600 sm:inline">
            {mode === "ask"
              ? "셔니가 준형님 빈 시간만 보고 답해요"
              : "셔니는 답하지 않아요 — 둘만의 대화"}
          </span>
        </div>

        {!compact && mode === "talk" && (
          <div className="mt-1.5 flex flex-wrap gap-1">
            {QUICK_LINES.map((q) => (
              <button
                key={q}
                onClick={() => setDraft(q)}
                className="rounded-full border border-white/[0.07] bg-white/[0.03] px-2 py-[2px] text-[9px] text-slate-400 transition hover:text-slate-200"
              >
                {q}
              </button>
            ))}
          </div>
        )}

        <div className="mt-1.5 flex items-end gap-1.5">
          <textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                void submit();
              }
            }}
            rows={1}
            maxLength={500}
            placeholder={
              mode === "ask" ? "@셔니 11/29에 시간 돼?" : "하고 싶은 말 아무거나"
            }
            aria-label="메시지 입력"
            data-testid="room709-input"
            className="max-h-24 min-h-[36px] flex-1 resize-none rounded-xl border border-white/10 bg-[#0B0F19]/80 px-2.5 py-2 text-[11.5px] text-slate-100 outline-none placeholder:text-slate-600 focus:border-sky-400/50"
          />
          <button
            onClick={() => void submit()}
            disabled={!draft.trim() || room.sending}
            data-testid="room709-send"
            aria-label={`${modeLabel(mode)} 보내기`}
            className={cn(
              "grid h-9 w-9 shrink-0 place-items-center rounded-xl border transition active:scale-[0.96]",
              draft.trim() && !room.sending
                ? mode === "ask"
                  ? "border-[#8B5CF6]/55 bg-[#8B5CF6]/25 text-[#DDD6FE]"
                  : "border-sky-400/55 bg-sky-400/20 text-sky-100"
                : "border-white/[0.07] bg-white/[0.03] text-slate-600",
            )}
          >
            <SendIcon className="h-3.5 w-3.5" />
          </button>
        </div>

        {compact && (
          <p className="mt-1.5 text-[9px] text-slate-600">
            최근 메시지 {messages.length}개 · 대화는 위시현 님과 같은 방입니다
          </p>
        )}
      </div>
    </section>
  );
}

/* ── 둘만의 일정 ───────────────────────────────────────── */

export function Room709Planner({
  me,
  room,
  compact = false,
}: {
  me: Room709Viewer;
  room: Room709Hook;
  compact?: boolean;
}) {
  const [title, setTitle] = useState("");
  const [slotKey, setSlotKey] = useState("");
  const [busy, setBusy] = useState(false);

  const slots = room.availability;
  const chosen = slots.find((s) => s.key === slotKey) ?? slots[0];

  const upcoming = useMemo(
    () => room.events.slice().sort((a, b) => (a.date + a.timeLabel < b.date + b.timeLabel ? -1 : 1)),
    [room.events],
  );
  const confirmed = upcoming.filter((e) => e.status === "confirmed");

  const submit = async () => {
    if (!title.trim() || !chosen || busy) return;
    setBusy(true);
    const ok = await room.propose(title.trim(), chosen.key);
    setBusy(false);
    if (ok) setTitle("");
  };

  return (
    <section
      className="card overflow-hidden p-0"
      data-testid="room709-planner"
      aria-label="둘만의 일정"
    >
      <div className="pointer-events-none absolute -right-12 -top-14 h-32 w-32 rounded-full bg-[#F59E0B]/[0.14] blur-2xl" />

      <header className="relative flex items-center justify-between gap-2 border-b border-white/[0.06] px-3 py-2 md:px-4">
        <div className="flex min-w-0 items-center gap-2">
          <span className="grid h-6 w-6 shrink-0 place-items-center rounded-lg border border-[#F59E0B]/30 bg-[#F59E0B]/[0.12] text-[11px]">
            🗓️
          </span>
          <div className="min-w-0 leading-tight">
            <p className="truncate text-[12px] font-extrabold text-slate-100">
              둘만의 일정
            </p>
            <p className="truncate text-[9px] text-slate-500">
              이번 주말 · 다음 주 빈 시간
            </p>
          </div>
        </div>
        <span className="shrink-0 rounded-full border border-white/[0.08] bg-white/[0.03] px-2 py-[2px] text-[8.5px] text-slate-400">
          확정 {confirmed.length} · 제안 {upcoming.length - confirmed.length}
        </span>
      </header>

      <div className="relative px-3 py-2.5 md:px-4">
        {!compact && (
          <>
            <div className="flex flex-wrap gap-1" data-testid="room709-slots">
              {slots.slice(0, 6).map((s) => (
                <span
                  key={s.key}
                  className={cn(
                    "rounded-full border px-2 py-[3px] text-[9.5px] font-semibold",
                    s.kind === "weekend"
                      ? "border-[#F59E0B]/35 bg-[#F59E0B]/[0.12] text-[#FCD34D]"
                      : "border-white/[0.08] bg-white/[0.03] text-slate-300",
                  )}
                >
                  {s.dateLabel} {s.timeLabel}
                </span>
              ))}
            </div>
            <p className="mt-1.5 text-[9px] text-slate-600">
              {room.note} · 기준 {room.availabilityUpdatedAt}
            </p>
          </>
        )}

        <div className={cn("flex flex-col gap-1.5 sm:flex-row", compact ? "mt-0" : "mt-2")}>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={40}
              placeholder="약속 이름 (예: 한강 산책)"
              aria-label="약속 이름"
              data-testid="room709-event-title"
              className="min-w-0 flex-1 rounded-xl border border-white/10 bg-[#0B0F19]/80 px-2.5 py-2 text-[11px] text-slate-100 outline-none placeholder:text-slate-600 focus:border-[#F59E0B]/45"
            />
            <select
              value={chosen?.key ?? ""}
              onChange={(e) => setSlotKey(e.target.value)}
              aria-label="빈 시간 고르기"
              data-testid="room709-event-slot"
              className="rounded-xl border border-white/10 bg-[#0B0F19]/80 px-2 py-2 text-[10.5px] text-slate-200 outline-none focus:border-[#F59E0B]/45"
            >
              {slots.map((s) => (
                <option key={s.key} value={s.key}>
                  {s.dateLabel} {s.timeLabel}
                </option>
              ))}
            </select>
            <button
              onClick={() => void submit()}
              disabled={!title.trim() || busy}
              data-testid="room709-event-add"
              className={cn(
                "flex shrink-0 items-center justify-center gap-1 rounded-xl border px-3 py-2 text-[11px] font-bold transition active:scale-[0.97]",
                title.trim() && !busy
                  ? "border-[#F59E0B]/50 bg-[#F59E0B]/[0.18] text-[#FCD34D]"
                  : "border-white/[0.07] bg-white/[0.03] text-slate-600",
              )}
            >
              <SparkIcon className="h-3 w-3" />
              제안
            </button>
          </div>

        <ul className="mt-2 space-y-1.5" data-testid="room709-events">
          {upcoming.length === 0 && (
            <li className="rounded-xl border border-white/[0.06] bg-white/[0.02] px-2.5 py-2 text-[10px] text-slate-500">
              아직 잡힌 약속이 없어요. 빈 시간을 골라 첫 약속을 올려 보세요.
            </li>
          )}
          {upcoming.map((e) => (
            <li
              key={e.id}
              className={cn(
                "flex items-center gap-2 rounded-xl border px-2.5 py-2",
                e.status === "confirmed"
                  ? "border-emerald-400/35 bg-emerald-400/[0.08]"
                  : "border-white/[0.07] bg-white/[0.025]",
              )}
              data-testid={`room709-event-${e.status}`}
            >
              <span className="min-w-0 flex-1">
                <span className="flex flex-wrap items-center gap-1">
                  <span className="truncate text-[11px] font-bold text-slate-100">
                    {e.title}
                  </span>
                  <span
                    className={cn(
                      "rounded-full px-1.5 py-[1px] text-[8px] font-bold",
                      e.status === "confirmed"
                        ? "bg-emerald-400/20 text-emerald-200"
                        : "bg-white/[0.07] text-slate-400",
                    )}
                  >
                    {e.status === "confirmed" ? "확정" : "제안"}
                  </span>
                </span>
                <span className="mt-0.5 block text-[9.5px] text-slate-400">
                  {e.dateLabel} {e.timeLabel} · {SENDER_NAME[e.author]} 제안
                </span>
              </span>
              {e.status === "proposed" && (
                <button
                  onClick={() => void room.confirm(e.id)}
                  data-testid="room709-event-confirm"
                  className="shrink-0 rounded-lg border border-emerald-400/40 bg-emerald-400/[0.14] px-2 py-1 text-[9.5px] font-bold text-emerald-200"
                >
                  확정
                </button>
              )}
              <button
                onClick={() => void room.remove(e.id)}
                aria-label={`${e.title} 삭제`}
                className="shrink-0 rounded-lg border border-white/[0.07] px-1.5 py-1 text-[9.5px] text-slate-500 hover:text-slate-300"
              >
                ✕
              </button>
            </li>
          ))}
        </ul>

        {compact && (
          <p className="mt-1.5 text-[9px] text-slate-600">
            약속 잡기·빈 시간 전체는 `/709` 에서
          </p>
        )}
      </div>
    </section>
  );
}

/** 말풍선에 올릴 최근 메시지 — 6분 안에 온 것만. */
export function recentBubble(
  messages: { sender: string; content: string; createdAt: string }[],
  sender: Room709Sender | Room709Sender[],
  now = Date.now(),
): { text: string; fresh: boolean } | null {
  const senders = Array.isArray(sender) ? sender : [sender];
  for (let i = messages.length - 1; i >= 0; i -= 1) {
    const m = messages[i];
    if (!senders.includes(m.sender as Room709Sender)) continue;
    const age = now - new Date(m.createdAt).getTime();
    if (age > 6 * 60 * 1000) return null;
    return { text: previewText(m.content), fresh: age < 90 * 1000 };
  }
  return null;
}
