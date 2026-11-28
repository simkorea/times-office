# 시안 메모 — 타임즈 오피스

## v0.7 — 채팅을 맵 바로 아래로 · 업무실 · 피클끼리 대화 (2026-11-28 07:xx)

### 1. 레이아웃 (준형님 요청: "채팅방은 오피스 캐릭터 바로 아래로 옮겨줘 글쓰면서 캐릭터 볼수있게")
- `/`(OfficeMap)·`/709`(FriendOffice) 공통 순서: **맵 → 컨트롤(한 줄) → 채팅 → 구역 탭/상세**.
- 컨트롤을 3개+전체폭 1개 → **4칸 한 줄**(자리로·회의실·라운지·산책)로 줄여 34px 정도만 쓴다.
- 모바일 390×844 실측: 맵 위 120px, 맵 274px, 컨트롤 34px, 채팅 입력창 아래 `656px`(`/`) · `734px`(`/709`) → 한 화면.
- 지도는 비율(`1448/1086`)을 유지한다. 높이를 자르면 `object-cover` 이미지와 % 좌표 캐릭터가 어긋나기 때문.
- 데스크톱은 `lg:grid-cols-[1.55fr_1fr]` — 왼쪽 열이 맵+채팅, 오른쪽 열이 탭+상세(스티키). 상세는 채팅보다 아래.
- 모바일에서는 709호 방 이름표(`709호 · 위시현`)를 숨긴다(`hidden sm:flex`). 30% 높이 방 안에서 말풍선과 겹치던 문제.

### 2. 업무실 채팅 (`/api/office/chat`)
- 저장: Vercel Blob 비공개 `office/state.json` (`lib/office-store.ts`) — 메시지 400 · 업무 대기 80 보관, 읽기 5초 캐시, 쓰기 뒤 id 확인.
- 답장은 `lib/office-reply.ts` 규칙 엔진(LLM 없음). 분류 순서: 인사/감사 → (비서 지정 + 시킴) → 키워드 질문 → 일반 지시 → 안내.
  - `ads` 검색·메타·GFA·토스 잔액/소진 · `customers` 주말 방문 2건 + 미업데이트 5명 · `schedule` 오늘 일정 3건(`todayAgenda`) · `content` 오늘 발행 4건 · `status` 셔니·플타 현재 작업.
- 업무 지시는 `[지시 접수]` 배지 + `OfficeOrder`(open/done)로 쌓이고, 채팅 아래 **업무 대기**와 **지휘실 상단**에 같이 보인다. ✓ 로 완료.
- 말풍선: 대표님은 지도 데스크 위 `DeskBubble`, 셔니·플타는 각자 캐릭터. 새 메시지 id가 생기면 2.4초 반짝임(`animate-bubble-flash`), 6분 지나면 원래 문구로.
- `lib/office-chat.ts`는 타입·22자 요약만 — 내부 수치는 서버 라우트에서만 만든다.

### 3. 피클끼리 대화 (`{ action: "pickle" }`)
- `lib/pickle-talk.ts` 의 4묶음(각 4줄)을 서버가 순환하며 `mode: "pickle"`, `auto: true` 로 저장한다.
  - 셔니 · 위시현 님 피클(가끔 플타)이 라운지 인사·산책/카페·주말 이야기만 나눈다. 광고·고객·일정 제목 없음.
- `lib/use-pickle-talk.ts` 가 2.4초 간격으로 한 줄씩 말풍선에 올리고 `pulse(sender)` 로 반짝인다. 끝나면 원래 말풍선으로.
- 채팅 목록에는 즉시 4줄이 남고, 지금 말하는 줄에 흰 링(`highlightId`)이 생긴다. 말풍선 라벨에 `🤖 피클` 칩.

### 4. 검증
- `npm run build` 통과 · `/709` 6.98 kB(내부 데이터 청크 0건: `98,324`·`박재현`·`23,361`·`126,749`)
- `python3 scripts/capture-v7.py` **39/39 PASS** — 모바일 390·데스크톱 1280, 가로 오버플로 0, 콘솔 에러 0
  - 맵+채팅 간격 52px(`/`)·77px(`/709`), 입력창 한 화면, 광고 질문 답변, `[지시 접수]`, 업무 대기, 새로고침 유지, 피클 대화 4건 + 두 말풍선 순차 변경, 지휘실 업무 대기.
