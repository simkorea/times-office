"use client";

/**
 * 타임즈 오피스 게임 무대 — 공용 부품.
 *
 * 이 파일은 `lib/data.ts`(대표님 내부 수치)를 절대 import 하지 않는다.
 * 그래서 친구 초대 뷰(`/709`)도 같은 캐릭터·존·걷기 엔진을 쓰면서도
 * 광고비·고객·리드 데이터를 번들로 받지 않는다.
 */

import { useCallback, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";

export type Pt = { x: number; y: number };

export type Tone = "violet" | "emerald" | "sky" | "amber" | "rose";

export const CRITTER_TONES: Record<
  Tone,
  { light: string; mid: string; dark: string }
> = {
  violet: { light: "#D8CCFF", mid: "#8B5CF6", dark: "#4C1D95" },
  emerald: { light: "#B8F5DD", mid: "#10B981", dark: "#065F46" },
  sky: { light: "#BAE6FD", mid: "#0EA5E9", dark: "#0C4A6E" },
  amber: { light: "#FDE68A", mid: "#F59E0B", dark: "#78350F" },
  rose: { light: "#FBD5E5", mid: "#F472B6", dark: "#831843" },
};

export const FIGURE_SKIN: Record<
  Tone,
  { glow: string; label: string; ring: string; bubble: string; tail: string }
> = {
  violet: {
    glow: "bg-[#8B5CF6]/45",
    label: "border-[#A78BFA]/40 bg-[#1A1230]/85 text-[#E9D5FF]",
    ring: "ring-[#A78BFA]/60",
    bubble: "border-[#A78BFA]/45 bg-[#160F2B]/[0.88] text-[#E9D5FF]",
    tail: "border-[#A78BFA]/45 bg-[#160F2B]",
  },
  emerald: {
    glow: "bg-[#10B981]/40",
    label: "border-[#34D399]/40 bg-[#06251E]/85 text-[#A7F3D0]",
    ring: "ring-[#34D399]/60",
    bubble: "border-[#34D399]/45 bg-[#06231C]/[0.88] text-[#A7F3D0]",
    tail: "border-[#34D399]/45 bg-[#06231C]",
  },
  sky: {
    glow: "bg-sky-400/40",
    label: "border-sky-300/40 bg-[#04121C]/[0.88] text-sky-100",
    ring: "ring-sky-300/60",
    bubble: "border-sky-400/50 bg-[#04202F]/90 text-sky-100",
    tail: "border-sky-400/50 bg-[#04202F]",
  },
  amber: {
    glow: "bg-[#F59E0B]/40",
    label: "border-[#FBBF24]/40 bg-[#231706]/90 text-[#FDE68A]",
    ring: "ring-[#FBBF24]/60",
    bubble: "border-[#F59E0B]/50 bg-[#231706]/[0.92] text-[#FDE68A]",
    tail: "border-[#F59E0B]/50 bg-[#231706]",
  },
  rose: {
    glow: "bg-[#F472B6]/40",
    label: "border-[#F9A8D4]/45 bg-[#2A1020]/[0.88] text-[#FBCFE8]",
    ring: "ring-[#F9A8D4]/60",
    bubble: "border-[#F9A8D4]/50 bg-[#2A1020]/[0.9] text-[#FCE7F3]",
    tail: "border-[#F9A8D4]/50 bg-[#2A1020]",
  },
};

export const easeInOut = (t: number) =>
  t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;

/* ── 귀여운 클레이 마스코트 (SVG) ──────────────────────── */

export function CritterSvg({
  tone,
  walking,
}: {
  tone: Tone;
  walking: boolean;
}) {
  const { light, mid, dark } = CRITTER_TONES[tone];
  const uid = `cr-${tone}`;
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

export function SpeechBubble({
  children,
  tone,
  flash = false,
}: {
  children: React.ReactNode;
  tone: Tone;
  flash?: boolean;
}) {
  const skin = FIGURE_SKIN[tone];
  return (
    <div
      data-flash={flash ? "on" : undefined}
      className={cn(
        "relative rounded-[9px] border px-1.5 py-[4px] text-center text-[7px] font-semibold leading-[1.3] shadow-[0_10px_20px_-12px_rgba(0,0,0,0.9)] break-keep whitespace-pre-line backdrop-blur-md md:rounded-[10px] md:px-2 md:py-[5px] md:text-[9px]",
        skin.bubble,
        flash && "animate-bubble-flash",
      )}
    >
      {children}
      <span
        className={cn(
          "absolute -bottom-[4.5px] left-1/2 h-2 w-2 -translate-x-1/2 rotate-45 rounded-[1px] border-b border-r",
          skin.tail,
        )}
      />
    </div>
  );
}

/* ── 캐릭터 한 명 (위치·말풍선·이름표 포함) ───────────── */

export function CritterFigure({
  tone,
  name,
  glyph,
  bubble,
  pos,
  walking = false,
  selected = false,
  onSelect,
  cheer,
  warn,
  size = "lg",
  labelSuffix,
  ariaLabel,
  transitionMs,
  z = 30,
  flash = false,
}: {
  tone: Tone;
  name: string;
  glyph: string;
  bubble: string;
  pos: Pt;
  walking?: boolean;
  selected?: boolean;
  onSelect: () => void;
  cheer?: string;
  warn?: boolean;
  size?: "lg" | "sm";
  labelSuffix?: string;
  ariaLabel?: string;
  transitionMs?: number;
  z?: number;
  /** 채팅에서 방금 온 메시지 — 말풍선이 반짝인다 */
  flash?: boolean;
}) {
  const skin = FIGURE_SKIN[tone];
  const big = size === "lg";
  return (
    <div
      className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2"
      style={{
        left: `${pos.x}%`,
        top: `${pos.y}%`,
        zIndex: z,
        transition: transitionMs
          ? `left ${transitionMs}ms ease-in-out, top ${transitionMs}ms ease-in-out`
          : undefined,
      }}
    >
      {/* 선택 발광 */}
      {selected && (
        <span
          className={cn(
            "pointer-events-none absolute left-1/2 top-1/2 -z-10 -translate-x-1/2 -translate-y-1/2 rounded-full blur-xl",
            big ? "h-16 w-16 md:h-24 md:w-24" : "h-14 w-14 md:h-20 md:w-20",
            skin.glow,
          )}
        />
      )}

      {/* 말풍선 */}
      <div
        data-bubble-for={name}
        className={cn(
          "absolute bottom-[calc(100%+5px)] left-1/2 w-max -translate-x-1/2",
          big ? "max-w-[72px] md:max-w-[90px]" : "max-w-[74px] md:max-w-[96px]",
        )}
      >
        <SpeechBubble tone={tone} flash={flash}>
          {bubble}
        </SpeechBubble>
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
        aria-label={ariaLabel ?? `${name} 상세 보기`}
        aria-pressed={selected}
        className={cn(
          "pointer-events-auto group relative block outline-none",
          big ? "w-[32px] md:w-[44px]" : "w-[26px] md:w-[34px]",
        )}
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
          <CritterSvg tone={tone} walking={walking} />
        </span>

        {/* 자음 배지 */}
        <span
          className={cn(
            "absolute -bottom-0.5 -right-1 grid h-[13px] w-[13px] place-items-center rounded-full border border-white/30 bg-[#0B0F19] text-[7px] font-bold leading-none text-white shadow-md ring-1 md:h-4 md:w-4 md:text-[8.5px]",
            skin.ring,
          )}
        >
          {glyph}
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
          "pointer-events-none absolute left-1/2 top-[calc(100%+2px)] w-max -translate-x-1/2 whitespace-nowrap rounded-full border px-1.5 py-[1px] text-[6.5px] font-bold leading-none backdrop-blur-sm md:px-2 md:py-[2px] md:text-[8px]",
          skin.label,
        )}
      >
        {name}
        {labelSuffix}
      </span>
    </div>
  );
}

