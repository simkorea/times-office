"""Capture + verify the Times Office v0.4 (실전 버전).

v0.4 검증 항목
  · 상단 '실시간 동기화(기준 시각)' 배지 · 상태 API 응답
  · 옆 사무실(입주사) 존 + 입주 대기 안내 + 데모 입주사 체험
  · 라운지 손님 상세 + 데모 손님 초대
  · 지휘실: 데모 응답 제거 → '피클 앱에서 보내세요' 안내 + 로컬 메모 저장
  · 프라이버시 모드에서 가려둔 번호까지 가림
  · 모바일/데스크톱 가로 오버플로 0 · 콘솔 에러 0

Usage: python3 scripts/capture-v4.py [base_url]
Requires: playwright (Python) chromium, server already running on base_url.
"""

import asyncio
import os
import sys

from playwright.async_api import async_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:3100"
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "screenshots")
os.makedirs(OUT, exist_ok=True)

checks = []


def check(name, ok, detail=""):
    checks.append((name, bool(ok), detail))
    print(f"  {'PASS' if ok else 'FAIL'}  {name}{(' — ' + detail) if detail else ''}")


async def settle(page):
    await page.wait_for_load_state("networkidle")
    await page.evaluate("document.fonts.ready")
    await page.wait_for_timeout(900)


async def overflow(page, label):
    m = await page.evaluate(
        "() => ({sw: document.documentElement.scrollWidth,"
        " cw: document.documentElement.clientWidth})"
    )
    check(f"{label}: 가로 오버플로 없음", m["sw"] <= m["cw"], f"{m}")


async def shot(page, name):
    path = os.path.join(OUT, name)
    await page.screenshot(path=path)
    print(f"  saved {name}")
    return path


async def open_tab(page, mobile, label):
    nav = page.locator("nav").nth(1 if mobile else 0)
    await nav.locator("button", has_text=label).first.click()
    await page.wait_for_timeout(900)
    if mobile:
        await page.evaluate("document.querySelector('main').scrollTop = 0")