- 산출물: `v7-mobile-office-question.png` · `v7-mobile-office-order.png` · `v7-mobile-office-709-pickle.png` · `v7-mobile-709-pickle.png` · `v7-desktop-office.png` · `v7-desktop-command.png` · `v7-desktop-709.png`

### 5. 읽기 횟수
- 맵 아래 채팅이 늘 떠 있어 두 방을 상시 구독한다 → 폴링을 **30초**(탭이 보일 때만)로 올렸고, 보낸 직후에는 응답으로 바로 반영한다. 서버 읽기는 5초 캐시.
- Blob 무료 한도(Simple 10k/월)를 넘기면 Supabase로 옮기는 편이 낫다(NOTES 하단 SQL 참고).


## v0.6 — 709호 채팅 · 말풍선 연동 · 둘만의 일정 (2026-11-28 00:xx)

### 1. 채팅 두 모드 (준형님 요청)
- **일상 톡 (기본)** — 보낸 사람 메시지만 저장. 셔니는 답하지 않고 말풍선도 안 바뀐다.
- **@셔니 일정/질문** — 칩을 켜거나 `@셔니`로 시작하면 셔니가 **빈 시간만** 답한다.
  - 답장은 `lib/room709-reply.ts`의 규칙 함수(LLM 미사용). 날짜·요일·주말·다음주 표현을 알아본다.
  - 일정 제목·장소·고객 이름은 절대 응답에 넣지 않는다. `FREE_SLOTS`만 참조한다.
- 서버는 `mode`를 무시하지 않고 검증해, `talk`에는 assistant 메시지를 만들지 않는다.

### 2. 말풍선 연동
- `recentBubble()` — 6분 안에 온 마지막 메시지를 22자로 줄여 말풍선에 올린다.
- 새 메시지 id가 생기면 그 사람(준형·셔니 → 셔니 / 위시현 → 위시현) 말풍선에 `animate-bubble-flash`(1.5초 × 2회).
- 6분이 지나면 기존 인사말 회전으로 돌아간다.
- 준형님은 맵에 캐릭터가 없어 셔니 말풍선으로 나온다.

### 3. 저장소
- `lib/room709-store.ts` — Vercel Blob(비공개) `709/state.json`, 없으면 `.data/room709.json`.
- 한 파일에 메시지(최근 300)·약속(최근 80)을 같이 둔다. 읽기는 5초 메모리 캐시.
- 쓰기는 읽고-고치고-쓰기 + 쓰기 뒤 id 확인, 경합이면 4회까지 합쳐 다시 쓴다.
- Blob 무료 한도(Simple 10k·Advanced 2k/월)를 생각해 폴링은 **15초 + 탭이 보일 때만**.

### 4. 검증
- `npm run build` 통과 · `python3 scripts/capture-v6.py` **26/26 PASS**
- 모바일 390 / 데스크톱 1280 가로 오버플로 0, 콘솔 에러 0
- 산출물: `v6-mobile-chat-empty.png` · `v6-mobile-talk.png` · `v6-mobile-ask.png` · `v6-mobile-planner.png` · `v6-desktop-709-chat.png` · `v6-mobile-talk-final.png`

