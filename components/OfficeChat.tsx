"use client";

import { useEffect, useRef, useState } from "react";
import { assistants } from "@/lib/data";
import { AssistantAvatar, cn } from "@/components/ui";
import { CheckIcon, ClockIcon, SendIcon, SparkIcon } from "@/components/icons";
import { Room709Chat } from "@/components/Room709Chat";
import type { OfficeChatHook } from "@/lib/use-office-chat";
import type { Room709Hook } from "@/lib/use-room709";
import {
  OFFICE_QUICK_LINES,
  OFFICE_SENDER_NAME,
  officeKstTime,
} from "@/lib/office-chat";

export type OfficeChatRoomTab = "work" | "r709";

/**
 * 오피스 맵 **바로 아래**에 붙는 채팅 섹션.
 *
 *  - `💼 업무실 (셔니·플타)` — 대표님이 지시·질문을 남기면 셔니·플타가 바로 답하고
 *    업무 지시는 `[지시 접수]` 로 업무 대기에 쌓인다.
 *  - `💬 709호 (위시현)` — 위시현 님과 같은 709호 채팅 + 피클끼리 대화.
 * 글을 쓰는 동안에도 위쪽 맵의 캐릭터·말풍선이 함께 보이도록 컴팩트하게 잡았다.
 */
