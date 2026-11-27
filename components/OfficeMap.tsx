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
import { Amount, MaskedText, PersonName, Phone, usePrivacy } from "@/lib/privacy";

/** 옆 사무실 입주사 · 라운지 손님 (v0.4) */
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
  neighbor: "옆 사무실",
  guest: "라운지 손님",
};

/* ── 게임 무대 좌표 (맵 이미지 대비 %) ─────────────────── */

type Pt = { x: number; y: number };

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

type Zone = {
  id: OfficeTarget;
  x: number;
  y: number;
  w: number;
  h: number;
  label: string;
  tone: "purple" | "emerald" | "amber" | "sky" | "slate";
  labelAt: "tl" | "tr" | "bl";
  showLabel?: boolean;
};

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

const zoneTone = {
  purple: {
    line: "border-[#A78BFA]/70",
    fill: "bg-[#8B5CF6]/[0.09]",
    chip: "border-[#8B5CF6]/50 bg-[#8B5CF6]/25 text-[#E9D5FF]",
    dot: "bg-[#A78BFA]",
  },
  emerald: {
    line: "border-[#34D399]/70",
    fill: "bg-[#10B981]/[0.09]",
    chip: "border-[#10B981]/50 bg-[#10B981]/25 text-[#A7F3D0]",
    dot: "bg-[#34D399]",
  },
  amber: {
    line: "border-[#FBBF24]/70",
    fill: "bg-[#F59E0B]/[0.09]",
    chip: "border-[#F59E0B]/50 bg-[#F59E0B]/25 text-[#FCD34D]",
    dot: "bg-[#FBBF24]",
  },
  sky: {
    line: "border-sky-300/70",
    fill: "bg-sky-400/[0.09]",
    chip: "border-sky-400/50 bg-sky-400/25 text-sky-100",
    dot: "bg-sky-300",
  },
  slate: {
    line: "border-white/50",
    fill: "bg-white/[0.07]",
    chip: "border-white/30 bg-white/15 text-slate-100",
    dot: "bg-slate-300",
  },
} as const;

const easeInOut = (t: number) =>
  t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;

/* ── 귀여운 클레이 마스코트 (SVG) ──────────────────────── */

const CRITTER_PALETTE: Record<
  CritterId,
  { light: string; mid: string; dark: string }
> = {
  shiny: { light: "#D8CCFF", mid: "#8B5CF6", dark: "#4C1D95" },
  flta: { light: "#B8F5DD", mid: "#10B981", dark: "#065F46" },
  neighbor: { light: "#BAE6FD", mid: "#0EA5E9", dark: "#0C4A6E" },
  guest: { light: "#FDE68A", mid: "#F59E0B", dark: "#78350F" },
};