시안 v0.1 (2026-11-27). 심준형 대표 선택: **4안 하이브리드 · 다크 톤 · 별도 비서실 전용 웹앱**(19:19 확정).
**v0.2 (2차 업그레이드)**: 같은 날 20:15 완료. Needs You·프라이버시 모드·글래스/JetBrains Mono·오피스 맵 인터랙션·⌘K 팔레트 추가.
**v0.3 (3차 업그레이드)**: 같은 날 21:20 완료. 오피스 맵을 **게임형 탑다운 무대**로 교체(생성 배경 + 걷는 클레이 캐릭터 + 1클릭 모션). 현황판·지휘실·Needs You·프라이버시·⌘K는 그대로.
**v0.4 (4차 · 실전 버전)**: 같은 날 21:4x 완료. **옆 사무실(건물 입주사) + 라운지 손님** 추가, 정적 데모 배지를 **실시간 동기화(기준 시각)** 로 교체, 광고·고객·콘텐츠를 **실측 값**으로 갱신, `/api/office-status` 신설, 지휘실 데모 응답 제거 → **로컬 메모 + '피클 앱에서 보내세요' 안내**, GitHub(`simkorea/times-office`) 푸시 + Vercel 배포.
**v0.5 (5차 · 709호 입주 + 친구 초대 뷰)**: 2026-11-27 23:xx. 옆 사무실 `402호` → **`709호`**, 위시현 님(`@wisihyeon7`, 공유 범위 친한 사이) **정식 입주**(방 안을 아장아장 걷고 말풍선), 친구 전용 **`/709`** 초대 뷰 신설(내부 메뉴·수치 없이 게임형 맵만·공개 현황판). 레포 **Private** 전환.

## v0.5 상세 — 709호 · /709

### 1. 709호 (구 옆 사무실)
- `lib/data.ts` `neighborOffice`: `room: "709호"`, `state: "입주 완료"`, `resident: { 위시현 · @wisihyeon7 · close }` + `residents`에 `status: resident|waiting`.
- 입주자 위시현 님 피클: 하늘색(`#0EA5E9`) 클레이 캐릭터·자음 배지 `ㅇ`, 방 안 3자리를 4.6초 간격으로 옮겨 다니며 말풍선 `반가워요 709호!` / `일정 조율 · 여행 계획 대기 중` / `주말에 뭐 해요?` 를 번갈아 띄운다.
- 클릭 → 709호 상세: **입주자 위시현(@wisihyeon7) · 친한 사이 · 가능 협업(일정 체크/여행 계획/안부)** + 입주 대기 2명(강대경·김기범, stranger) + `/709` 열기 링크.
- 데모 입주사 토글·샘플 입주사 캐릭터는 제거(실제 입주자가 활성). 라운지 손님 데모는 유지.

### 2. `/709` 친구 초대 뷰 (정보 분리)
- `lib/friend-data.ts` — 공개 정보만. `lib/data.ts`를 import하지 않아 **/709 번들에 광고비·잔액·고객·리드가 실리지 않는다**(빌드 청크 grep으로 확인: `98,324`·`23,361`·`박재현` 0건, `/` 청크에는 존재).
- `components/office-scene.tsx` — 캐릭터 SVG·말풍선·존·걷기 엔진을 데이터 없는 공용 부품으로 분리. 대표님 맵과 친구 뷰가 같은 무대를 쓴다.
- `/709` 구성: 헤더 `TIMES OFFICE · 709` + `타임즈 오피스 · 709호` / 부제 `위시현 님 초대 뷰 · 공유 범위: 친한 사이`, 게임형 맵, `모두 자리로 / 회의실 집합 / 라운지 휴식 / 자동 산책`, 캐릭터·구역 상세 카드. 사이드바·현황판·지휘실·Needs You·프라이버시 토글 없음.
- 맵 벽면 현황판은 수치 대신 `타임즈 오피스 709호 OPEN · 셔니·플타 근무 중 · 위시현 님 입주`.
- `metadata.robots` = `noindex, nofollow`.

### 3. API
- `/api/office-status`에 `room709: { room, state, resident, disclosure, waiting[], friendView }` 추가.

### 4. 검증
- `npm run build` 통과 · `/709` 6.26 kB(내부 데이터 번들 없음)
- 실서비스(`times-office.vercel.app`, `/709`) 육안·스크린샷 확인.


## v0.4 상세

### 1. 옆 사무실 (건물 입주사 · 친한 사이)
- 맵 우상단 `402호`에 점선 유리방(29%×27%) — 메인 오피스와 `↔` 연결문. 방 이름표·`입주 대기`/`데모 입주` 배지.
- 상세: 지금 세 분 모두 `stranger`(모르는 사이) → **입주 대기** 안내 + 활성화 조건(`공유 범위 → 친한 사이`) + 설정 위치(`피클 앱 > 연락처 > 이름 > 공유 범위`).
- 입주사 대기 명단 3명: 강대경 `@kangdaegyeong5` · 김기범(들깨) `@hyundaimotorgroup` · 위시현 `@wisihyeon7` — 실제 `social contacts` 조회 결과(모두 `stranger`).
- **데모 입주사 체험** 토글: 샘플 입주사 캐릭터(하늘색 클레이)가 방 안 3개 자리를 4.2초 간격으로 옮겨 다니고 `일정 조율 중 / 주말 어때요?` 말풍선을 띄운다. 끄면 캐릭터·말풍선이 사라진다.

