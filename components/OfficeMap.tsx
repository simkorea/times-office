"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  assistants,
  boardAlerts,
  boardMetrics,
  deskQueue,
  deskSchedule,
  disclosureLabel,
  loungeGuest,
  neighborOffice,
  officeStatus,
  type AssistantId,
} from "@/lib/data";
import {
  AlertIcon,
  ArrowUpRight,
  CheckIcon,
  ClockIcon,
  MapPinIcon,
  SendIcon,
  SparkIcon,
  UsersIcon,
} from "@/components/icons";
import {
  AssistantAvatar,
  Badge,
  Meter,
  cn,
} from "@/components/ui";
import {
  BOMI,
  BOMI_BED,
  BOMI_CHEERS,
  BOMI_HOME,
  BOMI_WANDER,
  CritterFigure,
  PetFigure,
  Room709,
  ZoneSpot,
  useWalkers,
  type Pt,
  type Zone,
} from "@/components/office-scene";
import { Amount, MaskedText, PersonName, Phone, usePrivacy } from "@/lib/privacy";
import { Room709Planner, recentBubble } from "@/components/Room709Chat";
import { useRoom709, type Room709Hook } from "@/lib/use-room709";
import { useOfficeChat } from "@/lib/use-office-chat";
import { usePickleTalk } from "@/lib/use-pickle-talk";
import { recentOfficeBubble } from "@/lib/office-chat";
import OfficeChat, { type OfficeChatRoomTab } from "@/components/OfficeChat";

/** 709호 입주 피클 · 라운지 손님 */
type VisitorId = "neighbor" | "guest";
type CritterId = AssistantId | VisitorId;

type OfficeTarget =
  | AssistantId
  | "board"
  | "desk"
  | "meeting"
  | "lounge"
  | VisitorId;

const targetOrder: OfficeTarget[] = [
  "shiny",
  "flta",
  "board",
  "desk",
  "meeting",
  "lounge",
  "neighbor",
  "guest",
];
const targetLabel: Record<OfficeTarget, string> = {
  shiny: "셔니",
  flta: "플타",
  board: "현황판",
  desk: "대표님",
  meeting: "회의실",
  lounge: "라운지",
  neighbor: "709호",
  guest: "라운지 손님",
};

/* ── 게임 무대 좌표 (맵 이미지 대비 %) ─────────────────── */

const HOME: Record<AssistantId, Pt> = {
  shiny: { x: 42, y: 58 },
  flta: { x: 57, y: 74 },
};

/* 유리벽 회의실 출입구 */
const DOOR: Pt = { x: 31, y: 68 };

const SEATS: Record<"meeting" | "lounge", Record<AssistantId, Pt>> = {
  meeting: {
    shiny: { x: 9.5, y: 50 },
    flta: { x: 22.5, y: 62 },
  },
  lounge: {
    shiny: { x: 72, y: 68 },
    flta: { x: 88, y: 76 },
  },
};

const BOARD_SPOT: Pt = { x: 49, y: 39.2 };
const DESK_SPOT: Pt = { x: 34.5, y: 33 };

const WANDER: Pt[] = [
  { x: 34, y: 47 },
  { x: 66.5, y: 47 },
  { x: 34, y: 67 },
  { x: 64.5, y: 60 },
  { x: 36, y: 81 },
  { x: 66, y: 86 },
  { x: 50, y: 88 },
  { x: 66.5, y: 40 },
  { x: 33.5, y: 42 },
];

/* 가끔은 현황판 앞·대표님 데스크·회의실·라운지까지 산책 */
const STROLL: Pt[] = [
  BOARD_SPOT,
  DESK_SPOT,
  { x: 10, y: 56 },
  { x: 22.5, y: 66 },
  { x: 72, y: 68 },
  { x: 88, y: 78 },
];

const ZONES: Zone[] = [
  {
    id: "meeting",
    x: 1.2,
    y: 22.5,
    w: 30.8,
    h: 62.5,
    label: "회의실",
    tone: "sky",
    labelAt: "tl",
  },
  {
    id: "desk",
    x: 37,
    y: 12.5,
    w: 29,
    h: 28.5,
    label: "대표님 데스크",
    tone: "purple",
    labelAt: "bl",
  },
  {
    id: "shiny",
    x: 38.5,
    y: 41.5,
    w: 24,
    h: 20,
    label: "셔니 자리",
    tone: "purple",
    labelAt: "tl",
    showLabel: false,
  },
  {
    id: "flta",
    x: 38.5,
    y: 60.5,
    w: 24,
    h: 20,
    label: "플타 자리",
    tone: "emerald",
    labelAt: "tl",
    showLabel: false,
  },
  {
    id: "lounge",
    x: 66,
    y: 53,
    w: 32.5,
    h: 40.5,
    label: "라운지",
    tone: "amber",
    labelAt: "tl",
  },
];

function Critter({
  id,
  pos,
  walking,
  selected,
  onSelect,
  bubble,
  cheer,
  warn,
  flash,
}: {
  id: AssistantId;
  pos: Pt;
  walking: boolean;
  selected: boolean;
  onSelect: () => void;
  bubble: string;
  cheer?: string;
  warn?: boolean;
  flash?: boolean;
}) {
  const a = assistants[id];
  return (
    <CritterFigure
      tone={id === "shiny" ? "violet" : "emerald"}
      name={a.name}
      glyph={a.glyph}
      bubble={bubble}
      pos={pos}
      walking={walking}
      selected={selected}
      onSelect={onSelect}
      cheer={cheer}
      warn={warn}
      flash={flash}
    />
  );
}

/* ── 709호 입주 피클 · 라운지 손님 ───────────────────── */

/* 709호 안에서 옮겨 다니는 자리 (방 이름표·하단 핸들 표시를 가리지 않게) */
const NEIGHBOR_SPOTS: Pt[] = [
  { x: 74.5, y: 25.5 },
  { x: 83.5, y: 24.5 },
  { x: 79, y: 28.5 },
];
const GUEST_SPOT: Pt = { x: 91.5, y: 57.5 };

/** 라운지 손님 — 화면 안에서만 노는 데모 캐릭터 */
function Visitor({
  pos,
  bubble,
  label,
  glyph,
  selected,
  onSelect,
  moving,
}: {
  pos: Pt;
  bubble: string;
  label: string;
  glyph: string;
  selected: boolean;
  onSelect: () => void;
  moving?: boolean;
}) {
  return (
    <CritterFigure
      tone="amber"
      name={label}
      glyph={glyph}
      bubble={bubble}
      pos={pos}
      selected={selected}
      onSelect={onSelect}
      size="sm"
      z={40}
      transitionMs={moving ? 2400 : undefined}
      labelSuffix=" · 데모"
    />
  );
}

/* ── 벽면 현황판 (맵 위 홀로그램) ─────────────────────── */

const boardMini = [
  { k: "리드", v: "1", tone: "text-[#C4B5FD]" },
  { k: "방문", v: "2", tone: "text-[#6EE7B7]" },
  { k: "소진", v: "23,361", tone: "text-[#FCD34D]" },
  { k: "발행", v: "4", tone: "text-sky-300" },
];

