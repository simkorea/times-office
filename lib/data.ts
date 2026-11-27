export type TabId = "dashboard" | "command" | "office";
export type AssistantId = "shiny" | "flta";

/* ── 동기화 기준 (v0.5) ─────────────────────────────────
 * 광고 수치: scheduled-actions/📊-광고-효율-및-이상-징후-점검/notes.md 「2026-11-27 16:30 KST (11차 점검)」
 * 고객·방문: work/night-sales/2026-11-27/teamssa_1730.xlsx (17:30 내보내기)
 * 콘텐츠: 11/27 실제 발행분(4대 채널 링크 확인)
 * ──────────────────────────────────────────────────── */

export const officeStatus = {
  asOf: "2026-11-27T17:30:00+09:00",
  asOfLabel: "2026.11.27 17:30",
  asOfShort: "11/27 17:30",
  adCheckedAt: "2026-11-27T16:00:00+09:00",
  adCheckedShort: "11/27 16:00 점검",
  sources: [
    "광고 점검 11차 (16:30 · 네이버 검색/GFA · 메타 · 토스애즈)",
    "고객관리 시트 내보내기 (17:30 · 신갈 팀싸)",
    "콘텐츠 발행 링크 (유튜브·인스타·틱톡·X 실제 URL)",
  ],
};

export type QueueItem = {
  label: string;
  state: "done" | "now" | "wait";
};

export type AssistantInfo = {
  id: AssistantId;
  name: string;
  glyph: string;
  role: string;
  device: string;
  model: string;
  status: "working" | "idle";
  statusLabel: string;
  task: string;
  progress: number;
  bubble: string;
  energy: number;
  lastActive: string;
  queue: QueueItem[];
  lastReport: string;
};

export const assistants: Record<AssistantId, AssistantInfo> = {
  shiny: {
    id: "shiny",
    name: "셔니",
    glyph: "ㅅ",
    role: "본폰 · 총괄 지휘",
    device: "본폰 · 상시 대기",
    model: "6시간 하트비트",
    status: "working",
    statusLabel: "작업 중",
    task: "주말 방문 2건 최종 확인 콜 정리",
    progress: 72,
    bubble: "주말 방문 2건\n확인 콜 정리 중",
    energy: 61,
    lastActive: "17:30",
    queue: [
      { label: "16:30 광고 11차 정기 점검 보고", state: "done" },
      { label: "향남역 그로브 스위첸 카드뉴스·블로그", state: "done" },
      { label: "미업데이트 고객 5명 재터치 문구", state: "now" },
      { label: "709호 위시현 입주 · 친구 초대 뷰(/709) 배포", state: "done" },
    ],
    lastReport: "17:30 · 고객관리 점검(20차) 마침 — 5명 재터치 문구 작성 착수",
  },
  flta: {
    id: "flta",
    name: "플타",
    glyph: "ㅍ",
    role: "태블릿 · 청약/야간",
    device: "태블릿 · 야간",
    model: "01:00 예약 대기",
    status: "idle",
    statusLabel: "예약 대기",
    task: "01:00 야간 콘텐츠 검수 예약",
    progress: 0,
    bubble: "01시 청약 공고\n확인 예정",
    energy: 88,
    lastActive: "14:36",
    queue: [
      { label: "향남역 그로브 스위첸 카드뉴스 7장 제작", state: "done" },
      { label: "01:00 청약 공고 신규 접수 확인", state: "now" },
      { label: "야간 카드뉴스 1차 검수", state: "wait" },
    ],
    lastReport: "14:36 · 향남역 카드뉴스·블로그 전달 완료, 01:00 시작 예약",
  },
};

export const kpis = [
  {
    id: "leads",
    label: "오늘 신규 리드",
    value: "1",
    unit: "건",
    hint: "덕소 010-****-0492 · 14:13 접수",
    trend: "+1",
    tone: "purple" as const,
  },
  {
    id: "reservations",
    label: "주말 방문예약",
    value: "2",
    unit: "건",
    hint: "11/28 12:00 목동 · 11/29 11:00 덕소",
    trend: "확정",
    tone: "emerald" as const,
  },
  {
    id: "spend",
    label: "오늘 광고 소진",
    value: "23,361",
    unit: "원",
    hint: "검색 11,135 + 메타 12,226 · 16:00 점검",
    trend: "정상",
    tone: "amber" as const,
  },
  {
    id: "contents",
    label: "오늘 발행 콘텐츠",
    value: "4",
    unit: "건",
    hint: "쇼츠 2 · 카드뉴스 1 · 블로그 1",
    trend: "완료",
    tone: "sky" as const,
  },
];