### 2. 라운지 손님 (아는 사이)
- 아는 사이로 저장된 피클이 0명 → **초대 대기** 안내(연락처 4명: stranger 3 · 나 1).
- **데모 손님 초대** 토글: 소파(91.5%, 57.5%)에 앰버 클레이 손님이 앉아 `잠깐 들렀어요 ☕` / `커피 한 잔 할래요?` / `요즘 어떻게 지내요?` 를 5.2초 간격으로 번갈아 띄운다.
- 손님은 인사·안부만 하고 업무 지시는 받지 않는다는 점을 상세에 명시.
- 라운지 상세에서 `아는 사이 손님 0명 · 초대 대기 → 데모 보기` 링크로 이동.

### 3. 구역 8개
- 전환 탭: 셔니 · 플타 · 현황판 · 대표님 · 회의실 · 라운지 · **옆 사무실** · **라운지 손님** (모바일·데스크톱 4×2).
- 기존 2차 기능(걷기 모션·1클릭 모션·자동 산책·Needs You·프라이버시·⌘K·현황판 월·지휘실) 전부 유지.

### 4. 실측 데이터 (기준 2026-11-27 17:30)
- **광고** (11차 점검 16:30): 네이버 검색 잔액 `98,324원`·오늘 `11,135원`(12:36 10만원 충전) / 메타 잔액 `39,387원`·오늘 `12,226원`·링크클릭 4·**인증 경고** / GFA `-204원` 정지·**436441 덕소 채널 승인(11/27 13:15)** / 토스 `126,749원`·반려 4·게재 0. 오늘 총 소진 `23,361원` → 리드 1건 **CPL 23,361원**.
- **고객** (17:30 시트): 주말 방문 `박재현` 11/28 12:00(브라운스톤 목동 38㎡) · `추교승` 11/29 11:00(덕소 59A) / 미업데이트 5명 `이연자`·`010-****-8441`·`010-****-7459`·`정진호`·`김민서`.
- **콘텐츠** (11/27 실제 발행 4건): 덕소 쇼츠 08:10 · 분당 쇼츠 10:20 (각 4대 채널) · 향남역 카드뉴스 14:27(인스타·스레드) · 향남역 블로그 14:36.
  - 작업 지시서에는 '목동'이 들어 있었으나 목동 쇼츠는 **11/26 16:2x 발행분**이라 오늘 목록에서는 뺐다(11/27 실제 발행 링크로 대조).
- **지휘실**: `실제 지시는 피클 앱 채팅에서 @셔니·@플타에게 보내 주세요` 안내 + 입력은 `localStorage(times-office:local-memos)`에만 저장(태그 `메모`). 데모 자동 응답 삭제. 새로고침해도 메모 유지, `메모 비우기`로 삭제.
- **API**: `/api/office-status` — `ok·generatedAt·asOf·asOfLabel·adCheckedAt·sources·counts·ads·alerts`. 화면은 이 응답을 받아 푸터에 `상태 API 확인 HH:MM`을 표시.

### 5. 개인정보
- 고객 전화번호는 데이터에 **가운데 자리 가림**(`010-****-3292`)으로만 저장 — 저장소·번들이 공개돼도 전체 번호가 나가지 않는다. 프라이버시 모드를 켜면 `010-****-●●●●`까지 가린다(마스킹 헬퍼에 이미 가려진 번호 처리 추가).

