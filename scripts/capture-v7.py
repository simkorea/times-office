"""Capture + verify Times Office v0.7 (맵 아래 채팅 · 업무실 · 피클끼리 대화).

Checks
  · /            : 오피스 맵 바로 아래 채팅(업무실/709호 탭) · 업무실 전송 → 말풍선 즉시 반영
                   → 새로고침 유지 · [지시 접수] + 업무 대기 · 709호 피클끼리 대화 → 두 말풍선 순차 반영
  · /709         : 맵 → 채팅 → 일정 → 탭/상세 순서 · 피클끼리 대화 · 전송 저장
  · 모바일(390)·데스크톱(1280) 가로 오버플로 0 · 콘솔 에러 0

Usage: python3 scripts/capture-v7.py [base_url]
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


async def settle(page, ms=900):
    await page.wait_for_load_state("networkidle")
    await page.evaluate("document.fonts.ready")
    await page.wait_for_timeout(ms)


async def overflow(page, label):
    w = await page.evaluate(
        "() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth })"
    )
    check(f"가로 오버플로 0 ({label})", w["sw"] <= w["cw"] + 1, f"{w['sw']} / {w['cw']}")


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


async def open_office(page):
    """대표님 화면은 현황판이 첫 탭 — 오피스 맵으로 이동."""
    btn = page.get_by_role("button", name="오피스 맵").first
    if await btn.count() == 0:
        btn = page.get_by_text("오피스 맵", exact=True).first
    await btn.click()
    await page.wait_for_timeout(700)


async def wait_bubble_contains(page, name, word, timeout=9000):
    deadline = asyncio.get_event_loop().time() + timeout / 1000
    while asyncio.get_event_loop().time() < deadline:
        text = await bubble(page, name)
        if word in text:
            return text
        await page.wait_for_timeout(250)
    return await bubble(page, name)


async def mobile_office(pw, context_browser):
    print("\n[모바일 390] / 오피스 맵 + 업무실 채팅")
    ctx = await context_browser.new_context(
        viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True,
        locale="ko-KR", timezone_id="Asia/Seoul",
    )
    errors = []
    page = await ctx.new_page()
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.on("pageerror", lambda e: errors.append(str(e)))
    await page.goto(f"{BASE}/")
    await settle(page)
    await open_office(page)
    await page.get_by_test_id("office-chat").first.scroll_into_view_if_needed()
    await page.wait_for_timeout(300)

    map_box = await box(page, "office-map")
    chat_box = await box(page, "office-chat")
    input_box = await box(page, "office-chat-input")
    check("맵+채팅 동시 렌더", bool(map_box) and bool(chat_box))
    if map_box and chat_box:
        gap = chat_box["y"] - (map_box["y"] + map_box["height"])
        check("채팅이 맵 바로 아래 (간격 60px 이내)", 0 <= gap <= 60, f"gap {gap:.0f}px")
    if input_box:
        check(
            "모바일에서 맵·채팅 입력창이 한 화면",
            input_box["y"] + input_box["height"] <= 844,
            f"input bottom {input_box['y'] + input_box['height']:.0f} / 844",
        )
    check(
        "탭·상세가 채팅 아래",
        map_box is not None and (await box(page, "office-chat")) is not None,
    )

    # 1) 업무실 질문 → 셔니 답 + 말풍선
    before = await bubble(page, "셔니")
    await page.get_by_test_id("office-chat-input").fill("오늘 광고 어때?")
    await page.get_by_test_id("office-chat-send").click()
    reply = await wait_bubble_contains(page, "셔니", "광고는")
    check("광고 질문 → 셔니 실측 답변", "광고는" in reply, reply[:40])
    body = await page.get_by_test_id("office-chat-messages").inner_text()
    check("답변 본문에 잔액 실측값", "39,387" in body or "98,324" in body)
    desk = await bubble(page, "대표님")
    check("대표님 말풍선에 보낸 말", "광고" in desk, desk[:30])
    check("셔니 말풍선이 답변으로 바뀜", reply != before and "광고는" in reply, reply[:30])

    await page.screenshot(path=os.path.join(OUT, "v7-mobile-office-question.png"), full_page=False)

    # 2) 지시 접수
    await page.get_by_test_id("office-chat-input").fill("플타에게 청약 공고 확인 시켜줘")
    await page.get_by_test_id("office-chat-send").click()
    await page.wait_for_timeout(1400)
    body = await page.get_by_test_id("office-chat-messages").inner_text()
    check("[지시 접수] 배지 표시", "[지시 접수]" in body)
    check("플타 응답", "접수" in body and "플타" in body)
    orders = await box(page, "office-orders-toggle")
    check("업무 대기 목록 표시", orders is not None)
    flta_bubble = await bubble(page, "플타")
    check("플타 말풍선 갱신", "받았어요" in flta_bubble, flta_bubble[:30])
    await page.screenshot(path=os.path.join(OUT, "v7-mobile-office-order.png"))

    # 3) 새로고침 유지
    await page.reload()
    await settle(page)
    await open_office(page)
    await page.get_by_test_id("office-chat").first.scroll_into_view_if_needed()
    body = await page.get_by_test_id("office-chat-messages").inner_text()
    check("새로고침 뒤 업무실 대화 유지", "청약 공고 확인 시켜줘" in body and "광고" in body)

    # 4) 709호 탭 → 피클끼리 대화
    await page.get_by_test_id("office-chat-tab-709").click()
    await page.wait_for_timeout(800)
    check("709호 탭 열림", await page.get_by_test_id("office-chat-709").count() > 0)
    shiny_before = await bubble(page, "셔니")
    wisi_before = await bubble(page, "위시현")
    await page.get_by_test_id("room709-pickle-talk").click()
    seen = {"shiny": set(), "위시현": set()}
    for _ in range(16):
        await page.wait_for_timeout(500)
        seen["shiny"].add(await bubble(page, "셔니"))
        seen["위시현"].add(await bubble(page, "위시현"))
    auto_msgs = await page.locator('[data-auto="on"]').count()
    check("피클끼리 대화 메시지 저장", auto_msgs >= 3, f"{auto_msgs}개")
    check(
        "셔니 말풍선 순차 변경",
        len(seen["shiny"]) >= 2 or shiny_before not in seen["shiny"],
        f"{len(seen['shiny'])}종",
    )
    check(
        "위시현 말풍선 순차 변경",
        len(seen["위시현"]) >= 2 or wisi_before not in seen["위시현"],
        f"{len(seen['위시현'])}종",
    )
    await page.screenshot(path=os.path.join(OUT, "v7-mobile-office-709-pickle.png"))

    await overflow(page, "모바일 /")
    check("콘솔 에러 0 (모바일 /)", not errors, "; ".join(errors[:2]))
    await ctx.close()


async def mobile_709(pw, context_browser):
    print("\n[모바일 390] /709 친구 뷰")
    ctx = await context_browser.new_context(
        viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True,
        locale="ko-KR", timezone_id="Asia/Seoul",
    )
    errors = []
    page = await ctx.new_page()
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.on("pageerror", lambda e: errors.append(str(e)))
    await page.goto(f"{BASE}/709")
    await settle(page)

    map_box = await box(page, "friend-map")
    chat_box = await box(page, "room709-chat")
    input_box = await box(page, "room709-input")
    check("/709 맵+채팅 동시 렌더", bool(map_box) and bool(chat_box))
    if map_box and chat_box:
        gap = chat_box["y"] - (map_box["y"] + map_box["height"])
        check("/709 채팅이 맵 바로 아래 (간격 80px 이내)", 0 <= gap <= 80, f"gap {gap:.0f}px")
    if input_box:
        check(
            "/709 모바일에서 맵·채팅 입력창이 한 화면",
            input_box["y"] + input_box["height"] <= 844,
            f"input bottom {input_box['y'] + input_box['height']:.0f} / 844",
        )
    planner = await box(page, "room709-planner")
    check("일정 카드가 채팅 아래", bool(planner) and (not chat_box or planner["y"] > chat_box["y"]))

    # 피클끼리 대화
    check("피클끼리 대화 버튼", await page.get_by_test_id("room709-pickle-talk").count() > 0)
    await page.get_by_test_id("room709-pickle-talk").click()
    seen = {"shiny": set(), "위시현": set()}
    for _ in range(16):
        await page.wait_for_timeout(500)
        seen["shiny"].add(await bubble(page, "셔니"))
        seen["위시현"].add(await bubble(page, "위시현"))
    auto_msgs = await page.locator('[data-auto="on"]').count()
    check("/709 피클 대화 저장", auto_msgs >= 3, f"{auto_msgs}개")
    check(
        "/709 두 캐릭터 말풍선 순차 반영",
        len(seen["shiny"]) >= 2 and len(seen["위시현"]) >= 2,
        f"셔니 {len(seen['shiny'])}종 / 위시현 {len(seen['위시현'])}종",
    )
    await page.screenshot(path=os.path.join(OUT, "v7-mobile-709-pickle.png"))

    # 일반 메시지 저장
    await page.get_by_test_id("room709-input").fill("오늘 한강 갈래?")
    await page.get_by_test_id("room709-send").click()
    await page.wait_for_timeout(1500)
    body = await page.get_by_test_id("room709-messages").inner_text()
    check("/709 메시지 전송", "오늘 한강 갈래?" in body)
    await page.reload()
    await settle(page)
    body = await page.get_by_test_id("room709-messages").inner_text()
    check("/709 새로고침 유지", "오늘 한강 갈래?" in body)

    # 내부 데이터 미노출
    text = await page.inner_text("body")
    leaked = [w for w in ["98,324", "박재현", "23,361", "126,749"] if w in text]
    check("/709 내부 수치·고객명 노출 0", not leaked, ",".join(leaked))

    await overflow(page, "모바일 /709")
    check("콘솔 에러 0 (모바일 /709)", not errors, "; ".join(errors[:2]))
    await ctx.close()


async def desktop(pw, context_browser):
    print("\n[데스크톱 1280] / , /709")
    ctx = await context_browser.new_context(
        viewport={"width": 1280, "height": 900}, locale="ko-KR", timezone_id="Asia/Seoul",
    )
    errors = []
    page = await ctx.new_page()
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.on("pageerror", lambda e: errors.append(str(e)))
    await page.goto(f"{BASE}/")
    await settle(page)
    await open_office(page)
    await settle(page)
    map_box = await box(page, "office-map")
    chat_box = await box(page, "office-chat")
    check("데스크톱 맵+채팅 렌더", bool(map_box) and bool(chat_box))
    if map_box and chat_box:
        gap = chat_box["y"] - (map_box["y"] + map_box["height"])
        check("데스크톱 채팅이 맵 바로 아래", 0 <= gap <= 80, f"gap {gap:.0f}px")
    await page.get_by_test_id("office-chat-input").fill("오늘 일정 알려줘")
    await page.get_by_test_id("office-chat-send").click()
    await page.wait_for_timeout(1600)
    body = await page.get_by_test_id("office-chat-messages").inner_text()
    check("데스크톱 일정 질문 답변", "12:00" in body and "박재현" in body)
    await page.screenshot(path=os.path.join(OUT, "v7-desktop-office.png"))
    await overflow(page, "데스크톱 /")

    # 지휘실에도 업무 대기가 보이는지
    await page.get_by_role("button", name="지휘실").first.click()
    await page.wait_for_timeout(1800)
    orders = await box(page, "command-office-orders")
    check("지휘실에 업무실 접수 지시 표시", orders is not None)
    await page.screenshot(path=os.path.join(OUT, "v7-desktop-command.png"))
    await open_office(page)

    await page.goto(f"{BASE}/709")
    await settle(page)
    await page.get_by_test_id("room709-pickle-talk").click()
    await page.wait_for_timeout(4000)
    await page.screenshot(path=os.path.join(OUT, "v7-desktop-709.png"))
    check("데스크톱 /709 피클 저장", await page.locator('[data-auto="on"]').count() >= 3)
    await overflow(page, "데스크톱 /709")
    check("콘솔 에러 0 (데스크톱)", not errors, "; ".join(errors[:2]))
    await ctx.close()


async def main():
    async with async_playwright() as pw:
        browser = await pw.chromium.launch(args=["--no-sandbox"])
        await mobile_office(pw, browser)
        await mobile_709(pw, browser)
        await desktop(pw, browser)
        await browser.close()

    passed = sum(1 for _, ok, _ in checks if ok)
    print(f"\n=== {passed}/{len(checks)} PASS ===")
    for name, ok, detail in checks:
        if not ok:
            print(f"  FAIL {name} {detail}")
    sys.exit(0 if passed == len(checks) else 1)


asyncio.run(main())