function WallBoard({
  active,
  onSelect,
}: {
  active: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      onClick={onSelect}
      aria-label="현황판 월 상세 보기"
      aria-pressed={active}
      className="group absolute z-20 transition"
      style={{ left: "32%", top: "1.3%", width: "31%", height: "11.4%" }}
    >
      <span className="pointer-events-none absolute -inset-2 -z-10 rounded-xl bg-[#8B5CF6]/[0.18] blur-lg" />
      <span
        className={cn(
          "relative flex h-full w-full flex-col justify-between overflow-hidden rounded-[5px] border bg-[#070B14]/[0.88] px-1 py-[3px] text-left shadow-[0_10px_24px_-12px_rgba(0,0,0,0.95)] backdrop-blur-[2px] transition md:rounded-md md:px-2 md:py-1.5",
          active
            ? "border-[#FBBF24]/70 shadow-[0_0_0_1px_rgba(245,158,11,0.25),0_14px_30px_-14px_rgba(245,158,11,0.85)]"
            : "border-white/20 group-hover:border-[#A78BFA]/60",
        )}
      >
        <span className="pointer-events-none absolute inset-x-0 top-0 h-[1px] bg-gradient-to-r from-transparent via-[#C4B5FD]/70 to-transparent" />
        <span className="flex items-center justify-between gap-1">
          <span className="flex items-center gap-1 truncate text-[6.5px] font-bold tracking-[0.08em] text-slate-300 md:text-[8px]">
            <UsersIcon className="h-2 w-2 shrink-0 text-[#A78BFA] md:h-2.5 md:w-2.5" />
            현황판 월
          </span>
          <span className="flex shrink-0 items-center gap-1">
            <span className="animate-warn-pulse flex items-center gap-[2px] rounded-full border border-[#F59E0B]/50 bg-[#F59E0B]/20 px-1 text-[6px] font-bold leading-[1.4] text-[#FCD34D] md:text-[7px]">
              <span className="h-[3px] w-[3px] rounded-full bg-[#F59E0B]" />2
            </span>
            <span className="flex items-center gap-[2px] text-[5.5px] font-bold text-emerald-400/90 md:text-[6.5px]">
              <span className="h-[3px] w-[3px] animate-blink-dot rounded-full bg-emerald-400" />
              LIVE
            </span>
          </span>
        </span>

        <span className="hidden grid-cols-4 gap-[3px] sm:grid">
          {boardMini.map((m) => (
            <span
              key={m.k}
              className="rounded-[3px] border border-white/[0.07] bg-white/[0.04] px-[3px] py-[2px]"
            >
              <span className="block text-[5.5px] leading-none text-slate-500">
                {m.k}
              </span>
              <span
                className={cn(
                  "num mt-[2px] block text-[8px] font-extrabold leading-none",
                  m.tone,
                )}
              >
                {m.v}
              </span>
            </span>
          ))}
        </span>

        <span className="flex items-center justify-between text-[5.5px] leading-none text-slate-500 sm:hidden">
          <span className="text-[#C4B5FD]">리드 1</span>
          <span className="text-[#6EE7B7]">방문 2</span>
          <span className="text-[#FCD34D]">소진 23,361</span>
        </span>
      </span>
    </button>
  );
}

/* ── 게임 컨트롤 바 ───────────────────────────────────── */

type Mode = "free" | "home" | "meeting" | "lounge";

const modeCopy: Record<Mode, { label: string; short: string; emoji: string }> = {
  free: { label: "자동 산책", short: "산책", emoji: "🚶" },
  home: { label: "모두 자리로", short: "자리로", emoji: "🖥️" },
  meeting: { label: "회의실 집합", short: "회의실", emoji: "💬" },
  lounge: { label: "라운지 휴식", short: "라운지", emoji: "☕" },
};

/* ── 대표님 말풍선 (데스크 위) ────────────────────────── */

function DeskBubble({ text, flash }: { text: string; flash?: boolean }) {
  return (
    <div
      className="pointer-events-none absolute z-[36]"
      style={{ left: `${DESK_SPOT.x}%`, top: `${DESK_SPOT.y}%` }}
    >
      <div className="-translate-x-1/2 -translate-y-[calc(100%+16px)]">
        <div
          data-bubble-for="대표님"
          className={cn(
            "w-max max-w-[104px] rounded-[9px] border border-[#A78BFA]/45 bg-[#160F2B]/[0.9] px-2 py-1 text-[7px] font-semibold leading-[1.35] text-[#E9D5FF] shadow-[0_10px_20px_-12px_rgba(0,0,0,0.9)] backdrop-blur-md md:max-w-[124px] md:text-[9px]",
            flash && "animate-bubble-flash",
          )}
        >
          {text}
        </div>
        <span className="mt-1 flex w-max items-center gap-1 rounded-full border border-[#A78BFA]/40 bg-[#1A1230]/85 px-1.5 py-[1px] text-[6.5px] font-bold leading-none text-[#E9D5FF] md:text-[8px]">
          <span className="grid h-2.5 w-2.5 place-items-center rounded-full bg-gradient-to-br from-slate-500 to-slate-800 text-[5px] text-white md:h-3 md:w-3 md:text-[6px]">
            대
          </span>
          대표님
        </span>
      </div>
    </div>
  );
}

/* ── 상세 패널 공통 ──────────────────────────────────── */

function TargetSwitch({
  value,
  onChange,
}: {
  value: OfficeTarget;
  onChange: (t: OfficeTarget) => void;
}) {
  return (
    <div className="grid grid-cols-4 gap-1 rounded-xl border border-white/[0.06] bg-white/[0.025] p-1">
      {targetOrder.map((t) => (
        <button
          key={t}
          onClick={() => onChange(t)}
          className={cn(
            "rounded-lg px-0.5 py-1.5 text-[9px] font-semibold transition sm:text-[9.5px]",
            value === t
              ? "bg-[#8B5CF6]/[0.18] text-[#DDD6FE] ring-1 ring-inset ring-[#8B5CF6]/35"
              : "text-slate-500 hover:text-slate-300",
          )}
        >
          {targetLabel[t]}
        </button>
      ))}
    </div>
  );
}

function BoardDetail({ onGoCommand }: { onGoCommand: (id: AssistantId) => void }) {
  return (
    <div className="card p-4">
      <div className="pointer-events-none absolute -right-10 -top-12 h-32 w-32 rounded-full bg-[#F59E0B]/[0.12] blur-2xl" />
      <div className="relative flex items-start justify-between">
        <div>
          <div className="flex items-center gap-1.5">
            <p className="text-[15px] font-extrabold text-slate-100">현황판 월</p>
            <Badge tone="emerald" dot>
              LIVE
            </Badge>
          </div>
          <p className="mt-0.5 text-[10.5px] text-slate-500">
            오피스 정면 벽면 스크린 · {officeStatus.asOfShort} 기준
          </p>
        </div>
        <span className="num text-[9px] text-slate-600">17:30</span>
      </div>

      <div className="relative mt-3 grid grid-cols-2 gap-2">
        {boardMetrics.map((m) => (
          <div
            key={m.label}
            className="rounded-xl border border-white/[0.06] bg-white/[0.025] px-2.5 py-2"
          >
            <p className="text-[9px] text-slate-500">{m.label}</p>
            <p className="mt-0.5 flex items-baseline gap-1">
              <span className="kpi-num text-[17px] text-slate-100">
                {m.label === "오늘 소진" ? <Amount>{m.value}</Amount> : m.value}
              </span>
              <span className="text-[9px] text-slate-500">{m.unit}</span>
            </p>
            <p className="mt-0.5 truncate text-[9px] text-slate-600">{m.note}</p>
          </div>
        ))}
      </div>

      <div className="relative mt-3">
        <p className="text-[9px] font-semibold tracking-[0.12em] text-slate-500">
          매체 상태
        </p>
        <ul className="mt-1.5 space-y-1.5">
          {[
            { name: "네이버 검색광고", state: "정상", tone: "emerald" as const },
            { name: "메타", state: "인증 경고", tone: "amber" as const },
            { name: "네이버 GFA", state: "정지", tone: "rose" as const },
            { name: "토스애즈", state: "반려 4", tone: "amber" as const },
          ].map((r) => (
            <li
              key={r.name}
              className="flex items-center gap-2 rounded-lg border border-white/[0.05] bg-white/[0.02] px-2.5 py-1.5"
            >
              <span className="flex-1 text-[10.5px] text-slate-300">{r.name}</span>
              <Badge tone={r.tone}>{r.state}</Badge>
            </li>
          ))}
        </ul>
      </div>

      <div className="relative mt-3 flex items-start gap-1.5 rounded-xl border border-[#F59E0B]/30 bg-[#F59E0B]/[0.08] px-2.5 py-2">
        <AlertIcon className="mt-[1px] h-3 w-3 shrink-0 text-[#F59E0B]" />
        <div className="min-w-0 space-y-0.5">
          <p className="text-[10px] font-semibold leading-snug text-[#FCD34D]">
            {boardAlerts[0].label} · {boardAlerts[0].detail}
          </p>
          <p className="text-[10px] font-semibold leading-snug text-[#FCD34D]">
            {boardAlerts[1].label} · {boardAlerts[1].detail}
          </p>
          <p className="text-[9px] leading-snug text-[#FCD34D]/60">
            두 건 모두 대표님 결정을 기다리고 있습니다.
          </p>
        </div>
      </div>

      <button
        onClick={() => onGoCommand("shiny")}
        className="relative mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl border border-[#8B5CF6]/40 bg-[#8B5CF6]/15 py-2.5 text-[11.5px] font-bold text-[#DDD6FE] transition hover:bg-[#8B5CF6]/25"
      >
        <SendIcon className="h-3.5 w-3.5" />
        셔니에게 이 상태 정리 지시
      </button>
    </div>
  );
}

