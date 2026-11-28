"use client";

import { useCallback, useEffect, useState } from "react";
import {
  assistants,
  officeStatus,
  type AssistantId,
  type TabId,
} from "@/lib/data";
import {
  BellIcon,
  CommandIcon,
  DashboardIcon,
  EyeIcon,
  EyeOffIcon,
  OfficeIcon,
  SearchIcon,
} from "@/components/icons";
import {
  AssistantAvatar,
  BrandMark,
  cn,
} from "@/components/ui";
import { PrivacyProvider } from "@/lib/privacy";
import Dashboard from "@/components/Dashboard";
import CommandCenter from "@/components/CommandCenter";
import OfficeMap from "@/components/OfficeMap";
import CommandPalette from "@/components/CommandPalette";

const tabs: {
  id: TabId;
  label: string;
  sub: string;
  icon: typeof DashboardIcon;
}[] = [
  { id: "dashboard", label: "현황판", sub: "오늘의 실무", icon: DashboardIcon },
  { id: "command", label: "지휘실", sub: "셔니 · 플타", icon: CommandIcon },
  { id: "office", label: "오피스 맵", sub: "AI 비서실", icon: OfficeIcon },
];

const tabMeta: Record<TabId, { title: string; sub: string }> = {
  dashboard: { title: "현황판", sub: "오늘의 리드 · 광고 · 콘텐츠" },
  command: { title: "지휘실", sub: "셔니 · 플타 기록 · 메모" },
  office: { title: "오피스 맵", sub: "게임형 AI 비서실" },
};

