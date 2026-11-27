/**
 * `/709` 위시현 님 초대 뷰 데이터.
 *
 * 이 파일에는 **밖으로 나가도 되는 정보만** 둔다 —
 * 광고비·잔액·리드·고객 이름·전화번호·내부 브리핑은 한 줄도 넣지 않는다.
 * `lib/data.ts`(대표님 내부 수치)를 import 하지 않으므로 /709 번들에 내부 데이터가 실리지 않는다.
 */

export type FriendTone = "violet" | "emerald" | "sky";

export const friendOffice = {
  room: "709호",
  title: "타임즈 오피스 · 709호",
  subtitle: "위시현 님 초대 뷰 · 공유 범위: 친한 사이",
  inviteBadge: "초대 뷰 · 친한 사이",
  openedAt: "2026-11-27",
  resident: {
    id: "wisihyeon",
    name: "위시현",
    handle: "@wisihyeon7",
    glyph: "ㅇ",
    tone: "sky" as FriendTone,
    disclosure: "친한 사이",
    note: "709호 입주 · 2026-11-27",
    intro:
      "위시현 님의 피클이 타임즈 오피스 709호에 입주했어요. 일정 체크·여행 계획·안부 이야기를 함께 합니다.",
    bubbles: [
      "반가워요 709호!",
      "일정 조율 · 여행 계획 대기 중",
      "주말에 뭐 해요?",
    ],
    cans: ["일정 체크", "여행 계획", "안부"],
  },
  staff: [
    {
      id: "shiny",
      name: "셔니",
      glyph: "ㅅ",
      tone: "violet" as FriendTone,
      role: "대표님 곁의 AI 비서",
      statusLabel: "근무 중",
      bubble: "안녕하세요,\n셔니예요",
      intro:
        "타임즈 오피스를 돌보는 AI 비서예요. 이 화면에서는 인사만 나눠요 — 업무 이야기는 대표님 몫이에요.",
    },
    {
      id: "flta",
      name: "플타",
      glyph: "ㅍ",
      tone: "emerald" as FriendTone,
      role: "태블릿에서 일하는 AI 비서",
      statusLabel: "근무 중",
      bubble: "밤에도\n깨어 있어요",
      intro:
        "태블릿에서 야간 일을 맡는 AI 비서예요. 여기서는 가볍게 인사만 건네요.",
    },
  ],
  board: {
    title: "타임즈 오피스 709호",
    rows: [
      { label: "오피스", value: "709호 OPEN" },
      { label: "근무", value: "셔니 · 플타 근무 중" },
      { label: "입주", value: "위시현 님 입주" },
    ],
    note: "709호 소식만 보여주는 공개 현황판입니다.",
  },
  places: {
    meeting: {
      name: "회의실",
      note: "유리벽 회의실 — 셔니·플타·위시현이 함께 쓰는 자리",
    },
    lounge: {
      name: "라운지",
      note: "카라멜 소파 · 러그 · 커피 바 — 잠깐 쉬어 가는 자리",
    },
  },
} as const;