export type MediaCard = {
  id: string;
  name: string;
  mark: string;
  sub: string;
  balance: string;
  balanceTone: "default" | "warn" | "danger";
  spend: string;
  badge: string;
  badgeTone: "emerald" | "amber" | "rose";
  note: string;
  meter: number;
  meterTone: "emerald" | "amber" | "rose";
  cpl?: string;
};

export const mediaCards: MediaCard[] = [
  {
    id: "naver",
    name: "네이버 검색광고",
    mark: "N",
    sub: "파워링크 · 덕소/목동/gd",
    balance: "98,324",
    balanceTone: "default",
    spend: "오늘 11,135원",
    badge: "정상",
    badgeTone: "emerald",
    note: "12:36 10만원 충전 · 약 9일분",
    meter: 62,
    meterTone: "emerald",
    cpl: "11,135",
  },
  {
    id: "meta",
    name: "메타",
    mark: "∞",
    sub: "덕소 2차 · 리드폼",
    balance: "39,387",
    balanceTone: "default",
    spend: "오늘 12,226원 · 클릭 4",
    badge: "인증 경고",
    badgeTone: "amber",
    note: "결제수단 없음 · 11/30 전후 소진",
    meter: 28,
    meterTone: "amber",
  },
  {
    id: "gfa",
    name: "네이버 GFA",
    mark: "G",
    sub: "브랜드 배너",
    balance: "-204",
    balanceTone: "danger",
    spend: "집행 정지",
    badge: "정지",
    badgeTone: "rose",
    note: "436441 덕소 승인 · 충전 시 집행",
    meter: 3,
    meterTone: "rose",
  },
  {
    id: "toss",
    name: "토스애즈",
    mark: "T",
    sub: "분양 광고",
    balance: "126,749",
    balanceTone: "default",
    spend: "소진 0원",
    badge: "반려 4",
    badgeTone: "amber",
    note: "심사중 0 / 반려 4 · ON인데 게재 0",
    meter: 100,
    meterTone: "amber",
  },
];

/* 고객 개인정보는 화면 표시용으로 가운데 자리를 가려 둔다(공개 URL 배포 대비). */
export const reservations = [
  {
    date: "11/28",
    day: "토",
    time: "12:00",
    name: "박재현",
    project: "브라운스톤 목동 38㎡",
    phone: "010-****-3292",
    tag: "확정",
  },
  {
    date: "11/29",
    day: "일",
    time: "11:00",
    name: "추교승",
    project: "덕소역 더블뷰 한강 59A",
    phone: "010-****-5113",
    tag: "확정",
  },
];

export const leads = [
  {
    name: "이연자",
    project: "브라운스톤 목동 · 84B",
    note: "11/23 남편 동반 방문 · 가격·할인 답변 대기",
    day: "D+4",
    tone: "rose" as const,
  },
  {
    name: "010-****-8441",
    project: "브라운스톤 목동 · 25평 문의",
    note: "11/24 접수 · 방문 일정 미정",
    day: "D+3",
    tone: "amber" as const,
  },
  {
    name: "010-****-7459",
    project: "덕소역 더블뷰 한강 · 74타입",
    note: "11/23 접수 · 2차 계약서 오픈 대기",
    day: "D+4",
    tone: "rose" as const,
  },
  {
    name: "정진호",
    project: "GD 고객관리 · 인스타 유입",
    note: "11/23 접수 · 부재 1회",
    day: "D+4",
    tone: "amber" as const,
  },
  {
    name: "김민서",
    project: "GD 고객관리 · 인스타 유입",
    note: "11/23 접수 · 문자 선안내 요청",
    day: "D+4",
    tone: "amber" as const,
  },
];