/* ── 봄이 (강아지 · 함께 사는 반려 캐릭터) ─────────────── */

/** 봄이 스프라이트 · 자리 · 말풍선 */
export const BOMI = {
  name: "봄이",
  src: "/images/bomi.png",
  /** 거의 쉬지 않고 띄우는 짧은 말풍선 — 애교·활발함 위주 */
  lines: [
    "대표님 보고 싶었어요! ❤️",
    "꼬리 살랑살랑~ 🐾",
    "간식 주시면 뽀뽀! 😘",
    "배 긁어주세요~ 헤헤",
    "셔니 언니 뭐해? 🐾",
    "플타 일 열심히 해!",
    "나 예쁘죠? 💕",
    "산책 가자아~ 멍!",
    "오늘도 파이팅! 🐾",
    "부비부비~ 좋아해요 ❤️",
    "멍멍! 여기 있어요 🐾",
    "대표님 최고! 💖",
    "안아줘요~ 🥰",
    "나 잘했죠? 칭찬해줘 💕",
    "심심해요… 놀아줘요 🐾",
    "헥헥헥 신난다! 🎾",
    "냄새 맡으러 갈래요 🐽",
    "뽀뽀 쪽! 😘",
    "오늘 간식 뭐예요? 🍖",
    "손! 하면 이거예요 🐾",
    "대표님 옆에 있을래요 ❤️",
    "뒹굴뒹굴~ 🐶",
    "꼬리 흔들흔들~ 💕",
    "같이 놀아요! 멍!",
    "플타도 셔니도 사랑해요 ❤️",
    "대표님 웃는 얼굴 좋아요 💗",
  ],
  /** 쓰다듬으면 하는 반응 */
  patLines: [
    "헥헥! 좋아요 🐾",
    "꼬리 살랑살랑~ ❤️",
    "한 번 더요! 뽀뽀 😘",
    "부비부비~ 💕",
    "대표님 손 최고! 🐾",
    "배도 긁어주세요~ 헤헤",
    "눈 감고 행복해요 💗",
    "더 쓰다듬어 주세요 🥰",
    "멍! 사랑해요 ❤️",
    "여기 긁어주세요~ 🐾",
    "아이 좋아~ 💖",
    "쪽쪽! 😘",
  ],
  pats: ["❤️", "💕", "🐾", "💗", "😘", "✨", "💖"],
};

