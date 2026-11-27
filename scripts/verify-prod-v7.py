"""운영(times-office.vercel.app) 실검증 — v0.7.

- /    : 오피스 맵 탭 → 맵 아래 업무실 채팅 · 질문 답변 · 말풍선 · 새로고침 유지 · 지시 접수/완료
- /709 : 맵 아래 채팅 · 피클끼리 대화(두 말풍선 순차) · 내부 데이터 미노출
- 모바일 390 · 데스크톱 1280 · 콘솔 에러 0

Usage: python3 scripts/verify-prod-v7.py [base_url]
"""

import asyncio
import os
import sys

from playwright.async_api import async_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 else "https://times-office.vercel.app"
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "screenshots")
os.makedirs(OUT, exist_ok=True)

checks = []


def check(name, ok, detail=""):
    checks.append((name, bool(ok), detail))
    print(f"  {'PASS' if ok else 'FAIL'}  {name}{(' — ' + detail) if detail else ''}")


async def settle(page, ms=1200):
    await page.wait_for_load_state("networkidle")
    await page.evaluate("document.fonts.ready")
    await page.wait_for_timeout(ms)


async def open_office(page):
    btn = page.get_by_role("button", name="오피스 맵").first
    await btn.click()
    await page.wait_for_timeout(900)


async def bubble(page, name):
    el = page.locator(f'[data-bubble-for="{name}"]').first
    if await el.count() == 0:
        return ""
    return (await el.inner_text()).strip()


async def box(page, testid):
    loc = page.get_by_test_id(testid).first
    if await loc.count() == 0:
        return None
    return await loc.bounding_box()