/* 11/27 실제 발행분 (4대 채널 링크 확인 완료) */
export const contents = [
  {
    id: "c1",
    kind: "쇼츠",
    project: "덕소역 더블뷰 한강",
    title: "수정본(4번 컷 투시도 교체) · 4대 채널 공개",
    channel: "YouTube · Instagram · TikTok · X",
    time: "08:10",
    tone: "purple" as const,
  },
  {
    id: "c2",
    kind: "쇼츠",
    project: "더샵 분당하이스트 2차",
    title: "정자동 무순위 · 4대 채널 공개",
    channel: "YouTube · Instagram · TikTok · X",
    time: "10:20",
    tone: "purple" as const,
  },
  {
    id: "c3",
    kind: "카드뉴스",
    project: "향남역 그로브 스위첸",
    title: "7장 세트 · 대시보드 적재 후 발행",
    channel: "Instagram · Threads",
    time: "14:27",
    tone: "emerald" as const,
  },
  {
    id: "c4",
    kind: "블로그",
    project: "향남역 그로브 스위첸",
    title: "카드뉴스 → 블로그 전환 저장",
    channel: "네이버 블로그",
    time: "14:36",
    tone: "amber" as const,
  },
];

export type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  assistant?: AssistantId;
  time: string;
  tag?: "지시" | "보고" | "협업" | "알림" | "안내" | "메모";
  text: string;
};

export const initialMessages: ChatMessage[] = [
  {
    id: "m1",
    role: "assistant",
    assistant: "shiny",
    time: "08:10",
    tag: "보고",
    text: "덕소역 더블뷰 한강 수정본 쇼츠, 4대 채널 공개 발행 마쳤습니다.\n· 유튜브 쇼츠 · 인스타 릴스 · 틱톡 · X\n· 4번 컷 단지배치도 → 공식 1차 투시도로 교체한 버전입니다.",
  },
  {
    id: "m2",
    role: "assistant",
    assistant: "shiny",
    time: "10:20",
    tag: "보고",
    text: "더샵 분당하이스트 2차 쇼츠도 4대 채널 발행 완료했습니다.\n정자동 무순위 · 접수 11/30(월) 하루입니다.",
  },
  {
    id: "m3",
    role: "assistant",
    assistant: "shiny",
    time: "12:36",
    tag: "알림",
    text: "네이버 검색광고 비즈머니 10만원 충전 확인했습니다.\n어제 마감 9,459원 → 현재 98,324원, 3개 캠페인 정상 가동 중입니다.",
  },
  {
    id: "m4",
    role: "assistant",
    assistant: "shiny",
    time: "14:13",
    tag: "알림",
    text: "광고 기인 신규 리드 1건 들어왔습니다 — 덕소 010-****-0492 (74타입).\n시트에는 상담내용 칸에 원문만 들어와 있어서 이름·연락처 칸은 비어 있습니다.",
  },
  {
    id: "m5",
    role: "user",
    time: "14:21",
    tag: "지시",
    text: "@셔니 플타가 만든 향남역 카드뉴스 대시보드로 발행하고 블로그까지 저장해줘",
  },
  {
    id: "m6",
    role: "assistant",
    assistant: "flta",
    time: "14:27",
    tag: "협업",
    text: "향남역 그로브 스위첸 카드뉴스 7장 넘겼습니다. 인스타·스레드 발행, 블로그 전환 저장까지 14:36에 끝났어요.",
  },
  {
    id: "m7",
    role: "assistant",
    assistant: "shiny",
    time: "16:30",
    tag: "보고",
    text: "16시 광고 정기 점검(11차) 마쳤습니다.\n· 네이버 검색 98,324원 · 오늘 11,135원\n· 메타 39,387원 · 오늘 12,226원 · 광고주 인증 경고\n· GFA -204원 정지 (436441 덕소 채널은 승인)\n· 토스 126,749원 · 반려 4\n오늘 총 소진 23,361원에 리드 1건, CPL 23,361원입니다.",
  },
  {
    id: "m8",
    role: "assistant",
    assistant: "shiny",
    time: "17:30",
    tag: "알림",
    text: "고객관리 점검(20차)했습니다. 미업데이트 5명 남았고, 주말 방문은 11/28 12:00 박재현 · 11/29 11:00 추교승 2건 확정입니다.\n박재현님은 D-1이라 오늘 확인 콜이 필요합니다.",
  },
];

/* ── 2차 업그레이드: Needs You · 오피스 맵 상세 ─────── */

export type NeedYouItem = {
  id: string;
  title: string;
  amount?: string;
  meta: string;
  detail: string;
  severity: "blocker" | "warning";
  cta: string;
  assistant: AssistantId;
  prefill: string;
  sensitive?: boolean;
};

