import { NextResponse } from "next/server";
import {
  AVAILABILITY_NOTE,
  AVAILABILITY_UPDATED_AT,
  WELCOME_LINES,
  upcomingSlots,
} from "@/lib/room709";
import { readRoom709, storageKind } from "@/lib/room709-store";

export const dynamic = "force-dynamic";

/**
 * 709호 상태 — 채팅 + 둘만의 일정 + 준형님 빈 시간.
 * 두 화면(`/709`, 대표님 `/` 오피스 맵 709호)이 이 응답 하나를 같이 폴링한다.
 */
export async function GET() {
  const state = await readRoom709();
  return NextResponse.json(
    {
      ok: true,
      generatedAt: new Date().toISOString(),
      storage: storageKind(),
      messages: state.messages.slice(-120),
      welcome: state.messages.length === 0 ? WELCOME_LINES : [],
      events: state.events.slice(-40),
      availability: upcomingSlots(),
      availabilityUpdatedAt: AVAILABILITY_UPDATED_AT,
      note: AVAILABILITY_NOTE,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