function DeskDetail({ onGoCommand }: { onGoCommand: (id: AssistantId) => void }) {
  return (
    <div className="card p-4">
      <div className="pointer-events-none absolute -right-10 -top-12 h-32 w-32 rounded-full bg-[#8B5CF6]/[0.18] blur-2xl" />
      <div className="relative flex items-start justify-between">
        <div>
          <div className="flex items-center gap-1.5">
            <p className="text-[15px] font-extrabold text-slate-100">
              대표님 데스크
            </p>
            <Badge tone="slate" dot>
              외근
            </Badge>
          </div>
          <p className="mt-0.5 flex items-center gap-1 text-[10.5px] text-slate-500">
            <MapPinIcon className="h-3 w-3" />
            전농동 부근 · 21:19 기준
          </p>
        </div>
        <span className="num text-[9px] text-slate-600">21:19</span>
      </div>

      <div className="relative mt-3">
        <p className="text-[9px] font-semibold tracking-[0.12em] text-slate-500">
          이번 주말 일정
        </p>
        <ul className="mt-1.5 space-y-1.5">
          {deskSchedule.map((d) => (
            <li
              key={d.when}
              className={cn(
                "flex items-start gap-2 rounded-xl border px-2.5 py-2",
                d.tone === "now"
                  ? "border-[#8B5CF6]/35 bg-[#8B5CF6]/10"
                  : "border-white/[0.06] bg-white/[0.02]",
              )}
            >
              <span className="num mt-[1px] w-[52px] shrink-0 text-[9.5px] font-semibold text-[#C4B5FD]">
                {d.when}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[11px] font-semibold text-slate-200">
                  {d.title}
                  <span className="font-medium text-slate-400">
                    {" · "}
                    {d.tone === "now" ? (
                      <MaskedText>{d.who}</MaskedText>
                    ) : (
                      <PersonName>{d.who}</PersonName>
                    )}
                  </span>
                </span>
                <span className="mt-0.5 block truncate text-[9.5px] text-slate-500">
                  {d.note}
                  {d.phone && (
                    <>
                      {" · "}
                      <span className="num">
                        <Phone>{d.phone}</Phone>
                      </span>
                    </>
                  )}
                </span>
              </span>
            </li>
          ))}
        </ul>
      </div>

      <div className="relative mt-3 rounded-xl border border-line/60 bg-[#0B0F19]/50 p-2.5">
        <p className="flex items-center gap-1 text-[8.5px] font-semibold tracking-[0.12em] text-slate-600">
          <ClockIcon className="h-2.5 w-2.5" />
          돌아오면 결재할 것
        </p>
        <ul className="mt-1.5 space-y-1">
          {deskQueue.map((q, i) => (
            <li key={q} className="flex items-center gap-1.5">
              <span className="grid h-4 w-4 shrink-0 place-items-center rounded-full border border-[#F59E0B]/40 bg-[#F59E0B]/10 text-[8px] font-bold text-[#FCD34D]">
                {i + 1}
              </span>
              <span className="truncate text-[10px] text-slate-300">{q}</span>
            </li>
          ))}
        </ul>
      </div>

      <button
        onClick={() => onGoCommand("shiny")}
        className="relative mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl border border-line/70 bg-white/[0.03] py-2.5 text-[11.5px] font-bold text-slate-200 transition hover:bg-white/[0.06]"
      >
        <SendIcon className="h-3.5 w-3.5" />
        결재 항목 셔니에게 맡기기
      </button>
    </div>
  );
}

function AssistantDetail({
  id,
  onGoCommand,
}: {
  id: AssistantId;
  onGoCommand: (id: AssistantId) => void;
}) {
  const a = assistants[id];
  const isShiny = id === "shiny";
  return (
    <div className="card p-4">
      <div
        className={cn(
          "pointer-events-none absolute -right-10 -top-12 h-32 w-32 rounded-full blur-2xl",
          isShiny ? "bg-[#8B5CF6]/20" : "bg-[#10B981]/[0.18]",
        )}
      />
      <div className="relative flex items-start gap-3">
        <AssistantAvatar id={id} size={44} showStatus />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <p className="text-[16px] font-extrabold text-slate-100">{a.name}</p>
            <Badge tone={a.status === "working" ? "emerald" : "amber"} dot>
              {a.statusLabel}
            </Badge>
          </div>
          <p className="mt-0.5 truncate text-[10.5px] text-slate-500">{a.role}</p>
        </div>
        <span className="text-[9px] text-slate-600">{a.lastActive}</span>
      </div>

      <div className="relative mt-3.5 rounded-xl border border-line/70 bg-white/[0.025] p-3">
        <p className="text-[9px] font-semibold tracking-[0.12em] text-slate-500">
          현재 작업
        </p>
        <p className="mt-1 text-[12px] font-semibold leading-snug text-slate-200">
          {a.task}
        </p>
        <div className="mt-2.5 flex items-center gap-2">
          <Meter
            value={a.progress}
            tone={isShiny ? "purple" : "emerald"}
            className="h-1.5"
          />
          <span className="num shrink-0 text-[10px] font-semibold text-slate-400">
            {a.status === "idle" ? "예약" : `${a.progress}%`}
          </span>
        </div>
      </div>

      <div className="relative mt-3">
        <p className="text-[9px] font-semibold tracking-[0.12em] text-slate-500">
          작업 큐
        </p>
        <ul className="mt-1.5 space-y-1.5">
          {a.queue.map((q) => (
            <li key={q.label} className="flex items-center gap-2">
              {q.state === "done" ? (
                <span className="grid h-4 w-4 shrink-0 place-items-center rounded-full bg-[#10B981]/15 text-[#6EE7B7]">
                  <CheckIcon className="h-2.5 w-2.5" />
                </span>
              ) : q.state === "now" ? (
                <span className="grid h-4 w-4 shrink-0 place-items-center rounded-full bg-[#8B5CF6]/15">
                  <span className="h-1.5 w-1.5 animate-blink-dot rounded-full bg-[#A78BFA]" />
                </span>
              ) : (
                <span className="grid h-4 w-4 shrink-0 place-items-center rounded-full border border-line/80 text-slate-600">
                  <ClockIcon className="h-2.5 w-2.5" />
                </span>
              )}
              <span
                className={cn(
                  "truncate text-[10.5px]",
                  q.state === "done"
                    ? "text-slate-500 line-through decoration-slate-700"
                    : q.state === "now"
                      ? "font-semibold text-slate-200"
                      : "text-slate-500",
                )}
              >
                <MaskedText>{q.label}</MaskedText>
              </span>
            </li>
          ))}
        </ul>
      </div>

      <div className="relative mt-3 rounded-xl border border-line/60 bg-[#0B0F19]/50 p-2.5">
        <p className="flex items-center gap-1 text-[8.5px] font-semibold tracking-[0.12em] text-slate-600">
          <ClockIcon className="h-2.5 w-2.5" />
          최근 보고
        </p>
        <p className="mt-1 text-[10px] leading-relaxed text-slate-400">
          <MaskedText>{a.lastReport}</MaskedText>
        </p>
      </div>

      <div className="relative mt-3 grid grid-cols-3 gap-1.5">
        {[
          { k: "에너지", v: `${a.energy}%` },
          { k: "모드", v: a.model },
          { k: "기기", v: a.device.split(" · ")[0] },
        ].map((m) => (
          <div
            key={m.k}
            className="rounded-lg border border-line/60 bg-white/[0.02] px-2 py-1.5"
          >
            <p className="text-[8px] text-slate-600">{m.k}</p>
            <p className="mt-0.5 truncate text-[9.5px] font-semibold text-slate-300">
              {m.v}
            </p>
          </div>
        ))}
      </div>

      <button
        onClick={() => onGoCommand(id)}
        className={cn(
          "relative mt-3.5 flex w-full items-center justify-center gap-1.5 rounded-xl border py-2.5 text-[11.5px] font-bold transition",
          isShiny
            ? "border-[#8B5CF6]/40 bg-[#8B5CF6]/15 text-[#DDD6FE] hover:bg-[#8B5CF6]/25"
            : "border-[#10B981]/40 bg-[#10B981]/15 text-[#A7F3D0] hover:bg-[#10B981]/25",
        )}
      >
        <SendIcon className="h-3.5 w-3.5" />
        지휘실에서 {a.name}에게 지시
      </button>
    </div>
  );
}