export const needsYou: NeedYouItem[] = [
  {
    id: "gfa",
    title: "GFA -204원 충전",
    amount: "-204",
    meta: "네이버 GFA · 덕소 436441 승인",
    detail:
      "비즈머니가 -204원이라 디스플레이 광고가 멈춰 있습니다. 11/27 13:15 덕소 436441 채널이 승인돼서 충전만 하면 바로 집행할 수 있습니다. 10만원 충전과 브라운스톤 웹사이트전환(하루 4만원) 재개 여부를 함께 정해 주세요.",
    severity: "blocker",
    cta: "셔니에게 충전 지시",
    assistant: "shiny",
    prefill: "GFA 비즈머니 10만원 충전하고, 덕소 436441 승인 반영해서 집행 재개 준비해줘",
  },
  {
    id: "meta",
    title: "메타 광고주 인증",
    amount: "39,387",
    meta: "메타 · 덕소 2차 · 11/30 전후 소진",
    detail:
      "결제수단이 없어 선불 39,387원이 떨어지면 덕소 2차 캠페인이 멈춥니다. 오늘 12,226원을 써서 하루 12,000원 페이스면 11/30 전후 소진입니다. 광고주 인증을 마쳐야 카드 결제로 넘어갑니다.",
    severity: "warning",
    cta: "인증 절차 확인",
    assistant: "shiny",
    prefill: "메타 광고주 인증 절차 확인해서 다음 단계 알려줘",
  },
  {
    id: "leads",
    title: "미업데이트 고객 5명",
    meta: "고객 관리 · 11/23 접수분 4일 경과",
    detail:
      "이연자(브라운스톤 84B) · 010-8441(브라운스톤 25평) · 010-7459(덕소 74타입) · 정진호 · 김민서(GD 인스타 유입) — 최근 순 재터치가 필요합니다. 20차 알림까지 나갔고 회신은 아직 없습니다.",
    severity: "warning",
    cta: "셔니에게 재터치 지시",
    assistant: "shiny",
    prefill: "미업데이트 고객 5명 최근 순으로 재터치 문구 정리해줘",
    sensitive: true,
  },
  {
    id: "toss",
    title: "토스애즈 반려 4건",
    amount: "126,749",
    meta: "토스애즈 · 오늘 소진 0원",
    detail:
      "캠페인 3개가 노출중(ON)인데 소재 반려 4건 때문에 게재가 0입니다. 덕소는 조합원 모집 기준(공정률 60%)에 걸려 구조적으로 불가합니다. 잔액 126,749원을 다른 현장으로 돌릴지 정해 주세요.",
    severity: "warning",
    cta: "잔액 활용 지시",
    assistant: "shiny",
    prefill: "토스애즈 잔액 126,749원 활용안이랑 덕소 캠페인 OFF 여부 정리해줘",
  },
];

export const boardMetrics = [
  { label: "신규 리드", value: "1", unit: "건", note: "14:13 덕소 접수", tone: "purple" as const },
  { label: "주말 방문", value: "2", unit: "건", note: "11/28 · 11/29 확정", tone: "emerald" as const },
  { label: "오늘 소진", value: "23,361", unit: "원", note: "검색 11,135 + 메타 12,226", tone: "amber" as const },
  { label: "발행 콘텐츠", value: "4", unit: "건", note: "쇼츠 2 · 카드 1 · 블로그 1", tone: "sky" as const },
];

export const boardAlerts = [
  {
    id: "gfa",
    label: "GFA 정지",
    detail: "-204원 · 436441 승인, 충전만 남음",
    tone: "rose" as const,
  },
  {
    id: "meta",
    label: "메타 인증 경고",
    detail: "결제수단 없음 · 11/30 전후 소진",
    tone: "amber" as const,
  },
];

export const deskSchedule: {
  when: string;
  title: string;
  who: string;
  note: string;
  phone: string;
  tone: "now" | "next";
}[] = [
  {
    when: "지금",
    title: "외근 중",
    who: "전농동 부근",
    note: "21:19 기준 · 서교동 복귀 이동",
    phone: "",
    tone: "now",
  },
  {
    when: "11/28 토",
    title: "12:00 방문상담",
    who: "박재현",
    note: "브라운스톤 목동 38㎡ · 장소 확인 필요",
    phone: "",
    tone: "next",
  },
  {
    when: "11/29 일",
    title: "11:00 방문상담",
    who: "추교승",
    note: "덕소역 더블뷰 한강 59A",
    phone: "010-****-5113",
    tone: "next",
  },
];

