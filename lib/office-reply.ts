/**
 * 업무실 셔니·플타 답장 — 서버에서만 쓴다.
 *
 * 규칙
 *  - 광고·고객·일정·콘텐츠를 물으면 `lib/data.ts` 의 실측 값으로 바로 요약해 답한다.
 *  - "플타에게 ~ 시켜줘" 같은 업무 지시는 `[지시 접수]` 배지와 함께 업무 대기에 쌓는다.
 *  - 가벼운 인사·잡담은 짧고 밝게 받는다.
 *  - LLM 을 부르지 않는다(키·비용·지연 없이 규칙으로 답한다).
 */

import {
  assistants,
  boardAlerts,
  contents,
  kpis,
  leads,
  mediaCards,
  officeStatus,
  reservations,
  todayAgenda,
} from "@/lib/data";

export type OfficeIntent =
  | "ads"
  | "customers"
  | "schedule"
  | "content"
  | "status"
  | "order"
  | "greeting"
  | "thanks"
  | "unknown";

export type OfficeReplyPlan = {
  intent: OfficeIntent;
  kind: "talk" | "question" | "order";
  badge?: "지시 접수" | "질문 답변" | "보고";
  to?: "shiny" | "flta";
  replies: { sender: "shiny" | "flta"; content: string }[];
};

const ORDER_VERB =
  /(시켜|시켜줘|시켜 줘|해줘|해 줘|해라|처리해|정리해|확인해|점검해|만들어|올려|보내|잡아|준비해|체크해|돌려|넘겨|부탁해|챙겨|알아봐)/;
const QUESTION_HINT =
  /(\?|어때|얼마|몇|언제|뭐야|뭐지|무슨|있어|있나|되나|돼|인가|알려줘|보여줘|현황|상태)/;

const ADS_WORDS =
  /(광고|잔액|비즈머니|메타|네이버|검색광고|검색 광고|gfa|지에프에이|토스|소진|예산|입찰|키워드|cpl|노출|집행)/i;
const CUSTOMER_WORDS =
  /(고객|리드|방문|상담|예약|시트|재터치|db|디비|문의|계약|미업데이트)/i;
const SCHEDULE_WORDS =
  /(일정|스케줄|캘린더|오늘|내일|모레|주말|몇\s*시|시간\s*돼|약속)/;
const CONTENT_WORDS =
  /(콘텐츠|발행|쇼츠|릴스|카드뉴스|블로그|영상|업로드|틱톡|인스타)/;
const STATUS_WORDS = /(뭐\s*하고|뭐해|상태|진행|작업\s*중|에너지)/;

function money(value: string): string {
  return `${value}원`;
}

function adsAnswer(): string {
  const naver = mediaCards.find((m) => m.id === "naver");
  const meta = mediaCards.find((m) => m.id === "meta");
  const gfa = mediaCards.find((m) => m.id === "gfa");
  const toss = mediaCards.find((m) => m.id === "toss");
  const spend = kpis.find((k) => k.id === "spend");
  return [
    `광고는 ${officeStatus.asOfShort} 점검 값이에요.`,
    `· 검색 ${money(naver?.balance ?? "0")} · 오늘 ${naver?.spend ?? ""}`,
    `· 메타 ${money(meta?.balance ?? "0")} · 오늘 ${meta?.spend ?? ""} (${meta?.badge ?? ""})`,
    `· GFA ${money(gfa?.balance ?? "0")} ${gfa?.badge ?? ""} · 토스 ${money(toss?.balance ?? "0")} · ${toss?.badge ?? ""}`,
    `오늘 총 소진 ${money(spend?.value ?? "0")}, 리드 ${kpis[0]?.value ?? "0"}건이에요.`,
  ].join("\n");
}

function customersAnswer(): string {
  const visits = reservations
    .map((r) => `${r.date}(${r.day}) ${r.time} ${r.name}`)
    .join(" · ");
  return [
    `주말 방문은 ${reservations.length}건 확정이에요 — ${visits}.`,
    `${leads.length}명이 아직 업데이트 전이라 재터치 순서를 잡아뒀어요.`,
    `자세한 건 현황판의 '관리 필요 리드'에서 바로 보실 수 있어요.`,
  ].join("\n");
}

function scheduleAnswer(): string {
  const lines = todayAgenda.map((a) => `· ${a.time} ${a.title} — ${a.note}`);
  return [`오늘(11/28 토) 일정이에요.`, ...lines].join("\n");
}

function contentAnswer(): string {
  const lines = contents.map(
    (c) => `· ${c.time} ${c.kind} — ${c.project} (${c.channel})`,
  );
  return [`오늘 ${contents.length}건 발행했어요.`, ...lines].join("\n");
}

function statusAnswer(): string {
  const shiny = assistants.shiny;
  const flta = assistants.flta;
  return [
    `셔니는 ${shiny.task} 중이고(${shiny.progress}%), 플타는 ${flta.task} 상태예요.`,
    boardAlerts
      .map((a) => `· ${a.label} — ${a.detail}`)
      .join("\n"),
  ].join("\n");
}