function MeetingDetail({ onGather }: { onGather: () => void }) {
  const agenda = [
    {
      n: 1,
      title: "GFA 비즈머니 10만원 충전 결재",
      note: "덕소 436441 직인본 재전달까지 함께",
      tone: "amber" as const,
    },
    {
      n: 2,
      title: "메타 광고주 인증 마무리",
      note: "결제수단 등록 · 잔액 약 3일분",
      tone: "amber" as const,
    },
    {
      n: 3,
      title: "주말 방문 2건 준비물 확정",
      note: "11/28 12:00 · 11/29 11:00 덕소 59A",
      tone: "emerald" as const,
    },
  ];
  return (
    <div className="card p-4">
      <div className="pointer-events-none absolute -right-10 -top-12 h-32 w-32 rounded-full bg-sky-400/12 blur-2xl" />
      <div className="relative flex items-start justify-between">
        <div>
          <div className="flex items-center gap-1.5">
            <p className="text-[15px] font-extrabold text-slate-100">회의실</p>
            <Badge tone="sky" dot>
              유리벽 회의실
            </Badge>
          </div>
          <p className="mt-0.5 text-[10.5px] text-slate-500">
            다음 회의 · 11/28(토) 10:30 · 주말 방문상담 준비
          </p>
        </div>
        <UsersIcon className="h-4 w-4 shrink-0 text-sky-300/70" />
      </div>

      <div className="relative mt-3">
        <p className="text-[9px] font-semibold tracking-[0.12em] text-slate-500">
          회의 안건
        </p>
        <ul className="mt-1.5 space-y-1.5">
          {agenda.map((it) => (
            <li
              key={it.n}
              className="flex items-start gap-2 rounded-xl border border-white/[0.06] bg-white/[0.02] px-2.5 py-2"
            >
              <span
                className={cn(
                  "mt-[1px] grid h-4 w-4 shrink-0 place-items-center rounded-full text-[8px] font-bold",
                  it.tone === "amber"
                    ? "bg-[#F59E0B]/15 text-[#FCD34D] ring-1 ring-inset ring-[#F59E0B]/30"
                    : "bg-[#10B981]/15 text-[#6EE7B7] ring-1 ring-inset ring-[#10B981]/30",
                )}
              >
                {it.n}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[11px] font-semibold text-slate-200">
                  {it.title}
                </span>
                <span className="mt-0.5 block truncate text-[9.5px] text-slate-500">
                  {it.note}
                </span>
              </span>
            </li>
          ))}
        </ul>
      </div>

      <div className="relative mt-3 rounded-xl border border-line/60 bg-[#0B0F19]/50 p-2.5">
        <p className="text-[8.5px] font-semibold tracking-[0.12em] text-slate-600">
          참석
        </p>
        <div className="mt-1.5 flex items-center gap-2">
          {(["shiny", "flta"] as AssistantId[]).map((id) => (
            <span
              key={id}
              className="flex items-center gap-1 rounded-full border border-white/[0.07] bg-white/[0.03] py-[2px] pl-[2px] pr-2"
            >
              <AssistantAvatar id={id} size={18} />
              <span className="text-[9.5px] font-semibold text-slate-300">
                {assistants[id].name}
              </span>
            </span>
          ))}
          <span className="flex items-center gap-1 rounded-full border border-white/[0.07] bg-white/[0.03] py-[2px] pl-[2px] pr-2">
            <span className="grid h-[18px] w-[18px] place-items-center rounded-full bg-gradient-to-br from-slate-600 to-slate-800 text-[8px] font-bold text-white">
              대
            </span>
            <span className="text-[9.5px] font-semibold text-slate-300">
              대표님
            </span>
          </span>
        </div>
      </div>

      <button
        onClick={onGather}
        className="relative mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl border border-sky-400/40 bg-sky-400/15 py-2.5 text-[11.5px] font-bold text-sky-100 transition hover:bg-sky-400/25"
      >
        <UsersIcon className="h-3.5 w-3.5" />
        회의실로 소집하기
      </button>
    </div>
  );
}

function LoungeDetail({
  onGather,
  onGuests,
}: {
  onGather: () => void;
  onGuests: () => void;
}) {
  return (
    <div className="card p-4">
      <div className="pointer-events-none absolute -right-10 -top-12 h-32 w-32 rounded-full bg-[#F59E0B]/[0.14] blur-2xl" />
      <div className="relative flex items-start justify-between">
        <div>
          <div className="flex items-center gap-1.5">
            <p className="text-[15px] font-extrabold text-slate-100">라운지</p>
            <Badge tone="amber" dot>
              휴게 공간
            </Badge>
          </div>
          <p className="mt-0.5 text-[10.5px] text-slate-500">
            카라멜 소파 · 러그 · 커피 바 — 충전은 여기서
          </p>
        </div>
        <SparkIcon className="h-4 w-4 shrink-0 text-[#FCD34D]/70" />
      </div>

      <div className="relative mt-3 space-y-2">
        {(["shiny", "flta"] as AssistantId[]).map((id) => {
          const a = assistants[id];
          const isShiny = id === "shiny";
          return (
            <div
              key={id}
              className="rounded-xl border border-white/[0.06] bg-white/[0.02] px-2.5 py-2"
            >
              <div className="flex items-center gap-2">
                <AssistantAvatar id={id} size={22} />
                <span className="text-[11px] font-semibold text-slate-200">
                  {a.name}
                </span>
                <span className="ml-auto num text-[10px] font-bold text-slate-400">
                  에너지 {a.energy}%
                </span>
              </div>
              <div className="mt-1.5">
                <Meter
                  value={a.energy}
                  tone={isShiny ? "purple" : "emerald"}
                  className="h-1.5"
                />
              </div>
            </div>
          );
        })}
      </div>

      <div className="relative mt-3 flex items-start gap-1.5 rounded-xl border border-[#F59E0B]/25 bg-[#F59E0B]/[0.07] px-2.5 py-2">
        <span className="mt-[3px] text-[10px]">☕</span>
        <p className="text-[10px] leading-relaxed text-[#FCD34D]/90">
          셔니 에너지 61% — 재터치 문구 마감 전 5분 휴식이면 무리 없습니다.
          플타는 88%로 01:00 야간 작업까지 충분합니다.
        </p>
      </div>

      <button
        onClick={onGuests}
        className="relative mt-3 flex w-full items-center justify-between gap-1.5 rounded-xl border border-white/[0.08] bg-white/[0.03] px-2.5 py-2 text-left text-[10.5px] font-semibold text-slate-300 transition hover:border-[#FBBF24]/40 hover:text-[#FDE68A]"
      >
        <span className="flex items-center gap-1.5">
          <span className="grid h-4 w-4 place-items-center rounded-full bg-[#F59E0B]/15 text-[8px] text-[#FCD34D]">
            ㅈ
          </span>
          아는 사이 손님 {loungeGuest.acquaintanceCount}명 · 초대 대기
        </span>
        <span className="text-[9.5px] text-slate-500">데모 보기 →</span>
      </button>

      <button
        onClick={onGather}
        className="relative mt-2 flex w-full items-center justify-center gap-1.5 rounded-xl border border-[#F59E0B]/40 bg-[#F59E0B]/15 py-2.5 text-[11.5px] font-bold text-[#FCD34D] transition hover:bg-[#F59E0B]/25"
      >
        <SparkIcon className="h-3.5 w-3.5" />
        라운지로 불러서 쉬게 하기
      </button>
    </div>
  );
}

/* ── 709호 상세 (입주 완료 · 위시현) ─────────────────── */