export const deskQueue = [
  "GFA 10만원 충전 결재",
  "메타 광고주 인증 마무리",
  "박재현 D-1 확인 콜 · 방문 장소",
];

/* 오늘(11/28 토) 일정 — 업무실 채팅이 '오늘 일정'을 물을 때 쓰는 요약.
 * 개인 약속은 이름 없이 '개인 일정'으로만 적는다. */
export const todayAgenda = [
  {
    time: "12:00",
    title: "박재현 님 방문상담",
    note: "브라운스톤 목동 38㎡ · 담당 심준형",
    tone: "visit" as const,
  },
  {
    time: "13:30",
    title: "GD 일정",
    note: "정대화 · 대림동",
    tone: "work" as const,
  },
  {
    time: "20:30",
    title: "개인 일정",
    note: "저녁 약속",
    tone: "private" as const,
  },
];

/* ── 4차 업그레이드: 709호(구 옆 사무실) · 라운지 손님 ─── */

export type Disclosure = "everything" | "close" | "acquaintance" | "stranger";

export const disclosureLabel: Record<Disclosure, string> = {
  everything: "모든 것 공유",
  close: "친한 사이",
  acquaintance: "아는 사이",
  stranger: "모르는 사이",
};

export type NeighborResident = {
  name: string;
  handle: string;
  disclosure: Disclosure;
  note: string;
  status: "resident" | "waiting";
};

/** 709호 — 친한 사이로 연결된 피클이 실제로 입주해 있는 방 */
export const neighborOffice = {
  room: "709호",
  title: "709호",
  building: "타임즈 오피스 건물",
  state: "입주 완료",
  purpose:
    "친한 사이로 연결된 피클이 들어와 일정 조율·여행 계획을 함께 하는 방",
  /** 지금 입주해 있는 피클 (공유 범위 close · 2026-11-27) */
  resident: {
    name: "위시현",
    handle: "@wisihyeon7",
    disclosure: "close" as Disclosure,
    note: "공유 범위 ‘친한 사이’ · 2026-11-27 입주",
    glyph: "ㅇ",
    bubbles: [
      "반가워요 709호!",
      "일정 조율 · 여행 계획 대기 중",
      "주말에 뭐 해요?",
    ],
    cans: ["일정 체크", "여행 계획", "안부"],
  },
  residents: [
    {
      name: "위시현",
      handle: "@wisihyeon7",
      disclosure: "close" as Disclosure,
      note: "공유 범위 ‘친한 사이’ · 일정 조율/여행 계획 대기",
      status: "resident" as const,
    },
    {
      name: "강대경",
      handle: "@kangdaegyeong5",
      disclosure: "stranger" as Disclosure,
      note: "연락처에 저장됨 · 공유 범위 미설정",
      status: "waiting" as const,
    },
    {
      name: "김기범(들깨)",
      handle: "@hyundaimotorgroup",
      disclosure: "stranger" as Disclosure,
      note: "연락처에 저장됨 · 공유 범위 미설정",
      status: "waiting" as const,
    },
  ] as NeighborResident[],
  joins: ["일정 조율", "여행 계획", "같이 볼 자료 공유"],
  activation:
    "공유 범위를 '친한 사이'로 올리면 이 방이 열리고, 상대 피클이 일정·여행 이야기를 들고 들어옵니다.",
  where: "피클 앱 > 연락처 > 이름 > 공유 범위",
};

/** 라운지 손님 — 아는 사이 피클이 가끔 놀러와 커피챗 말풍선만 띄우는 자리 */
export const loungeGuest = {
  title: "라운지 손님",
  state: "초대 대기",
  acquaintanceCount: 0,
  purpose: "아는 사이 피클이 소파에 앉아 가벼운 안부·커피챗 말풍선을 띄우는 자리",
  note: "지금은 '아는 사이'로 저장된 피클이 없어 데모 손님으로만 볼 수 있습니다. 손님은 인사·안부만 하고 업무 지시는 받지 않습니다.",
  lines: [
    "잠깐 들렀어요 ☕",
    "커피 한 잔 할래요?",
    "요즘 어떻게 지내요?",
  ],
  sample: { name: "샘플 손님", glyph: "ㅈ" },
};
