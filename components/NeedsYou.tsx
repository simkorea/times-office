"use client";

import { useState } from "react";
import { needsYou, type AssistantId, type NeedYouItem } from "@/lib/data";
import {
  AlertIcon,
  ArrowRightIcon,
  ChevronDownIcon,
  ClockIcon,
  SendIcon,
} from "@/components/icons";
import { Amount, MaskedText, usePrivacy } from "@/lib/privacy";
import { Badge, cn } from "@/components/ui";

export default function NeedsYou({
  onCommand,
}: {
  onCommand: (assistant: AssistantId, prefill: string) => void;
}) {
  const [open, setOpen] = useState(true);
  const [activeId, setActiveId] = useState<string | null>(null);
  const privacy = usePrivacy();

  const active: NeedYouItem | null =
    needsYou.find((n) => n.id === activeId) ?? null;
  const blockers = needsYou.filter((n) => n.severity === "blocker").length;

  return (
    <section
      aria-label="Needs You — 대표님 결정 대기"
      className={cn(
        "relative rounded-2xl border border-[#F59E0B]/25 bg-[#1C1509]/60 backdrop-blur-xl",
        "shadow-[inset_0_1px_0_rgba(253,230,138,0.14),0_24px_60px_-44px_rgba(245,158,11,0.5)]",
      )}
    >
      <div className="pointer-events-none absolute inset-x-8 -top-10 h-16 rounded-full bg-[#F59E0B]/[0.12] blur-2xl" />

      {/* ── 헤더 (접기/펼치기) ─────────────────────── */}
      <button
        onClick={() => setOpen((v) => !v)}
        className="relative flex w-full items-center gap-2 px-3 py-2.5 text-left md:px-3.5"
        aria-expanded={open}
        aria-label="Needs You 접기 또는 펼치기"
      >
        <span className="relative flex h-2 w-2 shrink-0">
          <span className="absolute inset-0 animate-ping rounded-full bg-[#F59E0B]/60" />
          <span className="relative h-2 w-2 rounded-full bg-[#FBBF24]" />
        </span>
        <span className="text-[9.5px] font-extrabold tracking-[0.2em] text-[#FCD34D]">
          NEEDS YOU
        </span>
        <span className="h-3 w-px bg-[#F59E0B]/25" />
        <span className="min-w-0 flex-1 truncate text-[11.5px] font-bold text-[#FEF3C7]">
          대표님 결정 {needsYou.length}건
          <span className="ml-1.5 hidden font-medium text-[#FCD34D]/60 sm:inline">
            · GFA 충전 · 메타 인증 · 고객 재터치
          </span>
        </span>
        <span className="hidden shrink-0 items-center gap-1 sm:flex">
          <span className="rounded-full border border-rose-400/35 bg-rose-500/15 px-1.5 py-[2px] text-[9px] font-bold text-rose-200">
            차단 {blockers}
          </span>
          <span className="h-6 w-px bg-white/[0.06]" />
        </span>
        <span className="hidden shrink-0 text-[9px] font-semibold text-[#FCD34D]/70 sm:inline">
          {open ? "접기" : "펼치기"}
        </span>
        <ChevronDownIcon
          className={cn(
            "h-3.5 w-3.5 shrink-0 text-[#FCD34D]/70 transition-transform",
            open && "rotate-180",
          )}
        />
      </button>

      {/* ── 항목 카드 ──────────────────────────────── */}
      {open && (
        <div className="relative px-2.5 pb-2.5 md:px-3 md:pb-3">
          <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
            {needsYou.map((n) => {
              const selected = n.id === activeId;
              return (
                <button
                  key={n.id}
                  onClick={() => setActiveId(selected ? null : n.id)}
                  aria-pressed={selected}
                  className={cn(
                    "group relative overflow-hidden rounded-xl border px-2.5 py-2 text-left transition",
                    selected
                      ? "border-[#F59E0B]/55 bg-[#F59E0B]/[0.11]"
                      : "border-white/[0.07] bg-white/[0.035] hover:border-[#F59E0B]/35 hover:bg-[#F59E0B]/[0.06]",
                  )}
                >
                  <span
                    className={cn(
                      "absolute inset-y-1.5 left-0 w-[2px] rounded-full",
                      n.severity === "blocker"
                        ? "bg-rose-400/80"
                        : "bg-[#F59E0B]/70",
                    )}
                  />
                  <div className="flex items-center gap-1.5 pl-1.5">
                    <p className="min-w-0 flex-1 truncate text-[11.5px] font-bold text-[#FEF3C7]">
                      {n.title}
                    </p>
                    {n.severity === "blocker" ? (
                      <span className="shrink-0 rounded bg-rose-500/20 px-1 py-[1px] text-[8px] font-bold text-rose-200">
                        차단
                      </span>
                    ) : (
                      <span className="shrink-0 rounded bg-[#F59E0B]/15 px-1 py-[1px] text-[8px] font-bold text-[#FCD34D]">
                        결정
                      </span>
                    )}
                  </div>
                  <p className="mt-1 truncate pl-1.5 text-[9px] text-[#FCD34D]/55">
                    {n.meta}
                  </p>
                  <div className="mt-1 flex items-center gap-1 pl-1.5">
                    <span className="text-[9px] font-semibold text-[#FCD34D]/80">
                      {n.cta}
                    </span>
                    <ArrowRightIcon className="h-2.5 w-2.5 text-[#FCD34D]/60 transition group-hover:translate-x-0.5" />
                  </div>
                </button>
              );
            })}
          </div>

          {/* ── 선택 항목 상세 ───────────────────────── */}
          {active && (
            <div className="mt-2 animate-sheet-up rounded-xl border border-[#F59E0B]/25 bg-[#0E0B06]/55 p-3">
              <div className="flex items-start gap-2">
                <span className="mt-[1px] grid h-6 w-6 shrink-0 place-items-center rounded-lg bg-[#F59E0B]/15 text-[#FCD34D]">
                  <AlertIcon className="h-3.5 w-3.5" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <p className="text-[12px] font-bold text-slate-100">
                      {active.title}
                    </p>
                    <Badge
                      tone={active.severity === "blocker" ? "rose" : "amber"}
                    >
                      {active.severity === "blocker" ? "차단" : "결정 대기"}
                    </Badge>
                    {active.amount && (
                      <span className="num rounded bg-white/[0.06] px-1.5 py-[1px] text-[10px] font-semibold text-slate-300">
                        <Amount>{active.amount}</Amount>원
                      </span>
                    )}
                  </div>
                  <p className="mt-1.5 text-[11px] leading-relaxed text-slate-400">
                    {active.sensitive && privacy ? (
                      <span className="p-note inline">{active.detail}</span>
                    ) : (
                      <MaskedText>{active.detail}</MaskedText>
                    )}
                  </p>
                  <div className="mt-2 flex flex-wrap items-center gap-1.5">
                    <button
                      onClick={() =>
                        onCommand(active.assistant, active.prefill)
                      }
                      className="inline-flex items-center gap-1 rounded-lg border border-[#F59E0B]/45 bg-[#F59E0B]/[0.18] px-2.5 py-1.5 text-[10.5px] font-bold text-[#FEF3C7] transition hover:bg-[#F59E0B]/[0.28]"
                    >
                      <SendIcon className="h-3 w-3" />
                      {active.cta}
                    </button>
                    <button
                      onClick={() => setActiveId(null)}
                      className="rounded-lg border border-line/70 px-2.5 py-1.5 text-[10.5px] font-semibold text-slate-400 transition hover:text-slate-200"
                    >
                      닫기
                    </button>
                    <span className="ml-auto hidden items-center gap-1 text-[9px] text-slate-500 sm:flex">
                      <ClockIcon className="h-2.5 w-2.5" />
                      17:30 점검 기준
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