function greetingAnswer(): string {
  return "네 대표님! 오피스에서 바로 도와드릴게요 😊 광고·고객·일정·콘텐츠 중 궁금한 걸 물어보시거나, 시킬 일을 말씀해 주세요.";
}

function thanksAnswer(): string {
  return "언제든 말씀하세요! 다음 확인 때 바로 챙겨둘게요.";
}

function orderAnswer(
  text: string,
  to: "shiny" | "flta",
): { sender: "shiny" | "flta"; content: string }[] {
  const who = to === "flta" ? "플타" : "셔니";
  const short = text.replace(/\s+/g, " ").trim();
  const main = {
    sender: (to === "flta" ? "flta" : "shiny") as "shiny" | "flta",
    content: `[지시 접수] ${who}가 받았어요. "${short}" — 다음 확인 때 바로 처리하고 결과 남길게요.`,
  };
  if (to === "flta") {
    return [
      main,
      {
        sender: "shiny",
        content: "지시 대기 목록에도 올려뒀어요. 처리되면 지휘실 타임라인에 같이 남길게요.",
      },
    ];
  }
  return [main];
}

/** 문장 하나를 분류해 답장 계획을 만든다. */
export function planOfficeReply(raw: string): OfficeReplyPlan {
  const text = raw.replace(/\s+/g, " ").trim();

  if (!text) {
    return { intent: "unknown", kind: "talk", replies: [] };
  }

  const mentionsFlta = /플타|flta/i.test(text);
  const mentionsShiny = /셔니|shiny/i.test(text);
  const saysOrder = ORDER_VERB.test(text);
  const explicitTarget = /(플타|셔니)(에게|한테|님께|로|한테는)/.test(text);
  const isQuestion = QUESTION_HINT.test(text);
  const hasDataWord =
    ADS_WORDS.test(text) ||
    CUSTOMER_WORDS.test(text) ||
    SCHEDULE_WORDS.test(text) ||
    CONTENT_WORDS.test(text) ||
    STATUS_WORDS.test(text);

  if (/^(안녕|하이|ㅎㅇ|반가|좋은\s*아침|수고|굿모닝|헬로)/.test(text)) {
    return {
      intent: "greeting",
      kind: "talk",
      replies: [{ sender: "shiny", content: greetingAnswer() }],
    };
  }
  if (/(고마워|고맙|감사|땡큐|수고했)/.test(text)) {
    return {
      intent: "thanks",
      kind: "talk",
      replies: [{ sender: "shiny", content: thanksAnswer() }],
    };
  }

  /* 지시 — 비서를 콕 집었거나, 시키는 말투면서 물어보는 말은 아닐 때 */
  if (explicitTarget && saysOrder) {
    const to = mentionsFlta ? "flta" : "shiny";
    return {
      intent: "order",
      kind: "order",
      badge: "지시 접수",
      to,
      replies: orderAnswer(text, to),
    };
  }
  if (saysOrder && !hasDataWord && !isQuestion) {
    const to = mentionsFlta ? "flta" : "shiny";
    return {
      intent: "order",
      kind: "order",
      badge: "지시 접수",
      to,
      replies: orderAnswer(text, to),
    };
  }

  if (ADS_WORDS.test(text)) {
    return {
      intent: "ads",
      kind: "question",
      badge: "질문 답변",
      replies: [{ sender: "shiny", content: adsAnswer() }],
    };
  }
  if (CUSTOMER_WORDS.test(text)) {
    return {
      intent: "customers",
      kind: "question",
      badge: "질문 답변",
      replies: [{ sender: "shiny", content: customersAnswer() }],
    };
  }
  if (CONTENT_WORDS.test(text)) {
    return {
      intent: "content",
      kind: "question",
      badge: "질문 답변",
      replies: [{ sender: "shiny", content: contentAnswer() }],
    };
  }
  if (SCHEDULE_WORDS.test(text)) {
    return {
      intent: "schedule",
      kind: "question",
      badge: "질문 답변",
      replies: [{ sender: "shiny", content: scheduleAnswer() }],
    };
  }
  if (STATUS_WORDS.test(text)) {
    return {
      intent: "status",
      kind: "question",
      badge: "질문 답변",
      replies: [{ sender: "shiny", content: statusAnswer() }],
    };
  }

  if (saysOrder) {
    const to = mentionsFlta ? "flta" : "shiny";
    return {
      intent: "order",
      kind: "order",
      badge: "지시 접수",
      to,
      replies: orderAnswer(text, to),
    };
  }

  return {
    intent: "unknown",
    kind: "talk",
    replies: [
      {
        sender: "shiny",
        content:
          "말씀 들었어요! 광고·고객·일정·콘텐츠는 바로 요약해 드릴 수 있고, 시킬 일은 '플타에게 ~ 시켜줘'처럼 남겨주시면 업무 대기에 쌓아둘게요.",
      },
    ],
  };
}
