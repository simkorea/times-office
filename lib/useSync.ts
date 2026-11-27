"use client";

import { useEffect, useState } from "react";
import { officeStatus } from "@/lib/data";

export type SyncState = {
  /** /api/office-status 응답을 실제로 받았는지 */
  live: boolean;
  /** 응답을 받은 시각 (KST HH:MM) */
  checkedAt: string | null;
  /** 데이터 기준 시각 */
  asOfLabel: string;
};

/**
 * 상단 '실시간 동기화'의 근거.
 * 화면이 /api/office-status 를 실제로 호출해 응답을 받았을 때만 live=true.
 */
export function useSync(): SyncState {
  const [state, setState] = useState<SyncState>({
    live: false,
    checkedAt: null,
    asOfLabel: officeStatus.asOfLabel,
  });

  useEffect(() => {
    let alive = true;
    fetch("/api/office-status", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error("bad status"))))
      .then((d) => {
        if (!alive) return;
        setState({
          live: Boolean(d?.ok),
          checkedAt: new Intl.DateTimeFormat("ko-KR", {
            timeZone: "Asia/Seoul",
            hour: "2-digit",
            minute: "2-digit",
            hour12: false,
          }).format(new Date()),
          asOfLabel: typeof d?.asOfLabel === "string" ? d.asOfLabel : officeStatus.asOfLabel,
        });
      })
      .catch(() => {
        if (alive) setState((s) => ({ ...s, live: false }));
      });
    return () => {
      alive = false;
    };
  }, []);

  return state;
}
