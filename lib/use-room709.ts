"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type {
  Room709ChatMode,
  Room709Event,
  Room709FreeSlot,
  Room709Message,
  Room709Viewer,
} from "@/lib/room709";

type Room709Data = {
  messages: Room709Message[];
  events: Room709Event[];
  availability: Room709FreeSlot[];
  availabilityUpdatedAt: string;
  note: string;
};

type Options = {
  enabled?: boolean;
  pollMs?: number;
};

/**
 * 709호 채팅·일정 훅 — `/709` 와 대표님 오피스 맵이 같이 쓴다.
 *
 * - 상태는 `/api/709/state` 하나에서 받는다.
 * - 15초 폴링(탭이 보일 때만) + 창 포커스·탭 복귀·전송 직후 즉시 새로고침.
 * - Blob 읽기 횟수를 아끼려고 폴링 간격을 넉넉히 잡았다.
 */
export function useRoom709(me: Room709Viewer, options: Options = {}) {
  const { enabled = true, pollMs = 15000 } = options;

  const [data, setData] = useState<Room709Data>({
    messages: [],
    events: [],
    availability: [],
    availabilityUpdatedAt: "",
    note: "",
  });
  const [loaded, setLoaded] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [updatedAt, setUpdatedAt] = useState<string>("");
  const inFlight = useRef(false);

  const refresh = useCallback(async () => {
    if (inFlight.current) return;
    inFlight.current = true;
    try {
      const res = await fetch("/api/709/state", { cache: "no-store" });
      if (!res.ok) throw new Error(`state ${res.status}`);
      const json = (await res.json()) as {
        messages?: Room709Message[];
        events?: Room709Event[];
        availability?: Room709FreeSlot[];
        availabilityUpdatedAt?: string;
        note?: string;
      };
      setData({
        messages: json.messages ?? [],
        events: json.events ?? [],
        availability: json.availability ?? [],
        availabilityUpdatedAt: json.availabilityUpdatedAt ?? "",
        note: json.note ?? "",
      });
      setUpdatedAt(new Date().toISOString());
      setError(null);
    } catch {
      setError("연결이 잠깐 끊겼어요");
    } finally {
      inFlight.current = false;
      setLoaded(true);
    }
  }, []);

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
    async (content: string, mode: Room709ChatMode) => {
      const text = content.trim();
      if (!text || sending) return null;
      setSending(true);
      try {
        const res = await fetch("/api/709/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ sender: me, content: text, mode }),
        });
        const json = (await res.json()) as {
          ok?: boolean;
          messages?: Room709Message[];
          reply?: Room709Message | null;
          error?: string;
        };
        if (!res.ok || !json.ok) throw new Error(json.error ?? "send_failed");
        if (json.messages) {
          setData((prev) => ({ ...prev, messages: json.messages ?? prev.messages }));
        }
        setError(null);
        void refresh();
        return json.reply ?? null;
      } catch {
        setError("보내지 못했어요 — 잠시 뒤 다시 시도해 주세요");
        return null;
      } finally {
        setSending(false);
      }
    },
    [me, refresh, sending],
  );

  /** 피클끼리 대화 — 서버가 만든 짧은 핑퐁을 저장하고, 새로 붙은 메시지를 돌려준다. */
  const pickle = useCallback(async () => {
    try {
      const res = await fetch("/api/709/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "pickle", sender: me }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        added?: Room709Message[];
        messages?: Room709Message[];
        error?: string;
      };
      if (!res.ok || !json.ok) throw new Error(json.error ?? "pickle_failed");
      if (json.messages) {
        setData((prev) => ({ ...prev, messages: json.messages ?? prev.messages }));
      }
      setError(null);
      void refresh();
      return json.added ?? [];
    } catch {
      setError("피클 대화를 불러오지 못했어요");
      return [];
    }
  }, [me, refresh]);

  const propose = useCallback(
    async (title: string, slotKey: string, memo?: string) => {
      const res = await fetch("/api/709/schedule", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "propose", author: me, title, slotKey, memo }),
      });
      const json = (await res.json()) as { ok?: boolean; events?: Room709Event[] };
      if (json.ok && json.events) {
        setData((prev) => ({ ...prev, events: json.events ?? prev.events }));
      }
      void refresh();
      return Boolean(json.ok);
    },
    [me, refresh],
  );

  const confirm = useCallback(
    async (eventId: string) => {
      const res = await fetch("/api/709/schedule", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "confirm", author: me, eventId }),
      });
      const json = (await res.json()) as { ok?: boolean; events?: Room709Event[] };
      if (json.ok && json.events) {
        setData((prev) => ({ ...prev, events: json.events ?? prev.events }));
      }
      void refresh();
      return Boolean(json.ok);
    },
    [me, refresh],
  );

  const remove = useCallback(
    async (eventId: string) => {
      const res = await fetch("/api/709/schedule", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "remove", author: me, eventId }),
      });
      const json = (await res.json()) as { ok?: boolean; events?: Room709Event[] };
      if (json.ok && json.events) {
        setData((prev) => ({ ...prev, events: json.events ?? prev.events }));
      }
      void refresh();
      return Boolean(json.ok);
    },
    [me, refresh],
  );

  return {
    ...data,
    loaded,
    sending,
    error,
    updatedAt,
    refresh,
    send,
    pickle,
    propose,
    confirm,
    remove,
  };
}

export type Room709Hook = ReturnType<typeof useRoom709>;