function CritterSvg({ id, walking }: { id: CritterId; walking: boolean }) {
  const { light, mid, dark } = CRITTER_PALETTE[id];
  const uid = `cr-${id}`;
  const body =
    "M50 12 C76 12 91 32 91 56 C91 84 74 100 50 100 C26 100 9 84 9 56 C9 32 24 12 50 12 Z";

  return (
    <svg
      viewBox="0 0 100 116"
      className={cn(
        "h-full w-full overflow-visible",
        walking ? "animate-walk-bob" : "animate-idle-bob",
      )}
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={`${uid}-body`} cx="34%" cy="22%" r="86%">
          <stop offset="0%" stopColor={light} />
          <stop offset="46%" stopColor={mid} />
          <stop offset="100%" stopColor={dark} />
        </radialGradient>
        <radialGradient id={`${uid}-gloss`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.5" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${uid}-rim`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.5" />
          <stop offset="42%" stopColor="#FFFFFF" stopOpacity="0.02" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.26" />
        </linearGradient>
        <radialGradient id={`${uid}-shade`} cx="50%" cy="100%" r="62%">
          <stop offset="0%" stopColor={dark} stopOpacity="0.6" />
          <stop offset="100%" stopColor={dark} stopOpacity="0" />
        </radialGradient>
        <clipPath id={`${uid}-clip`}>
          <path d={body} />
        </clipPath>
      </defs>

      {/* 발 */}
      <ellipse cx="35" cy="103" rx="11.5" ry="7.5" fill={dark} />
      <ellipse cx="65" cy="103" rx="11.5" ry="7.5" fill={dark} />

      {/* 안테나 */}
      <path
        d="M50 15 L50 5"
        stroke={mid}
        strokeWidth="3.4"
        strokeLinecap="round"
      />
      <circle cx="50" cy="3" r="8" fill={light} opacity="0.22" />
      <circle cx="50" cy="3" r="4.4" fill={light} />

      {/* 팔 */}
      <ellipse cx="9" cy="63" rx="7.2" ry="9" fill={mid} />
      <ellipse cx="91" cy="63" rx="7.2" ry="9" fill={mid} />

      {/* 몸통 */}
      <path d={body} fill={`url(#${uid}-body)`} />
      <g clipPath={`url(#${uid}-clip)`}>
        <ellipse cx="50" cy="106" rx="54" ry="36" fill={`url(#${uid}-shade)`} />
        <ellipse cx="35" cy="33" rx="18" ry="12" fill={`url(#${uid}-gloss)`} />
        <ellipse cx="50" cy="16" rx="26" ry="6" fill="#FFFFFF" opacity="0.16" />
      </g>
      <path d={body} fill="none" stroke="#FFFFFF" strokeOpacity="0.3" strokeWidth="1.4" />

      {/* 눈 */}
      <g
        className="animate-blink-eye"
        style={{ transformBox: "fill-box", transformOrigin: "center" }}
      >
        <ellipse cx="37" cy="52" rx="8.6" ry="10.4" fill="#0D0A18" />
        <ellipse cx="63" cy="52" rx="8.6" ry="10.4" fill="#0D0A18" />
        <circle cx="33.8" cy="47.6" r="3.1" fill="#FFFFFF" opacity="0.95" />
        <circle cx="59.8" cy="47.6" r="3.1" fill="#FFFFFF" opacity="0.95" />
        <circle cx="40.2" cy="56.2" r="1.7" fill={light} opacity="0.8" />
        <circle cx="66.2" cy="56.2" r="1.7" fill={light} opacity="0.8" />
      </g>

      {/* 볼터치 */}
      <ellipse cx="23.5" cy="66" rx="7.2" ry="4.2" fill="#FB7185" opacity="0.45" />
      <ellipse cx="76.5" cy="66" rx="7.2" ry="4.2" fill="#FB7185" opacity="0.45" />

      {/* 입 */}
      <path
        d="M43 64.5 q7 6.5 14 0"
        stroke="#2C1533"
        strokeWidth="2.4"
        strokeLinecap="round"
        fill="none"
        opacity="0.72"
      />
    </svg>
  );
}

function SpeechBubble({
  children,
  tone,
}: {
  children: React.ReactNode;
  tone: CritterId;
}) {
  const skin =
    tone === "shiny"
      ? "border-[#A78BFA]/45 bg-[#160F2B]/88 text-[#E9D5FF]"
      : tone === "flta"
        ? "border-[#34D399]/45 bg-[#06231C]/88 text-[#A7F3D0]"
        : tone === "neighbor"
          ? "border-sky-400/50 bg-[#04202F]/90 text-sky-100"
          : "border-[#F59E0B]/50 bg-[#231706]/92 text-[#FDE68A]";
  const tail =
    tone === "shiny"
      ? "border-[#A78BFA]/45 bg-[#160F2B]"
      : tone === "flta"
        ? "border-[#34D399]/45 bg-[#06231C]"
        : tone === "neighbor"
          ? "border-sky-400/50 bg-[#04202F]"
          : "border-[#F59E0B]/50 bg-[#231706]";
  return (
    <div
      className={cn(
        "relative rounded-[9px] border px-1.5 py-[4px] text-center text-[7px] font-semibold leading-[1.3] shadow-[0_10px_20px_-12px_rgba(0,0,0,0.9)] break-keep whitespace-pre-line backdrop-blur-md md:rounded-[10px] md:px-2 md:py-[5px] md:text-[9px]",
        skin,
      )}
    >
      {children}
      <span
        className={cn(
          "absolute -bottom-[4.5px] left-1/2 h-2 w-2 -translate-x-1/2 rotate-45 rounded-[1px] border-b border-r",
          tail,
        )}
      />
    </div>
  );
}

function Critter({
  id,
  pos,
  walking,
  selected,
  onSelect,
  bubble,
  cheer,
  warn,
}: {
  id: AssistantId;
  pos: Pt;
  walking: boolean;
  selected: boolean;
  onSelect: () => void;
  bubble: string;
  cheer?: string;
  warn?: boolean;
}) {
  const a = assistants[id];
  const isShiny = id === "shiny";

  return (
    <div
      className="pointer-events-none absolute z-30 -translate-x-1/2 -translate-y-1/2"
      style={{ left: `${pos.x}%`, top: `${pos.y}%` }}
    >
      {/* 선택 발광 */}
      {selected && (
        <span
          className={cn(
            "pointer-events-none absolute left-1/2 top-1/2 -z-10 h-16 w-16 -translate-x-1/2 -translate-y-1/2 rounded-full blur-xl md:h-24 md:w-24",
            isShiny ? "bg-[#8B5CF6]/45" : "bg-[#10B981]/40",
          )}
        />
      )}

      {/* 말풍선 */}
      <div className="absolute bottom-[calc(100%+5px)] left-1/2 w-max max-w-[72px] -translate-x-1/2 md:max-w-[90px]">
        <SpeechBubble tone={id}>{bubble}</SpeechBubble>
      </div>

      {/* 감정 이모지 */}
      {cheer && (
        <span className="animate-cheer absolute -top-7 left-1/2 -translate-x-1/2 text-[13px] md:text-[16px]">
          {cheer}
        </span>
      )}

      {/* 캐릭터 */}
      <button
        onClick={onSelect}
        aria-label={`${a.name} 상세 보기`}
        aria-pressed={selected}
        className="pointer-events-auto group relative block w-[32px] outline-none md:w-[44px]"
      >
        <span
          className={cn(
            "absolute bottom-[1px] left-1/2 h-[5px] w-[58%] -translate-x-1/2 rounded-[50%] bg-black/45 blur-[2px] md:h-[7px]",
            walking && "animate-shadow-bob",
          )}
        />
        <span
          className={cn(
            "relative block",
            selected && "drop-shadow-[0_0_8px_rgba(255,255,255,0.35)]",
          )}
        >
          <CritterSvg id={id} walking={walking} />
        </span>

        {/* 자음 배지 */}
        <span
          className={cn(
            "absolute -bottom-0.5 -right-1 grid h-[13px] w-[13px] place-items-center rounded-full border border-white/30 bg-[#0B0F19] text-[7px] font-bold leading-none text-white shadow-md md:h-4 md:w-4 md:text-[8.5px]",
            isShiny ? "ring-1 ring-[#A78BFA]/60" : "ring-1 ring-[#34D399]/60",
          )}
        >
          {a.glyph}
        </span>

        {/* 경고 배지 */}
        {warn && (
          <span className="animate-badge-bob absolute -right-2 top-[38%] grid h-[15px] w-[15px] place-items-center rounded-full bg-[#F59E0B] text-[10px] font-black leading-none text-[#3A2400] shadow-[0_0_12px_rgba(245,158,11,0.9)] md:h-[18px] md:w-[18px] md:text-[11px]">
            !
          </span>
        )}
      </button>

      {/* 이름표 */}
      <span
        className={cn(
          "pointer-events-none absolute left-1/2 top-[calc(100%+2px)] -translate-x-1/2 whitespace-nowrap rounded-full border px-1.5 py-[1px] text-[7px] font-bold leading-none backdrop-blur-sm md:px-2 md:py-[2px] md:text-[8.5px]",
          isShiny
            ? "border-[#A78BFA]/40 bg-[#1A1230]/85 text-[#E9D5FF]"
            : "border-[#34D399]/40 bg-[#06251E]/85 text-[#A7F3D0]",
        )}
      >
        {a.name}
      </span>
    </div>
  );
}

/* ── 옆 사무실 · 라운지 손님 (v0.4) ─────────────────── */

/* 옆 사무실 안에서 옮겨 다니는 자리 (방 이름표를 가리지 않게 아래쪽으로) */
const NEIGHBOR_SPOTS: Pt[] = [
  { x: 76.5, y: 19.5 },
  { x: 88, y: 17.5 },
  { x: 81.5, y: 22 },
];
const GUEST_SPOT: Pt = { x: 91.5, y: 57.5 };

function NeighborRoom({
  active,
  demo,
  onSelect,
}: {
  active: boolean;
  demo: boolean;
  onSelect: () => void;
}) {
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onSelect}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onSelect();
        }
      }}
      aria-label="옆 사무실 상세 보기"
      aria-pressed={active}
      className={cn(
        "group absolute z-10 cursor-pointer rounded-xl border border-dashed backdrop-blur-[1px] transition focus:outline-none focus-visible:ring-1 focus-visible:ring-sky-300/60",
        active
          ? "border-sky-300/70 bg-[#06121C]/55 shadow-[0_0_24px_-10px_rgba(56,189,248,0.6)]"
          : "border-sky-300/35 bg-[#06121C]/38 hover:border-sky-300/60 hover:bg-[#06121C]/50",
      )}
      style={{ left: "69.5%", top: "1.5%", width: "29%", height: "27%" }}
    >
      <span className="pointer-events-none absolute inset-0 rounded-xl bg-gradient-to-br from-sky-400/[0.08] via-transparent to-transparent" />

      <span className="absolute left-1 top-1 flex items-center gap-1 rounded-full border border-sky-400/45 bg-[#04121C]/88 px-1.5 py-[1px] text-[6.5px] font-bold leading-none text-sky-100 md:text-[8px]">
        <span className="h-[3px] w-[3px] rounded-full bg-sky-300" />
        옆 사무실 · 402호
      </span>
      <span className="absolute right-1 top-1 rounded-full border border-white/15 bg-[#0B0F19]/85 px-1.5 py-[1px] text-[6px] font-semibold leading-none text-slate-300 md:text-[7.5px]">
        {demo ? "데모 입주" : "입주 대기"}
      </span>

      <span className="absolute -left-[6px] top-1/2 grid h-3 w-3 -translate-y-1/2 place-items-center rounded-full border border-sky-300/50 bg-[#04121C] text-[6px] leading-none text-sky-200 md:h-4 md:w-4 md:text-[8px]">
        ↔
      </span>

      {!demo && (
        <span className="absolute inset-x-2 bottom-2.5 flex flex-col items-center gap-[2px] rounded-md border border-white/10 bg-white/[0.04] px-1 py-[3px] text-center">
          <span className="text-[6px] font-semibold leading-tight text-slate-200/90 md:text-[7.5px]">
            3명 저장 · 공유 범위 설정 시 활성화
          </span>
          <span className="text-[5px] leading-none text-slate-500 md:text-[6.5px]">
            데모로 미리 볼 수 있어요
          </span>
        </span>
      )}
    </div>
  );
}

