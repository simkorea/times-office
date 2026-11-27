# 배포 상태 (2026-11-27 21:5x 기준)

앱·빌드·검증·로컬 커밋은 끝났고, **GitHub 푸시와 Vercel 배포만 인증/권한에서 막혀 있다.**

## 지금 상태

| 항목 | 상태 | 비고 |
| --- | --- | --- |
| 로컬 git | ✅ 3커밋 | `work/times-office/.git`, 브랜치 `main`, 원격 없음 |
| 빌드 | ✅ `npm run build` 통과 | Next 14.2.35 |
| 검증 | ✅ `scripts/capture-v4.py` 23/23 PASS | 콘솔 에러 0 · 가로 오버플로 0 |
| GitHub 레포 | ❌ 생성 불가 | `gh repo create` → `Resource not accessible by integration (createRepository)` / REST `POST /user/repos` → 403 |
| Vercel | ❌ 미배포 | 웹은 `simkoreas-projects`로 로그인됨. 임포트하려면 Git 레포 필요, CLI 배포는 토큰 필요(토큰 생성은 2단계 인증 요구) |

## 레포가 생기면 바로 실행할 것

```bash
cd /workspace/work/times-office
git remote add origin https://github.com/simkorea/times-office.git
git push -u origin main
```

그다음 브라우저(이미 Vercel 로그인 상태)에서:
`https://vercel.com/new` → `simkorea/times-office` Import → Framework: Next.js(자동 감지)
→ Root Directory 그대로 → Deploy. (`/api/office-status` 라우트가 함께 배포된다)

## Vercel 토큰을 받은 경우

```bash
cd /workspace/work/times-office
PATH=/workspace/tools/node/bin:$PATH npx vercel deploy --prod --yes --token "$VERCEL_TOKEN" --name times-office
```

## 확인할 것 (배포 후)

- `/` — 상단 `실시간 동기화 · 기준 11/27 17:30` 배지, 푸터 `상태 API 확인 HH:MM`
- `/api/office-status` — JSON 응답(`ok: true`)
- 오피스 맵 — 옆 사무실(402호) 존 · `데모 입주사 체험` · `라운지 손님` · `데모 손님 초대`

## 개인정보

- 고객 전화번호는 `010-****-3292` 형태로만 데이터에 들어 있다(전체 번호는 저장소·번들에 없음).
- 레포는 **프라이빗** 권장(고객 이름이 코드에 있음). 배포 URL이 공개돼도 전화번호 전체는 나가지 않는다.
