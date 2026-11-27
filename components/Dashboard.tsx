"use client";

import {
  contents,
  kpis,
  leads,
  mediaCards,
  officeStatus,
  reservations,
} from "@/lib/data";
import {
  AlertIcon,
  ArrowUpRight,
  CheckIcon,
  ChevronRight,
  ClockIcon,
  FilmIcon,
  InstagramIcon,
  MapPinIcon,
  PhoneIcon,
  PlayIcon,
  SparkIcon,
  UsersIcon,
  WalletIcon,
} from "@/components/icons";
import {
  AssistantAvatar,
  Badge,
  Meter,
  SectionHeader,
  cn,
} from "@/components/ui";
import NeedsYou from "@/components/NeedsYou";
import {
  Amount,
  MaskedText,
  Note,
  PersonName,
  Phone,
} from "@/lib/privacy";
import type { AssistantId } from "@/lib/data";
import { useSync } from "@/lib/useSync";

const kpiIcons = {
  leads: UsersIcon,
  reservations: ClockIcon,
  spend: WalletIcon,
  contents: FilmIcon,
} as const;

const kpiTone: Record<string, { icon: string; value: string }> = {
  purple: { icon: "text-[#C4B5FD] bg-[#8B5CF6]/[0.12]", value: "text-white" },
  emerald: { icon: "text-[#6EE7B7] bg-[#10B981]/[0.12]", value: "text-white" },
  amber: { icon: "text-[#FCD34D] bg-[#F59E0B]/[0.12]", value: "text-white" },
  sky: { icon: "text-sky-300 bg-sky-400/12", value: "text-white" },
};

const contentTone: Record<
  string,
  { tile: string; icon: typeof PlayIcon }
> = {
  쇼츠: { tile: "bg-[#8B5CF6]/[0.14] text-[#C4B5FD]", icon: PlayIcon },
  카드뉴스: { tile: "bg-[#10B981]/[0.14] text-[#6EE7B7]", icon: InstagramIcon },
  블로그: { tile: "bg-[#F59E0B]/[0.14] text-[#FCD34D]", icon: SparkIcon },
};

