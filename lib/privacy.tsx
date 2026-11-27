"use client";

import { createContext, useContext, type ReactNode } from "react";
import { cn } from "@/components/ui";

const PrivacyContext = createContext(false);

export function PrivacyProvider({
  value,
  children,
}: {
  value: boolean;
  children: ReactNode;
}) {
  return (
    <PrivacyContext.Provider value={value}>{children}</PrivacyContext.Provider>
  );
}

export function usePrivacy() {
  return useContext(PrivacyContext);
}

/* ── 마스킹 헬퍼 ───────────────────────────────────── */

/** 010-1234-5678 → 010-****-5113 / 이미 가려둔 010-****-5113 → 010-****-●●●● */
export function maskPhone(value: string) {
  return value
    .replace(/(\d{2,3})-\*{3,4}-(\d{4})/g, (_m, a: string) => `${a}-****-●●●●`)
    .replace(
      /(\d{2,3})-(\d{3,4})-(\d{4})/g,
      (_m, a: string, _b: string, c: string) => `${a}-****-${c}`,
    );
}

/** 이연자 → 이●● / 덕소 010-1234-5678 → 덕소 010-****-7459 */
export function maskName(value: string) {
  const phoneLike = /\d{3,4}-\d{3,4}-\d{4}/.test(value);
  if (phoneLike) return maskPhone(value);
  const head = value.slice(0, 1);
  const rest = value.slice(1);
  return rest ? head + "*".repeat(Math.min(rest.length, 3)) : head;
}

/** 98,324 → ●●,●●● / -204 → -●●● */
export function maskAmount(value: string) {
  return value.replace(/\d/g, "●");
}

const CUSTOMER_NAMES = [
  "이연자",
  "박민지",
  "정진호",
  "김민서",
  "박재현",
  "추교승",
  "신철규",
  "최수광",
  "김수연",
  "최용환",
  "남유선",
  "신은주",
  "안소윤",
  "정연주",
  "이기창",
];

/** 자유 텍스트(메시지·메모) 안의 전화번호·금액·고객명을 가린다 */
export function maskText(value: string) {
  let out = maskPhone(value);
  out = out.replace(/-?\d{1,3}(,\d{3})+/g, (m) => maskAmount(m));
  // 날짜·시간(11/28, 19:20)은 두고, 4자리 이상 금액과 -204 같은 음수 잔액만 가린다
  out = out.replace(/(?<![\d:/.-])-?\d{4,}(?!\d)/g, (m) => maskAmount(m));
  out = out.replace(/(?<![\d:/.-])-\d{3}(?!\d)/g, (m) => maskAmount(m));
  for (const name of CUSTOMER_NAMES) {
    out = out.split(name).join(maskName(name));
  }
  return out;
}

/* ── 프리미티브 ────────────────────────────────────── */

/** 프라이버시 모드에서 흐려지는 숫자/금액 */
export function Amount({
  children,
  className,
}: {
  children: string;
  className?: string;
}) {
  const privacy = usePrivacy();
  return (
    <span
      className={cn("p-amount", className)}
      data-private={privacy ? "true" : undefined}
      title={privacy ? "프라이버시 모드 — 금액 가림" : undefined}
    >
      {privacy ? maskAmount(children) : children}
    </span>
  );
}

/** 프라이버시 모드에서 흐려지는 메모 */
export function Note({
  children,
  className,
}: {
  children: string;
  className?: string;
}) {
  const privacy = usePrivacy();
  return (
    <span
      className={cn("p-note", className)}
      title={privacy ? "프라이버시 모드" : undefined}
    >
      {privacy ? maskText(children) : children}
    </span>
  );
}

/** 프라이버시 모드에서 부분 마스킹되는 고객명 */
export function PersonName({
  children,
  className,
}: {
  children: string;
  className?: string;
}) {
  const privacy = usePrivacy();
  return <span className={className}>{privacy ? maskName(children) : children}</span>;
}

/** 프라이버시 모드에서 가운데가 가려지는 전화번호 */
export function Phone({
  children,
  className,
}: {
  children: string;
  className?: string;
}) {
  const privacy = usePrivacy();
  return <span className={className}>{privacy ? maskPhone(children) : children}</span>;
}

/** 자유 텍스트용 */
export function MaskedText({
  children,
  className,
}: {
  children: string;
  className?: string;
}) {
  const privacy = usePrivacy();
  return <span className={className}>{privacy ? maskText(children) : children}</span>;
}