export default function OfficeChat({
  work,
  room,
  roomTab,
  onRoomTab,
  onPickle,
  pickleBusy,
  highlightId,
}: {
  work: OfficeChatHook;
  room: Room709Hook;
  roomTab: OfficeChatRoomTab;
  onRoomTab: (t: OfficeChatRoomTab) => void;
  onPickle: () => void;
  pickleBusy: boolean;
  highlightId?: string | null;
}) {
  const [draft, setDraft] = useState("");
  const [ordersOpen, setOrdersOpen] = useState(false);
  const listRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = listRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  }, [work.messages.length, roomTab]);

  const submit = async () => {
    const text = draft.trim();
    if (!text || work.sending) return;
    setDraft("");
    await work.send(text);
  };

  const openOrders = work.orders.filter((o) => o.status === "open");

  return (
    <section
      className="card mt-2 overflow-hidden p-0"
      data-testid="office-chat"
      aria-label="오피스 채팅"
    >
      <div className="pointer-events-none absolute -right-14 -top-16 h-36 w-36 rounded-full bg-[#8B5CF6]/[0.16] blur-2xl" />

      {/* ── 방 탭 ───────────────────────────────────── */}
      <header className="relative flex items-center gap-1.5 border-b border-white/[0.06] px-2 py-1.5">
        <div
          className="flex min-w-0 flex-1 items-center gap-1"
          role="tablist"
          aria-label="채팅방"
        >
          <button
            role="tab"
            aria-selected={roomTab === "work"}
            onClick={() => onRoomTab("work")}
            data-testid="office-chat-tab-work"
            className={cn(
              "flex items-center gap-1 rounded-full border px-2.5 py-1 text-[10px] font-bold transition",
              roomTab === "work"
                ? "border-[#8B5CF6]/55 bg-[#8B5CF6]/[0.2] text-[#E9D5FF]"
                : "border-white/[0.07] bg-white/[0.03] text-slate-500 hover:text-slate-300",
            )}
          >
            <span aria-hidden>💼</span>
            업무실
            <span className="hidden text-[9px] font-semibold opacity-70 sm:inline">
              셔니·플타
            </span>
            {work.openOrders > 0 && (
              <span className="num rounded-full bg-[#F59E0B]/25 px-1 text-[8.5px] text-[#FCD34D]">
                {work.openOrders}
              </span>
            )}
          </button>
          <button
            role="tab"
            aria-selected={roomTab === "r709"}
            onClick={() => onRoomTab("r709")}
            data-testid="office-chat-tab-709"
            className={cn(
              "flex items-center gap-1 rounded-full border px-2.5 py-1 text-[10px] font-bold transition",
              roomTab === "r709"
                ? "border-sky-400/55 bg-sky-400/[0.18] text-sky-100"
                : "border-white/[0.07] bg-white/[0.03] text-slate-500 hover:text-slate-300",
            )}
          >
            <span aria-hidden>💬</span>
            709호
            <span className="hidden text-[9px] font-semibold opacity-70 sm:inline">
              위시현
            </span>
          </button>
        </div>
        <span
          className={cn(
            "flex shrink-0 items-center gap-1 rounded-full border px-2 py-[3px] text-[8.5px] font-semibold",
            (roomTab === "work" ? work.error : room.error)
              ? "border-amber-400/40 bg-amber-400/[0.12] text-amber-200"
              : "border-emerald-400/30 bg-emerald-400/10 text-emerald-300",
          )}
        >
          <span
            className={cn(
              "h-1.5 w-1.5 rounded-full",
              (roomTab === "work" ? work.error : room.error)
                ? "bg-amber-400"
                : "animate-blink-dot bg-emerald-400",
            )}
          />
          {roomTab === "work"
            ? (work.error ?? "실시간")
            : (room.error ?? "실시간")}
        </span>
      </header>

      {/* ── 업무실 ──────────────────────────────────── */}
      {roomTab === "work" && (
        <div data-testid="office-chat-work">
          <div
            ref={listRef}
            className="relative max-h-[150px] space-y-2 overflow-y-auto px-2.5 py-2 md:max-h-[190px] md:px-3"
            data-testid="office-chat-messages"
          >
            {!work.loaded && (
              <p className="py-4 text-center text-[10.5px] text-slate-500">
                대화를 불러오는 중…
              </p>
            )}
            {work.loaded && work.messages.length === 0 && (
              <div className="rounded-xl border border-[#8B5CF6]/25 bg-[#8B5CF6]/[0.07] px-2.5 py-2">
                <p className="text-[11px] font-semibold text-[#E9D5FF]">
                  여기서 바로 업무를 시키세요
                </p>
                <p className="mt-0.5 text-[10px] leading-relaxed text-slate-400">
                  광고·고객·일정·콘텐츠를 물으면 셔니가 실측 값으로 답하고,
                  <br />
                  “플타에게 ~ 시켜줘”처럼 남기면 업무 대기에 쌓아둡니다.
                </p>
              </div>
            )}
            {work.messages.map((m) => {
              const mine = m.sender === "junhyung";
              const isFlta = m.sender === "flta";
              return (
                <div
                  key={m.id}
                  className={cn(
                    "flex animate-chat-in items-end gap-1.5",
                    mine ? "justify-end" : "justify-start",
                  )}
                  data-testid={`office-msg-${m.sender}`}
                >
                  {!mine && <AssistantAvatar id={isFlta ? "flta" : "shiny"} size={18} />}
                  <div
                    className={cn(
                      "max-w-[86%] rounded-2xl border px-2.5 py-1.5",
                      mine
                        ? "border-[#8B5CF6]/40 bg-[#8B5CF6]/[0.16] text-[#EDE9FE]"
                        : isFlta
                          ? "border-emerald-400/40 bg-emerald-400/[0.11] text-emerald-50"
                          : "border-white/10 bg-white/[0.05] text-slate-200",
                    )}
                  >
                    <div className="mb-0.5 flex items-center gap-1 text-[8.5px] font-semibold tracking-[0.06em] opacity-70">
                      <span>
                        {mine
                          ? OFFICE_SENDER_NAME.junhyung
                          : assistants[isFlta ? "flta" : "shiny"].name}
                      </span>
                      {m.badge && (
                        <span
                          className={cn(
                            "rounded-full px-1 text-[7.5px] font-bold",
                            m.badge === "지시 접수"
                              ? "bg-[#F59E0B]/25 text-[#FCD34D]"
                              : "bg-[#10B981]/20 text-[#A7F3D0]",
                          )}
                          data-testid="office-msg-badge"
                        >
                          {m.badge === "지시 접수" ? "[지시 접수]" : m.badge}
                        </span>
                      )}
                      <span className="num text-[8px] opacity-70">
                        {officeKstTime(m.createdAt)}
                      </span>
                    </div>
                    <p className="whitespace-pre-line break-keep text-[11.5px] leading-relaxed">
                      {m.content}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>

          {/* 업무 대기 목록 */}
          {openOrders.length > 0 && (
            <div className="relative border-t border-white/[0.06] px-2.5 py-1.5">
              <button
                onClick={() => setOrdersOpen((v) => !v)}
                aria-expanded={ordersOpen}
                data-testid="office-orders-toggle"
                className="flex w-full items-center gap-1.5 text-left"
              >
                <span className="flex items-center gap-1 rounded-full border border-[#F59E0B]/40 bg-[#F59E0B]/[0.12] px-1.5 py-[1px] text-[9px] font-bold text-[#FCD34D]">
                  <ClockIcon className="h-2.5 w-2.5" />
                  업무 대기 {openOrders.length}
                </span>
                <span className="min-w-0 flex-1 truncate text-[9.5px] text-slate-500">
                  {openOrders[openOrders.length - 1]?.text}
                </span>
                <span className="shrink-0 text-[9px] text-slate-500">
                  {ordersOpen ? "접기" : "보기"}
                </span>
              </button>
              {ordersOpen && (
                <ul className="mt-1.5 space-y-1" data-testid="office-orders">
                  {openOrders
                    .slice()
                    .reverse()
                    .map((o) => (
                      <li
                        key={o.id}
                        className="flex items-center gap-1.5 rounded-lg border border-white/[0.06] bg-white/[0.025] px-2 py-1"
                      >
                        <span
                          className={cn(
                            "shrink-0 rounded-full px-1 text-[8px] font-bold",
                            o.to === "flta"
                              ? "bg-emerald-400/20 text-[#A7F3D0]"
                              : "bg-[#8B5CF6]/25 text-[#DDD6FE]",
                          )}
                        >
                          {o.to === "flta" ? "플타" : "셔니"}
                        </span>
                        <span className="min-w-0 flex-1 truncate text-[10px] text-slate-300">
                          {o.text}
                        </span>
                        <button
                          onClick={() => void work.completeOrder(o.id)}
                          aria-label={`${o.text} 완료 처리`}
                          className="grid h-5 w-5 shrink-0 place-items-center rounded-full border border-white/[0.08] text-slate-500 transition hover:text-emerald-300"
                        >
                          <CheckIcon className="h-3 w-3" />
                        </button>
                      </li>
                    ))}
                </ul>
              )}
            </div>
          )}

          {/* 입력 */}
          <div className="relative border-t border-white/[0.06] px-2.5 py-2">
            <div className="flex flex-wrap gap-1">
              {OFFICE_QUICK_LINES.map((q) => (
                <button
                  key={q}
                  onClick={() => setDraft(q)}
                  data-testid="office-quick-line"
                  className="rounded-full border border-white/[0.07] bg-white/[0.03] px-2 py-[2px] text-[9px] text-slate-400 transition hover:text-slate-200"
                >
                  {q}
                </button>
              ))}
            </div>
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
                placeholder="업무 지시·질문을 남겨 주세요 (예: 플타에게 청약 공고 확인 시켜줘)"
                aria-label="업무실 메시지 입력"
                data-testid="office-chat-input"
                className="max-h-24 min-h-[36px] flex-1 resize-none rounded-xl border border-white/10 bg-[#0B0F19]/80 px-2.5 py-2 text-[11.5px] text-slate-100 outline-none placeholder:text-slate-600 focus:border-[#8B5CF6]/50"
              />
              <button
                onClick={() => void submit()}
                disabled={!draft.trim() || work.sending}
                data-testid="office-chat-send"
                aria-label="업무실 메시지 보내기"
                className={cn(
                  "grid h-9 w-9 shrink-0 place-items-center rounded-xl border transition active:scale-[0.96]",
                  draft.trim() && !work.sending
                    ? "border-[#8B5CF6]/55 bg-[#8B5CF6]/25 text-[#DDD6FE]"
                    : "border-white/[0.07] bg-white/[0.03] text-slate-600",
                )}
              >
                <SendIcon className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── 709호 ───────────────────────────────────── */}
      {roomTab === "r709" && (
        <div data-testid="office-chat-709">
          <Room709Chat
            me="junhyung"
            room={room}
            compact
            embedded
            onPickle={onPickle}
            pickleBusy={pickleBusy}
            highlightId={highlightId}
          />
        </div>
      )}

      {roomTab === "r709" && (
        <p className="relative flex items-center gap-1 border-t border-white/[0.06] px-2.5 py-1.5 text-[8.5px] text-slate-600">
          <SparkIcon className="h-2.5 w-2.5" />
          피클끼리 대화는 셔니와 위시현 님 피클이 라운지에서 나누는 인사·안부
          이야기입니다. 업무 정보는 나오지 않아요.
        </p>
      )}
    </section>
  );
}