### 6. 검증 (v0.4)
`npm run build` 통과 → `next start -p 3100` → `python3 scripts/capture-v4.py`: **23/23 PASS**
- 배지·기준 시각·데모 배지 제거·실측 값 반영, 옆 사무실 존/상세/3명 명단, 데모 입주사·손님 캐릭터+말풍선, 프라이버시 이중 마스킹, 지휘실 로컬 메모(localStorage 실값 확인)·전송 안내, 상태 API 호출, 콘솔 에러 0, 모바일(390)·데스크톱(1280) 가로 오버플로 0
- 산출물: `v4-mobile-dashboard.png` · `v4-desktop-dashboard.png` · `v4-mobile-office.png` · `v4-mobile-office-neighbor.png` · `v4-mobile-office-guest.png` · `v4-mobile-command.png` · `v4-desktop-office-neighbor.png` · `v4-desktop-office-guest.png` · `v4-desktop-command.png` · 합본 `v4-preview-grid.png`

## 화면


| 탭 | 구성 | 비고 |
| --- | --- | --- |
| 📊 현황판 (첫 화면) | **Needs You 스트립** + 인사 + 셔니 1분 브리핑, KPI 4종, 4대 매체 광고 카드, 주말 방문예약, 관리 필요 리드, 오늘의 콘텐츠 발행, 셔니 제안 CTA | 모바일 2열 / 데스크톱 4열 · Needs You는 모바일 2×2, 데스크톱 4열 |
| 💬 지휘실 | 셔니·플타 상태 카드(진행률·기기·상태), 단톡방형 타임라인, `@셔니`/`@플타` 선택 입력창 | 전송하면 타임라인에 추가되고 1.4초 뒤 데모 응답 · Needs You/팔레트에서 넘어온 지시는 입력창에 프리필 |
| 🏢 오피스 맵 | **게임형 탑다운 사무실**(생성 배경 이미지) 위를 셔니·플타가 걸어다니고, 구역 클릭 → 상세 패널 + 1클릭 모션 버튼 | 맵 위 6개 대상(셔니/플타/현황판/대표님/회의실/라운지) 클릭 가능 |
| ⌘K 팔레트 | 데스크톱 전용 모달 | `@셔니`/`@플타` 지시(문구 프리필), 탭 이동, 프라이버시 토글 · ↑↓/↵/ESC |

## v0.3 상세 — 게임형 오피스 맵

### 1. 배경 (생성 이미지)
- `images` CLI로 `public/images/office-map-bg.png`(1448×1086, 4:3) 생성. 참고 캡처(스레드 AI 오피스)를 보되 더 따뜻하고 귀여운 톤으로: 유리벽 회의실(좌) · 대표님 데스크(상단 중앙) · 워크스테이션 2개(중앙, 보라/에메랄드 모니터) · 라운지 소파·러그·커피 바(우하단).
- 캐릭터·사람·글자·UI 오버레이 없이 **빈 무대**로 생성 → 웹에서 CSS 오버레이로 캐릭터·라벨·현황판을 얹는다.
- 맵 위 오버레이: 벽면 현황판(창가에 걸린 화면), 따뜻한 조명·비네트, 부유 입자 6개.

### 2. 캐릭터 (SVG 클레이)
- `CritterSvg`: 방사형 그라데이션 몸통(`#8B5CF6`/`#10B981`), 상단 글로스·하단 음영 클립, 흰 테두리 하이라이트, 큰 눈(반사 하이라이트 2개)·볼터치·입. 자음 배지 `ㅅ`/`ㅍ`, 이름표, 상태 점.
- 모션: `animate-idle-bob`(대기) / `animate-walk-bob`(걷기, 몸 기울기+바운스) / 바닥 그림자 `animate-shadow-bob` / 눈 깜빡임.
- GFA·메타 승인 대기 → 셔니 옆에 앰버 `!` 배지(`animate-badge-bob`).

### 3. 이동 엔진
- 위치는 맵 대비 % 좌표. `walkTo()`가 rAF + 2차 베지어(진행 방향 수직으로 살짝 휘는 곡선)로 이동 → 직선으로 가구를 관통하지 않는다.
- 유리벽 회의실은 `routeTo()`가 출입구(31%, 68%)를 경유해 두 구간으로 걷는다.
- 자동 산책: 5초 간격, 캐릭터별 확률 이동. 가까운 통로(WANDER)와 먼 목적지(STROLL: 현황판 앞·대표님 데스크·회의실·라운지)를 섞고, 다른 캐릭터와 15% 이내로 겹치는 목적지는 제외.
- 말풍선은 캐릭터 컨테이너에 붙어 함께 이동. 모드별 문구 교체(회의실 도착 / 커피 충전 …). 도착 시 ☕·💬 이모지가 떠오른다(`animate-cheer`).