/** 가끔 쓰다듬지 않아도 저절로 띄우는 애교 이모지 */
export const BOMI_CHEERS = ["❤️", "💕", "🐾", "😘", "✨", "🎾"];

/** 봄이 시작 자리 */
export const BOMI_HOME: Pt = { x: 45, y: 84 };
/** 산책을 멈추면 돌아가는 봄이 자리 (플타 자리 아래 바닥) */
export const BOMI_BED: Pt = { x: 56, y: 90 };
/** 봄이가 천천히 돌아다니는 바닥 자리 — 책상과 가구를 피한 통로 */
export const BOMI_WANDER: Pt[] = [
  { x: 32.5, y: 46 },
  { x: 32, y: 57 },
  { x: 33, y: 68 },
  { x: 36, y: 78 },
  { x: 43, y: 84 },
  { x: 52, y: 85 },
  { x: 60, y: 84 },
  { x: 65.5, y: 78 },
  { x: 66, y: 66 },
  { x: 64.5, y: 55 },
  { x: 61, y: 44 },
  { x: 56, y: 40.5 },
];

/** 봄이 — 셔니·플타보다 한 뼘 작게, 바닥을 톡톡 걷는다 */
export function PetFigure({
  name = BOMI.name,
  src = BOMI.src,
  bubble,
  pos,
  walking = false,
  onTap,
  cheer,
  flash = false,
  transitionMs,
  z = 29,
  ariaLabel,
}: {
  name?: string;
  src?: string;
  /** null 이면 말풍선을 잠깐 감춘다 */
  bubble: string | null;
  pos: Pt;
  walking?: boolean;
  onTap: () => void;
  cheer?: string;
  flash?: boolean;
  transitionMs?: number;
  z?: number;
  ariaLabel?: string;
}) {
  const skin = FIGURE_SKIN.rose;
  return (
    <div
      className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2"
      style={{
        left: `${pos.x}%`,
        top: `${pos.y}%`,
        zIndex: z,
        transition: transitionMs
          ? `left ${transitionMs}ms ease-in-out, top ${transitionMs}ms ease-in-out`
          : undefined,
      }}
    >
      {bubble && (
        <div
          data-bubble-for={name}
          className="absolute bottom-[calc(100%+3px)] left-1/2 w-max max-w-[74px] -translate-x-1/2 md:max-w-[96px]"
        >
          <SpeechBubble tone="rose" flash={flash}>
            {bubble}
          </SpeechBubble>
        </div>
      )}

      {cheer && (
        <span className="animate-cheer absolute -top-6 left-1/2 -translate-x-1/2 text-[13px] md:text-[16px]">
          {cheer}
        </span>
      )}

      <button
        onClick={onTap}
        aria-label={ariaLabel ?? `${name} 쓰다듬기`}
        className="pointer-events-auto group relative block outline-none"
      >
        <span
          className={cn(
            "absolute bottom-0 left-1/2 h-[4px] w-[68%] -translate-x-1/2 rounded-[50%] bg-black/45 blur-[2px] md:h-[6px]",
            walking && "animate-shadow-bob",
          )}
        />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={src}
          alt=""
          draggable={false}
          className={cn(
            "relative block h-[34px] w-auto select-none drop-shadow-[0_3px_3px_rgba(0,0,0,0.4)] md:h-[50px]",
            cheer
              ? "animate-pet-hop"
              : walking
                ? "animate-bomi-walk"
                : "animate-bomi-idle",
          )}
        />

        {/* 발바닥 배지 */}
        <span
          className={cn(
            "absolute -bottom-0.5 -right-1.5 grid h-[12px] w-[12px] place-items-center rounded-full border border-white/30 bg-[#0B0F19] text-[6.5px] leading-none shadow-md ring-1 md:h-[15px] md:w-[15px] md:text-[8px]",
            skin.ring,
          )}
        >
          🐾
        </span>
      </button>

      <span
        className={cn(
          "pointer-events-none absolute left-1/2 top-[calc(100%+1px)] w-max -translate-x-1/2 whitespace-nowrap rounded-full border px-1.5 py-[1px] text-[6.5px] font-bold leading-none backdrop-blur-sm md:px-2 md:py-[2px] md:text-[8px]",
          skin.label,
        )}
      >
        {name}
      </span>
    </div>
  );
}