export default function Dashboard({
  onGoCommand,
}: {
  onGoCommand: (assistant?: AssistantId, prefill?: string) => void;
}) {
  const sync = useSync();
  return (
    <div className="px-4 pb-8 pt-4 md:px-8 md:pb-10 md:pt-6">
      <div className="mx-auto w-full max-w-[1180px] space-y-4 md:space-y-5">
        {/* ── Needs You (대표님 결정 대기) ─────────────── */}
        <NeedsYou onCommand={onGoCommand} />

        {/* ── 인사 + 브리핑 ─────────────────────────── */}
        <div className="grid gap-4 lg:grid-cols-12 lg:items-stretch">
          <div className="lg:col-span-7">
            <div className="flex items-center gap-2">
              <span className="rounded-full border border-line/80 bg-white/[0.03] px-2 py-[3px] text-[10px] font-semibold tracking-[0.14em] text-slate-400">
                2026.11.27 FRI
              </span>
              <Badge tone="emerald" dot>
                실시간 동기화
              </Badge>
              <span className="text-[10px] text-slate-500">
                기준 {officeStatus.asOfShort}
              </span>
            </div>
            <h1 className="mt-2.5 text-[24px] font-extrabold leading-tight tracking-tight text-slate-100 md:text-[30px]">
              좋은 저녁이에요, 준형님
            </h1>
            <p className="mt-1.5 text-[12px] leading-relaxed text-slate-400 md:text-[13px]">
              4개 매체 점검 완료 · 콘텐츠 4건 발행 · 주말 방문예약 2건
            </p>          </div>

          <div className="card relative overflow-hidden p-4 lg:col-span-5">
            <div className="pointer-events-none absolute -right-10 -top-12 h-32 w-32 rounded-full bg-[#8B5CF6]/20 blur-2xl" />
            <div className="flex items-center gap-2">
              <AssistantAvatar id="shiny" size={26} showStatus />
              <p className="text-[11px] font-semibold text-slate-200">
                셔니의 1분 브리핑
              </p>
              <span className="ml-auto text-[10px] text-slate-500">17:30</span>
            </div>
            <p className="mt-2.5 text-[12px] leading-[1.65] text-slate-300">
              네이버 검색광고는 <Amount>98,324</Amount>원으로 여유가 있고,{" "}
              <span className="text-[#FCD34D]">
                GFA는 <Amount>-204</Amount>원으로 멈춰 있어요.
              </span>{" "}
              대신 덕소 436441 채널이 승인됐으니, 충전과 메타 광고주 인증 두
              가지만 남았습니다.
            </p>
            <button
              onClick={() => onGoCommand()}
              className="mt-3 inline-flex items-center gap-1 text-[11px] font-semibold text-[#C4B5FD] transition hover:text-white"
            >
              지휘실에서 이어서 보기
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* ── KPI ──────────────────────────────────── */}
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {kpis.map((k) => {
            const Icon = kpiIcons[k.id as keyof typeof kpiIcons];
            const tone = kpiTone[k.tone];
            return (
              <div key={k.id} className="card p-3.5 md:p-4">
                <div className="flex items-start justify-between">
                  <p className="text-[11px] font-medium text-slate-400">
                    {k.label}
                  </p>
                  <span
                    className={cn(
                      "grid h-7 w-7 place-items-center rounded-lg",
                      tone.icon,
                    )}
                  >
                    <Icon className="h-[15px] w-[15px]" />
                  </span>
                </div>
                <div className="mt-2.5 flex items-baseline gap-1">
                  <span
                    className={cn(
                      "kpi-num text-[26px] leading-none md:text-[28px]",
                      tone.value,
                    )}
                  >
                    {k.id === "spend" ? (
                      <Amount>{k.value}</Amount>
                    ) : (
                      k.value
                    )}
                  </span>
                  <span className="text-[11px] font-medium text-slate-500">
                    {k.unit}
                  </span>
                  {k.id === "leads" && (
                    <span className="ml-1 rounded-md bg-[#8B5CF6]/15 px-1.5 py-0.5 text-[9px] font-bold text-[#C4B5FD]">
                      NEW
                    </span>
                  )}
                </div>
                <p className="mt-2 truncate text-[10px] text-slate-500">
                  <MaskedText>{k.hint}</MaskedText>
                </p>
              </div>
            );
          })}
        </div>

        {/* ── 4대 매체 광고 ─────────────────────────── */}
        <section>
          <SectionHeader
            title="4대 매체 광고"
            caption="잔액 · 오늘 소진 · 상태"
            action={
              <div className="text-right">
                <p className="text-[9px] uppercase tracking-[0.16em] text-slate-600">
                  총 잔액
                </p>
                <p className="num text-[13px] font-bold text-slate-200">
                  ₩<Amount>264,256</Amount>
                </p>
              </div>
            }
          />

          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {mediaCards.map((m) => (
              <div key={m.id} className="card p-3.5">
                <div className="flex items-center justify-between gap-1.5">
                  <div className="flex min-w-0 items-center gap-1.5">
                    <span
                      className={cn(
                        "grid h-[18px] w-[18px] shrink-0 place-items-center rounded-[6px] text-[10px] font-extrabold",
                        m.id === "naver" && "bg-[#03C75A]/15 text-[#4ADE80]",
                        m.id === "meta" && "bg-[#1877F2]/15 text-[#93C5FD]",
                        m.id === "gfa" && "bg-white/10 text-slate-300",
                        m.id === "toss" && "bg-[#3182F6]/15 text-[#93C5FD]",
                      )}
                    >
                      {m.mark}
                    </span>
                    <span className="truncate text-[11px] font-semibold text-slate-200">
                      {m.name}
                    </span>
                  </div>
                  <Badge tone={m.badgeTone}>{m.badge}</Badge>
                </div>

                <p className="mt-1 truncate text-[9.5px] text-slate-500">
                  {m.sub}
                </p>

                <div className="mt-2.5 flex items-baseline gap-0.5">
                  <span
                    className={cn(
                      "num text-[20px] font-extrabold leading-none tracking-tight md:text-[22px]",
                      m.balanceTone === "danger"
                        ? "text-rose-400"
                        : "text-slate-100",
                    )}
                  >
                    <Amount>{m.balance}</Amount>
                  </span>
                  <span className="text-[10px] font-medium text-slate-500">
                    원
                  </span>
                </div>

                <p className="mt-1 flex items-center gap-1 text-[10px] text-slate-400">
                  <ClockIcon className="h-3 w-3 shrink-0 text-slate-600" />
                  <span className="truncate">
                    <MaskedText>{m.spend}</MaskedText>
                  </span>
                  {m.cpl && (
                    <span className="num ml-auto shrink-0 whitespace-nowrap text-[9px] text-slate-500">
                      CPL <Amount>{m.cpl}</Amount>
                    </span>
                  )}
                </p>

                <Meter
                  value={m.meter}
                  tone={m.meterTone}
                  className="mt-2.5 h-1"
                />

                <p className="mt-2 truncate text-[9.5px] text-slate-500">
                  {m.note}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-2.5 flex items-center gap-1.5 rounded-xl border border-[#F59E0B]/25 bg-[#F59E0B]/[0.07] px-3 py-2">
            <AlertIcon className="h-3.5 w-3.5 shrink-0 text-[#F59E0B]" />
            <p className="text-[10.5px] leading-snug text-[#FCD34D]/90">
              오늘 총 소진 <Amount>23,361</Amount>원 · 리드 1건(CPL{" "}
              <Amount>23,361</Amount>). GFA 충전과 메타 인증이 남았습니다.
            </p>
            <button
              onClick={() => onGoCommand()}
              className="ml-auto shrink-0 text-[10px] font-semibold text-[#FCD34D]"
            >
              지시
            </button>
          </div>
        </section>

        {/* ── 주말 예약 + 관리 리드 ──────────────────── */}
        <div className="grid gap-4 lg:grid-cols-2">
          <section className="card flex flex-col overflow-hidden">
            <div className="flex items-center justify-between px-4 pb-2 pt-4">
              <div>
                <h2 className="text-[15px] font-bold text-slate-100">
                  주말 방문예약
                </h2>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  2건 확정 · 11/28 토 ~ 11/29 일
                </p>
              </div>
              <Badge tone="emerald" dot>
                확정
              </Badge>
            </div>

            <ul className="flex-1 px-4 pb-1">
              {reservations.map((r) => (
                <li
                  key={r.name}
                  className="flex items-center gap-3 border-t border-line/60 py-3 first:border-t-0"
                >
                  <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-line bg-white/[0.03]">
                    <span className="num text-[9px] font-medium text-slate-400">
                      {r.date}
                    </span>
                    <span className="text-[12px] font-bold text-slate-200">
                      {r.day}
                    </span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <p className="truncate text-[13px] font-bold text-slate-100">
                        <PersonName>{r.name}</PersonName>
                      </p>
                      <span className="num text-[11px] font-semibold text-[#C4B5FD]">
                        {r.time}
                      </span>
                    </div>
                    <p className="mt-0.5 flex items-center gap-1 truncate text-[10.5px] text-slate-500">
                      <MapPinIcon className="h-3 w-3 shrink-0" />
                      {r.project}
                    </p>
                  </div>
                  {r.phone ? (
                    <span className="num hidden text-[10px] text-slate-500 sm:block">
                      <Phone>{r.phone}</Phone>
                    </span>
                  ) : null}
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-line/70 text-slate-400">
                    <PhoneIcon className="h-3.5 w-3.5" />
                  </span>
                </li>
              ))}
            </ul>

            <button
              onClick={() => onGoCommand()}
              className="mx-4 mb-4 mt-auto flex w-[calc(100%-2rem)] items-center justify-center gap-1 rounded-xl border border-line/70 bg-white/[0.02] py-2 text-[11px] font-semibold text-slate-300 transition hover:bg-white/[0.05]"
            >
              준비물 체크리스트 요청하기
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </section>

          <section className="card flex flex-col overflow-hidden">
            <div className="flex items-center justify-between px-4 pb-2 pt-4">
              <div>
                <h2 className="text-[15px] font-bold text-slate-100">
                  관리 필요 리드
                </h2>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  11/23 접수분 4일 경과 · 최근 순
                </p>
              </div>
              <Badge tone="rose">{leads.length}명</Badge>
            </div>

            <ul className="flex-1 px-4 pb-2">
              {leads.map((l) => (
                <li
                  key={l.name}
                  className="flex items-center gap-3 border-t border-line/60 py-3 first:border-t-0"
                >
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-line bg-white/[0.03] text-[11px] font-bold text-slate-300">
                    {l.name.slice(0, 1)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[12px] font-semibold text-slate-200">
                      <PersonName>{l.name}</PersonName>
                    </p>
                    <p className="mt-0.5 truncate text-[10px] text-slate-500">
                      {l.project} · <Note>{l.note}</Note>
                    </p>
                  </div>
                  <Badge tone={l.tone}>{l.day}</Badge>
                </li>
              ))}
            </ul>

            <button
              onClick={() => onGoCommand()}
              className="mx-4 mb-4 mt-auto flex w-[calc(100%-2rem)] items-center justify-center gap-1 rounded-xl border border-line/70 bg-white/[0.02] py-2 text-[11px] font-semibold text-slate-300 transition hover:bg-white/[0.05]"
            >
              셔니에게 재터치 지시하기
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </section>
        </div>

        {/* ── 오늘의 콘텐츠 ─────────────────────────── */}
        <section>
          <SectionHeader
            title="오늘의 콘텐츠 발행"
            caption="쇼츠 2 · 카드뉴스 1 · 블로그 1"
            action={
              <div className="flex items-center gap-1.5">
                <Badge tone="emerald">4 / 4 완료</Badge>
              </div>
            }
          />

          <div className="card overflow-hidden">
            <ul className="divide-y divide-line/60">
              {contents.map((c) => {
                const tone = contentTone[c.kind];
                const Icon = tone.icon;
                return (
                  <li
                    key={c.id}
                    className="flex items-center gap-3 px-4 py-3"
                  >
                    <span
                      className={cn(
                        "grid h-9 w-9 shrink-0 place-items-center rounded-xl",
                        tone.tile,
                      )}
                    >
                      <Icon className="h-4 w-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="rounded bg-white/[0.06] px-1.5 py-[1px] text-[9px] font-semibold text-slate-300">
                          {c.kind}
                        </span>
                        <p className="truncate text-[12px] font-semibold text-slate-200">
                          {c.project}
                        </p>
                      </div>
                      <p className="mt-0.5 truncate text-[10px] text-slate-500">
                        {c.title} · {c.channel}
                      </p>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-1">
                      <span className="num text-[10px] text-slate-500">
                        {c.time}
                      </span>
                      <span className="flex items-center gap-0.5 text-[9px] font-semibold text-[#6EE7B7]">
                        <CheckIcon className="h-3 w-3" />
                        발행
                      </span>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        </section>

        {/* ── 셔니 제안 ─────────────────────────────── */}
        <section className="relative overflow-hidden rounded-2xl border border-[#8B5CF6]/25 bg-gradient-to-br from-[#8B5CF6]/[0.16] via-[#131A2A]/70 to-[#10B981]/[0.08] p-4">
          <div className="pointer-events-none absolute -bottom-16 -right-10 h-40 w-40 rounded-full bg-[#8B5CF6]/20 blur-3xl" />
          <div className="flex items-start gap-3">
            <AssistantAvatar id="shiny" size={36} showStatus />
            <div className="min-w-0 flex-1">
              <p className="text-[12.5px] font-bold text-slate-100">
                주말 방문 2건 — 내일 12시 박재현님이 D-1입니다
              </p>
              <p className="mt-1 text-[11px] leading-relaxed text-slate-400">
                오늘 확인 콜에서 방문 장소(목동 현장 / 마곡 홍보관)와 12시 도착
                여부를 정하고, 저녁에 준비물 체크리스트를 올려둘게요.
              </p>
            </div>
            <button
              onClick={() => onGoCommand()}
              className="hidden shrink-0 items-center gap-1 rounded-xl border border-[#8B5CF6]/40 bg-[#8B5CF6]/15 px-3 py-2 text-[11px] font-semibold text-[#DDD6FE] transition hover:bg-[#8B5CF6]/25 sm:flex"
            >
              지휘실
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </section>

        <p className="pb-1 text-center text-[10px] leading-relaxed text-slate-600">
          타임즈 오피스 v0.6 · 기준 {officeStatus.asOfLabel} (광고{" "}
          {officeStatus.adCheckedShort} · 고객관리 17:30 시트)
          <br />
          {sync.live
            ? `상태 API 확인 ${sync.checkedAt} · 수치는 마지막 점검 시점 값입니다`
            : "상태 API 확인 중 · 수치는 마지막 점검 시점 값입니다"}
        </p>
      </div>
    </div>
  );
}
