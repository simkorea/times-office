import { NextResponse } from "next/server";
import {
  type OfficeChatMessage,
  type OfficeOrder,
} from "@/lib/office-chat";
import { planOfficeReply } from "@/lib/office-reply";
import {
  mutateOfficeChat,
  newOfficeId,
  readOfficeChat,
} from "@/lib/office-store";

export const dynamic = "force-dynamic";

const MAX_LEN = 500;
const KEEP = 150;

function pick(orders: OfficeOrder[]): OfficeOrder[] {
  const open = orders.filter((o) => o.status === "open");
  const done = orders.filter((o) => o.status === "done").slice(-5);
  return [...open.slice(-20), ...done];
}

export async function GET() {
  const state = await readOfficeChat();
  return NextResponse.json(
    {
      ok: true,
      messages: state.messages.slice(-KEEP),
      orders: pick(state.orders),
      openOrders: state.orders.filter((o) => o.status === "open").length,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}

type Payload = {
  content?: unknown;
  sender?: unknown;
  action?: unknown;
  orderId?: unknown;
};

/**
 * 업무실 채팅.
 *  - 대표님이 보낸 말은 그대로 저장한다.
 *  - 광고·고객·일정·콘텐츠 질문이면 셔니가 실측 값으로 바로 답한다.
 *  - 업무 지시면 `[지시 접수]` 배지 + 업무 대기 목록에 쌓는다.
 */
export async function POST(request: Request) {
  let body: Payload;
  try {
    body = (await request.json()) as Payload;
  } catch {
    return NextResponse.json(
      { ok: false, error: "invalid_json" },
      { status: 400 },
    );
  }

  /* 지시 완료 처리 — 업무 대기 목록에서 내리는 정도의 되돌릴 수 있는 변경 */
  if (body.action === "order-done") {
    const orderId = typeof body.orderId === "string" ? body.orderId : "";
    if (!orderId) {
      return NextResponse.json(
        { ok: false, error: "missing_order" },
        { status: 400 },
      );
    }
    try {
      const updated = await mutateOfficeChat((state) => {
        const orders = state.orders.map((o) =>
          o.id === orderId ? { ...o, status: "done" as const } : o,
        );
        return { state: { ...state, orders }, result: orders };
      });
      return NextResponse.json(
        { ok: true, orders: pick(updated) },
        { headers: { "Cache-Control": "no-store" } },
      );
    } catch {
      return NextResponse.json(
        { ok: false, error: "store_unavailable" },
        { status: 503 },
      );
    }
  }

  const sender = body.sender ?? "junhyung";
  if (sender !== "junhyung") {
    return NextResponse.json(
      { ok: false, error: "invalid_sender" },
      { status: 400 },
    );
  }

  const raw = typeof body.content === "string" ? body.content.trim() : "";
  if (!raw) {
    return NextResponse.json(
      { ok: false, error: "empty_content" },
      { status: 400 },
    );
  }

  const content = raw.slice(0, MAX_LEN);
  const plan = planOfficeReply(content);
  const now = new Date();

  const mine: OfficeChatMessage = {
    id: newOfficeId("om"),
    sender: "junhyung",
    role: "user",
    kind: plan.kind === "order" ? "order" : plan.kind === "question" ? "question" : "talk",
    content,
    createdAt: now.toISOString(),
    ...(plan.badge === "지시 접수" ? { badge: "지시 접수" as const } : {}),
    ...(plan.to ? { to: plan.to } : {}),
  };

  const replies: OfficeChatMessage[] = plan.replies.map((r, i) => ({
    id: newOfficeId("om"),
    sender: r.sender,
    role: "assistant",
    kind: plan.kind === "order" ? "report" : "report",
    content: r.content,
    createdAt: new Date(now.getTime() + 400 + i * 500).toISOString(),
    ...(plan.badge ? { badge: plan.badge } : {}),
    ...(plan.to ? { to: plan.to } : {}),
  }));

  const order: OfficeOrder | null =
    plan.kind === "order" && plan.to
      ? {
          id: newOfficeId("oo"),
          text: content,
          to: plan.to,
          status: "open",
          createdAt: now.toISOString(),
          messageId: mine.id,
        }
      : null;

  try {
    const updated = await mutateOfficeChat((state) => {
      const messages = [...state.messages, mine, ...replies];
      const orders = order ? [...state.orders, order] : state.orders;
      return {
        state: { ...state, messages, orders },
        result: { messages, orders },
        checkId: mine.id,
      };
    });

    return NextResponse.json(
      {
        ok: true,
        intent: plan.intent,
        message: mine,
        replies,
        messages: updated.messages.slice(-KEEP),
        orders: pick(updated.orders),
        openOrders: updated.orders.filter((o) => o.status === "open").length,
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    /* 저장소가 잠시 안 될 때도 화면이 멈추지 않게 — 보낸 말과 답은 응답으로 돌려준다. */
    const state = await readOfficeChat();
    return NextResponse.json(
      {
        ok: true,
        persisted: false,
        intent: plan.intent,
        message: mine,
        replies,
        messages: [...state.messages, mine, ...replies].slice(-KEEP),
        orders: pick(order ? [...state.orders, order] : state.orders),
        openOrders: state.orders.filter((o) => o.status === "open").length,
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  }
}