/* ── 709호 (친한 사이 입주실) ─────────────────────────── */

export const ROOM709_BOX = {
  left: "69.5%",
  top: "1.2%",
  width: "29%",
  height: "30%",
} as const;

export function Room709({
  active,
  onSelect,
  residentName,
}: {
  active: boolean;
  onSelect: () => void;
  residentName: string;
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
      aria-label="709호 상세 보기"
      aria-pressed={active}
      className={cn(
        "group absolute z-10 cursor-pointer rounded-xl border border-dashed backdrop-blur-[1px] transition focus:outline-none focus-visible:ring-1 focus-visible:ring-sky-300/60",
        active
          ? "border-sky-300/70 bg-[#06121C]/55 shadow-[0_0_24px_-10px_rgba(56,189,248,0.6)]"
          : "border-sky-300/35 bg-[#06121C]/[0.38] hover:border-sky-300/60 hover:bg-[#06121C]/50",
      )}
      style={ROOM709_BOX}
    >
      <span className="pointer-events-none absolute inset-0 rounded-xl bg-gradient-to-br from-sky-400/[0.08] via-transparent to-transparent" />

      {/* 좁은 화면에서는 방 이름표를 숨긴다 — 입주 피클 말풍선과 겹치지 않게 */}
      <span className="absolute left-1 top-1 hidden items-center gap-1 whitespace-nowrap rounded-full border border-sky-400/45 bg-[#04121C]/[0.88] px-1.5 py-[1px] text-[6.5px] font-bold leading-none text-sky-100 sm:flex md:text-[8px]">
        <span className="h-[3px] w-[3px] rounded-full bg-sky-300" />
        709호 · {residentName}
      </span>
      <span className="absolute right-1 top-1 hidden whitespace-nowrap rounded-full border border-emerald-400/40 bg-emerald-500/20 px-1.5 py-[1px] text-[6px] font-semibold leading-none text-emerald-200 sm:inline-block md:text-[7.5px]">
        입주 완료
      </span>

      <span className="absolute -left-[6px] top-[46%] grid h-3 w-3 -translate-y-1/2 place-items-center rounded-full border border-sky-300/50 bg-[#04121C] text-[6px] leading-none text-sky-200 md:h-4 md:w-4 md:text-[8px]">
        ↔
      </span>
    </div>
  );
}