export default function App() {
  const [tab, setTab] = useState<TabId>("dashboard");
  const [privacy, setPrivacy] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [compose, setCompose] = useState<{
    assistant: AssistantId;
    text: string;
    nonce: number;
  } | null>(null);

  const goCommand = useCallback(
    (assistant: AssistantId = "shiny", prefill?: string) => {
      setTab("command");
      if (typeof window !== "undefined") {
        window.dispatchEvent(
          new CustomEvent("times-office:focus-assistant", {
            detail: assistant,
          }),
        );
        if (prefill) {
          setCompose({ assistant, text: prefill, nonce: Date.now() });
        }
      }
    },
    [],
  );

  /* ⌘K / Ctrl+K → 커맨드 팔레트 */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && (e.key === "k" || e.key === "K")) {
        e.preventDefault();
        setPaletteOpen((v) => !v);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <PrivacyProvider value={privacy}>
      <div
        className="flex h-dvh overflow-hidden"
        data-privacy={privacy ? "on" : "off"}
      >
        {/* ── 데스크톱 사이드바 ───────────────────────────── */}
        <aside className="hidden w-[248px] shrink-0 flex-col border-r border-line/70 bg-[#0A0E17]/80 px-4 py-5 md:flex">
          <div className="flex items-center gap-2.5 px-1">
            <BrandMark size={36} />
            <div className="leading-tight">
              <p className="text-[13px] font-extrabold tracking-[0.14em] text-slate-100">
                TIMES OFFICE
              </p>
              <p className="text-[10px] tracking-wide text-slate-500">
                더타임즈플레이스 AI 비서실
              </p>
            </div>
          </div>

          <button
            onClick={() => setPaletteOpen(true)}
            className="mt-5 flex items-center gap-2 rounded-xl border border-white/[0.07] bg-white/[0.03] px-2.5 py-2 text-left transition hover:border-[#8B5CF6]/35 hover:bg-[#8B5CF6]/[0.08]"
            aria-label="빠른 명령 열기"
          >
            <SearchIcon className="h-3.5 w-3.5 text-slate-500" />
            <span className="flex-1 text-[11px] text-slate-500">빠른 명령</span>
            <kbd className="rounded border border-white/10 bg-white/[0.04] px-1 py-[1px] text-[9px] font-semibold text-slate-500">
              ⌘K
            </kbd>
          </button>

          <nav className="mt-4 space-y-1.5">
            {tabs.map((t) => {
              const active = tab === t.id;
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  onClick={() => setTab(t.id)}
                  className={cn(
                    "group flex w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition",
                    active
                      ? "border-[#8B5CF6]/35 bg-gradient-to-r from-[#8B5CF6]/[0.18] to-transparent text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]"
                      : "border-transparent text-slate-400 hover:bg-white/[0.03] hover:text-slate-200",
                  )}
                >
                  <Icon
                    className={cn(
                      "h-[18px] w-[18px]",
                      active ? "text-[#C4B5FD]" : "text-slate-500",
                    )}
                  />
                  <span className="flex-1">
                    <span className="block text-[13px] font-semibold">
                      {t.label}
                    </span>
                    <span className="block text-[10px] text-slate-500">
                      {t.sub}
                    </span>
                  </span>
                  {active && (
                    <span className="h-1.5 w-1.5 rounded-full bg-[#A78BFA]" />
                  )}
                </button>
              );
            })}
          </nav>

          <div className="mt-8">
            <p className="px-1 text-[10px] font-semibold tracking-[0.16em] text-slate-600">
              지금 일하는 중
            </p>
            <div className="mt-3 space-y-2">
              {(Object.keys(assistants) as AssistantId[]).map((id) => {
                const a = assistants[id];
                return (
                  <button
                    key={id}
                    onClick={() => goCommand(id)}
                    className="card-soft flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left transition hover:border-line"
                  >
                    <AssistantAvatar id={id} size={28} />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-1.5">
                        <span className="text-[12px] font-semibold text-slate-200">
                          {a.name}
                        </span>
                        <span
                          className={cn(
                            "h-1.5 w-1.5 rounded-full",
                            a.status === "working"
                              ? "bg-emerald-400"
                              : "bg-amber-400",
                          )}
                        />
                      </span>
                      <span className="mt-0.5 block truncate text-[10px] text-slate-500">
                        {a.task}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-auto space-y-2">
            <button
              onClick={() => setPrivacy((v) => !v)}
              aria-pressed={privacy}
              aria-label={
                privacy ? "프라이버시 모드 끄기" : "프라이버시 모드 켜기"
              }
              className="flex w-full items-center justify-between rounded-xl border border-white/[0.06] bg-white/[0.02] px-3 py-2 text-[10px] text-slate-500 transition hover:text-slate-300"
            >
              프라이버시 모드
              <span
                className={cn(
                  "flex items-center gap-1 rounded-full px-1.5 py-[1px] text-[9px] font-bold",
                  privacy
                    ? "bg-[#F59E0B]/20 text-[#FCD34D]"
                    : "bg-white/[0.05] text-slate-500",
                )}
              >
                {privacy ? "ON" : "OFF"}
              </span>
            </button>
            <div className="rounded-xl border border-line/60 bg-white/[0.02] p-3">
              <p className="text-[10px] leading-relaxed text-slate-500">
                v0.8 · 봄이 산책 · 오피스 채팅 · 피클 대화
                <br />
                {officeStatus.asOfLabel} 기준
              </p>
            </div>
          </div>
        </aside>

        {/* ── 본문 ──────────────────────────────────────── */}
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-line/60 bg-[#0B0F19]/[0.88] px-4 backdrop-blur-xl md:h-16 md:px-8">
            <div className="flex min-w-0 items-center gap-2.5 md:gap-3">
              <span className="md:hidden">
                <BrandMark size={30} />
              </span>
              <div className="min-w-0">
                <p className="truncate text-[13px] font-bold text-slate-100 md:hidden">
                  타임즈 오피스
                </p>
                <p className="hidden text-[15px] font-bold text-slate-100 md:block">
                  {tabMeta[tab].title}
                </p>
                <p className="truncate text-[10px] text-slate-500 md:text-[11px]">
                  {tabMeta[tab].sub}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 md:gap-2">
              <button
                onClick={() => setPaletteOpen(true)}
                className="hidden items-center gap-1.5 rounded-full border border-white/[0.07] bg-white/[0.03] px-2.5 py-1.5 text-[10.5px] font-semibold text-slate-400 transition hover:border-[#8B5CF6]/35 hover:text-slate-200 md:flex"
                aria-label="빠른 명령 열기 (Cmd+K)"
              >
                <SearchIcon className="h-3.5 w-3.5" />
                명령
                <kbd className="ml-0.5 rounded border border-white/10 bg-white/[0.04] px-1 text-[9px] text-slate-500">
                  ⌘K
                </kbd>
              </button>
              <span className="hidden items-center gap-1.5 rounded-full border border-[#10B981]/25 bg-[#10B981]/10 px-2.5 py-1 text-[10px] font-semibold text-[#6EE7B7] sm:inline-flex">
                <span className="h-1.5 w-1.5 animate-blink-dot rounded-full bg-emerald-400" />
                실시간 동기화
              </span>
              <span className="hidden text-[11px] text-slate-500 lg:block">
                11월 27일 금요일 · 17:30 기준
              </span>
              <div className="hidden items-center -space-x-1.5 md:flex">
                <AssistantAvatar id="shiny" size={26} />
                <AssistantAvatar id="flta" size={26} />
              </div>
              <button
                onClick={() => setPrivacy((v) => !v)}
                aria-label={
                  privacy ? "프라이버시 모드 끄기" : "프라이버시 모드 켜기"
                }
                aria-pressed={privacy}
                data-testid="privacy-toggle"
                title={
                  privacy
                    ? "프라이버시 모드 켜짐 — 고객명·번호·금액 가림"
                    : "프라이버시 모드 — 현장에서 화면 가리기"
                }
                className={cn(
                  "relative grid h-9 w-9 place-items-center rounded-full border transition",
                  privacy
                    ? "border-[#F59E0B]/55 bg-[#F59E0B]/[0.18] text-[#FCD34D] shadow-[0_0_0_3px_rgba(245,158,11,0.08)]"
                    : "border-line/80 bg-white/[0.03] text-slate-400 hover:text-slate-200",
                )}
              >
                {privacy ? (
                  <EyeOffIcon className="h-[17px] w-[17px]" />
                ) : (
                  <EyeIcon className="h-[17px] w-[17px]" />
                )}
                {privacy && (
                  <span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-[#FBBF24]" />
                )}
              </button>
              <button
                className="relative grid h-9 w-9 place-items-center rounded-full border border-line/80 bg-white/[0.03] text-slate-400 transition hover:text-slate-200"
                aria-label="알림"
              >
                <BellIcon className="h-[17px] w-[17px]" />
                <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-[#F59E0B]" />
              </button>
            </div>
          </header>

          {/* 프라이버시 모드 안내 */}
          {privacy && (
            <div className="flex shrink-0 items-center gap-1.5 border-b border-[#F59E0B]/20 bg-[#F59E0B]/[0.07] px-4 py-1.5 md:px-8">
              <EyeOffIcon className="h-3 w-3 shrink-0 text-[#FCD34D]" />
              <p className="truncate text-[10px] font-medium text-[#FCD34D]/90">
                프라이버시 모드 — 고객명·전화번호·금액이 가려져 있습니다. 현장에서
                그대로 보여주셔도 됩니다.
              </p>
            </div>
          )}

          <main className="min-h-0 flex-1 overflow-y-auto">
            {tab === "dashboard" && <Dashboard onGoCommand={goCommand} />}
            {tab === "command" && (
              <CommandCenter
                onGoOffice={() => setTab("office")}
                incoming={compose}
                onIncomingApplied={() => setCompose(null)}
              />
            )}
            {tab === "office" && <OfficeMap onGoCommand={goCommand} />}
          </main>

          {/* ── 모바일 하단 탭 ─────────────────────────── */}
          <nav className="shrink-0 border-t border-line/70 bg-[#0A0E17]/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
            <div className="grid grid-cols-3">
              {tabs.map((t) => {
                const active = tab === t.id;
                const Icon = t.icon;
                return (
                  <button
                    key={t.id}
                    onClick={() => setTab(t.id)}
                    className="relative flex flex-col items-center gap-1 px-2 pb-2.5 pt-2.5"
                    aria-current={active ? "page" : undefined}
                  >
                    {active && (
                      <span className="absolute top-0 h-[2px] w-8 rounded-full bg-gradient-to-r from-[#8B5CF6] to-[#C4B5FD]" />
                    )}
                    <span
                      className={cn(
                        "grid h-8 w-12 place-items-center rounded-xl transition",
                        active
                          ? "bg-[#8B5CF6]/15 text-[#C4B5FD]"
                          : "text-slate-500",
                      )}
                    >
                      <Icon className="h-[19px] w-[19px]" />
                    </span>
                    <span
                      className={cn(
                        "text-[10px] font-semibold tracking-tight",
                        active ? "text-slate-100" : "text-slate-500",
                      )}
                    >
                      {t.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </nav>
        </div>

        <CommandPalette
          open={paletteOpen}
          onClose={() => setPaletteOpen(false)}
          tab={tab}
          privacy={privacy}
          onTab={setTab}
          onPrivacy={setPrivacy}
          onCompose={goCommand}
        />
      </div>
    </PrivacyProvider>
  );
}