### 4. 1클릭 모션
| 버튼 | 동작 |
| --- | --- |
| 모두 자리로 🖥️ | 각자 워크스테이션 의자로 복귀 |
| 회의실 집합 💬 | 출입구를 거쳐 회의실 테이블 양쪽으로 (flta 0.4초 늦게 출발) |
| 라운지 휴식 ☕ | 러그 위·소파 앞으로 |
| 자동 산책 ON/OFF | free 모드 토글 |

### 5. 구역 상세
- 새 상세 패널 2종: **회의실**(안건 3건·참석자·`회의실로 소집하기`), **라운지**(두 비서 에너지 미터·`라운지로 불러서 쉬게 하기`).
- 상세 패널 상단 전환 탭은 4개 → **6개**(모바일 3×2 / 데스크톱 6열).
- 기존 현황판 월·대표님 데스크·셔니·플타 상세는 v0.2 그대로 유지.

### 6. 검증 (v0.3)
`npm run build` 통과 → `next start -p 3100` → `python3 scripts/capture-v3.py`: **20/20 PASS**
- 배경 이미지 로드(1448px), 캐릭터·구역 클릭 대상 8개, 말풍선, 앰버 `!`, 경고 점멸
- 회의실/라운지 클릭 → 상세 전환, 캐릭터 클릭 → 상세 전환, 현황판·데스크 → 상세 전환
- 회의실 집합·라운지 휴식 → 좌표 이동(42% → 14.8%) + 말풍선 교체
- 콘솔 에러 0, 모바일(390)·데스크톱(1280) 가로 오버플로 0
- 산출물: `v3-mobile-office.png`, `v3-desktop-office.png`, `v3-preview-grid.png` (+ `v3-*-meeting/lounge/detail` 과정 컷)

## v0.2 상세

### 1. Needs You (승인 대기) 스트립
- 위치: 현황판 최상단(헤더 바로 아래). 앰버 글래스 카드, 헤더 클릭 = 접기/펼치기, 기본 펼침.
- 항목 4건: `GFA -204원 충전`(차단) · `메타 광고주 인증` · `미업데이트 고객 5명` · `토스애즈 반려 4건`.
- 카드 클릭 → 상세(이유·금액·다음 단계) + `셔니에게 … 지시` / `닫기`. 지시를 누르면 지휘실로 이동하고 입력창에 지시 문구가 채워진다(전송은 대표님이 직접).

### 2. 프라이버시 모드
- 토글: 헤더 눈 아이콘(모바일·데스크톱), 데스크톱 사이드바, ⌘K 팔레트.
- 켜면: 고객명 `이**`, 전화 `010-****-5113`, 금액 `●●,●●●`, 민감 메모 블러. 상단에 앰버 안내 바.
- 구현: `lib/privacy.tsx` 컨텍스트 + `data-privacy="on"` 전역 속성 + CSS(`.p-note` 블러).

### 3. 글래스모피즘 & 숫자 가독성
- `.card`: `bg-[#131A2A]/75 backdrop-blur-xl` + 상단 1px 하이라이트 + 안쪽 그라데이션.
- JetBrains Mono를 `public/fonts`에 로컬 woff2로 넣고 `.num`/`.kpi-num`에 `tabular-nums` 적용. KPI·잔액·소진액·시간 전부 고정폭.

### 4. 오피스 맵
- 현황판 월 클릭 → 실시간 메트릭(리드/방문/소진/콘텐츠) + 매체 상태 + 경고 요약.
- 대표님 데스크 클릭 → 외근 위치(왕십리동 19:52) + 주말 방문 2건 + 결재 대기 3건.
- 경고 표시: 현황판 월 `경고 2` 배지 점멸, 셔니 워크스테이션 헤더 `GFA·메타` 배지 + 스테이션 앰버 글로우.
- 마스코트: 얼굴 스크린(눈 깜빡임), 안테나, 이니셜 배지, 호흡·부유 모션.

