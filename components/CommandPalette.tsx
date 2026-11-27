"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { AssistantId, TabId } from "@/lib/data";
import {
  CommandIcon,
  DashboardIcon,
  EyeIcon,
  EyeOffIcon,
  OfficeIcon,
  SearchIcon,
  SendIcon,
  SparkIcon,
} from "@/components/icons";
import { cn } from "@/components/ui";

type Action = {
  id: string;
  group: "메모" | "이동" | "설정";
  label: string;
  hint?: string;
  icon: React.ReactNode;
  keywords: string;
  run: () => void;
};

export default function CommandPalette({
  open,
  onClose,
  tab,
  privacy,
  onTab,
  onPrivacy,
  onCompose,
}: {
  open: boolean;
  onClose: () => void;
  tab: TabId;
  privacy: boolean;
  onTab: (tab: TabId) => void;
  onPrivacy: (next: boolean) => void;
  onCompose: (assistant: AssistantId, text: string) => void;
}) {
  const [query, setQuery] = useState("");
  const [cursor, setCursor] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (open) {
      setQuery("");
      setCursor(0);
      const t = window.setTimeout(() => inputRef.current?.focus(), 40);
      return () => window.clearTimeout(t);
    }
  }, [open]);

  const actions = useMemo<Action[]>(() => {
    const typed = query.replace(/^@\s*/, "").trim();
    const compose: Action[] = typed
      ? (["shiny", "flta"] as AssistantId[]).map((id) => ({
          id: `compose-${id}`,
          group: "메모",
          label: `@${id === "shiny" ? "셔니" : "플타"}에게 “${typed}” 남기기`,
          hint: "지휘실 메모",
          icon: <SendIcon className="h-3.5 w-3.5" />,
          keywords: `메모 지시 명령 ${id} ${typed}`,
          run: () => onCompose(id, typed),
        }))
      : [
          {
            id: "compose-shiny",
            group: "메모",
            label: "@셔니에게 남길 메모",
            hint: "총괄 · 본폰",
            icon: <SendIcon className="h-3.5 w-3.5" />,
            keywords: "지시 명령 셔니 shiny 총괄",
            run: () => onCompose("shiny", ""),
          },
          {
            id: "compose-flta",
            group: "메모",
            label: "@플타에게 남길 메모",
            hint: "야간 · 태블릿",
            icon: <SendIcon className="h-3.5 w-3.5" />,
            keywords: "지시 명령 플타 flta 야간",
            run: () => onCompose("flta", ""),
          },
        ];

    const nav: Action[] = [
      {
        id: "tab-dashboard",
        group: "이동",
        label: "현황판 열기",
        hint: tab === "dashboard" ? "지금" : "",
        icon: <DashboardIcon className="h-3.5 w-3.5" />,
        keywords: "현황판 대시보드 홈 오늘 리드 광고",
        run: () => onTab("dashboard"),
      },
      {
        id: "tab-command",
        group: "이동",
        label: "지휘실 열기",
        hint: tab === "command" ? "지금" : "",
        icon: <CommandIcon className="h-3.5 w-3.5" />,
        keywords: "지휘실 채팅 타임라인 지시",
        run: () => onTab("command"),
      },
      {
        id: "tab-office",
        group: "이동",
        label: "오피스 맵 열기",
        hint: tab === "office" ? "지금" : "",
        icon: <OfficeIcon className="h-3.5 w-3.5" />,
        keywords: "오피스 맵 비서실 2d 도면",
        run: () => onTab("office"),
      },
    ];

    const settings: Action[] = [
      {
        id: "privacy",
        group: "설정",
        label: privacy ? "프라이버시 모드 끄기" : "프라이버시 모드 켜기",
        hint: privacy ? "켜짐" : "꺼짐",
        icon: privacy ? (
          <EyeOffIcon className="h-3.5 w-3.5" />
        ) : (
          <EyeIcon className="h-3.5 w-3.5" />
        ),
        keywords: "프라이버시 개인정보 가리기 블러 마스킹 눈",
        run: () => onPrivacy(!privacy),
      },
    ];

    return [...compose, ...nav, ...settings];
  }, [query, tab, privacy, onCompose, onTab, onPrivacy]);

  const filtered = useMemo(() => {
    const q = query.replace(/^@\s*/, "").trim().toLowerCase();
    if (!q) return actions;
    const isCompose = (a: Action) => a.id.startsWith("compose-");
    const matched = actions.filter(
      (a) =>
        !isCompose(a) &&
        (a.label.toLowerCase().includes(q) ||
          a.keywords.toLowerCase().includes(q)),
    );
    const compose = actions.filter(isCompose);
    return [...matched, ...compose];
  }, [actions, query]);

  useEffect(() => {
    setCursor(0);
  }, [query]);

  useEffect(() => {
    if (!open) return;
    const el = listRef.current?.querySelector<HTMLElement>(
      `[data-idx="${cursor}"]`,
    );
    el?.scrollIntoView({ block: "nearest" });
  }, [cursor, open]);

  if (!open) return null;

  const run = (action: Action) => {
    action.run();
    onClose();
  };

  let lastGroup = "";

  return (
    <div
      className="fixed inset-0 z-[60] flex items-start justify-center px-3 pt-[11vh] sm:pt-[13vh]"
      role="dialog"
      aria-modal="true"
      aria-label="빠른 커맨드 팔레트"
    >
      <button
        className="absolute inset-0 bg-[#05070D]/70 backdrop-blur-sm"
        onClick={onClose}
        aria-label="커맨드 팔레트 닫기"
      />

      <div className="relative w-full max-w-[560px] animate-sheet-up overflow-hidden rounded-2xl border border-white/[0.1] bg-[#111726]/[0.92] shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_40px_90px_-30px_rgba(0,0,0,0.9)] backdrop-blur-2xl">
        <div className="pointer-events-none absolute inset-x-10 -top-14 h-24 rounded-full bg-[#8B5CF6]/20 blur-3xl" />

        {/* 입력 */}
        <div className="relative flex items-center gap-2.5 border-b border-white/[0.07] px-3.5 py-3">
          <SearchIcon className="h-4 w-4 shrink-0 text-[#C4B5FD]" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") {
                e.preventDefault();
                setCursor((c) => Math.min(c + 1, filtered.length - 1));
              } else if (e.key === "ArrowUp") {
                e.preventDefault();
                setCursor((c) => Math.max(c - 1, 0));
              } else if (e.key === "Enter") {
                e.preventDefault();
                const action = filtered[cursor];
                if (action) run(action);
              } else if (e.key === "Escape") {
                e.preventDefault();
                onClose();
              }
            }}
            placeholder="명령 또는 남길 메모를 입력하세요 — 예) 고객 재터치"
            aria-label="명령 입력"
            className="min-w-0 flex-1 bg-transparent text-[13px] text-slate-100 placeholder:text-slate-600 focus:outline-none"
          />
          <kbd className="rounded-md border border-white/10 bg-white/[0.05] px-1.5 py-[2px] text-[9px] font-semibold text-slate-500">
            ESC
          </kbd>
        </div>

        {/* 목록 */}
        <div
          ref={listRef}
          className="max-h-[52vh] overflow-y-auto px-2 py-2"
          role="listbox"
        >
          {filtered.length === 0 && (
            <p className="px-3 py-6 text-center text-[11px] text-slate-500">
              일치하는 명령이 없습니다.
            </p>
          )}

          {filtered.map((a, i) => {
            const showGroup = a.group !== lastGroup;
            lastGroup = a.group;
            return (
              <div key={a.id}>
                {showGroup && (
                  <p className="px-2.5 pb-1 pt-2 text-[9px] font-extrabold tracking-[0.16em] text-slate-600">
                    {a.group}
                  </p>
                )}
                <button
                  data-idx={i}
                  role="option"
                  aria-selected={i === cursor}
                  onMouseEnter={() => setCursor(i)}
                  onClick={() => run(a)}
                  className={cn(
                    "flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left transition",
                    i === cursor
                      ? "bg-[#8B5CF6]/[0.16] ring-1 ring-inset ring-[#8B5CF6]/40"
                      : "hover:bg-white/[0.04]",
                  )}
                >
                  <span
                    className={cn(
                      "grid h-7 w-7 shrink-0 place-items-center rounded-lg border",
                      i === cursor
                        ? "border-[#8B5CF6]/40 bg-[#8B5CF6]/20 text-[#DDD6FE]"
                        : "border-white/[0.07] bg-white/[0.03] text-slate-400",
                    )}
                  >
                    {a.icon}
                  </span>
                  <span className="min-w-0 flex-1 truncate text-[12px] font-semibold text-slate-200">
                    {a.label}
                  </span>
                  {a.hint && (
                    <span className="shrink-0 text-[9.5px] font-medium text-slate-500">
                      {a.hint}
                    </span>
                  )}
                  {i === cursor && (
                    <kbd className="shrink-0 rounded border border-white/10 bg-white/[0.05] px-1 py-[1px] text-[8.5px] text-slate-400">
                      ↵
                    </kbd>
                  )}
                </button>
              </div>
            );
          })}
        </div>

        {/* 푸터 */}
        <div className="flex items-center gap-3 border-t border-white/[0.07] bg-white/[0.015] px-3.5 py-2">
          <span className="flex items-center gap-1 text-[9px] text-slate-500">
            <kbd className="rounded border border-white/10 px-1 text-[8.5px]">↑</kbd>
            <kbd className="rounded border border-white/10 px-1 text-[8.5px]">↓</kbd>
            이동
          </span>
          <span className="flex items-center gap-1 text-[9px] text-slate-500">
            <kbd className="rounded border border-white/10 px-1 text-[8.5px]">↵</kbd>
            실행
          </span>
          <span className="ml-auto flex items-center gap-1 text-[9px] text-slate-500">
            <SparkIcon className="h-2.5 w-2.5 text-[#C4B5FD]" />
            {privacy ? "프라이버시 모드 켜짐" : "⌘K / Ctrl+K 로 언제든"}
          </span>
        </div>
      </div>
    </div>
  );
}
