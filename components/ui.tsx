import type { ReactNode } from "react";
import { assistants, type AssistantId } from "@/lib/data";

export function cn(...parts: Array<string | false | null | undefined>) {
  return parts.filter(Boolean).join(" ");
}

const tones: Record<string, string> = {
  purple: "border-[#8B5CF6]/30 bg-[#8B5CF6]/12 text-[#C4B5FD]",
  emerald: "border-[#10B981]/30 bg-[#10B981]/12 text-[#6EE7B7]",
  amber: "border-[#F59E0B]/30 bg-[#F59E0B]/12 text-[#FCD34D]",
  rose: "border-rose-500/30 bg-rose-500/12 text-rose-300",
  sky: "border-sky-400/30 bg-sky-400/12 text-sky-300",
  slate: "border-line bg-white/[0.04] text-slate-400",
};

export function Badge({
  tone = "slate",
  children,
  className,
  dot,
}: {
  tone?: keyof typeof tones;
  children: ReactNode;
  className?: string;
  dot?: boolean;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2 py-[3px] text-[10px] font-semibold leading-none",
        tones[tone],
        className,
      )}
    >
      {dot && <span className="h-1.5 w-1.5 rounded-full bg-current" />}
      {children}
    </span>
  );
}

export function AssistantAvatar({
  id,
  size = 40,
  className,
  showStatus = false,
}: {
  id: AssistantId;
  size?: number;
  className?: string;
  showStatus?: boolean;
}) {
  const isShiny = id === "shiny";
  return (
    <span
      className={cn(
        "relative inline-grid shrink-0 place-items-center rounded-[14px] font-bold text-white",
        isShiny
          ? "bg-gradient-to-br from-[#B69DF8] via-[#8B5CF6] to-[#5B21B6] shadow-[0_10px_24px_-12px_rgba(139,92,246,0.9)]"
          : "bg-gradient-to-br from-[#5EEAD4] via-[#10B981] to-[#047857] shadow-[0_10px_24px_-12px_rgba(16,185,129,0.9)]",
        className,
      )}
      style={{ width: size, height: size }}
    >
      <span
        className="translate-y-[0.5px] leading-none"
        style={{ fontSize: Math.round(size * 0.46) }}
      >
        {assistants[id].glyph}
      </span>
      <span
        className="pointer-events-none absolute inset-0 rounded-[14px] ring-1 ring-inset ring-white/20"
        aria-hidden
      />
      {showStatus && (
        <span
          className={cn(
            "absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-[#131A2A]",
            assistants[id].status === "working"
              ? "bg-emerald-400"
              : "bg-amber-400",
          )}
        />
      )}
    </span>
  );
}

export function SectionHeader({
  title,
  caption,
  action,
}: {
  title: string;
  caption?: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-3 flex items-end justify-between gap-3">
      <div>
        <h2 className="text-[15px] font-bold tracking-tight text-slate-100">
          {title}
        </h2>
        {caption && (
          <p className="mt-0.5 text-[11px] text-slate-500">{caption}</p>
        )}
      </div>
      {action}
    </div>
  );
}

export function BrandMark({ size = 32 }: { size?: number }) {
  return (
    <span
      className="relative grid shrink-0 place-items-center rounded-[11px] bg-gradient-to-br from-[#A78BFA] via-[#8B5CF6] to-[#5B21B6] shadow-[0_10px_26px_-14px_rgba(139,92,246,0.95)]"
      style={{ width: size, height: size }}
      aria-hidden
    >
      <svg
        viewBox="0 0 24 24"
        className="text-white"
        style={{ width: size * 0.62, height: size * 0.62 }}
        fill="currentColor"
      >
        <rect x="4" y="5.5" width="16" height="3.4" rx="1.7" />
        <rect x="4" y="10.3" width="16" height="3.4" rx="1.7" opacity="0.85" />
        <rect x="4" y="15.1" width="16" height="3.4" rx="1.7" opacity="0.7" />
      </svg>
    </span>
  );
}

export function Meter({
  value,
  tone = "purple",
  className,
}: {
  value: number;
  tone?: "purple" | "emerald" | "amber" | "rose";
  className?: string;
}) {
  const bar: Record<string, string> = {
    purple: "bg-gradient-to-r from-[#8B5CF6] to-[#C4B5FD]",
    emerald: "bg-gradient-to-r from-[#059669] to-[#34D399]",
    amber: "bg-gradient-to-r from-[#D97706] to-[#FCD34D]",
    rose: "bg-gradient-to-r from-[#E11D48] to-[#FB7185]",
  };
  return (
    <span
      className={cn(
        "block h-1.5 w-full overflow-hidden rounded-full bg-white/[0.06]",
        className,
      )}
    >
      <span
        className={cn("block h-full rounded-full", bar[tone])}
        style={{ width: `${Math.max(value, 2)}%` }}
      />
    </span>
  );
}
