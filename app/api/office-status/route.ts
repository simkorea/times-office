import { NextResponse } from "next/server";
import {
  boardAlerts,
  contents,
  disclosureLabel,
  kpis,
  leads,
  mediaCards,
  needsYou,
  neighborOffice,
  officeStatus,
  reservations,
} from "@/lib/data";

export const dynamic = "force-dynamic";

/**
 * 타임즈 오피스 상태 API.
 * 화면이 읽는 값과 같은 소스(lib/data.ts)를 그대로 내보내고,
 * 실제 응답 시각(generatedAt)과 데이터 기준 시각(asOf)을 함께 준다.
 */
export async function GET() {
  return NextResponse.json({
    ok: true,
    generatedAt: new Date().toISOString(),
    asOf: officeStatus.asOf,
    asOfLabel: officeStatus.asOfLabel,
    adCheckedAt: officeStatus.adCheckedAt,
    sources: officeStatus.sources,
    counts: {
      leads: Number(kpis[0].value),
      reservations: reservations.length,
      contents: contents.length,
      staleCustomers: leads.length,
      needsYou: needsYou.length,
      blockers: needsYou.filter((n) => n.severity === "blocker").length,
    },
    ads: mediaCards.map((m) => ({
      id: m.id,
      name: m.name,
      balance: m.balance,
      spend: m.spend,
      badge: m.badge,
    })),
    alerts: boardAlerts.map((a) => ({ id: a.id, label: a.label, detail: a.detail })),
    /* 709호 입주 현황 (친구 초대 뷰 /709는 이 API를 쓰지 않고 공개 데이터만 별도 번들) */
    room709: {
      room: neighborOffice.room,
      state: neighborOffice.state,
      resident: `${neighborOffice.resident.name} (${neighborOffice.resident.handle})`,
      disclosure: disclosureLabel[neighborOffice.resident.disclosure],
      waiting: neighborOffice.residents
        .filter((r) => r.status === "waiting")
        .map((r) => r.name),
      friendView: "/709",
    },
  });
}