function Visitor({
  id,
  pos,
  bubble,
  label,
  glyph,
  selected,
  onSelect,
  moving,
}: {
  id: VisitorId;
  pos: Pt;
  bubble: string;
  label: string;
  glyph: string;
  selected: boolean;
  onSelect: () => void;
  moving?: boolean;
}) {
  const isNeighbor = id === "neighbor";
  return (
    <div
      className="pointer-events-none absolute z-40 -translate-x-1/2 -translate-y-1/2"
      style={{
        left: `${pos.x}%`,
        top: `${pos.y}%`,
        transition: moving
          ? "left 2400ms ease-in-out, top 2400ms ease-in-out"
          : undefined,
      }}
    >
      {selected && (
        <span
          className={cn(
            "pointer-events-none absolute left-1/2 top-1/2 -z-10 h-14 w-14 -translate-x-1/2 -translate-y-1/2 rounded-full blur-xl md:h-20 md:w-20",
            isNeighbor ? "bg-sky-400/40" : "bg-[#F59E0B]/40",
          )}
        />
      )}

      <div className="absolute bottom-[calc(100%+5px)] left-1/2 w-max max-w-[74px] -translate-x-1/2 md:max-w-[96px]">
        <SpeechBubble tone={id}>{bubble}</SpeechBubble>
      </div>

      <button
        onClick={onSelect}
        aria-label={`${label} 상세 보기`}
        aria-pressed={selected}
        className="pointer-events-auto group relative block w-[26px] outline-none md:w-[34px]"
      >
        <span className="absolute bottom-[1px] left-1/2 h-[4px] w-[58%] -translate-x-1/2 rounded-[50%] bg-black/45 blur-[2px] md:h-[6px]" />
        <span
          className={cn(
            "relative block",
            selected && "drop-shadow-[0_0_8px_rgba(255,255,255,0.35)]",
          )}
        >
          <CritterSvg id={id} walking={false} />
        </span>
        <span
          className={cn(
            "absolute -bottom-0.5 -right-1 grid h-[13px] w-[13px] place-items-center rounded-full border border-white/30 bg-[#0B0F19] text-[7px] font-bold leading-none text-white shadow-md md:h-4 md:w-4 md:text-[8.5px]",
            isNeighbor ? "ring-1 ring-sky-300/60" : "ring-1 ring-[#FBBF24]/60",
          )}
        >
          {glyph}
        </span>
      </button>

      <span
        className={cn(
          "pointer-events-none absolute left-1/2 top-[calc(100%+2px)] w-max -translate-x-1/2 whitespace-nowrap rounded-full border px-1.5 py-[1px] text-[6.5px] font-bold leading-none backdrop-blur-sm md:px-2 md:py-[2px] md:text-[8px]",
          isNeighbor
            ? "border-sky-300/40 bg-[#04121C]/88 text-sky-100"
            : "border-[#FBBF24]/40 bg-[#231706]/90 text-[#FDE68A]",
        )}
      >
        {label} · 데모
      </span>
    </div>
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
      <span className="pointer-events-none absolute -inset-2 -z-10 rounded-xl bg-[#8B5CF6]/18 blur-lg" />
      <span
        className={cn(
          "relative flex h-full w-full flex-col justify-between overflow-hidden rounded-[5px] border bg-[#070B14]/88 px-1 py-[3px] text-left shadow-[0_10px_24px_-12px_rgba(0,0,0,0.95)] backdrop-blur-[2px] transition md:rounded-md md:px-2 md:py-1.5",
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

/* ── 구역 터치 영역 ───────────────────────────────────── */

function ZoneSpot({
  zone,
  active,
  onSelect,
}: {
  zone: Zone;
  active: boolean;
  onSelect: () => void;
}) {
  const tone = zoneTone[zone.tone];
  const labelPos =
    zone.labelAt === "tl"
      ? "left-1 top-1"
      : zone.labelAt === "tr"
        ? "right-1 top-1"
        : "bottom-1 left-1";
  return (
    <button
      onClick={onSelect}
      aria-label={`${zone.label} 상세 보기`}
      aria-pressed={active}
      className={cn(
        "group absolute z-10 rounded-lg border transition",
        active
          ? cn(tone.line, tone.fill)
          : "border-transparent hover:border-white/35 hover:bg-white/[0.06]",
      )}
      style={{
        left: `${zone.x}%`,
        top: `${zone.y}%`,
        width: `${zone.w}%`,
        height: `${zone.h}%`,
      }}
    >
      <span
        className={cn(
          "absolute flex items-center gap-1 whitespace-nowrap rounded-full border px-1.5 py-[1.5px] text-[6.5px] font-bold leading-none tracking-tight shadow-[0_6px_14px_-8px_rgba(0,0,0,0.9)] backdrop-blur-[2px] transition md:px-2 md:py-[2.5px] md:text-[8.5px]",
          labelPos,
          zone.showLabel === false && "opacity-0 group-hover:opacity-100",
          active
            ? tone.chip
            : "border-white/15 bg-[#0B0F19]/72 text-slate-200/90 group-hover:border-white/35 group-hover:text-white",
        )}
      >
        <span
          className={cn(
            "h-[3px] w-[3px] rounded-full md:h-1 md:w-1",
            active ? "bg-current" : tone.dot,
          )}
        />
        {zone.label}
      </span>
    </button>
  );
}

/* ── 게임 컨트롤 바 ───────────────────────────────────── */

type Mode = "free" | "home" | "meeting" | "lounge";

const modeCopy: Record<Mode, { label: string; emoji: string }> = {
  free: { label: "자동 산책", emoji: "🚶" },
  home: { label: "모두 자리로", emoji: "🖥️" },
  meeting: { label: "회의실 집합", emoji: "💬" },
  lounge: { label: "라운지 휴식", emoji: "☕" },
};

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
              ? "bg-[#8B5CF6]/18 text-[#DDD6FE] ring-1 ring-inset ring-[#8B5CF6]/35"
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
      <div className="pointer-events-none absolute -right-10 -top-12 h-32 w-32 rounded-full bg-[#F59E0B]/12 blur-2xl" />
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
      <div className="pointer-events-none absolute -right-10 -top-12 h-32 w-32 rounded-full bg-[#8B5CF6]/18 blur-2xl" />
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
          isShiny ? "bg-[#8B5CF6]/20" : "bg-[#10B981]/18",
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
      <div className="pointer-events-none absolute -right-10 -top-12 h-32 w-32 rounded-full bg-[#F59E0B]/14 blur-2xl" />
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

/* ── 옆 사무실 상세 (v0.4) ────────────────────────────── */

function NeighborDetail({
  demo,
  onToggleDemo,
  onGoCommand,
}: {
  demo: boolean;
  onToggleDemo: () => void;
  onGoCommand: (id: AssistantId) => void;
}) {
  return (
    <div className="card p-4" data-testid="neighbor-detail">
      <div className="pointer-events-none absolute -right-10 -top-12 h-32 w-32 rounded-full bg-sky-400/14 blur-2xl" />
      <div className="relative flex items-start justify-between">
        <div>
          <div className="flex items-center gap-1.5">
            <p className="text-[15px] font-extrabold text-slate-100">옆 사무실</p>
            <Badge tone="sky">{neighborOffice.room}</Badge>
          </div>
          <p className="mt-0.5 text-[10.5px] text-slate-500">
            {neighborOffice.building} 입주사 · 친한 사이 피클이 들어오는 방
          </p>
        </div>
        <Badge tone={demo ? "emerald" : "slate"} dot>
          {demo ? "데모 입주 중" : neighborOffice.state}
        </Badge>
      </div>

      <div className="relative mt-3 rounded-xl border border-sky-400/25 bg-sky-400/[0.06] px-2.5 py-2">
        <p className="text-[10.5px] font-semibold leading-snug text-sky-100">
          지금은 세 분 모두 공유 범위가 <b>‘모르는 사이(Stranger)’</b>라 입주
          대기 상태입니다.
        </p>
        <p className="mt-1 text-[10px] leading-relaxed text-slate-400">
          {neighborOffice.activation}
        </p>
        <p className="mt-1.5 flex items-center gap-1 text-[9px] text-slate-500">
          <MapPinIcon className="h-2.5 w-2.5" />
          설정 위치 · {neighborOffice.where}
        </p>
      </div>

      <div className="relative mt-3">
        <p className="text-[9px] font-semibold tracking-[0.12em] text-slate-500">
          입주사 대기 명단 {neighborOffice.residents.length}명
        </p>
        <ul className="mt-1.5 space-y-1.5">
          {neighborOffice.residents.map((r) => (
            <li
              key={r.name}
              className="flex items-center gap-2 rounded-xl border border-white/[0.06] bg-white/[0.02] px-2.5 py-2"
            >
              <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-gradient-to-br from-sky-400/30 to-sky-700/30 text-[10px] font-bold text-sky-100">
                {r.name.slice(0, 1)}
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-1">
                  <span className="truncate text-[11px] font-semibold text-slate-200">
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
      </div>

      <div className="relative mt-3 flex flex-wrap items-center gap-1">
        <span className="text-[8.5px] font-semibold tracking-[0.12em] text-slate-600">
          이 방에서
        </span>
        {neighborOffice.joins.map((j) => (
          <span
            key={j}
            className="rounded-full border border-sky-400/25 bg-sky-400/[0.07] px-2 py-[2px] text-[9.5px] font-semibold text-sky-100/90"
          >
            {j}
          </span>
        ))}
      </div>

      <button
        onClick={onToggleDemo}
        aria-pressed={demo}
        aria-label="데모 입주사 체험 토글"
        className={cn(
          "relative mt-3 flex w-full items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-[11px] font-bold transition",
          demo
            ? "border-sky-400/55 bg-sky-400/15 text-sky-100"
            : "border-white/[0.08] bg-white/[0.03] text-slate-300 hover:border-sky-400/35",
        )}
      >
        <span className="flex items-center gap-1.5">
          <span
            className={cn(
              "relative inline-flex h-4 w-7 items-center rounded-full border transition",
              demo
                ? "border-sky-300/60 bg-sky-400/40"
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
          데모 입주사 체험
        </span>
        <span className="text-[10px] font-semibold opacity-80">
          {demo ? "ON" : "OFF"}
        </span>
      </button>
      <p className="relative mt-1.5 text-[9px] leading-relaxed text-slate-500">
        데모는 화면 안에서만 노는 샘플 캐릭터입니다. 실제 연락·공유는 일어나지
        않습니다.
      </p>

      <button
        onClick={() => onGoCommand("shiny")}
        className="relative mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl border border-[#8B5CF6]/40 bg-[#8B5CF6]/15 py-2.5 text-[11.5px] font-bold text-[#DDD6FE] transition hover:bg-[#8B5CF6]/25"
      >
        <SendIcon className="h-3.5 w-3.5" />
        셔니에게 공유 범위 정리 지시
      </button>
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
      <div className="pointer-events-none absolute -right-10 -top-12 h-32 w-32 rounded-full bg-[#F59E0B]/14 blur-2xl" />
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
  const [pos, setPos] = useState<Record<AssistantId, Pt>>(HOME);
  const [walking, setWalking] = useState<Record<AssistantId, boolean>>({
    shiny: false,
    flta: false,
  });
  const [cheer, setCheer] = useState<Partial<Record<AssistantId, string>>>({});
  const [visitorDemo, setVisitorDemo] = useState<{
    neighbor: boolean;
    guest: boolean;
  }>({ neighbor: false, guest: false });
  const [neighborSpot, setNeighborSpot] = useState(0);
  const [guestLine, setGuestLine] = useState(0);

  const posRef = useRef<Record<AssistantId, Pt>>(HOME);
  const rafRef = useRef<Record<AssistantId, number | null>>({
    shiny: null,
    flta: null,
  });
  const walkingRef = useRef<Record<AssistantId, boolean>>({
    shiny: false,
    flta: false,
  });
  const cheerTimer = useRef<number | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const privacy = usePrivacy();

  const walkTo = useCallback((id: AssistantId, target: Pt) => {
    const from = posRef.current[id];
    const dx = target.x - from.x;
    const dy = target.y - from.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 0.8) {
      posRef.current = { ...posRef.current, [id]: target };
      setPos(posRef.current);
      walkingRef.current[id] = false;
      return 0;
    }
    const dur = Math.min(2800, Math.max(650, dist * 70));
    /* 살짝 휘어 걷기 — 가구를 정면으로 가로지르지 않게 */
    const nx = -dy / dist;
    const ny = dx / dist;
    const bend = Math.min(7, dist * 0.3) * (id === "shiny" ? 1 : -1);
    const cx = from.x + dx / 2 + nx * bend;
    const cy = from.y + dy / 2 + ny * bend;
    const start = performance.now();

    if (rafRef.current[id] !== null) {
      cancelAnimationFrame(rafRef.current[id] as number);
    }
    walkingRef.current[id] = true;
    setWalking((w) => ({ ...w, [id]: true }));

    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / dur);
      const e = easeInOut(t);
      const x =
        (1 - e) * (1 - e) * from.x + 2 * (1 - e) * e * cx + e * e * target.x;
      const y =
        (1 - e) * (1 - e) * from.y + 2 * (1 - e) * e * cy + e * e * target.y;
      const next = { x, y };
      posRef.current = { ...posRef.current, [id]: next };
      setPos(posRef.current);
      if (t < 1) {
        rafRef.current[id] = requestAnimationFrame(tick);
      } else {
        posRef.current = { ...posRef.current, [id]: target };
        setPos(posRef.current);
        walkingRef.current[id] = false;
        setWalking((w) => ({ ...w, [id]: false }));
        rafRef.current[id] = null;
      }
    };
    rafRef.current[id] = requestAnimationFrame(tick);
    return dur;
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
        const leg = walkTo(id, DOOR);
        window.setTimeout(() => walkTo(id, target), leg + 70);
      } else {
        walkTo(id, target);
      }
    },
    [walkTo],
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
  }, [mode, routeTo]);

  /* 데모 입주사는 옆 사무실 안에서 천천히 자리를 옮긴다 */
  useEffect(() => {
    if (!visitorDemo.neighbor) {
      setNeighborSpot(0);
      return;
    }
    const timer = window.setInterval(
      () => setNeighborSpot((i) => (i + 1) % NEIGHBOR_SPOTS.length),
      4200,
    );
    return () => window.clearInterval(timer);
  }, [visitorDemo.neighbor]);

  /* 데모 손님은 커피챗 말풍선을 번갈아 띄운다 */
  useEffect(() => {
    if (!visitorDemo.guest) {
      setGuestLine(0);
      return;
    }
    const timer = window.setInterval(
      () => setGuestLine((i) => (i + 1) % loungeGuest.lines.length),
      5200,
    );
    return () => window.clearInterval(timer);
  }, [visitorDemo.guest]);

  useEffect(() => {
    return () => {
      if (rafRef.current.shiny !== null)
        cancelAnimationFrame(rafRef.current.shiny as number);
      if (rafRef.current.flta !== null)
        cancelAnimationFrame(rafRef.current.flta as number);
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

  return (
    <div className="px-4 pb-8 pt-4 md:px-8 md:pb-10 md:pt-6">
      <div className="mx-auto w-full max-w-[1180px]">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h1 className="text-[19px] font-extrabold tracking-tight text-slate-100 md:text-[22px]">
              타임즈 오피스
            </h1>
            <p className="mt-1 text-[11px] text-slate-500">
              셔니·플타가 일하는 사무실 — 구역·캐릭터를 눌러 상태 확인, 옆 사무실·라운지
              손님은 데모로 체험
            </p>
          </div>
          <div className="flex flex-col items-end gap-1">
            <Badge tone="emerald" dot className="whitespace-nowrap">
              실시간 동기화
            </Badge>
            <span className="whitespace-nowrap text-[9px] text-slate-600">
              {officeStatus.asOfShort} 기준
            </span>
          </div>
        </div>

        <div className="mt-3 grid gap-4 lg:grid-cols-[1.5fr_1fr] lg:items-start">
          <div>
            {/* ── 게임 무대 ─────────────────────────── */}
            <div className="animate-pop-in relative aspect-[1448/1086] w-full overflow-hidden rounded-2xl border border-line/80 bg-[#0A0E17] shadow-card">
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
                  onSelect={() => select(z.id)}
                />
              ))}

              {/* 옆 사무실 (건물 입주사) */}
              <NeighborRoom
                active={selected === "neighbor"}
                demo={visitorDemo.neighbor}
                onSelect={() => select("neighbor")}
              />

              {/* 데모 입주사 · 라운지 손님 */}
              {visitorDemo.neighbor && (
                <Visitor
                  id="neighbor"
                  pos={NEIGHBOR_SPOTS[neighborSpot]}
                  bubble={neighborOffice.demoLine}
                  label="샘플 입주사"
                  glyph="ㅇ"
                  selected={selected === "neighbor"}
                  onSelect={() => select("neighbor")}
                  moving
                />
              )}
              {visitorDemo.guest && (
                <Visitor
                  id="guest"
                  pos={GUEST_SPOT}
                  bubble={loungeGuest.lines[guestLine]}
                  label={loungeGuest.sample.name}
                  glyph={loungeGuest.sample.glyph}
                  selected={selected === "guest"}
                  onSelect={() => select("guest")}
                />
              )}

              {/* 캐릭터 */}
              <Critter
                id="shiny"
                pos={pos.shiny}
                walking={walking.shiny}
                selected={selected === "shiny"}
                onSelect={() => select("shiny")}
                bubble={bubbleFor("shiny", mode)}
                cheer={cheer.shiny}
                warn
              />
              <Critter
                id="flta"
                pos={pos.flta}
                walking={walking.flta}
                selected={selected === "flta"}
                onSelect={() => select("flta")}
                bubble={bubbleFor("flta", mode)}
                cheer={cheer.flta}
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

            {/* ── 게임 컨트롤 ───────────────────────── */}
            <div className="mt-2 rounded-2xl border border-white/[0.07] bg-[#131A2A]/60 p-1.5 backdrop-blur-xl">
              <div className="grid grid-cols-3 gap-1.5 md:flex md:items-center md:gap-2">
                {controlButtons.map(({ key, icon: Icon, accent }) => (
                  <button
                    key={key}
                    onClick={() => gather(key)}
                    aria-pressed={mode === key}
                    className={cn(
                      "flex items-center justify-center gap-1 rounded-xl border px-1.5 py-[7px] text-[10px] font-bold transition active:scale-[0.97] md:shrink-0 md:gap-1.5 md:px-2.5 md:text-[11.5px]",
                      accent,
                      mode === key && "ring-1 ring-inset ring-white/30",
                    )}
                  >
                    <Icon className="h-3 w-3 shrink-0 md:h-3.5 md:w-3.5" />
                    <span className="mr-[1px]">{modeCopy[key].emoji}</span>
                    {modeCopy[key].label}
                  </button>
                ))}
                <button
                  onClick={goFree}
                  aria-pressed={mode === "free"}
                  className={cn(
                    "col-span-3 flex items-center justify-center gap-1.5 rounded-xl border py-[6px] text-[9.5px] font-bold transition active:scale-[0.97] md:col-span-1 md:ml-auto md:shrink-0 md:px-2.5 md:py-[7px] md:text-[10.5px]",
                    mode === "free"
                      ? "border-emerald-400/45 bg-emerald-400/15 text-[#A7F3D0]"
                      : "border-white/[0.08] bg-white/[0.03] text-slate-400 hover:text-slate-200",
                  )}
                >
                  <span
                    className={cn(
                      "h-1.5 w-1.5 rounded-full",
                      mode === "free"
                        ? "animate-blink-dot bg-emerald-400"
                        : "bg-slate-600",
                    )}
                  />
                  {mode === "free"
                    ? "자동 산책 ON — 둘이 알아서 돌아다닙니다"
                    : "자동 산책 켜기"}
                </button>
              </div>
            </div>

            <div className="mt-1.5 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 px-1">
              <p className="flex items-center gap-1 text-[9px] text-slate-600">
                <MapPinIcon className="h-2.5 w-2.5" />
                캐릭터·가구·구역을 누르면 상세가 열립니다
              </p>
              <p className="flex items-center gap-2 text-[9px] text-slate-600">
                <span className="flex items-center gap-1">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#8B5CF6]" />
                  셔니
                </span>
                <span className="flex items-center gap-1">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#10B981]" />
                  플타
                </span>
                <span className="flex items-center gap-1">
                  <span className="h-1.5 w-1.5 rounded-full bg-sky-400" />
                  옆 사무실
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

          <div
            ref={panelRef}
            className="scroll-mt-3 lg:sticky lg:top-2"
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
                <NeighborDetail
                  demo={visitorDemo.neighbor}
                  onToggleDemo={() =>
                    setVisitorDemo((v) => ({ ...v, neighbor: !v.neighbor }))
                  }
                  onGoCommand={onGoCommand}
                />
              )}
              {selected === "guest" && (
                <GuestDetail
                  demo={visitorDemo.guest}
                  onToggleDemo={() =>
                    setVisitorDemo((v) => ({ ...v, guest: !v.guest }))
                  }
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
                  : "두 비서의 모든 기록은 지휘실 타임라인에 남습니다"}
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
