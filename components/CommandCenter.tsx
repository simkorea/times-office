"use client";

import { useEffect, useRef, useState } from "react";
import {
  assistants,
  initialMessages,
  officeStatus,
  type AssistantId,
  type ChatMessage,
} from "@/lib/data";
import {
  AlertIcon,
  ArrowUpRight,
  CheckIcon,
  ClockIcon,
  SendIcon,
  SparkIcon,
} from "@/components/icons";
import type { OfficeOrder } from "@/lib/office-chat";
import {
  AssistantAvatar,
  Badge,
  Meter,
  cn,
} from "@/components/ui";
import { MaskedText } from "@/lib/privacy";

const tagTone: Record<
  string,
  "purple" | "emerald" | "amber" | "sky" | "slate"
> = {
  지시: "purple",
  보고: "emerald",
  협업: "amber",
  알림: "sky",
  안내: "sky",
  메모: "slate",
};

/* 이 화면은 전송하지 않는다. 입력은 브라우저 로컬 메모로만 남는다. */
const MEMO_KEY = "times-office:local-memos";

type Memo = { id: string; time: string; assistant: AssistantId; text: string };

function readMemos(): Memo[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(MEMO_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (m): m is Memo =>
        !!m &&
        typeof (m as Memo).text === "string" &&
        ((m as Memo).assistant === "shiny" || (m as Memo).assistant === "flta"),
    );
  } catch {
    return [];
  }
}

function writeMemos(memos: Memo[]) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(MEMO_KEY, JSON.stringify(memos));
  } catch {
    /* 저장 공간이 막혀 있어도 화면은 계속 동작한다 */
  }
}