## 데이터 기준 (v0.4에서 교체됨)

- **기준 시각 2026-11-27 17:30** (광고는 16:30 11차 점검). 위 `v0.4 상세 4. 실측 데이터` 참고.
- v0.3까지 쓰던 19:20 값(박민지 포함 미업데이트 5명, 네이버 소진 11,135만 표기)은 **실제 점검·시트 값으로 교체**했다.
- **실시간 자동 수집은 아니다.** 데이터는 `lib/data.ts`의 정적 값이고, 화면은 `/api/office-status`로 그 값을 받아 `상태 API 확인 HH:MM`(응답 시각)과 `기준 시각`(값의 시점)을 구분해 보여준다. 갱신은 점검 결과를 `lib/data.ts`에 반영해 다시 배포하는 방식.

## 검증 (v0.2)

`npm run build` 통과 → `next start -p 3100` → `python3 scripts/capture-v2.py`:
- 26개 체크 전부 PASS (JetBrains Mono 로드/적용, Needs You 접기·상세·CTA 프리필, 프라이버시 마스킹·메모 블러, 오피스 맵 경고 점멸·눈 깜빡임·호흡, 현황판 월/데스크 전환, Ctrl+K·검색·↵ 실행·ESC, 팔레트 프라이버시 토글, 모바일/데스크톱 가로 오버플로 없음)
- 콘솔 에러 0. 촬영 후 서버 종료.

## 다음 단계 후보

1. 셔니 실제 실행 로그(정기 작업·보고)와 SUPANOVA 리드 API를 붙여 현황판을 실데이터로 전환.
2. 지휘실 입력을 실제 앱 지시 채널과 연결(현재는 데모 응답).
3. Needs You 항목을 실제 승인 흐름(충전·인증·재터치)과 연결 — 지금은 지시 문구 프리필까지.
4. 오피스 맵에 플타 야간 작업 진행 상태(01:00 예약) 실시간 반영.
5. 기존 `insta-card-dashboard`에 이 화면을 메뉴로 얹을지, 별도 도메인으로 둘지 결정.

## 실행 환경 메모

- 이 작업 환경에는 Node.js가 기본 설치되어 있지 않아 `/workspace/tools/node`에 Node 20.18.0을 내려받아 썼다(시스템 PATH에는 없음).
- 스크린샷은 Playwright(Python) chromium으로 촬영했다. chromium 시스템 라이브러리는 `/workspace/tools/chromedeps/root`에 풀어 두고 `LD_LIBRARY_PATH`로 연결했다.
- JetBrains Mono woff2는 공식 릴리스(v2.304)에서 `public/fonts`로 복사했고 OFL 라이선스 원문도 같이 두었다.
- 캡처: `python3 scripts/capture-v3.py` (서버가 3100에서 떠 있어야 함) · 합본: `python3 scripts/preview-grid-v3.py`.
- v0.3 배경 생성 프롬프트는 "top-down 2.5D cozy indie game office, no characters, no text, no UI" 계열로 잡고, 1차 렌더를 `--edit`로 "cute cozy stylized game art" 톤으로 다시 그려 채택했다(레이아웃 유지).

### 5. Supabase로 옮길 때 (준비된 SQL)

지금은 Vercel Blob에 `{ messages, events }` JSON 하나로 저장한다. 대신 테이블로 나누려면
Supabase SQL 편집기에서 아래를 한 번 실행하고, `lib/room709-store.ts`의 `readRaw`/`writeRaw`를
REST 호출로 바꾸면 된다. 두 테이블 모두 **RLS 켜고 정책 없음** = anon 키로는 접근 불가,
서버 라우트만 `service_role` 키로 읽고 쓴다(그래서 service_role 키가 필요하다).