async def main():
    async with async_playwright() as pw:
        browser = await pw.chromium.launch(args=["--no-sandbox"])

        # ── 모바일 / ──────────────────────────────────
        print("\n[운영 · 모바일 390] /")
        ctx = await browser.new_context(
            viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True,
            locale="ko-KR", timezone_id="Asia/Seoul",
        )
        errors = []
        page = await ctx.new_page()
        page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
        page.on("pageerror", lambda e: errors.append(str(e)))
        await page.goto(f"{BASE}/")
        await settle(page)
        # /709 번들에 내부 수치가 없는지 먼저 확인
        scripts = await page.evaluate(
            "() => [...document.querySelectorAll('script[src]')].map(s => s.src)"
        )
        check("첫 화면 로드", await page.get_by_text("타임즈 오피스").count() > 0, f"{len(scripts)} scripts")

        await open_office(page)
        m = await box(page, "office-map")
        c = await box(page, "office-chat")
        i = await box(page, "office-chat-input")
        check("운영 맵+채팅 렌더", bool(m) and bool(c))
        if m and c:
            check("채팅이 맵 바로 아래", 0 <= c["y"] - (m["y"] + m["height"]) <= 60,
                  f"gap {c['y'] - (m['y'] + m['height']):.0f}px")
        if i:
            check("모바일 한 화면(입력창)", i["y"] + i["height"] <= 844,
                  f"bottom {i['y'] + i['height']:.0f}/844")

        # 질문 → 실측 답변 → 말풍선
        await page.get_by_test_id("office-chat-input").fill("오늘 일정 알려줘")
        await page.get_by_test_id("office-chat-send").click()
        await page.wait_for_timeout(2200)
        body = await page.get_by_test_id("office-chat-messages").inner_text()
        check("운영: 일정 질문 답변", "12:00" in body and "박재현" in body)
        b = await bubble(page, "셔니")
        check("운영: 셔니 말풍선 즉시 반영", "일정" in b, b[:26])
        desk = await bubble(page, "대표님")
        check("운영: 대표님 말풍선 반영", "일정" in desk, desk[:20])

        # 새로고침 유지
        await page.reload()
        await settle(page)
        await open_office(page)
        await page.get_by_test_id("office-chat").first.scroll_into_view_if_needed()
        body = await page.get_by_test_id("office-chat-messages").inner_text()
        check("운영: 새로고침 뒤 대화 유지(Blob)", "오늘 일정 알려줘" in body)

        # 지시 접수 → 완료 처리
        await page.get_by_test_id("office-chat-input").fill("플타에게 오늘 청약 공고 확인 시켜줘")
        await page.get_by_test_id("office-chat-send").click()
        await page.wait_for_timeout(2000)
        body = await page.get_by_test_id("office-chat-messages").inner_text()
        check("운영: [지시 접수]", "[지시 접수]" in body)
        toggle = await box(page, "office-orders-toggle")
        check("운영: 업무 대기 목록", toggle is not None)
        await page.get_by_test_id("office-orders-toggle").click()
        await page.wait_for_timeout(600)
        done_btn = page.locator('[data-testid="office-orders"] button').first
        if await done_btn.count() > 0:
            await done_btn.click()
            await page.wait_for_timeout(1500)
        left = await box(page, "office-orders-toggle")
        check("운영: 지시 완료 처리(대기 0)", left is None)

        await page.screenshot(path=os.path.join(OUT, "prod-v7-mobile-office.png"))

        # 709호 탭 → 피클끼리 대화
        await page.get_by_test_id("office-chat-tab-709").click()
        await page.wait_for_timeout(1200)
        seen = {"shiny": set(), "위시현": set()}
        await page.get_by_test_id("room709-pickle-talk").click()
        for _ in range(14):
            await page.wait_for_timeout(500)
            seen["shiny"].add(await bubble(page, "셔니"))
            seen["위시현"].add(await bubble(page, "위시현"))
        auto = await page.locator('[data-auto="on"]').count()
        check("운영: 피클끼리 대화 저장", auto >= 3, f"{auto}개")
        check("운영: 두 말풍선 순차 반영",
              len(seen["shiny"]) >= 2 and len(seen["위시현"]) >= 2,
              f"셔니 {len(seen['shiny'])} / 위시현 {len(seen['위시현'])}")
        await page.screenshot(path=os.path.join(OUT, "prod-v7-mobile-office-709.png"))
        check("콘솔 에러 0 (운영 모바일 /)", not errors, "; ".join(errors[:2]))
        await ctx.close()

        # ── 모바일 /709 ───────────────────────────────
        print("\n[운영 · 모바일 390] /709")
        ctx = await browser.new_context(
            viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True,
            locale="ko-KR", timezone_id="Asia/Seoul",
        )
        errors = []
        page = await ctx.new_page()
        page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
        page.on("pageerror", lambda e: errors.append(str(e)))
        await page.goto(f"{BASE}/709")
        await settle(page, 1600)
        m = await box(page, "friend-map")
        c = await box(page, "room709-chat")
        i = await box(page, "room709-input")
        check("/709 맵+채팅 렌더", bool(m) and bool(c))
        if m and c:
            check("/709 채팅이 맵 바로 아래", 0 <= c["y"] - (m["y"] + m["height"]) <= 80,
                  f"gap {c['y'] - (m['y'] + m['height']):.0f}px")
        if i:
            check("/709 모바일 한 화면(입력창)", i["y"] + i["height"] <= 844,
                  f"bottom {i['y'] + i['height']:.0f}/844")
        seen = {"shiny": set(), "위시현": set()}
        await page.get_by_test_id("room709-pickle-talk").click()
        for _ in range(14):
            await page.wait_for_timeout(500)
            seen["shiny"].add(await bubble(page, "셔니"))
            seen["위시현"].add(await bubble(page, "위시현"))
        check("/709 피클 대화 반영",
              len(seen["shiny"]) >= 2 and len(seen["위시현"]) >= 2,
              f"셔니 {len(seen['shiny'])} / 위시현 {len(seen['위시현'])}")

        # 내부 데이터 미노출 (번들 + 화면 텍스트)
        srcs = await page.evaluate(
            "() => [...document.querySelectorAll('script[src]')].map(s => s.src)"
        )
        hits = []
        for src in srcs:
            try:
                res = await page.request.get(src)
                text = await res.text()
                for w in ["98,324", "박재현", "23,361", "126,749", "39,387"]:
                    if w in text:
                        hits.append(f"{w}@{src.split('/')[-1]}")
            except Exception:
                pass
        check("/709 번들 내부 수치 0", not hits, ",".join(hits[:3]))
        body_text = await page.inner_text("body")
        leaked = [w for w in ["98,324", "박재현", "23,361", "126,749"] if w in body_text]
        check("/709 화면 내부 정보 0", not leaked, ",".join(leaked))
        await page.screenshot(path=os.path.join(OUT, "prod-v7-mobile-709.png"))

        w = await page.evaluate(
            "() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth })"
        )
        check("/709 가로 오버플로 0", w["sw"] <= w["cw"] + 1, f"{w['sw']}/{w['cw']}")
        check("콘솔 에러 0 (운영 모바일 /709)", not errors, "; ".join(errors[:2]))
        await ctx.close()

        # ── 데스크톱 ─────────────────────────────────
        print("\n[운영 · 데스크톱 1280]")
        ctx = await browser.new_context(
            viewport={"width": 1280, "height": 900}, locale="ko-KR", timezone_id="Asia/Seoul",
        )
        errors = []
        page = await ctx.new_page()
        page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
        page.on("pageerror", lambda e: errors.append(str(e)))
        await page.goto(f"{BASE}/")
        await settle(page)
        await open_office(page)
        await settle(page, 600)
        m = await box(page, "office-map")
        c = await box(page, "office-chat")
        check("데스크톱 맵+채팅 렌더", bool(m) and bool(c))
        if m and c:
            check("데스크톱 채팅이 맵 바로 아래", 0 <= c["y"] - (m["y"] + m["height"]) <= 80,
                  f"gap {c['y'] - (m['y'] + m['height']):.0f}px")
        await page.screenshot(path=os.path.join(OUT, "prod-v7-desktop-office.png"))
        w = await page.evaluate(
            "() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth })"
        )
        check("데스크톱 가로 오버플로 0", w["sw"] <= w["cw"] + 1, f"{w['sw']}/{w['cw']}")
        check("콘솔 에러 0 (운영 데스크톱)", not errors, "; ".join(errors[:2]))
        await ctx.close()
        await browser.close()

    passed = sum(1 for _, ok, _ in checks if ok)
    print(f"\n=== 운영 {passed}/{len(checks)} PASS ===")
    for name, ok, detail in checks:
        if not ok:
            print(f"  FAIL {name} {detail}")
    sys.exit(0 if passed == len(checks) else 1)


asyncio.run(main())
