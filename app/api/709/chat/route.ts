import { NextResponse } from "next/server";
import {
  CHAT_PARTICIPANTS,
  SENDER_NAME,
  WELCOME_LINES,
  type Room709ChatMode,
  type Room709Message,
} from "@/lib/room709";
import { buildShinyReply } from "@/lib/room709-reply";
import { nextPickleScript } from "@/lib/pickle-talk";
import { isSender, mutateRoom709, newId, readRoom709 } from "@/lib/room709-store";

export const dynamic = "force-dynamic";

const MAX_LEN = 500;

export async function GET() {
  const state = await readRoom709();
  const messages = state.messages.slice(-120);
  return NextResponse.json(
    {
      ok: true,
      messages,
      // 저장된 메시지가 없을 때 화면이 보여줄 기본 문구
      welcome: messages.length === 0 ? WELCOME_LINES : [],
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}

type Payload = {
  sender?: unknown;
  content?: unknown;
  mode?: unknown;
  action?: unknown;
};

/**
 * 피클끼리 대화 — 셔니와 위시현 님 피클(가끔 플타)이 라운지에서 짧게 주고받는다.
 * 대사는 `lib/pickle-talk.ts` 의 안전한 문장만 쓴다. 내부 업무 정보는 들어가지 않는다.
 */
async function startPickleTalk() {
  const script = nextPickleScript();
  const now = new Date();
  const added: Room709Message[] = script.map((line, i) => ({
    id: newId("m"),
    sender: line.sender,
    role: "assistant",
    mode: "pickle",
    content: line.content,
    createdAt: new Date(now.getTime() + i * 1200).toISOString(),
    auto: true,
  }));

  try {
    const updated = await mutateRoom709((state) => {
      const messages = [...state.messages, ...added];
      return {
        state: { ...state, messages },
        result: messages,
        checkId: added[0]?.id,
      };
    });
    return NextResponse.json(
      {
        ok: true,
        action: "pickle",
        added,
        messages: updated.slice(-120),
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    const state = await readRoom709();
    return NextResponse.json(
      {
        ok: true,
        action: "pickle",
        persisted: false,
        added,
        messages: [...state.messages, ...added].slice(-120),
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  }
}

/**
 * 메시지 저장.
 *  - talk(일상 톡, 기본): 보낸 사람 메시지만 저장하고 **셔니는 답하지 않는다.**
 *  - ask(@셔니 일정/질문): 저장 뒤 셔니가 '준형님이 비는 시간'만 보고 답장을 남긴다.
 * 메시지가 `@셔니` 로 시작하면 모드와 무관하게 ask 로 본다.
 */
export async function POST(request: Request) {
  let body: Payload;
  try {
    body = (await request.json()) as Payload;
  } catch {
    return NextResponse.json({ ok: false, error: "invalid_json" }, { status: 400 });
  }

  /* 피클끼리 대화 — 사람이 쓴 메시지가 아니므로 sender 없이 부른다 */
  if (body.action === "pickle") {
    return startPickleTalk();
  }

  const sender = body.sender;
  const rawContent = typeof body.content === "string" ? body.content.trim() : "";
  if (!isSender(sender) || !CHAT_PARTICIPANTS.includes(sender as never)) {
    return NextResponse.json({ ok: false, error: "invalid_sender" }, { status: 400 });
  }
  if (!rawContent) {
    return NextResponse.json({ ok: false, error: "empty_content" }, { status: 400 });
  }

  const content = rawContent.slice(0, MAX_LEN);
  const askedShiny = /^@셔니/.test(content);
  const mode: Room709ChatMode =
    body.mode === "ask" || askedShiny ? "ask" : "talk";

  const now = new Date();
  const mine: Room709Message = {
    id: newId("m"),
    sender,
    role: "user",
    mode,
    content,
    createdAt: now.toISOString(),
  };

  const reply: Room709Message | null =
    mode === "ask"
      ? {
          id: newId("m"),
          sender: "shiny",
          role: "assistant",
          mode: "ask",
          content: buildShinyReply(content, SENDER_NAME[sender], now),
          createdAt: new Date(now.getTime() + 600).toISOString(),
        }
      : null;

  try {
    const updated = await mutateRoom709((state) => {
      const messages = [...state.messages, mine];
      if (reply) messages.push(reply);
      return {
        state: { ...state, messages },
        result: messages,
        checkId: mine.id,
      };
    });

    const last = updated.slice(-120);
    return NextResponse.json(
      { ok: true, mode, message: mine, reply, messages: last },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    // 저장소(Blob)가 잠시 안 될 때도 화면이 멈추지 않게 — 보낸 말은 응답으로 돌려준다.
    const fallback = reply ? [mine, reply] : [mine];
    return NextResponse.json(
      { ok: true, persisted: false, mode, message: mine, reply, messages: fallback },
      { headers: { "Cache-Control": "no-store" } },
    );
  }
}
