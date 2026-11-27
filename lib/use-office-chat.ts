"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { OfficeChatMessage, OfficeOrder } from "@/lib/office-chat";

type Payload = {
  messages?: OfficeChatMessage[];
  orders?: OfficeOrder[];
  openOrders?: number;
};

type Options = {
  enabled?: boolean;
  pollMs?: number;
};

/**
 * 업무실 채팅 훅 — 대표님 오피스 맵(`/`)이 쓴다.
 *
 * - 상태는 `/api/office/chat` 하나에서 받는다(메시지 + 업무 대기).
 * - 30초 폴링(탭이 보일 때만) + 창 포커스·탭 복귀·전송 직후 즉시 새로고침.
 * - Blob 읽기 횟수를 아끼려고 폴링 간격을 넉넉히 잡았다.
 */
export function useOfficeChat(options: Options = {}) {
  const { enabled = true, pollMs = 30000 } = options;

  const [messages, setMessages] = useState<OfficeChatMessage[]>([]);
  const [orders, setOrders] = useState<OfficeOrder[]>([]);
  const [openOrders, setOpenOrders] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inFlight = useRef(false);

  const apply = useCallback((json: Payload) => {
    if (json.messages) setMessages(json.messages);
    if (json.orders) setOrders(json.orders);
    setOpenOrders(
      typeof json.openOrders === "number"
        ? json.openOrders
        : (json.orders ?? []).filter((o) => o.status === "open").length,
    );
  }, []);

  const refresh = useCallback(async () => {
    if (inFlight.current) return;
    inFlight.current = true;
    try {
      const res = await fetch("/api/office/chat", { cache: "no-store" });
      if (!res.ok) throw new Error(`state ${res.status}`);
      apply((await res.json()) as Payload);
      setError(null);
    } catch {
      setError("연결이 잠깐 끊겼어요");
    } finally {
      inFlight.current = false;
      setLoaded(true);
    }
  }, [apply]);

  useEffect(() => {
    if (!enabled) return;
    void refresh();
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") void refresh();
    }, pollMs);
    const onFocus = () => void refresh();
    const onVisible = () => {
      if (document.visibilityState === "visible") void refresh();
    };
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [enabled, pollMs, refresh]);

  const send = useCallback(
    async (content: string) => {
      const text = content.trim();
      if (!text || sending) return null;
      setSending(true);
      try {
        const res = await fetch("/api/office/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ content: text, sender: "junhyung" }),
        });
        const json = (await res.json()) as Payload & {
          ok?: boolean;
          replies?: OfficeChatMessage[];
        };
        if (!res.ok || !json.ok) throw new Error("send_failed");
        apply(json);
        setError(null);
        return json.replies ?? [];
      } catch {
        setError("보내지 못했어요 — 잠시 뒤 다시 시도해 주세요");
        return null;
      } finally {
        setSending(false);
      }
    },
    [apply, sending],
  );

  const completeOrder = useCallback(
    async (orderId: string) => {
      try {
        const res = await fetch("/api/office/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "order-done", orderId }),
        });
        const json = (await res.json()) as Payload & { ok?: boolean };
        if (json.ok) apply(json);
      } catch {
        /* 완료 처리는 조용히 넘어간다 */
      }
    },
    [apply],
  );

  return {
    messages,
    orders,
    openOrders,
    loaded,
    sending,
    error,
    refresh,
    send,
    completeOrder,
  };
}

export type OfficeChatHook = ReturnType<typeof useOfficeChat>;