/* ── 구역 터치 영역 ───────────────────────────────────── */

export type Zone = {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  label: string;
  tone: "purple" | "emerald" | "amber" | "sky" | "slate";
  labelAt: "tl" | "tr" | "bl";
  showLabel?: boolean;
};

export const zoneTone = {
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

export function ZoneSpot({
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
            : "border-white/15 bg-[#0B0F19]/[0.72] text-slate-200/90 group-hover:border-white/35 group-hover:text-white",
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

/* ── 걷기 엔진 (rAF + 2차 베지어) ─────────────────────── */

export function useWalkers<T extends string>(home: Record<T, Pt>) {
  const blank = (v: boolean) =>
    Object.fromEntries(Object.keys(home).map((k) => [k, v])) as Record<T, boolean>;

  const [pos, setPos] = useState<Record<T, Pt>>(home);
  const [walking, setWalking] = useState<Record<T, boolean>>(() => blank(false));
  const posRef = useRef<Record<T, Pt>>({ ...home });
  const walkingRef = useRef<Record<T, boolean>>(blank(false));
  const rafs = useRef<Partial<Record<T, number | null>>>({});

  const walkTo = useCallback((id: T, target: Pt) => {
    const from = posRef.current[id];
    const dx = target.x - from.x;
    const dy = target.y - from.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 0.8) {
      posRef.current = { ...posRef.current, [id]: target };
      setPos(posRef.current);
      walkingRef.current = { ...walkingRef.current, [id]: false };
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

    if (rafs.current[id] != null) {
      cancelAnimationFrame(rafs.current[id] as number);
    }
    walkingRef.current = { ...walkingRef.current, [id]: true };
    setWalking((w) => ({ ...w, [id]: true }));

    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / dur);
      const e = easeInOut(t);
      const x =
        (1 - e) * (1 - e) * from.x + 2 * (1 - e) * e * cx + e * e * target.x;
      const y =
        (1 - e) * (1 - e) * from.y + 2 * (1 - e) * e * cy + e * e * target.y;
      posRef.current = { ...posRef.current, [id]: { x, y } };
      setPos(posRef.current);
      if (t < 1) {
        rafs.current[id] = requestAnimationFrame(tick);
      } else {
        posRef.current = { ...posRef.current, [id]: target };
        setPos(posRef.current);
        walkingRef.current = { ...walkingRef.current, [id]: false };
        setWalking((w) => ({ ...w, [id]: false }));
        rafs.current[id] = null;
      }
    };
    rafs.current[id] = requestAnimationFrame(tick);
    return dur;
  }, []);

  /* 문(경유지)을 거쳐 두 구간으로 걷기 */
  const walkVia = useCallback(
    (id: T, waypoint: Pt, target: Pt) => {
      const leg = walkTo(id, waypoint);
      if (leg > 0) {
        window.setTimeout(() => walkTo(id, target), leg + 70);
      } else {
        walkTo(id, target);
      }
    },
    [walkTo],
  );

  useEffect(() => {
    const current = rafs.current;
    return () => {
      (Object.keys(current) as T[]).forEach((id) => {
        if (current[id] != null) cancelAnimationFrame(current[id] as number);
      });
    };
  }, []);

  return { pos, walking, posRef, walkingRef, walkTo, walkVia };
}
