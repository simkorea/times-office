"use client";

/**
 * `/709` — 위시현 님(@wisihyeon7) 초대 뷰.
 *
 * 게임형 오피스 맵만 보여준다. 대표님 내부 메뉴(현황판·지휘실·Needs You·프라이버시
 * 토글)도, 광고비·잔액·고객·리드 데이터도 이 화면에는 없다 — 공개 데이터
 * (`lib/friend-data.ts`)만 읽는다.
 */

import { useCallback, useEffect, useRef, useState } from "react";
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
  type Tone,
  type Zone,
} from "@/components/office-scene";
import { friendOffice } from "@/lib/friend-data";
import { Room709Chat, Room709Planner, recentBubble } from "@/components/Room709Chat";
import { useRoom709 } from "@/lib/use-room709";
import { usePickleTalk } from "@/lib/use-pickle-talk";
import { cn } from "@/lib/cn";
import {
  ArrowUpRight,
  MapPinIcon,
  SendIcon,
  SparkIcon,
  UsersIcon,
} from "@/components/icons";

type FriendId = "shiny" | "flta" | "wisihyeon";
type Target = FriendId | "board" | "meeting" | "lounge";
type Mode = "free" | "home" | "meeting" | "lounge";

const HOME: Record<FriendId, Pt> = {
  shiny: { x: 42, y: 58 },
  flta: { x: 57, y: 74 },
  wisihyeon: { x: 82, y: 23 },
};

/* 709호 안에서 아장아장 옮겨 다니는 자리 */
const ROOM_SPOTS: Pt[] = [
  { x: 74.5, y: 26 },
  { x: 83.5, y: 25 },
  { x: 79, y: 28.5 },
];

/* 709호 ↔ 메인 오피스 연결문 */
const ROOM_DOOR: Pt = { x: 68.6, y: 15.4 };

const WANDER: Pt[] = [
  { x: 34, y: 47 },
  { x: 66.5, y: 47 },
  { x: 34, y: 67 },
  { x: 64.5, y: 60 },
  { x: 36, y: 81 },
  { x: 66, y: 86 },
  { x: 50, y: 88 },
  { x: 66.5, y: 40 },
];

