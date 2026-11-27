import { NextResponse } from "next/server";
import {
  AVAILABILITY_NOTE,
  AVAILABILITY_UPDATED_AT,
  FREE_SLOTS,
  SENDER_NAME,
  upcomingSlots,
  type Room709Event,
  type Room709Message,
} from "@/lib/room709";
import { isSender, mutateRoom709, newId, readRoom709 } from "@/lib/room709-store";

export const dynamic = "force-dynamic";

export async function GET() {
  const state = await readRoom709();
  return NextResponse.json(
    {
      ok: true,
      events: state.events.slice(-40),
      availability: upcomingSlots(),
      availabilityUpdatedAt: AVAILABILITY_UPDATED_AT,
      note: AVAILABILITY_NOTE,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}

type Payload = {
  action?: unknown;
  author?: unknown;
  title?: unknown;
  slotKey?: unknown;
  eventId?: unknown;
  memo?: unknown;
};

/**
 * 둘만의 일정 — 제안(propose) / 확정(confirm) / 취소(remove).
 * 날짜·시간은 준형님 빈 시간표(slotKey)에서 고른다.
 */
export async function POST(request: Request) {
  let body: Payload;
  try {
    body = (await request.json()) as Payload;
  } catch {
    return NextResponse.json({ ok: false, error: "invalid_json" }, { status: 400 });
  }

  const action = body.action;
  const author = body.author;
  if (!isSender(author) || author === "shiny") {
    return NextResponse.json({ ok: false, error: "invalid_author" }, { status: 400 });
  }
  const authorName = SENDER_NAME[author];

  if (action === "propose") {
    const title = typeof body.title === "string" ? body.title.trim().slice(0, 40) : "";
    const slot = FREE_SLOTS.find((s) => s.key === body.slotKey);
    if (!title) {
      return NextResponse.json({ ok: false, error: "empty_title" }, { status: 400 });
    }
    if (!slot) {
      return NextResponse.json({ ok: false, error: "invalid_slot" }, { status: 400 });
    }

    const event: Room709Event = {
      id: newId("e"),
      title,
      date: slot.date,
      dateLabel: slot.dateLabel,
      timeLabel: slot.timeLabel,
      author,
      status: "proposed",
      memo: typeof body.memo === "string" ? body.memo.trim().slice(0, 80) : undefined,
      createdAt: new Date().toISOString(),
    };

    const updated = await mutateRoom709((state) => ({
      state: { ...state, events: [...state.events, event] },
      result: state.events.concat(event),
      checkId: event.id,
    }));
    return NextResponse.json(
      { ok: true, event, events: updated.slice(-40) },
      { headers: { "Cache-Control": "no-store" } },
    );
  }

  if (action === "confirm") {
    const eventId = typeof body.eventId === "string" ? body.eventId : "";
    const target = (await readRoom709()).events.find((e) => e.id === eventId);
    if (!target) {
      return NextResponse.json({ ok: false, error: "not_found" }, { status: 404 });
    }

    const note: Room709Message = {
      id: newId("m"),
      sender: "shiny",
      role: "assistant",
      mode: "ask",
      content: `약속 잡혔어요 — ${target.dateLabel} ${target.timeLabel}\n‘${target.title}’ (제안: ${SENDER_NAME[target.author]}, 확정: ${authorName})`,
      createdAt: new Date().toISOString(),
    };

    const updated = await mutateRoom709((state) => {
      const events = state.events.map((e) =>
        e.id === eventId ? { ...e, status: "confirmed" as const } : e,
      );
      return {
        state: { ...state, events, messages: [...state.messages, note] },
        result: events,
        checkId: note.id,
      };
    });

    return NextResponse.json(
      { ok: true, events: updated.slice(-40), message: note },
      { headers: { "Cache-Control": "no-store" } },
    );
  }

  if (action === "remove") {
    const eventId = typeof body.eventId === "string" ? body.eventId : "";
    const updated = await mutateRoom709((state) => {
      const events = state.events.filter((e) => e.id !== eventId);
      return {
        state: { ...state, events },
        result: events,
        checkId: undefined,
      };
    });
    return NextResponse.json(
      { ok: true, events: updated.slice(-40) },
      { headers: { "Cache-Control": "no-store" } },
    );
  }

  return NextResponse.json({ ok: false, error: "invalid_action" }, { status: 400 });
}
