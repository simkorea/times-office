"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { previewText, type Room709Message } from "@/lib/room709";
import type { Room709Hook } from "@/lib/use-room709";

export type PicklePlayLine = {
  id: string;
  sender: "shiny" | "wisihyeon" | "flta";
  text: string;
};

/**
 * 피클끼리 대화 재생기.
 *
 * 서버가 만든 4개 메시지를 받아 **말풍선에 한 줄씩 순서대로** 띄운다.
 * 화면(대표님 오피스·/709)이 이 훅 하나를 같이 쓰면 두 캐릭터 말풍선이
 * 차례로 바뀌며 반짝인다.
 */
export function usePickleTalk(room: Room709Hook, stepMs = 2400) {
  const [queue, setQueue] = useState<PicklePlayLine[]>([]);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [busy, setBusy] = useState(false);
  const inFlight = useRef(false);

  const play = useCallback(async () => {
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    try {
      const added: Room709Message[] = await room.pickle();
      if (added.length) {
        setQueue(
          added.map((m) => ({
            id: m.id,
            sender: m.sender as PicklePlayLine["sender"],
            text: previewText(m.content),
          })),
        );
        setIndex(0);
        setPlaying(true);
      }
    } finally {
      setBusy(false);
      inFlight.current = false;
    }
  }, [room]);

  useEffect(() => {
    if (!playing) return;
    if (index >= queue.length) {
      const done = window.setTimeout(() => {
        setPlaying(false);
        setQueue([]);
        setIndex(0);
      }, 1600);
      return () => window.clearTimeout(done);
    }
    const step = window.setTimeout(() => setIndex((i) => i + 1), stepMs);
    return () => window.clearTimeout(step);
  }, [playing, index, queue.length, stepMs]);

  const current = playing && index < queue.length ? queue[index] : null;

  return { play, busy, playing, current, total: queue.length, index };
}