async def main():
    errors = []
    async with async_playwright() as p:
        browser = await p.chromium.launch()

        # ══ 모바일 390×844 ══════════════════════════════
        ctx = await browser.new_context(
            viewport={"width": 390, "height": 844},
            device_scale_factor=1,
            locale="ko-KR",
            timezone_id="Asia/Seoul",
        )
        page = await ctx.new_page()
        page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
        page.on("pageerror", lambda e: errors.append(str(e)))

        await page.goto(BASE)
        await settle(page)
        print("[모바일]")

        badge = await page.get_by_text("실시간 동기화", exact=True).count()
        basis = await page.get_by_text("기준 11/27 17:30").count()
        check("모바일: '실시간 동기화' 배지 + 기준 시각", badge > 0 and basis > 0, f"{badge}/{basis}")
        demo_badge = await page.get_by_text("데모 데이터", exact=True).count()
        check("모바일: '데모 데이터' 배지 제거", demo_badge == 0, str(demo_badge))

        # 실측 값 반영 확인
        for label, value in [
            ("오늘 광고 소진", "23,361"),
            ("미업데이트", "010-****-8441"),
        ]:
            n = await page.get_by_text(value, exact=False).count()
            check(f"모바일: {label} 값({value}) 반영", n > 0, str(n))

        await overflow(page, "모바일 대시보드")
        await shot(page, "v4-mobile-dashboard.png")

        # 오피스 맵
        await open_tab(page, True, "오피스 맵")
        await page.wait_for_timeout(600)
        zone = await page.get_by_label("옆 사무실 상세 보기").count()
        check("모바일: 옆 사무실 존 표시", zone > 0, str(zone))
        tab = await page.get_by_role("button", name="라운지 손님", exact=True).count()
        check("모바일: 구역 전환에 '라운지 손님' 추가", tab > 0, str(tab))
        await shot(page, "v4-mobile-office.png")

        # 옆 사무실 상세
        await page.get_by_label("옆 사무실 상세 보기").first.click()
        await page.wait_for_timeout(700)
        detail = await page.locator("[data-testid=neighbor-detail]").count()
        pending = await page.get_by_text("입주 대기", exact=False).count()
        residents = 0
        for name in ("강대경", "김기범", "위시현"):
            residents += await page.get_by_text(name, exact=False).count()
        check(
            "모바일: 옆 사무실 상세 · 입주 대기 · 3명 명단",
            detail > 0 and pending > 0 and residents >= 3,
            f"detail={detail} pending={pending} names={residents}",
        )
        await shot(page, "v4-mobile-office-neighbor.png")

        # 데모 입주사 체험
        await page.get_by_label("데모 입주사 체험 토글").click()
        await page.wait_for_timeout(900)
        visitor = await page.get_by_label("샘플 입주사 상세 보기").count()
        bubble = await page.get_by_text("일정 조율 중", exact=False).count()
        check("모바일: 데모 입주사 캐릭터·말풍선 등장", visitor > 0 and bubble > 0, f"{visitor}/{bubble}")

        await overflow(page, "모바일 오피스")

        # 라운지 손님
        await page.get_by_role("button", name="라운지 손님", exact=True).first.click()
        await page.wait_for_timeout(600)
        gdetail = await page.locator("[data-testid=guest-detail]").count()
        gzero = await page.get_by_text("아는 사이’로 저장된 피클이 0명", exact=False).count()
        check("모바일: 라운지 손님 상세 · 아는 사이 0명 안내", gdetail > 0 and gzero > 0, f"{gdetail}/{gzero}")
        await page.get_by_label("데모 손님 초대 토글").click()
        await page.wait_for_timeout(900)
        guest = await page.get_by_label("샘플 손님 상세 보기").count()
        check("모바일: 데모 손님 캐릭터·말풍선 등장", guest > 0, str(guest))
        await shot(page, "v4-mobile-office-guest.png")

        # 프라이버시 모드 — 가려둔 번호까지 가림
        await open_tab(page, True, "현황판")
        await page.get_by_test_id("privacy-toggle").click()
        await page.wait_for_timeout(600)
        masked = await page.get_by_text("010-****-●●●●", exact=False).count()
        check("모바일: 프라이버시 모드에서 가려둔 번호까지 가림", masked > 0, str(masked))
        await page.get_by_test_id("privacy-toggle").click()
        await page.wait_for_timeout(300)

        # 지휘실 — 전송 없음 · 로컬 메모
        await open_tab(page, True, "지휘실")
        note = await page.get_by_text("이 화면은 앱으로 전송하지 않습니다", exact=False).count()
        check("모바일: 지휘실 전송 안내 문구", note > 0, str(note))
        await page.get_by_label("지시 메모 입력").fill("내일 박재현님 확인 콜 준비해줘")
        await page.get_by_label("지시 메모 저장").click()
        await page.wait_for_timeout(700)
        saved = await page.evaluate("() => window.localStorage.getItem('times-office:local-memos')")
        check("모바일: 입력이 로컬 메모에 저장", bool(saved) and "박재현" in (saved or ""), (saved or "")[:60])
        not_sent = await page.get_by_text("로컬 메모 저장됨", exact=False).count()
        no_fake = await page.get_by_text("30분 안에 정리해서", exact=False).count()
        check("모바일: 데모 응답 없음 · 저장 표시", not_sent > 0 and no_fake == 0, f"{not_sent}/{no_fake}")
        await shot(page, "v4-mobile-command.png")

        await ctx.close()

        # ══ 데스크톱 1280×1250 ═══════════════════════════
        ctx2 = await browser.new_context(
            viewport={"width": 1280, "height": 1250},
            device_scale_factor=2,
            locale="ko-KR",
            timezone_id="Asia/Seoul",
        )
        page2 = await ctx2.new_page()
        page2.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
        page2.on("pageerror", lambda e: errors.append(str(e)))

        await page2.goto(BASE)
        await settle(page2)
        print("[데스크톱]")
        api = await page2.get_by_text("상태 API 확인", exact=False).count()
        check("데스크톱: 상태 API(/api/office-status) 호출 확인", api > 0, str(api))
        await overflow(page2, "데스크톱 대시보드")
        await shot(page2, "v4-desktop-dashboard.png")

        await open_tab(page2, False, "오피스 맵")
        await page2.wait_for_timeout(700)

        await page2.get_by_label("옆 사무실 상세 보기").first.click()
        await page2.wait_for_timeout(600)
        await page2.get_by_label("데모 입주사 체험 토글").click()
        await page2.wait_for_timeout(1200)
        v = await page2.get_by_label("샘플 입주사 상세 보기").count()
        check("데스크톱: 옆 사무실 데모 입주사", v > 0, str(v))
        await shot(page2, "v4-desktop-office-neighbor.png")

        await page2.get_by_role("button", name="라운지 손님", exact=True).first.click()
        await page2.wait_for_timeout(500)
        await page2.get_by_label("데모 손님 초대 토글").click()
        await page2.wait_for_timeout(1200)
        g = await page2.get_by_label("샘플 손님 상세 보기").count()
        check("데스크톱: 라운지 데모 손님", g > 0, str(g))
        await shot(page2, "v4-desktop-office-guest.png")

        await overflow(page2, "데스크톱 오피스")

        # 지휘실 메모
        await open_tab(page2, False, "지휘실")
        await page2.get_by_label("지시 메모 입력").fill("주말 방문 준비물 체크리스트 정리")
        await page2.get_by_label("지시 메모 저장").press("Enter")
        await page2.wait_for_timeout(600)
        memo_row = await page2.get_by_text("메모", exact=True).count()
        notice = await page2.get_by_text("이 화면은 앱으로 전송하지 않습니다", exact=False).count()
        check("데스크톱: 메모로만 남고 전송 안내 유지", memo_row > 0 and notice > 0, f"{memo_row}/{notice}")
        await shot(page2, "v4-desktop-command.png")

        await ctx2.close()
        await browser.close()

    print("\n콘솔 에러:", len(errors))
    for e in errors[:6]:
        print("  ·", e[:160])
    check("콘솔 에러 0", len(errors) == 0, f"{len(errors)}건")

    failed = [c for c in checks if not c[1]]
    print(f"\n{len(checks) - len(failed)}/{len(checks)} PASS")
    if failed:
        for n, _, d in failed:
            print("  FAIL:", n, d)
        sys.exit(1)


if __name__ == "__main__":
    asyncio.run(main())