```sql
create table if not exists public.room709_messages (
  id          text primary key,
  sender      text not null check (sender in ('junhyung','wisihyeon','shiny')),
  role        text not null check (role in ('user','assistant')),
  mode        text not null check (mode in ('talk','ask')),
  content     text not null,
  created_at  timestamptz not null default now()
);
create index if not exists room709_messages_created_idx
  on public.room709_messages (created_at desc);

create table if not exists public.room709_events (
  id          text primary key,
  title       text not null,
  date        date not null,
  date_label  text not null,
  time_label  text not null,
  author      text not null check (author in ('junhyung','wisihyeon')),
  status      text not null check (status in ('proposed','confirmed')),
  memo        text,
  created_at  timestamptz not null default now()
);
create index if not exists room709_events_date_idx
  on public.room709_events (date asc);

alter table public.room709_messages enable row level security;
alter table public.room709_events  enable row level security;
-- 정책을 만들지 않는다 → anon/authenticated 차단, service_role만 통과
```

> 바로 지금은 Supabase `service_role` 키가 Vercel에서 값이 가려진 Secret(2FA 필요)이라 꺼낼 수 없어
> Blob으로 배포했다. SQL을 실행하고 키를 받을 수 있게 되면 위 방식으로 바꾸면 된다.

### 6. 가용 시간표 갱신

- `FREE_SLOTS`(`lib/room709.ts`)가 원본이다. 준형님 캘린더가 바뀌면 여기 값만 고쳐 다시 배포.
- 일정 **제목은 넣지 않는다.** 빈 시간대(dateLabel·timeLabel)만 넣는다.

## 7. 봄이 (강아지 캐릭터, v0.9)

- 스프라이트: `public/images/bomi.png` (433×720, 투명 PNG). **실물 사진 그대로** — 원본 `/workspace/attachments/2026-11-28/1000070631-*.jpg` 의 미소·연갈색 귀·보라 하네스·등 위 갈색 점·말린 꼬리·네 발 모두 보존하고, 뒤의 분홍 강아지집과 방 배경만 지웠다. (v0.8 의 생성 카툰은 버림)
- 누끼는 `scripts/cutout-real-bomi.py` — rembg 마스크 두 장을 합친다. isnet(1024)은 귀 끝·얼굴·발가락 윤곽이 정확하고, u2net 은 꼬리를 놓치지 않는다. 꼬리 구역만 u2net, 나머지는 isnet. 그 위에 ① 분홍집 잔여물을 색으로 제거 ② 발밑 쿠션·발 사이로 비치는 강아지집 속(어두운 아치) 제거 ③ 테두리 2px 깎고 1px 페더 + 반투명 테두리 색을 가장 가까운 불투명 픽셀로 바꿔 분홍 번짐 제거. 선행 산출물: `.cutout/bomi-isnet.png` · `.cutout/bomi-u2net.png`.
- 그리는 곳: `components/office-scene.tsx` 의 `BOMI`(대사) · `BOMI_CHEERS`(저절로 뜨는 애교 이모지) · `BOMI_HOME` · `BOMI_BED` · `BOMI_WANDER`(바닥 좌표) · `PetFigure`. 두 화면(`/`·`/709`)이 같은 부품을 쓴다.
- 움직임: `useWalkers` 를 `{ bomi: BOMI_HOME }` 로 한 번 더 써서 셔니·플타와 독립적으로 걷는다. 산책 ON 이면 **2.6초마다** 가까운 바닥 자리로 통통 튀며 이동(`animate-bomi-walk`, 0.44s), 가만히 있을 때도 `animate-bomi-idle` 로 두 번 폴짝. OFF 면 `BOMI_BED` 로 돌아가 `쿨쿨... 💤`.
- 말풍선: **4.6초마다** 새 대사(대사 26줄, 애교·활발 위주), 숨김은 4% 확률로 2초만. 45% 확률로 하트·발바닥 이모지가 저절로 떠오른다. 탭하면 `patLines` 12줄 중 하나 + `animate-pet-hop`(폴짝) + 하트 이모지 7종.
- 크기: 모바일 34px · 데스크톱 50px 높이 — 셔니(37/51)보다 살짝 작게. 이름표는 분홍(`Tone` 에 `rose` 추가).
- 검증: `python3 scripts/capture-v8.py` (로컬 `next start -p 3100` 필요). v0.9 기준 58/58 PASS, 회귀 `capture-v8-regress.py` 7/7 PASS.