function Room709Detail({
  onGoCommand,
  room,
}: {
  onGoCommand: (id: AssistantId) => void;
  room: Room709Hook;
}) {
  const resident = neighborOffice.resident;
  const waiting = neighborOffice.residents.filter((r) => r.status === "waiting");

  return (
    <div className="card p-4" data-testid="room-709-detail">
      <div className="pointer-events-none absolute -right-10 -top-12 h-32 w-32 rounded-full bg-sky-400/14 blur-2xl" />
      <div className="relative flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <p className="text-[15px] font-extrabold text-slate-100">709호</p>
            <Badge tone="sky">{neighborOffice.building}</Badge>
          </div>
          <p className="mt-0.5 text-[10.5px] text-slate-500">
            타임즈 오피스 건물 · 일정 조율과 여행 계획을 함께 하는 방
          </p>
        </div>
        <Badge tone="emerald" dot>
          {neighborOffice.state}
        </Badge>
      </div>

      <div className="relative mt-3 rounded-xl border border-sky-400/25 bg-sky-400/[0.06] px-2.5 py-2.5">
        <div className="flex items-center gap-2">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-gradient-to-br from-[#7DD3FC]/35 to-[#0C4A6E]/40 text-[12px] font-bold text-sky-100">
            {resident.glyph}
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1">
              <span className="text-[12px] font-extrabold text-slate-100">
                입주자 · {resident.name}
              </span>
              <span className="num text-[9.5px] text-slate-400">
                {resident.handle}
              </span>
              <Badge tone="sky">{disclosureLabel[resident.disclosure]}</Badge>
            </div>
            <p className="mt-0.5 text-[9.5px] text-slate-500">{resident.note}</p>
          </div>
        </div>

        <div className="mt-2 flex flex-wrap items-center gap-1">
          <span className="text-[8.5px] font-semibold tracking-[0.12em] text-slate-500">
            가능한 협업
          </span>
          {resident.cans.map((c) => (
            <span
              key={c}
              className="rounded-full border border-sky-400/25 bg-sky-400/[0.07] px-2 py-[2px] text-[9.5px] font-semibold text-sky-100/90"
            >
              {c}
            </span>
          ))}
        </div>

        <div className="mt-2 flex flex-wrap gap-1">
          {resident.bubbles.map((b) => (
            <span
              key={b}
              className="rounded-full border border-white/[0.07] bg-white/[0.03] px-2 py-[2px] text-[9px] text-slate-300/90"
            >
              “{b}”
            </span>
          ))}
        </div>
      </div>

      <div className="relative mt-3">
        <p className="text-[9px] font-semibold tracking-[0.12em] text-slate-500">
          입주 대기 {waiting.length}명 · 공유 범위 ‘모르는 사이’
        </p>
        <ul className="mt-1.5 space-y-1.5">
          {waiting.map((r) => (
            <li
              key={r.handle}
              className="flex items-center gap-2 rounded-xl border border-white/[0.06] bg-white/[0.02] px-2.5 py-2"
            >
              <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-gradient-to-br from-slate-600/40 to-slate-800/40 text-[10px] font-bold text-slate-200">
                {r.name.slice(0, 1)}
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-1">
                  <span className="truncate text-[11px] font-semibold text-slate-300">
                    {r.name}
                  </span>
                  <span className="num shrink-0 text-[9px] text-slate-500">
                    {r.handle}
                  </span>
                </span>
                <span className="mt-0.5 block truncate text-[9.5px] text-slate-500">
                  {r.note}
                </span>
              </span>
              <Badge tone="slate">{disclosureLabel[r.disclosure]}</Badge>
            </li>
          ))}
        </ul>
        <p className="mt-1.5 text-[9px] leading-relaxed text-slate-500">
          공유 범위를 ‘친한 사이’로 올리면 그 피클도 이 방으로 들어옵니다
          (설정 위치 · {neighborOffice.where}).
        </p>
      </div>

      <a
        href="/709"
        target="_blank"
        rel="noreferrer"
        className="relative mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl border border-sky-400/40 bg-sky-400/12 py-2.5 text-[11.5px] font-bold text-sky-100 transition hover:bg-sky-400/20"
      >
        <ArrowUpRight className="h-3.5 w-3.5" />
        위시현 님 초대 뷰(/709) 열기
      </a>

      <button
        onClick={() => onGoCommand("shiny")}
        className="relative mt-2 flex w-full items-center justify-center gap-1.5 rounded-xl border border-[#8B5CF6]/40 bg-[#8B5CF6]/15 py-2.5 text-[11.5px] font-bold text-[#DDD6FE] transition hover:bg-[#8B5CF6]/25"
      >
        <SendIcon className="h-3.5 w-3.5" />
        셔니에게 709호 초대 뷰 정리 지시
      </button>

      {/* ── 둘만의 일정 (채팅은 맵 바로 아래 업무실/709호 탭에 있다) ── */}
      <div className="relative mt-3 space-y-2">
        <Room709Planner me="junhyung" room={room} compact />
      </div>
    </div>
  );
}

/* ── 라운지 손님 상세 (v0.4) ─────────────────────────── */

function GuestDetail({
  demo,
  onToggleDemo,
  onGoCommand,
}: {
  demo: boolean;
  onToggleDemo: () => void;
  onGoCommand: (id: AssistantId) => void;
}) {
  return (
    <div className="card p-4" data-testid="guest-detail">
      <div className="pointer-events-none absolute -right-10 -top-12 h-32 w-32 rounded-full bg-[#F59E0B]/[0.14] blur-2xl" />
      <div className="relative flex items-start justify-between">
        <div>
          <div className="flex items-center gap-1.5">
            <p className="text-[15px] font-extrabold text-slate-100">
              라운지 손님
            </p>
            <Badge tone="amber">아는 사이</Badge>
          </div>
          <p className="mt-0.5 text-[10.5px] text-slate-500">
            소파에 앉아 안부·커피챗 말풍선만 띄우는 자리
          </p>
        </div>
        <SparkIcon className="h-4 w-4 shrink-0 text-[#FCD34D]/70" />
      </div>

      <div className="relative mt-3 rounded-xl border border-white/[0.07] bg-white/[0.02] px-2.5 py-2">
        <div className="flex items-center gap-2">
          <span className="grid h-8 w-8 place-items-center rounded-full bg-gradient-to-br from-[#FBBF24]/35 to-[#92400E]/35 text-[11px] font-bold text-[#FDE68A]">
            {loungeGuest.sample.glyph}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[11.5px] font-semibold text-slate-200">
              {loungeGuest.sample.name}
            </span>
            <span className="block text-[9.5px] text-slate-500">
              커피챗 · 안부만 · 업무 지시 없음
            </span>
          </span>
          <Badge tone={demo ? "emerald" : "slate"} dot>
            {demo ? "손님 착석" : loungeGuest.state}
          </Badge>
        </div>
        <div className="mt-2 flex flex-wrap gap-1">
          {loungeGuest.lines.map((l) => (
            <span
              key={l}
              className="rounded-full border border-[#F59E0B]/25 bg-[#F59E0B]/[0.07] px-2 py-[2px] text-[9.5px] text-[#FCD34D]/90"
            >
              “{l}”
            </span>
          ))}
        </div>
      </div>

      <div className="relative mt-2.5 rounded-xl border border-[#F59E0B]/25 bg-[#F59E0B]/[0.06] px-2.5 py-2">
        <p className="text-[10px] leading-relaxed text-[#FCD34D]/90">
          지금은 ‘아는 사이’로 저장된 피클이 {loungeGuest.acquaintanceCount}명이라
          손님이 오지 않습니다. 연락처에서 공유 범위를 ‘아는 사이’로 두면 그
          피클이 가끔 라운지에 들릅니다.
        </p>
      </div>

      <button
        onClick={onToggleDemo}
        aria-pressed={demo}
        aria-label="데모 손님 초대 토글"
        className={cn(
          "relative mt-3 flex w-full items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-[11px] font-bold transition",
          demo
            ? "border-[#F59E0B]/55 bg-[#F59E0B]/15 text-[#FCD34D]"
            : "border-white/[0.08] bg-white/[0.03] text-slate-300 hover:border-[#F59E0B]/35",
        )}
      >
        <span className="flex items-center gap-1.5">
          <span
            className={cn(
              "relative inline-flex h-4 w-7 items-center rounded-full border transition",
              demo
                ? "border-[#FBBF24]/60 bg-[#F59E0B]/40"
                : "border-white/15 bg-white/[0.06]",
            )}
          >
            <span
              className={cn(
                "absolute h-2.5 w-2.5 rounded-full bg-white transition",
                demo ? "left-[15px]" : "left-[3px]",
              )}
            />
          </span>
          데모 손님 초대
        </span>
        <span className="text-[10px] font-semibold opacity-80">
          {demo ? "ON" : "OFF"}
        </span>
      </button>
      <p className="relative mt-1.5 text-[9px] leading-relaxed text-slate-500">
        데모 손님은 화면에서만 노는 샘플입니다. 실제 초대·메시지는 오가지
        않습니다.
      </p>

      <button
        onClick={() => onGoCommand("shiny")}
        className="relative mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl border border-[#8B5CF6]/40 bg-[#8B5CF6]/15 py-2.5 text-[11.5px] font-bold text-[#DDD6FE] transition hover:bg-[#8B5CF6]/25"
      >
        <SendIcon className="h-3.5 w-3.5" />
        셔니에게 손님 맞이 정리 지시
      </button>
    </div>
  );
}

/* ── 본체 ────────────────────────────────────────────── */

function bubbleFor(id: AssistantId, mode: Mode) {
  if (mode === "meeting") {
    return id === "shiny"
      ? "회의실 도착!\n결재 3건 같이 봐요"
      : "회의실 도착!\n회의록 맡을게요";
  }
  if (mode === "lounge") {
    return id === "shiny"
      ? "커피 한 잔 충전\n5분만 쉬어요"
      : "라운지에서\n에너지 충전 중";
  }
  return assistants[id].bubble;
}

export default function OfficeMap({
  onGoCommand,
}: {
  onGoCommand: (id: AssistantId) => void;
}) {
  const [selected, setSelected] = useState<OfficeTarget>("shiny");
  const [mode, setMode] = useState<Mode>("free");
  const [cheer, setCheer] = useState<Partial<Record<AssistantId, string>>>({});
  const [guestDemo, setGuestDemo] = useState(false);
  const [residentSpot, setResidentSpot] = useState(0);
  const [residentLine, setResidentLine] = useState(0);
  const [guestLine, setGuestLine] = useState(0);
  const [chatRoom, setChatRoom] = useState<OfficeChatRoomTab>("work");

  const { pos, walking, posRef, walkingRef, walkTo, walkVia } = useWalkers(HOME);
  const cheerTimer = useRef<number | null>(null);

  /* 봄이 — 셔니·플타와 같은 걷기 엔진을 자기 몫으로 하나 더 쓴다 */
  const {
    pos: bomiPos,
    walking: bomiWalking,
    posRef: bomiPosRef,
    walkingRef: bomiWalkingRef,
    walkTo: bomiWalkTo,
  } = useWalkers<"bomi">({ bomi: BOMI_HOME });
  const [bomiLine, setBomiLine] = useState<string | null>(BOMI.lines[0]);
  const [bomiCheer, setBomiCheer] = useState<string | undefined>();
  const bomiCheerTimer = useRef<number | null>(null);
  const bomiLineIndex = useRef(0);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const privacy = usePrivacy();

  /* 채팅 — 맵 바로 아래에 늘 붙어 있으므로 둘 다 상시 구독한다(폴링 30초). */
  const room = useRoom709("junhyung", { enabled: true, pollMs: 30000 });
  const work = useOfficeChat({ pollMs: 30000 });
  const pickle = usePickleTalk(room);

  const shinyChat = recentBubble(room.messages, ["junhyung", "shiny"]);
  const wisiChat = recentBubble(room.messages, "wisihyeon");
  const officeShiny = recentOfficeBubble(work.messages, "shiny");
  const officeFlta = recentOfficeBubble(work.messages, "flta");
  const officeDesk = recentOfficeBubble(work.messages, "junhyung");

  /* ── 말풍선 반짝임 ─────────────────────────────── */
  const [flash, setFlash] = useState<Record<string, boolean>>({});
  const flashTimers = useRef<Record<string, number>>({});
  const pulse = useCallback((key: string) => {
    setFlash((f) => ({ ...f, [key]: true }));
    const prev = flashTimers.current[key];
    if (prev) window.clearTimeout(prev);
    flashTimers.current[key] = window.setTimeout(() => {
      setFlash((f) => ({ ...f, [key]: false }));
    }, 2400);
  }, []);

  /* 업무실 — 새 메시지가 오면 그 사람 말풍선이 반짝인다 */
  const seenOffice = useRef<Set<string>>(new Set());
  const officePrimed = useRef(false);
  useEffect(() => {
    if (!work.loaded) return;
    const fresh = work.messages.filter((m) => !seenOffice.current.has(m.id));
    work.messages.forEach((m) => seenOffice.current.add(m.id));
    if (!officePrimed.current) {
      officePrimed.current = true;
      return;
    }
    fresh.forEach((m, i) => {
      const key =
        m.sender === "junhyung" ? "desk" : m.sender === "flta" ? "flta" : "shiny";
      window.setTimeout(() => pulse(key), i * 260);
    });
  }, [work.messages, work.loaded, pulse]);

  /* 709호 — 새 메시지도 같은 방식으로 */
  const lastChatId = useRef<string>("");
  const chatPrimed = useRef(false);
  useEffect(() => {
    if (room.loaded) chatPrimed.current = true;
  }, [room.loaded]);
  useEffect(() => {
    const last = room.messages[room.messages.length - 1];
    if (!last) return;
    if (last.id === lastChatId.current) return;
    const first = !lastChatId.current;
    lastChatId.current = last.id;
    if (first && !chatPrimed.current) return;
    if (pickle.playing) return;
    pulse(last.sender === "wisihyeon" ? "neighbor" : "shiny");
  }, [room.messages, pickle.playing, pulse]);

  /* 피클끼리 대화 — 말풍선이 순서대로 바뀌며 반짝인다 */
  useEffect(() => {
    if (!pickle.current) return;
    pulse(pickle.current.sender);
  }, [pickle.current?.id, pickle.current, pulse]);

  useEffect(() => {
    const timers = flashTimers.current;
    return () => {
      Object.values(timers).forEach((t) => window.clearTimeout(t));
    };
  }, []);

  const flashCheer = useCallback((emoji: string) => {
    setCheer({ shiny: emoji, flta: emoji });
    if (cheerTimer.current !== null) window.clearTimeout(cheerTimer.current);
    cheerTimer.current = window.setTimeout(() => setCheer({}), 2600);
  }, []);

  /* 유리벽은 출입구로만 — 방 안과 밖을 오갈 때 한 번 꺾어 걷기 */
  const routeTo = useCallback(
    (id: AssistantId, target: Pt) => {
      const here = posRef.current[id];
      const inside = (p: Pt) => p.x < 32.5;
      if (inside(here) !== inside(target)) {
        walkVia(id, DOOR, target);
      } else {
        walkTo(id, target);
      }
    },
    [walkTo, walkVia, posRef],
  );

  const gather = useCallback(
    (next: Exclude<Mode, "free">) => {
      setMode(next);
      if (next === "meeting") {
        routeTo("shiny", SEATS.meeting.shiny);
        window.setTimeout(() => routeTo("flta", SEATS.meeting.flta), 420);
      } else if (next === "lounge") {
        routeTo("shiny", SEATS.lounge.shiny);
        window.setTimeout(() => routeTo("flta", SEATS.lounge.flta), 420);
      } else {
        routeTo("shiny", HOME.shiny);
        routeTo("flta", HOME.flta);
      }
      window.setTimeout(
        () => flashCheer(modeCopy[next].emoji),
        next === "home" ? 1900 : 3200,
      );
    },
    [flashCheer, routeTo],
  );

  const goFree = useCallback(() => {
    setMode("free");
    flashCheer("✨");
  }, [flashCheer]);

  /* 자동 산책 */
  useEffect(() => {
    if (mode !== "free") return;
    const timer = window.setInterval(() => {
      (["shiny", "flta"] as AssistantId[]).forEach((id, i) => {
        if (walkingRef.current[id]) return;
        if (Math.random() > 0.68) return;
        const here = posRef.current[id];
        const other = posRef.current[id === "shiny" ? "flta" : "shiny"];
        const far = Math.random() < 0.4;
        const pool = (far ? STROLL : WANDER).filter(
          (p) =>
            Math.hypot(p.x - here.x, p.y - here.y) > 13 &&
            Math.hypot(p.x - other.x, p.y - other.y) > 15,
        );
        if (!pool.length) return;
        const target = pool[Math.floor(Math.random() * pool.length)];
        window.setTimeout(() => routeTo(id, target), i * 420);
      });
    }, 5000);
    return () => window.clearInterval(timer);
  }, [mode, routeTo, posRef, walkingRef]);

  /* ── 봄이: 자유 산책 · 말풍선 · 쓰다듬기 ─────────────── */
  const patBomi = useCallback(() => {
    setBomiLine(BOMI.patLines[Math.floor(Math.random() * BOMI.patLines.length)]);
    setBomiCheer(BOMI.pats[Math.floor(Math.random() * BOMI.pats.length)]);
    pulse("bomi");
    if (bomiCheerTimer.current !== null)
      window.clearTimeout(bomiCheerTimer.current);
    bomiCheerTimer.current = window.setTimeout(
      () => setBomiCheer(undefined),
      1600,
    );
  }, [pulse]);

  /* 산책 ON — 바닥을 통통 튀며 자주 돌아다닌다 */
  useEffect(() => {
    if (mode !== "free") return;
    const timer = window.setInterval(() => {
      if (bomiWalkingRef.current.bomi) return;
      const here = bomiPosRef.current.bomi;
      const pool = BOMI_WANDER.filter(
        (p) => Math.hypot(p.x - here.x, p.y - here.y) > 6,
      );
      if (!pool.length) return;
      bomiWalkTo("bomi", pool[Math.floor(Math.random() * pool.length)]);
    }, 2600);
    return () => window.clearInterval(timer);
  }, [mode, bomiPosRef, bomiWalkTo, bomiWalkingRef]);

  /* 거의 쉬지 않는 애교 말풍선 — 가끔 저절로 하트도 띄운다 (산책 중에만) */
  useEffect(() => {
    if (mode !== "free") return;
    let hide: number | null = null;
    const timer = window.setInterval(() => {
      bomiLineIndex.current += 1;
      setBomiLine(BOMI.lines[bomiLineIndex.current % BOMI.lines.length]);
      pulse("bomi");
      if (Math.random() < 0.45) {
        setBomiCheer(BOMI_CHEERS[Math.floor(Math.random() * BOMI_CHEERS.length)]);
        if (bomiCheerTimer.current !== null)
          window.clearTimeout(bomiCheerTimer.current);
        bomiCheerTimer.current = window.setTimeout(
          () => setBomiCheer(undefined),
          1500,
        );
      }
      if (Math.random() < 0.04) {
        if (hide !== null) window.clearTimeout(hide);
        hide = window.setTimeout(() => setBomiLine(null), 2000);
      }
    }, 4600);
    return () => {
      window.clearInterval(timer);
      if (hide !== null) window.clearTimeout(hide);
    };
  }, [mode, pulse]);

  /* 산책을 멈추면 자기 자리로 돌아가 기다린다 */
  useEffect(() => {
    if (mode === "free") {
      setBomiLine("신난다! 🐾");
      return;
    }
    bomiWalkTo("bomi", BOMI_BED);
    setBomiLine("쿨쿨... 💤");
  }, [mode, bomiWalkTo]);

  useEffect(() => {
    return () => {
      if (bomiCheerTimer.current !== null)
        window.clearTimeout(bomiCheerTimer.current);
    };
  }, []);

  /* 709호 입주 피클은 방 안에서 천천히 자리를 옮기고 인사를 건넨다 */
  useEffect(() => {
    const timer = window.setInterval(() => {
      setResidentSpot((i) => (i + 1) % NEIGHBOR_SPOTS.length);
      setResidentLine((i) => (i + 1) % neighborOffice.resident.bubbles.length);
    }, 4600);
    return () => window.clearInterval(timer);
  }, []);

  /* 데모 손님은 커피챗 말풍선을 번갈아 띄운다 */
  useEffect(() => {
    if (!guestDemo) {
      setGuestLine(0);
      return;
    }
    const timer = window.setInterval(
      () => setGuestLine((i) => (i + 1) % loungeGuest.lines.length),
      5200,
    );
    return () => window.clearInterval(timer);
  }, [guestDemo]);

  useEffect(() => {
    return () => {
      if (cheerTimer.current !== null) window.clearTimeout(cheerTimer.current);
    };
  }, []);

  const select = (t: OfficeTarget) => {
    setSelected(t);
    if (typeof window !== "undefined" && window.innerWidth < 1024) {
      window.setTimeout(() => {
        panelRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 60);
    }
  };

  const controlButtons: {
    key: Exclude<Mode, "free">;
    icon: typeof UsersIcon;
    accent: string;
  }[] = [
    {
      key: "home",
      icon: SendIcon,
      accent:
        "border-[#8B5CF6]/45 bg-[#8B5CF6]/15 text-[#DDD6FE] hover:bg-[#8B5CF6]/25",
    },
    {
      key: "meeting",
      icon: UsersIcon,
      accent: "border-sky-400/45 bg-sky-400/15 text-sky-100 hover:bg-sky-400/25",
    },
    {
      key: "lounge",
      icon: SparkIcon,
      accent:
        "border-[#F59E0B]/45 bg-[#F59E0B]/15 text-[#FCD34D] hover:bg-[#F59E0B]/25",
    },
  ];

  /* 피클 대화가 도는 동안 말풍선이 그 대사를 순서대로 보여준다 */
  const pickleLine = pickle.current;
  const shinyBubble =
    pickleLine?.sender === "shiny"
      ? pickleLine.text
      : (officeShiny?.text ?? shinyChat?.text ?? bubbleFor("shiny", mode));
  const fltaBubble =
    pickleLine?.sender === "flta"
      ? pickleLine.text
      : (officeFlta?.text ?? bubbleFor("flta", mode));
  const neighborBubble =
    pickleLine?.sender === "wisihyeon"
      ? pickleLine.text
      : (wisiChat?.text ??
        neighborOffice.resident.bubbles[residentLine] ??
        neighborOffice.resident.bubbles[0]);

  return (
    <div className="px-3 pb-6 pt-3 md:px-8 md:pb-10 md:pt-6">
      <div className="mx-auto w-full max-w-[1180px]">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h1 className="text-[17px] font-extrabold tracking-tight text-slate-100 md:text-[22px]">
              타임즈 오피스
            </h1>
            <p className="mt-1 hidden text-[11px] text-slate-500 sm:block">
              셔니·플타가 일하는 사무실 — 봄이도 바닥을 산책해요. 맵 아래
              채팅으로 바로 업무를 시키세요. 709호엔 위시현 님이 입주했어요
            </p>
          </div>
          <div className="flex shrink-0 flex-col items-end gap-1">
            <Badge tone="emerald" dot className="whitespace-nowrap">
              실시간 동기화
            </Badge>
            <span className="whitespace-nowrap text-[9px] text-slate-600">
              {officeStatus.asOfShort} 기준
            </span>
          </div>
        </div>

        <div className="mt-2 grid gap-3 lg:grid-cols-[1.55fr_1fr] lg:items-start">
          <div className="min-w-0">
            {/* ── 게임 무대 ─────────────────────────── */}
            <div
              className="animate-pop-in relative aspect-[1448/1086] w-full overflow-hidden rounded-2xl border border-line/80 bg-[#0A0E17] shadow-card"
              data-testid="office-map"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/office-map-bg.png"
                alt="타임즈 오피스 게임형 탑다운 맵"
                className="pointer-events-none absolute inset-0 h-full w-full select-none object-cover brightness-[1.05] saturate-[1.02]"
                draggable={false}
              />

              {/* 따뜻한 조명 · 비네트 */}
              <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(120%_90%_at_50%_-10%,rgba(255,214,170,0.18),transparent_58%)]" />
              <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(94%_84%_at_50%_48%,transparent_50%,rgba(6,9,17,0.34)_100%)]" />
              <div className="pointer-events-none absolute inset-x-0 top-0 h-10 bg-gradient-to-b from-[#0B0F19]/45 to-transparent" />

              {/* 부유하는 먼지 입자 */}
              {[
                { x: 38, y: 24, d: 0 },
                { x: 62, y: 30, d: 1.1 },
                { x: 47, y: 55, d: 2.2 },
                { x: 71, y: 44, d: 0.6 },
                { x: 28, y: 70, d: 1.7 },
                { x: 58, y: 84, d: 2.8 },
              ].map((p, i) => (
                <span
                  key={i}
                  className="animate-dust pointer-events-none absolute h-[3px] w-[3px] rounded-full bg-[#FFE6BE]/70 blur-[0.5px]"
                  style={{
                    left: `${p.x}%`,
                    top: `${p.y}%`,
                    animationDelay: `${p.d}s`,
                  }}
                />
              ))}

              {/* 현황판 월 */}
              <WallBoard
                active={selected === "board"}
                onSelect={() => select("board")}
              />

              {/* 구역 */}
              {ZONES.map((z) => (
                <ZoneSpot
                  key={z.id}
                  zone={z}
                  active={selected === z.id}
                  onSelect={() => select(z.id as OfficeTarget)}
                />
              ))}

              {/* 709호 (건물 입주실 · 위시현 입주) */}
              <Room709
                active={selected === "neighbor"}
                onSelect={() => select("neighbor")}
                residentName={neighborOffice.resident.name}
              />

              {/* 709호 입주 피클 · 라운지 손님 */}
              <CritterFigure
                tone="sky"
                name={neighborOffice.resident.name}
                glyph={neighborOffice.resident.glyph}
                bubble={neighborBubble}
                pos={NEIGHBOR_SPOTS[residentSpot]}
                selected={selected === "neighbor"}
                onSelect={() => select("neighbor")}
                transitionMs={2400}
                flash={Boolean(flash.neighbor)}
                z={40}
              />
              {guestDemo && (
                <Visitor
                  pos={GUEST_SPOT}
                  bubble={loungeGuest.lines[guestLine]}
                  label={loungeGuest.sample.name}
                  glyph={loungeGuest.sample.glyph}
                  selected={selected === "guest"}
                  onSelect={() => select("guest")}
                />
              )}

              {/* 대표님 말풍선 — 업무실에서 방금 보낸 말 */}
              {officeDesk && (
                <DeskBubble text={officeDesk.text} flash={Boolean(flash.desk)} />
              )}

              {/* 캐릭터 */}
              <Critter
                id="shiny"
                pos={pos.shiny}
                walking={walking.shiny}
                selected={selected === "shiny"}
                onSelect={() => select("shiny")}
                bubble={shinyBubble}
                cheer={cheer.shiny}
                flash={Boolean(flash.shiny)}
                warn
              />
              <Critter
                id="flta"
                pos={pos.flta}
                walking={walking.flta}
                selected={selected === "flta"}
                onSelect={() => select("flta")}
                bubble={fltaBubble}
                cheer={cheer.flta}
                flash={Boolean(flash.flta)}
              />

              {/* 봄이 — 바닥을 톡톡, 누르면 반가워한다 */}
              <PetFigure
                bubble={bomiLine}
                pos={bomiPos.bomi}
                walking={bomiWalking.bomi}
                onTap={patBomi}
                cheer={bomiCheer}
                flash={Boolean(flash.bomi)}
              />

              {/* 하단 HUD */}
              <div className="pointer-events-none absolute bottom-1.5 left-2 flex items-center gap-1 rounded-full border border-white/15 bg-[#0B0F19]/70 px-2 py-[3px] text-[6.5px] font-semibold text-slate-200/90 backdrop-blur-sm md:bottom-2 md:left-2.5 md:text-[8px]">
                <span className="h-1 w-1 animate-blink-dot rounded-full bg-emerald-400 md:h-1.5 md:w-1.5" />
                {mode === "free"
                  ? "자동 산책 중"
                  : mode === "home"
                    ? "자리로 복귀"
                    : mode === "meeting"
                      ? "회의실 집합"
                      : "라운지 휴식"}
              </div>
            </div>

            {/* ── 게임 컨트롤 (한 줄 컴팩트) ─────────── */}
            <div className="mt-1.5 rounded-2xl border border-white/[0.07] bg-[#131A2A]/60 p-1 backdrop-blur-xl">
              <div className="grid grid-cols-4 gap-1">
                {controlButtons.map(({ key, icon: Icon, accent }) => (
                  <button
                    key={key}
                    onClick={() => gather(key)}
                    aria-pressed={mode === key}
                    aria-label={modeCopy[key].label}
                    className={cn(
                      "flex items-center justify-center gap-1 rounded-xl border px-1 py-[6px] text-[9.5px] font-bold transition active:scale-[0.97] md:gap-1.5 md:text-[11px]",
                      accent,
                      mode === key && "ring-1 ring-inset ring-white/30",
                    )}
                  >
                    <Icon className="h-3 w-3 shrink-0 md:h-3.5 md:w-3.5" />
                    {modeCopy[key].short}
                  </button>
                ))}
                <button
                  onClick={goFree}
                  aria-pressed={mode === "free"}
                  aria-label="자동 산책 켜기"
                  className={cn(
                    "flex items-center justify-center gap-1 rounded-xl border px-1 py-[6px] text-[9.5px] font-bold transition active:scale-[0.97] md:gap-1.5 md:text-[11px]",
                    mode === "free"
                      ? "border-emerald-400/45 bg-emerald-400/15 text-[#A7F3D0]"
                      : "border-white/[0.08] bg-white/[0.03] text-slate-400 hover:text-slate-200",
                  )}
                >
                  <span
                    className={cn(
                      "h-1.5 w-1.5 shrink-0 rounded-full",
                      mode === "free"
                        ? "animate-blink-dot bg-emerald-400"
                        : "bg-slate-600",
                    )}
                  />
                  {mode === "free" ? "산책 ON" : "산책"}
                </button>
              </div>
            </div>

            {/* ── 채팅 (맵 바로 아래) ───────────────── */}
            <OfficeChat
              work={work}
              room={room}
              roomTab={chatRoom}
              onRoomTab={setChatRoom}
              onPickle={() => void pickle.play()}
              pickleBusy={pickle.busy}
              highlightId={pickle.current?.id ?? null}
            />

            <div className="mt-1.5 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 px-1">
              <p className="flex items-center gap-1 text-[9px] text-slate-600">
                <MapPinIcon className="h-2.5 w-2.5" />
                캐릭터·가구·구역을 누르면 상세가 열립니다 · 봄이는 쓰다듬으면
                반가워해요
              </p>
              <p className="hidden items-center gap-2 text-[9px] text-slate-600 sm:flex">
                <span className="flex items-center gap-1">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#8B5CF6]" />
                  셔니
                </span>
                <span className="flex items-center gap-1">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#10B981]" />
                  플타
                </span>
                <span className="flex items-center gap-1">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#F472B6]" />
                  봄이
                </span>
                <span className="flex items-center gap-1">
                  <span className="h-1.5 w-1.5 rounded-full bg-sky-400" />
                  709호
                </span>
                <span className="flex items-center gap-1">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#FBBF24]" />
                  라운지 손님
                </span>
                <span className="flex items-center gap-1">
                  <span className="h-1.5 w-1.5 animate-warn-pulse rounded-full bg-[#F59E0B]" />
                  결재 대기
                </span>
              </p>
            </div>
          </div>

          {/* ── 구역 탭 + 상세 (채팅 아래) ───────────── */}
          <div
            ref={panelRef}
            className="min-w-0 scroll-mt-3 lg:sticky lg:top-2"
            data-selected={selected}
          >
            <TargetSwitch value={selected} onChange={select} />
            <div className="mt-2">
              {selected === "board" && (
                <BoardDetail onGoCommand={onGoCommand} />
              )}
              {selected === "desk" && <DeskDetail onGoCommand={onGoCommand} />}
              {selected === "meeting" && (
                <MeetingDetail onGather={() => gather("meeting")} />
              )}
              {selected === "lounge" && (
                <LoungeDetail
                  onGather={() => gather("lounge")}
                  onGuests={() => select("guest")}
                />
              )}
              {selected === "neighbor" && (
                <Room709Detail onGoCommand={onGoCommand} room={room} />
              )}
              {selected === "guest" && (
                <GuestDetail
                  demo={guestDemo}
                  onToggleDemo={() => setGuestDemo((v) => !v)}
                  onGoCommand={onGoCommand}
                />
              )}
              {(selected === "shiny" || selected === "flta") && (
                <AssistantDetail id={selected} onGoCommand={onGoCommand} />
              )}
            </div>
            <div className="mt-3 flex items-center justify-between rounded-xl border border-line/60 bg-white/[0.02] px-3 py-2.5">
              <p className="text-[10px] text-slate-500">
                {privacy
                  ? "프라이버시 모드 — 이름·번호·금액 가림"
                  : "채팅·지시 기록은 업무실과 지휘실에 함께 남습니다"}
              </p>
              <button
                onClick={() => onGoCommand(selected === "flta" ? "flta" : "shiny")}
                className="flex shrink-0 items-center gap-0.5 text-[10px] font-semibold text-[#C4B5FD]"
              >
                지휘실
                <ArrowUpRight className="h-3 w-3" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
