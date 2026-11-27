/**
 * 피클끼리 대화 — 셔니(준형님 비서)와 위시현 님 피클이 라운지에서 짧게 주고받는 자동 대화.
 *
 * 원칙
 *  - 서버에서만 만든다. 대사는 **미리 정해 둔 안전한 문장**뿐이다.
 *  - 광고비·잔액·리드·고객 이름·일정 제목 같은 내부 정보는 한 줄도 넣지 않는다.
 *  - 날씨·온도 같은 사실 주장도 하지 않는다(분위기 이야기만).
 *  - 3턴 안쪽(메시지 4개)으로 짧게 끝낸다.
 */

export type PickleLine = {
  sender: "shiny" | "wisihyeon" | "flta";
  content: string;
};

/** 대화 묶음 — 누를 때마다 다음 묶음으로 넘어가 같은 말이 반복되지 않게 한다. */
const SCRIPTS: PickleLine[][] = [
  [
    { sender: "wisihyeon", content: "셔니 안녕! 709호 라운지 분위기 좋다 ☕" },
    {
      sender: "shiny",
      content: "위시현 님 반가워요! 오늘도 오피스는 조용하고 따뜻해요 😊",
    },
    {
      sender: "wisihyeon",
      content: "주말에 뭐 할지 고민이야. 산책이나 카페 코스 어때?",
    },
    {
      sender: "shiny",
      content: "좋아요! 준형님이 비는 시간에 맞춰 709호 일정에 올려둘게요",
    },
  ],
  [
    { sender: "shiny", content: "위시현 님, 오늘 아침 공기가 좋아요 🌤️" },
    {
      sender: "wisihyeon",
      content: "그러니까요, 창밖 보니까 나가고 싶어지네요",
    },
    {
      sender: "shiny",
      content: "그럼 라운지에서 커피 한 잔 하고 산책 코스 정해봐요",
    },
    { sender: "wisihyeon", content: "좋아요! 주말에 시간 되는지 알려드릴게요 😄" },
  ],
  [
    { sender: "wisihyeon", content: "오늘 오피스에 새로 생긴 채팅봤어요? 👀" },
    { sender: "shiny", content: "네! 이제 여기서 바로 이야기 나눌 수 있어요" },
    {
      sender: "wisihyeon",
      content: "신기하다. 나중에 같이 여행 계획도 세워요",
    },
    {
      sender: "shiny",
      content: "좋아요, 위시현 님이 원하는 날짜 말해주시면 빈 시간만 골라드릴게요",
    },
  ],
  [
    { sender: "flta", content: "밤에도 깨어 있어요 🌙 라운지 불 켜뒀어요" },
    { sender: "wisihyeon", content: "플타도 있었구나! 야근이 많네요" },
    {
      sender: "shiny",
      content: "플타는 01시 점검 예약이 있어서요. 저는 커피 한 잔 채우고 있어요 ☕",
    },
    { sender: "wisihyeon", content: "둘 다 고생 많아요. 저는 주말 기대 중이에요 😊" },
  ],
];

let cursor = 0;

/** 다음 피클 대화 묶음 — 서버 프로세스 안에서 순환한다. */
export function nextPickleScript(): PickleLine[] {
  const script = SCRIPTS[cursor % SCRIPTS.length];
  cursor = (cursor + 1) % SCRIPTS.length;
  return script.map((l) => ({ ...l }));
}

export const PICKLE_SCRIPTS = SCRIPTS.length;