function nowKst() {
  return new Intl.DateTimeFormat("ko-KR", {
    timeZone: "Asia/Seoul",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(new Date());
}

export default function CommandCenter({
  onGoOffice,
  incoming,
  onIncomingApplied,
}: {
  onGoOffice: () => void;
  incoming?: { assistant: AssistantId; text: string; nonce: number } | null;
  onIncomingApplied?: () => void;
}) {
  const [messages, setMessages] = useState<ChatMessage[]>(initialMessages);
  const [target, setTarget] = useState<AssistantId>("shiny");
  const [draft, setDraft] = useState("");
  const [memos, setMemos] = useState<Memo[]>([]);
  const [savedAt, setSavedAt] = useState<string | null>(null);
  /* 오피스 업무실에서 접수된 지시 — 지휘실에서도 같은 목록을 본다 */
  const [officeOrders, setOfficeOrders] = useState<OfficeOrder[]>([]);
  const listRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const hydrated = useRef(false);

  useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent<AssistantId>).detail;
      if (detail === "shiny" || detail === "flta") setTarget(detail);
    };
    window.addEventListener("times-office:focus-assistant", handler);

    const composeHandler = (e: Event) => {
      const detail = (
        e as CustomEvent<{ assistant?: AssistantId; text?: string }>
      ).detail;
      if (!detail) return;
      if (detail.assistant === "shiny" || detail.assistant === "flta") {
        setTarget(detail.assistant);
      }
      if (typeof detail.text === "string" && detail.text.length > 0) {
        setDraft(detail.text);
      }
      window.setTimeout(() => inputRef.current?.focus(), 80);
    };
    window.addEventListener("times-office:compose", composeHandler);

    return () => {
      window.removeEventListener("times-office:focus-assistant", handler);
      window.removeEventListener("times-office:compose", composeHandler);
    };
  }, []);

  /* 팔레트·Needs You 에서 넘어온 지시를 입력창에 채운다 */
  useEffect(() => {
    if (!incoming) return;
    setTarget(incoming.assistant);
    if (incoming.text) setDraft(incoming.text);
    window.setTimeout(() => inputRef.current?.focus(), 90);
    onIncomingApplied?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [incoming?.nonce]);

  /* 새로고침해도 로컬 메모는 남아 있다 */
  useEffect(() => {
    if (hydrated.current) return;
    hydrated.current = true;
    const saved = readMemos();
    if (!saved.length) return;
    setMemos(saved);
    setMessages((prev) => [
      ...prev,
      ...saved.map<ChatMessage>((m) => ({
        id: m.id,
        role: "user",
        time: m.time,
        tag: "메모",
        text: `@${assistants[m.assistant].name} ${m.text}`,
      })),
    ]);
  }, []);

  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, memos]);

  useEffect(() => {
    let alive = true;
    const load = async () => {
      try {
        const res = await fetch("/api/office/chat", { cache: "no-store" });
        if (!res.ok) return;
        const json = (await res.json()) as { orders?: OfficeOrder[] };
        if (alive) {
          setOfficeOrders((json.orders ?? []).filter((o) => o.status === "open"));
        }
      } catch {
        /* 연결이 잠깐 끊겨도 지휘실은 그대로 동작한다 */
      }
    };
    void load();
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") void load();
    }, 45000);
    return () => {
      alive = false;
      window.clearInterval(timer);
    };
  }, []);

  const send = () => {
    const text = draft.trim();
    if (!text) return;
    const time = nowKst();
    const id = `memo-${Date.now()}`;
    setMessages((prev) => [
      ...prev,
      {
        id,
        role: "user",
        time,
        tag: "메모",
        text: `@${assistants[target].name} ${text}`,
      },
    ]);
    const next: Memo[] = [...memos, { id, time, assistant: target, text }];
    setMemos(next);
    writeMemos(next);
    setDraft("");
    setSavedAt(time);
  };

  const clearMemos = () => {
    setMemos([]);
    writeMemos([]);
    setMessages((prev) => prev.filter((m) => m.tag !== "메모"));
    setSavedAt(null);
  };

  return (
    <div className="flex h-full min-h-0 flex-col">
      {/* ── 비서 상태 카드 ──────────────────────────── */}
      <div className="shrink-0 px-4 pt-4 md:px-8 md:pt-5">
        <div className="mx-auto w-full max-w-[860px]">
          {officeOrders.length > 0 && (
            <div
              className="mb-2.5 rounded-xl border border-[#F59E0B]/30 bg-[#F59E0B]/[0.07] px-2.5 py-2"
              data-testid="command-office-orders"
            >
              <div className="flex items-center gap-1.5">
                <ClockIcon className="h-3 w-3 shrink-0 text-[#F59E0B]" />
                <p className="text-[10px] font-bold text-[#FCD34D]">
                  업무실에서 접수된 지시 {officeOrders.length}건
                </p>
                <button
                  onClick={onGoOffice}
                  className="ml-auto flex shrink-0 items-center gap-0.5 text-[9.5px] font-semibold text-[#FCD34D]/90"
                >
                  오피스에서 보기
                  <ArrowUpRight className="h-2.5 w-2.5" />
                </button>
              </div>
              <ul className="mt-1 space-y-0.5">
                {officeOrders
                  .slice(-3)
                  .reverse()
                  .map((o) => (
                    <li
                      key={o.id}
                      className="flex items-center gap-1.5 text-[9.5px] text-[#FCD34D]/85"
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
                      <span className="truncate">{o.text}</span>
                    </li>
                  ))}
              </ul>
            </div>
          )}
          <div className="flex items-center justify-between">
          <p className="flex items-center gap-1.5 text-[10.5px] font-semibold text-slate-400">
            <span className="h-1.5 w-1.5 animate-blink-dot rounded-full bg-emerald-400" />
            2명 연결됨 · 기록 보기
          </p>
          <span className="text-[10px] text-slate-500">
            기준 {officeStatus.asOfShort}
          </span>
        </div>

        <div className="mt-2.5 grid grid-cols-2 gap-2.5">          {(Object.keys(assistants) as AssistantId[]).map((id) => {
            const a = assistants[id];
            const active = target === id;
            return (
              <div
                key={id}
                className={cn(
                  "card relative overflow-hidden p-3 transition",
                  active
                    ? id === "shiny"
                      ? "border-[#8B5CF6]/45 shadow-[0_0_0_1px_rgba(139,92,246,0.15)]"
                      : "border-[#10B981]/45 shadow-[0_0_0_1px_rgba(16,185,129,0.15)]"
                    : "border-line/70",
                )}
              >
                <button
                  onClick={onGoOffice}
                  className="absolute right-2.5 top-2.5 text-slate-600 transition hover:text-slate-300"
                  aria-label={`${a.name} 오피스에서 보기`}
                >
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </button>

                <div className="flex items-center gap-2">
                  <AssistantAvatar id={id} size={30} showStatus />
                  <div className="min-w-0">
                    <p className="text-[12.5px] font-bold leading-none text-slate-100">
                      {a.name}
                    </p>
                    <p className="mt-1 truncate text-[9.5px] text-slate-500">
                      {a.role}
                    </p>
                  </div>
                </div>

                <div className="mt-2 flex items-center gap-1.5">
                  <Badge
                    tone={a.status === "working" ? "emerald" : "amber"}
                    dot
                  >
                    {a.statusLabel}
                  </Badge>
                  <span className="min-w-0 flex-1 truncate text-[9.5px] text-slate-500">
                    {a.device}
                  </span>
                </div>

                <p className="mt-2 line-clamp-1 text-[10.5px] font-medium text-slate-300">
                  {a.task}
                </p>

                <div className="mt-2 flex items-center gap-2">
                  <div className="min-w-0 flex-1">
                    <Meter
                      value={a.progress}
                      tone={id === "shiny" ? "purple" : "emerald"}
                      className="h-1"
                    />
                  </div>
                  <span className="num shrink-0 whitespace-nowrap text-[9px] text-slate-500">
                    {a.status === "idle" ? "예약" : `${a.progress}%`}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
        </div>
      </div>

      {/* ── 타임라인 ───────────────────────────────── */}
      <div className="relative mt-1 flex min-h-0 flex-1 flex-col">
        <div className="pointer-events-none absolute inset-x-0 top-0 z-10 h-9 bg-[linear-gradient(to_bottom,#0B0F19_0%,#0B0F19_52%,rgba(11,15,25,0.85)_72%,transparent_100%)]" />
      <div
        ref={listRef}
        className="min-h-0 flex-1 overflow-y-auto px-4 pb-3 md:px-8"
      >
        <div className="mx-auto w-full max-w-[860px]">
          <div className="flex items-center gap-3 py-4">
            <span className="h-px flex-1 bg-line/70" />
            <span className="rounded-full border border-line/70 bg-white/[0.03] px-2.5 py-[3px] text-[9.5px] font-semibold text-slate-400">
              오늘 · 11월 27일 (금)
            </span>
            <span className="h-px flex-1 bg-line/70" />
          </div>

          <div className="space-y-3.5">
            {messages.map((m) =>
              m.role === "user" ? (
                <div
                  key={m.id}
                  className="flex animate-pop-in justify-end pl-8"
                >
                  <div className="max-w-[88%]">
                    <div className="mb-1 flex items-center justify-end gap-1.5">
                      <span className="text-[9px] font-semibold text-[#C4B5FD]">
                        {m.tag}
                      </span>
                      <span className="num text-[9px] text-slate-600">
                        {m.time}
                      </span>
                    </div>
                    <div className="rounded-2xl rounded-br-md border border-[#8B5CF6]/30 bg-gradient-to-br from-[#8B5CF6]/[0.22] to-[#6D28D9]/10 px-3.5 py-2.5">
                      <p className="whitespace-pre-line text-[12px] leading-[1.65] text-[#EDE9FE]">
                        <MaskedText>{m.text}</MaskedText>
                      </p>
                    </div>
                  </div>
                </div>
              ) : (
                <div key={m.id} className="flex animate-pop-in gap-2.5 pr-4">
                  <AssistantAvatar
                    id={m.assistant ?? "shiny"}
                    size={26}
                    className="mt-4"
                  />
                  <div className="min-w-0 max-w-[88%]">
                    <div className="mb-1 flex items-center gap-1.5">
                      <span className="text-[10.5px] font-bold text-slate-200">
                        {assistants[m.assistant ?? "shiny"].name}
                      </span>
                      {m.tag && (
                        <Badge tone={tagTone[m.tag] ?? "slate"}>
                          {m.tag}
                        </Badge>
                      )}
                      <span className="num text-[9px] text-slate-600">
                        {m.time}
                      </span>
                    </div>
                    <div className="rounded-2xl rounded-tl-md border border-line/80 bg-white/[0.035] px-3.5 py-2.5">
                      <p className="whitespace-pre-line text-[12px] leading-[1.7] text-slate-300">
                        <MaskedText>{m.text}</MaskedText>
                      </p>
                    </div>
                  </div>
                </div>
              ),
            )}
          </div>
        </div>
      </div>
      </div>

      {/* ── 입력창 ─────────────────────────────────── */}
      <div className="shrink-0 border-t border-line/70 bg-[#0A0E17]/[0.92] px-4 pb-3 pt-2.5 backdrop-blur md:px-8">
        <div className="mx-auto w-full max-w-[860px]">
          <div className="mb-2 flex items-start gap-1.5 rounded-xl border border-[#F59E0B]/25 bg-[#F59E0B]/[0.07] px-2.5 py-2">
            <AlertIcon className="mt-[1px] h-3 w-3 shrink-0 text-[#F59E0B]" />
            <p className="text-[10px] leading-snug text-[#FCD34D]/90">
              이 화면은 앱으로 전송하지 않습니다. 실제 지시는{" "}
              <b className="text-[#FEF3C7]">피클 앱 채팅</b>에서 @{assistants[target].name}
              에게 보내 주세요. 여기 입력한 내용은 이 브라우저 메모에만 저장됩니다.
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            {(Object.keys(assistants) as AssistantId[]).map((id) => {
              const active = target === id;
              return (
                <button
                  key={id}
                  onClick={() => setTarget(id)}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10.5px] font-semibold transition",
                    active
                      ? id === "shiny"
                        ? "border-[#8B5CF6]/50 bg-[#8B5CF6]/[0.16] text-[#DDD6FE]"
                        : "border-[#10B981]/50 bg-[#10B981]/[0.16] text-[#A7F3D0]"
                      : "border-line/80 bg-white/[0.02] text-slate-500",
                  )}
                >
                  <AssistantAvatar id={id} size={15} />
                  @{assistants[id].name}
                </button>
              );
            })}
            <span className="ml-auto hidden items-center gap-1 text-[9.5px] text-slate-500 sm:flex">
              <SparkIcon className="h-3 w-3 text-[#C4B5FD]" />
              {assistants[target].name}에게 남길 메모
            </span>
          </div>

          <div className="mt-2 flex items-end gap-2">
            <div className="flex min-w-0 flex-1 items-center rounded-2xl border border-line/80 bg-card/80 px-3 py-2.5 transition focus-within:border-[#8B5CF6]/50">
              <input
                ref={inputRef}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.nativeEvent.isComposing) {
                    e.preventDefault();
                    send();
                  }
                }}
                placeholder="예) 주말 방문 2건 준비물 체크리스트 만들어줘"
                className="w-full bg-transparent text-[12px] text-slate-100 placeholder:text-slate-600 focus:outline-none"
                aria-label="지시 메모 입력"
              />
            </div>
            <button
              onClick={send}
              disabled={!draft.trim()}
              className="grid h-[42px] w-[42px] shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-[#8B5CF6] to-[#6D28D9] text-white shadow-[0_12px_26px_-12px_rgba(139,92,246,0.9)] transition active:scale-95 disabled:opacity-35 disabled:shadow-none"
              aria-label="지시 메모 저장"
            >
              <SendIcon className="h-[18px] w-[18px]" />
            </button>
          </div>

          <p className="mt-1.5 flex items-center gap-1 text-[9px] text-slate-600">
            <CheckIcon className="h-2.5 w-2.5" />
            {savedAt
              ? `로컬 메모 저장됨 (${savedAt}) · 전송 안 됨`
              : "로컬 메모 0건 · 전송 안 됨"}
            {memos.length > 0 && (
              <>
                <span className="text-slate-700">·</span>
                <span className="num text-slate-500">{memos.length}건</span>
                <button
                  onClick={clearMemos}
                  className="ml-auto text-[9px] font-semibold text-slate-500 transition hover:text-slate-300"
                >
                  메모 비우기
                </button>
              </>
            )}
          </p>
        </div>
      </div>
    </div>
  );
}