const SEATS: Record<"meeting" | "lounge", Record<FriendId, Pt>> = {
  meeting: {
    shiny: { x: 9.5, y: 50 },
    flta: { x: 22.5, y: 62 },
    wisihyeon: { x: 27.5, y: 71 },
  },
  lounge: {
    shiny: { x: 71, y: 67 },
    flta: { x: 87, y: 76 },
    wisihyeon: { x: 79, y: 73 },
  },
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

const modeCopy: Record<Mode, { label: string; short: string; emoji: string }> = {
  free: { label: "자동 산책", short: "산책", emoji: "🚶" },
  home: { label: "모두 자리로", short: "자리로", emoji: "🖥️" },
  meeting: { label: "회의실 집합", short: "회의실", emoji: "💬" },
  lounge: { label: "라운지 휴식", short: "라운지", emoji: "☕" },
};

const targetLabel: Record<Target, string> = {
  shiny: "셔니",
  flta: "플타",
  wisihyeon: "위시현",
  board: "현황판",
  meeting: "회의실",
  lounge: "라운지",
};

const inRoom = (p: Pt) => p.x > 69 && p.y < 31.5;

function bubbleFor(
  id: FriendId,
  mode: Mode,
  residentLine: number,
  chat?: string | null,
) {
  if (chat) return chat;
  if (mode === "meeting") return "회의실 도착!\n같이 이야기해요";
  if (mode === "lounge") return "잠깐 쉬는 중 ☕";
  if (id === "wisihyeon") {
    return (
      friendOffice.resident.bubbles[residentLine] ??
      friendOffice.resident.bubbles[0]
    );
  }
  const staff = friendOffice.staff.find((s) => s.id === id);
  return staff ? staff.bubble : "";
}

/* ── 공개 현황판 (수치 없음) ─────────────────────────── */

function PublicBoard({
  active,
  onSelect,
}: {
  active: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      onClick={onSelect}
      aria-label="709호 현황판 상세 보기"
      aria-pressed={active}
      className="group absolute z-20 transition"
      style={{ left: "32%", top: "1.3%", width: "31%", height: "11.4%" }}
    >
      <span className="pointer-events-none absolute -inset-2 -z-10 rounded-xl bg-[#8B5CF6]/[0.18] blur-lg" />
      <span
        className={cn(
          "relative flex h-full w-full flex-col justify-center gap-[2px] overflow-hidden rounded-[5px] border bg-[#070B14]/[0.88] px-1.5 py-[3px] text-left shadow-[0_10px_24px_-12px_rgba(0,0,0,0.95)] backdrop-blur-[2px] transition md:rounded-md md:px-2 md:py-1.5",
          active
            ? "border-emerald-300/70 shadow-[0_0_0_1px_rgba(16,185,129,0.25),0_14px_30px_-14px_rgba(16,185,129,0.85)]"
            : "border-white/20 group-hover:border-emerald-300/60",
        )}
      >
        <span className="pointer-events-none absolute inset-x-0 top-0 h-[1px] bg-gradient-to-r from-transparent via-emerald-200/70 to-transparent" />
        <span className="flex items-center justify-between gap-1">
          <span className="flex items-center gap-1 truncate text-[6.5px] font-bold tracking-[0.06em] text-slate-200 md:text-[8px]">
            <span className="h-[3px] w-[3px] animate-blink-dot rounded-full bg-emerald-400" />
            타임즈 오피스 709호
          </span>
          <span className="shrink-0 rounded-full border border-emerald-400/50 bg-emerald-500/20 px-1 text-[5.5px] font-bold leading-[1.5] text-emerald-200 md:text-[7px]">
            OPEN
          </span>
        </span>
        <span className="truncate text-[5.5px] leading-[1.35] text-slate-300 md:text-[7px]">
          셔니 · 플타 근무 중 · 위시현 님 입주
        </span>
      </span>
    </button>
  );
}

/* ── 상세 카드 (공개 정보만) ─────────────────────────── */

function DetailCard({
  selected,
  onGather,
  onWave,
}: {
  selected: Target;
  onGather: (mode: Exclude<Mode, "free">) => void;
  onWave: () => void;
}) {
  const resident = friendOffice.resident;

  if (selected === "wisihyeon") {
    return (
      <div className="card p-4" data-testid="friend-resident-detail">
        <div className="pointer-events-none absolute -right-10 -top-12 h-32 w-32 rounded-full bg-sky-400/14 blur-2xl" />
        <div className="relative flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <p className="text-[15px] font-extrabold text-slate-100">
                {resident.name}
              </p>
              <span className="num text-[10px] text-slate-400">
                {resident.handle}
              </span>
            </div>
            <p className="mt-0.5 text-[10.5px] text-slate-500">
              {resident.note}
            </p>
          </div>
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-sky-400/30 bg-sky-400/12 px-2 py-[3px] text-[10px] font-semibold leading-none text-sky-300">
            <span className="h-1.5 w-1.5 rounded-full bg-current" />
            {resident.disclosure}
          </span>
        </div>

        <p className="relative mt-3 rounded-xl border border-sky-400/20 bg-sky-400/[0.06] px-2.5 py-2 text-[10.5px] leading-relaxed text-sky-100/90">
          {resident.intro}
        </p>

        <div className="relative mt-3 flex flex-wrap items-center gap-1">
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

        <div className="relative mt-2 flex flex-wrap gap-1">
          {resident.bubbles.map((b) => (
            <span
              key={b}
              className="rounded-full border border-white/[0.07] bg-white/[0.03] px-2 py-[2px] text-[9px] text-slate-300/90"
            >
              “{b}”
            </span>
          ))}
        </div>

        <button
          onClick={onWave}
          className="relative mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl border border-sky-400/35 bg-sky-400/12 py-2.5 text-[11.5px] font-bold text-sky-100 transition hover:bg-sky-400/20"
        >
          <span aria-hidden>👋</span>
          709호에서 인사하기
        </button>
      </div>
    );
  }

  if (selected === "shiny" || selected === "flta") {
    const staff = friendOffice.staff.find((s) => s.id === selected)!;
    return (
      <div className="card p-4" data-testid={`friend-staff-${staff.id}`}>
        <div className="pointer-events-none absolute -right-10 -top-12 h-32 w-32 rounded-full bg-[#8B5CF6]/[0.18] blur-2xl" />
        <div className="relative flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <p className="text-[15px] font-extrabold text-slate-100">
                {staff.name}
              </p>
              <span className="rounded-full border border-emerald-400/30 bg-emerald-400/12 px-2 py-[2px] text-[9px] font-semibold leading-none text-emerald-300">
                {staff.statusLabel}
              </span>
            </div>
            <p className="mt-0.5 text-[10.5px] text-slate-500">{staff.role}</p>
          </div>
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-white/10 bg-white/[0.04] text-[11px] font-bold text-slate-200">
            {staff.glyph}
          </span>
        </div>
        <p className="relative mt-3 text-[10.5px] leading-relaxed text-slate-400">
          {staff.intro}
        </p>
      </div>
    );
  }

  if (selected === "meeting") {
    return (
      <div className="card p-4" data-testid="friend-place-meeting">
        <div className="pointer-events-none absolute -right-10 -top-12 h-32 w-32 rounded-full bg-sky-400/12 blur-2xl" />
        <div className="relative flex items-center gap-1.5">
          <p className="text-[15px] font-extrabold text-slate-100">회의실</p>
          <span className="rounded-full border border-sky-400/30 bg-sky-400/12 px-2 py-[2px] text-[9px] font-semibold leading-none text-sky-300">
            유리벽 회의실
          </span>
        </div>
        <p className="relative mt-1 text-[10.5px] leading-relaxed text-slate-500">
          {friendOffice.places.meeting.note}
        </p>
        <button
          onClick={() => onGather("meeting")}
          className="relative mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl border border-sky-400/40 bg-sky-400/15 py-2.5 text-[11.5px] font-bold text-sky-100 transition hover:bg-sky-400/25"
        >
          <UsersIcon className="h-3.5 w-3.5" />
          회의실로 불러 모으기
        </button>
      </div>
    );
  }

  if (selected === "lounge") {
    return (
      <div className="card p-4" data-testid="friend-place-lounge">
        <div className="pointer-events-none absolute -right-10 -top-12 h-32 w-32 rounded-full bg-[#F59E0B]/[0.14] blur-2xl" />
        <div className="relative flex items-center gap-1.5">
          <p className="text-[15px] font-extrabold text-slate-100">라운지</p>
          <span className="rounded-full border border-[#F59E0B]/30 bg-[#F59E0B]/[0.12] px-2 py-[2px] text-[9px] font-semibold leading-none text-[#FCD34D]">
            휴게 공간
          </span>
        </div>
        <p className="relative mt-1 text-[10.5px] leading-relaxed text-slate-500">
          {friendOffice.places.lounge.note}
        </p>
        <button
          onClick={() => onGather("lounge")}
          className="relative mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl border border-[#F59E0B]/40 bg-[#F59E0B]/15 py-2.5 text-[11.5px] font-bold text-[#FCD34D] transition hover:bg-[#F59E0B]/25"
        >
          <SparkIcon className="h-3.5 w-3.5" />
          라운지에서 쉬게 하기
        </button>
      </div>
    );
  }

  return (
    <div className="card p-4" data-testid="friend-board-detail">
      <div className="pointer-events-none absolute -right-10 -top-12 h-32 w-32 rounded-full bg-emerald-400/12 blur-2xl" />
      <div className="relative flex items-center gap-1.5">
        <p className="text-[15px] font-extrabold text-slate-100">
          {friendOffice.board.title}
        </p>
        <span className="rounded-full border border-emerald-400/30 bg-emerald-400/12 px-2 py-[2px] text-[9px] font-semibold leading-none text-emerald-300">
          OPEN
        </span>
      </div>
      <ul className="relative mt-2 space-y-1.5">
        {friendOffice.board.rows.map((r) => (
          <li
            key={r.label}
            className="flex items-center gap-2 rounded-xl border border-white/[0.06] bg-white/[0.02] px-2.5 py-2"
          >
            <span className="w-[38px] shrink-0 text-[9px] text-slate-500">
              {r.label}
            </span>
            <span className="text-[11px] font-semibold text-slate-200">
              {r.value}
            </span>
          </li>
        ))}
      </ul>
      <p className="relative mt-2 text-[9.5px] leading-relaxed text-slate-500">
        {friendOffice.board.note}
      </p>
    </div>
  );
}

/* ── 본체 ────────────────────────────────────────────── */

export default function FriendOffice() {
  const [selected, setSelected] = useState<Target>("wisihyeon");
  const [mode, setMode] = useState<Mode>("free");
  const [cheer, setCheer] = useState<Partial<Record<FriendId, string>>>({});
  const [residentLine, setResidentLine] = useState(0);

  const { pos, walking, posRef, walkingRef, walkTo, walkVia } =
    useWalkers<FriendId>(HOME);
  const cheerTimer = useRef<number | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);

  /* 봄이 — 위시현 님 화면에서도 같이 산책한다 */
  const {
    pos: bomiPos,
    walking: bomiWalking,
    posRef: bomiPosRef,
    walkingRef: bomiWalkingRef,
    walkTo: bomiWalkTo,
  } = useWalkers<"bomi">({ bomi: BOMI_HOME });
  const [bomiLine, setBomiLine] = useState<string | null>(BOMI.lines[0]);
  const [bomiCheer, setBomiCheer] = useState<string | undefined>();
  const [bomiFlash, setBomiFlash] = useState(false);
  const bomiCheerTimer = useRef<number | null>(null);
  const bomiFlashTimer = useRef<number | null>(null);
  const bomiLineIndex = useRef(0);

  /* 709호 채팅·일정 — 위시현 님이 보는 화면이므로 me 는 wisihyeon */
  const room = useRoom709("wisihyeon");
  const shinyChat = recentBubble(room.messages, ["junhyung", "shiny"]);
  const wisiChat = recentBubble(room.messages, "wisihyeon");
  /* 피클끼리 대화 — 두 캐릭터 말풍선이 순서대로 바뀐다 */
  const pickle = usePickleTalk(room);

  /* 새 메시지가 오면 그 사람 말풍선이 반짝인다 */
  const [flash, setFlash] = useState<Partial<Record<FriendId, boolean>>>({});
  const flashTimer = useRef<number | null>(null);
  const lastMsgId = useRef<string>("");
  const primed = useRef(false);

  useEffect(() => {
    if (room.loaded) primed.current = true;
  }, [room.loaded]);

  useEffect(() => {
    const last = room.messages[room.messages.length - 1];
    if (!last) return;
    if (last.id === lastMsgId.current) return;
    const first = !lastMsgId.current;
    lastMsgId.current = last.id;
    if (first && !primed.current) return;
    const who: FriendId = last.sender === "wisihyeon" ? "wisihyeon" : "shiny";
    setFlash({ [who]: true });
    if (flashTimer.current !== null) window.clearTimeout(flashTimer.current);
    flashTimer.current = window.setTimeout(() => setFlash({}), 2600);
  }, [room.messages]);

  const routeTo = useCallback(
    (id: FriendId, target: Pt) => {
      if (id === "wisihyeon") {
        const here = posRef.current[id];
        if (inRoom(here) !== inRoom(target)) {
          walkVia(id, ROOM_DOOR, target);
        } else {
          walkTo(id, target);
        }
        return;
      }
      walkTo(id, target);
    },
    [posRef, walkTo, walkVia],
  );

  const flashCheer = useCallback((emoji: string) => {
    setCheer({ shiny: emoji, flta: emoji, wisihyeon: emoji });
    if (cheerTimer.current !== null) window.clearTimeout(cheerTimer.current);
    cheerTimer.current = window.setTimeout(() => setCheer({}), 2600);
  }, []);

  const gather = useCallback(
    (next: Exclude<Mode, "free">) => {
      setMode(next);
      const order: FriendId[] = ["shiny", "flta", "wisihyeon"];
      order.forEach((id, i) => {
        const target = next === "home" ? HOME[id] : SEATS[next][id];
        window.setTimeout(() => routeTo(id, target), i * 380);
      });
      window.setTimeout(
        () => flashCheer(modeCopy[next].emoji),
        next === "home" ? 2000 : 3200,
      );
    },
    [flashCheer, routeTo],
  );

  const goFree = useCallback(() => {
    setMode("free");
    flashCheer("✨");
  }, [flashCheer]);

  /* 자동 산책 — 셔니·플타는 오피스 안, 위시현은 709호 안 */
  useEffect(() => {
    if (mode !== "free") return;
    const timer = window.setInterval(() => {
      (["shiny", "flta"] as FriendId[]).forEach((id, i) => {
        if (walkingRef.current[id]) return;
        if (Math.random() > 0.6) return;
        const here = posRef.current[id];
        const other = posRef.current[id === "shiny" ? "flta" : "shiny"];
        const pool = WANDER.filter(
          (p) =>
            Math.hypot(p.x - here.x, p.y - here.y) > 13 &&
            Math.hypot(p.x - other.x, p.y - other.y) > 15,
        );
        if (!pool.length) return;
        const target = pool[Math.floor(Math.random() * pool.length)];
        window.setTimeout(() => walkTo(id, target), i * 420);
      });

      if (!walkingRef.current.wisihyeon) {
        const here = posRef.current.wisihyeon;
        const pool = ROOM_SPOTS.filter(
          (p) => Math.hypot(p.x - here.x, p.y - here.y) > 4,
        );
        const target = pool[Math.floor(Math.random() * pool.length)];
        if (target) window.setTimeout(() => walkTo("wisihyeon", target), 220);
      }
    }, 5000);
    return () => window.clearInterval(timer);
  }, [mode, posRef, walkTo, walkingRef]);

  /* ── 봄이: 자유 산책 · 말풍선 · 쓰다듬기 ─────────────── */
  const patBomi = useCallback(() => {
    setBomiLine(BOMI.patLines[Math.floor(Math.random() * BOMI.patLines.length)]);
    setBomiCheer(BOMI.pats[Math.floor(Math.random() * BOMI.pats.length)]);
    setBomiFlash(true);
    if (bomiCheerTimer.current !== null)
      window.clearTimeout(bomiCheerTimer.current);
    bomiCheerTimer.current = window.setTimeout(
      () => setBomiCheer(undefined),
      1600,
    );
    if (bomiFlashTimer.current !== null)
      window.clearTimeout(bomiFlashTimer.current);
    bomiFlashTimer.current = window.setTimeout(() => setBomiFlash(false), 2400);
  }, []);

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

  useEffect(() => {
    if (mode !== "free") return;
    let hide: number | null = null;
    const timer = window.setInterval(() => {
      bomiLineIndex.current += 1;
      setBomiLine(BOMI.lines[bomiLineIndex.current % BOMI.lines.length]);
      setBomiFlash(true);
      if (bomiFlashTimer.current !== null)
        window.clearTimeout(bomiFlashTimer.current);
      bomiFlashTimer.current = window.setTimeout(
        () => setBomiFlash(false),
        2400,
      );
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
  }, [mode]);

  useEffect(() => {
    if (mode === "free") {
      setBomiLine("신난다! 🐾");
      return;
    }
    bomiWalkTo("bomi", BOMI_BED);
    setBomiLine("쿨쿨... 💤");
  }, [mode, bomiWalkTo]);

  /* 709호 입주 피클의 말풍선은 천천히 바뀐다 */
  useEffect(() => {
    const timer = window.setInterval(
      () =>
        setResidentLine(
          (i) => (i + 1) % friendOffice.resident.bubbles.length,
        ),
      5200,
    );
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    return () => {
      if (cheerTimer.current !== null) window.clearTimeout(cheerTimer.current);
      if (flashTimer.current !== null) window.clearTimeout(flashTimer.current);
      if (bomiCheerTimer.current !== null)
        window.clearTimeout(bomiCheerTimer.current);
      if (bomiFlashTimer.current !== null)
        window.clearTimeout(bomiFlashTimer.current);
    };
  }, []);

  const select = (t: Target) => {
    setSelected(t);
    if (typeof window !== "undefined" && window.innerWidth < 1024) {
      window.setTimeout(() => {
        panelRef.current?.scrollIntoView({
          behavior: "smooth",
          block: "nearest",
        });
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
    <div
      className="min-h-dvh bg-[#0B0F19] text-slate-100"
      data-testid="friend-view"
    >
      {/* ── 초대 뷰 헤더 (내부 메뉴 없음) ─────────────── */}
      <header className="border-b border-line/60 bg-[#0A0E17]/90 backdrop-blur-xl">
        <div className="mx-auto flex w-full max-w-[1040px] items-center justify-between gap-3 px-4 py-3 md:px-8 md:py-4">
          <div className="flex min-w-0 items-center gap-2.5">
            <span
              className="grid h-8 w-8 shrink-0 place-items-center rounded-[10px] bg-gradient-to-br from-[#7DD3FC] via-[#0EA5E9] to-[#0C4A6E] text-[13px] font-extrabold text-white shadow-[0_10px_24px_-14px_rgba(14,165,233,0.95)]"
              aria-hidden
            >
              ㅌ
            </span>
            <div className="min-w-0 leading-tight">
              <p className="truncate text-[12px] font-extrabold tracking-[0.14em] text-slate-100">
                TIMES OFFICE · 709
              </p>
              <p className="truncate text-[10px] text-slate-500">
                {friendOffice.title}
              </p>
            </div>
          </div>
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-2.5 py-1 text-[10px] font-semibold text-emerald-300">
            <span className="h-1.5 w-1.5 animate-blink-dot rounded-full bg-emerald-400" />
            {friendOffice.inviteBadge}
          </span>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1040px] px-3 pb-10 pt-3 md:px-8 md:pt-6">
        <div className="flex flex-wrap items-end justify-between gap-2 px-1">
          <div className="min-w-0">
            <h1 className="text-[17px] font-extrabold tracking-tight text-slate-100 md:text-[23px]">
              {friendOffice.title}
            </h1>
            <p className="mt-0.5 truncate text-[10px] text-slate-500 md:mt-1 md:text-[12px]">
              {friendOffice.subtitle}
            </p>
          </div>
          <span className="text-[9.5px] text-slate-600">
            {friendOffice.openedAt} 오픈
          </span>
        </div>

        {/* ── 게임 무대 ─────────────────────────────── */}
        <div
          className="animate-pop-in relative mt-2 aspect-[1448/1086] w-full overflow-hidden rounded-2xl border border-line/80 bg-[#0A0E17] shadow-card md:mt-3"
          data-testid="friend-map"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/office-map-bg.png"
            alt="타임즈 오피스 709호 게임형 탑다운 맵"
            className="pointer-events-none absolute inset-0 h-full w-full select-none object-cover brightness-[1.05] saturate-[1.02]"
            draggable={false}
          />

          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(120%_90%_at_50%_-10%,rgba(255,214,170,0.18),transparent_58%)]" />
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(94%_84%_at_50%_48%,transparent_50%,rgba(6,9,17,0.34)_100%)]" />
          <div className="pointer-events-none absolute inset-x-0 top-0 h-10 bg-gradient-to-b from-[#0B0F19]/45 to-transparent" />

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

          <PublicBoard
            active={selected === "board"}
            onSelect={() => select("board")}
          />

          {ZONES.map((z) => (
            <ZoneSpot
              key={z.id}
              zone={z}
              active={selected === z.id}
              onSelect={() => select(z.id as Target)}
            />
          ))}

          <Room709
            active={selected === "wisihyeon"}
            onSelect={() => select("wisihyeon")}
            residentName={friendOffice.resident.name}
          />

          {(["shiny", "flta"] as FriendId[]).map((id) => {
            const staff = friendOffice.staff.find((s) => s.id === id)!;
            const pickleLine = pickle.current;
            const chatLine =
              pickleLine && pickleLine.sender === id
                ? pickleLine.text
                : id === "shiny"
                  ? shinyChat?.text
                  : null;
            return (
              <CritterFigure
                key={id}
                tone={staff.tone as Tone}
                name={staff.name}
                glyph={staff.glyph}
                bubble={bubbleFor(id, mode, residentLine, chatLine)}
                pos={pos[id]}
                walking={walking[id]}
                selected={selected === id}
                onSelect={() => select(id)}
                cheer={cheer[id]}
                flash={Boolean(flash[id])}
              />
            );
          })}

          <CritterFigure
            tone="sky"
            name={friendOffice.resident.name}
            glyph={friendOffice.resident.glyph}
            bubble={bubbleFor(
              "wisihyeon",
              mode,
              residentLine,
              pickle.current?.sender === "wisihyeon"
                ? pickle.current.text
                : wisiChat?.text,
            )}
            pos={pos.wisihyeon}
            walking={walking.wisihyeon}
            selected={selected === "wisihyeon"}
            onSelect={() => select("wisihyeon")}
            cheer={cheer.wisihyeon}
            flash={Boolean(flash.wisihyeon)}
            z={40}
          />

          {/* 봄이 — 바닥을 톡톡, 누르면 반가워한다 */}
          <PetFigure
            bubble={bomiLine}
            pos={bomiPos.bomi}
            walking={bomiWalking.bomi}
            onTap={patBomi}
            cheer={bomiCheer}
            flash={bomiFlash}
          />

          {/* 채팅 바로가기 — 맵에서 한 번에 대화로 */}
          <button
            onClick={() => {
              document
                .getElementById("room709-chat")
                ?.scrollIntoView({ behavior: "smooth", block: "start" });
            }}
            className="absolute bottom-1.5 right-2 z-30 flex items-center gap-1 rounded-full border border-sky-400/45 bg-[#04121C]/85 px-2 py-[3px] text-[7px] font-bold text-sky-100 backdrop-blur-sm transition hover:bg-sky-400/20 active:scale-[0.97] md:bottom-2 md:right-2.5 md:text-[9px]"
            aria-label="709호 채팅으로 이동"
            data-testid="room709-jump"
          >
            💬 대화
            {room.messages.length > 0 && (
              <span className="num rounded-full bg-sky-400/25 px-1 text-[6.5px] md:text-[8px]">
                {room.messages.length}
              </span>
            )}
          </button>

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

        {/* ── 게임 컨트롤 (한 줄 컴팩트) ─────────────── */}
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

        {/* ── 채팅 (맵 바로 아래) + 둘만의 일정 ─────── */}
        <div className="mt-2 flex items-end justify-between gap-2 px-1">
          <h2 className="text-[12.5px] font-extrabold tracking-tight text-slate-200">
            둘만의 709호
            <span className="ml-1 text-[9.5px] font-medium text-slate-500">
              위시현 · 준형 · 피클끼리 대화
            </span>
          </h2>
          <span className="shrink-0 text-[9px] text-slate-600">
            {room.loaded
              ? `메시지 ${room.messages.length} · 약속 ${room.events.length}`
              : "불러오는 중"}
          </span>
        </div>

        <div id="room709-chat" className="mt-1.5 scroll-mt-2 space-y-2">
          <Room709Chat
            me="wisihyeon"
            room={room}
            compact
            onPickle={() => void pickle.play()}
            pickleBusy={pickle.busy}
            highlightId={pickle.current?.id ?? null}
          />
          <Room709Planner me="wisihyeon" room={room} compact />
        </div>

        <div className="mt-1.5 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 px-1">
          <p className="flex items-center gap-1 text-[9px] text-slate-600">
            <MapPinIcon className="h-2.5 w-2.5" />
            캐릭터·구역을 누르면 소개가 열립니다 · 봄이는 쓰다듬으면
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
              위시현
            </span>
          </p>
        </div>

        {/* ── 구역 전환 + 상세 ─────────────────────── */}
        <div ref={panelRef} className="scroll-mt-3">
          <div className="mt-3 grid grid-cols-5 gap-1 rounded-xl border border-white/[0.06] bg-white/[0.025] p-1">
            {(
              [
                "wisihyeon",
                "shiny",
                "flta",
                "meeting",
                "lounge",
              ] as Target[]
            ).map((t) => (
              <button
                key={t}
                onClick={() => select(t)}
                className={cn(
                  "rounded-lg px-0.5 py-1.5 text-[9px] font-semibold transition sm:text-[9.5px]",
                  selected === t
                    ? "bg-[#8B5CF6]/[0.18] text-[#DDD6FE] ring-1 ring-inset ring-[#8B5CF6]/35"
                    : "text-slate-500 hover:text-slate-300",
                )}
              >
                {targetLabel[t]}
              </button>
            ))}
          </div>
          <div className="mt-2">
            <DetailCard
              selected={selected}
              onGather={gather}
              onWave={() => {
                flashCheer("👋");
                select("wisihyeon");
              }}
            />
          </div>
        </div>

        <footer className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line/60 bg-white/[0.02] px-3 py-2.5">
          <p className="text-[9.5px] leading-relaxed text-slate-600">
            위시현 님만 보는 초대 뷰입니다 · 공유 범위 ‘친한 사이’ 안의
            인사·구경만 담았습니다
          </p>
          <span className="flex items-center gap-1 text-[9.5px] text-slate-500">
            타임즈 오피스 709호
            <ArrowUpRight className="h-3 w-3" />
          </span>
        </footer>
      </main>
    </div>
  );
}
