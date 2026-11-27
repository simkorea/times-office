"""Capture + verify Times Office v0.6 (709호 채팅 · 말풍선 연동 · 둘만의 일정).

Checks
  · /709         : 채팅 패널·두 모드 칩·일정 카드, 일상 톡은 셔니가 답하지 않음,
                   @셔니 모드는 빈 시간만 답변, 말풍선이 보낸 말로 바뀜,
                   새로고침 뒤에도 대화 유지, 약속 제안
  · /            : 709호 상세에서 같은 대화가 보이고 대표님도 답장 가능
  · 모바일(390)·데스크톱(1280) 가로 오버플로 0 · 콘솔 에러 0

Usage: python3 scripts/capture-v6.py [base_url]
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
TALK = "ㅋㅋㅋ 오늘 완전 웃겼다"
ASK = "이번 주말에 시간 돼?"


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


async def bubble_texts(page):
    return await page.evaluate(
        """() => {
            const out = {};
            document.querySelectorAll('[data-bubble-for]').forEach((el) => {
                out[el.getAttribute('data-bubble-for')] = el.innerText.trim();
            });
            return out;
        }"""
    )


async def send(page, text, mode):
    await page.get_by_test_id(f"room709-mode-{mode}").first.click()
    await page.get_by_test_id("room709-input").first.fill(text)
    await page.get_by_test_id("room709-send").first.click()
    await page.wait_for_timeout(1600)


async def run(pw):
    browser = await pw.chromium.launch()
    errors = []

    # ── 1) /709 친구 뷰 (모바일 390) ─────────────────────
    ctx = await browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2)
    page = await ctx.new_page()
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.on("pageerror", lambda e: errors.append(str(e)))

    await page.goto(BASE + "/709", wait_until="domcontentloaded")
    await settle(page, 1400)

    check("/709 채팅 패널", await page.get_by_test_id("room709-chat").count() > 0)
    check("/709 일정 카드", await page.get_by_test_id("room709-planner").count() > 0)
    check("/709 두 모드 칩", await page.get_by_test_id("room709-mode-talk").count() > 0
          and await page.get_by_test_id("room709-mode-ask").count() > 0)
    body = await page.inner_text("body")
    check("/709 기본값은 일상 톡", await page.get_by_test_id("room709-mode-talk").first.get_attribute("aria-pressed") == "true")
    check("/709 내부 수치 없음", "98,324" not in body and "박재현" not in body and "광고" not in body)
    await page.get_by_test_id("room709-chat").first.screenshot(path=os.path.join(OUT, "v6-mobile-chat-empty.png"))

    # 일상 톡 — 셔니가 답하지 않아야 한다
    before = await page.get_by_test_id("room709-msg-shiny").count()
    await send(page, TALK, "talk")
    msgs = await page.get_by_test_id("room709-messages").first.inner_text()
    check("일상 톡 전송 저장", TALK in msgs)
    check("일상 톡에서는 셔니 침묵", await page.get_by_test_id("room709-msg-shiny").count() == before)
    bubbles = await bubble_texts(page)
    check("일상 톡 → 위시현 말풍선 반영", TALK[:8] in bubbles.get("위시현", ""), str(bubbles.get("위시현")))
    check("일상 톡 → 셔니 말풍선은 그대로", TALK[:8] not in bubbles.get("셔니", ""), str(bubbles.get("셔니")))
    flash = await page.evaluate(
        """() => Array.from(document.querySelectorAll('[data-bubble-for] > [data-flash]')).map((n) => n.getAttribute('data-bubble-for') || n.parentElement?.getAttribute('data-bubble-for'))"""
    )
    check("말풍선 반짝임 발동", len(flash) > 0, str(flash))
    await page.screenshot(path=os.path.join(OUT, "v6-mobile-talk.png"), full_page=False)

    # @셔니 묻기 — 빈 시간만 답해야 한다
    await send(page, ASK, "ask")
    await page.wait_for_timeout(600)
    msgs = await page.get_by_test_id("room709-messages").first.inner_text()
    check("@셔니 답장 도착", await page.get_by_test_id("room709-msg-shiny").count() > before)
    check("@셔니 답장에 빈 시간", ("14:30" in msgs or "12:00" in msgs), msgs[-120:].replace("\n", " / "))
    check("@셔니 답장에 일정 제목 없음", "방문상담" not in msgs and "정대화" not in msgs and "청모" not in msgs)
    bubbles = await bubble_texts(page)
    check("@셔니 답장 → 셔니 말풍선 반영", bubbles.get("셔니", "") != "", str(bubbles.get("셔니")))
    await page.screenshot(path=os.path.join(OUT, "v6-mobile-ask.png"))

    # 새로고침 뒤에도 유지
    await page.reload(wait_until="domcontentloaded")
    await settle(page, 1600)
    msgs = await page.get_by_test_id("room709-messages").first.inner_text()
    check("새로고침 뒤 대화 유지", TALK in msgs and ASK in msgs)

    # 약속 제안
    await page.get_by_test_id("room709-event-title").first.fill("한강 산책")
    await page.get_by_test_id("room709-event-add").first.click()
    await page.wait_for_timeout(1500)
    events = await page.get_by_test_id("room709-events").first.inner_text()
    check("약속 제안 저장", "한강 산책" in events, events[:80].replace("\n", " / "))
    check("제안 상태 표시", "제안" in events)
    # 제안 → 확정
    if await page.get_by_test_id("room709-event-confirm").count() > 0:
        await page.get_by_test_id("room709-event-confirm").first.click()
        await page.wait_for_timeout(1600)
        events = await page.get_by_test_id("room709-events").first.inner_text()
        check("약속 확정", "확정" in events)
        msgs = await page.get_by_test_id("room709-messages").first.inner_text()
        check("확정 알림이 대화에 남음", "약속 잡혔어요" in msgs)
    await page.get_by_test_id("room709-planner").first.screenshot(path=os.path.join(OUT, "v6-mobile-planner.png"))
    await overflow(page, "mobile /709")

    # ── 2) 대표님 화면 (데스크톱) ────────────────────────
    ctx2 = await browser.new_context(viewport={"width": 1280, "height": 900}, device_scale_factor=2)
    page2 = await ctx2.new_page()
    page2.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page2.on("pageerror", lambda e: errors.append(str(e)))

    await page2.goto(BASE + "/", wait_until="domcontentloaded")
    await settle(page2)
    await page2.get_by_role("button", name="오피스 맵").first.click()
    await settle(page2, 1000)
    await page2.get_by_role("button", name="709호 상세 보기").first.click()
    await settle(page2, 1400)

    detail = await page2.get_by_test_id("room-709-detail").inner_text()
    check("대표님 709 상세에 대화 표시", TALK in detail and ASK in detail)
    check("대표님 709 상세에 채팅 입력", await page2.get_by_test_id("room709-input").count() > 0)

    reply = "나도 웃겼어 ㅋㅋ"
    await page2.get_by_test_id("room709-input").first.fill(reply)
    await page2.get_by_test_id("room709-send").first.click()
    await page2.wait_for_timeout(1800)
    detail = await page2.get_by_test_id("room-709-detail").inner_text()
    check("대표님 답장 저장", reply in detail)

    await page2.screenshot(path=os.path.join(OUT, "v6-desktop-709-chat.png"))
    b2 = await bubble_texts(page2)
    check("대표님 화면 셔니 말풍선", b2.get("셔니", "") != "", str(b2.get("셔니")))
    await overflow(page2, "desktop /")

    # ── 3) 친구 뷰에서 대표님 답장 확인 ─────────────────
    await page.reload(wait_until="domcontentloaded")
    await settle(page, 1600)
    msgs = await page.get_by_test_id("room709-messages").first.inner_text()
    check("친구 뷰에 대표님 답장 도착", reply in msgs)
    await page.screenshot(path=os.path.join(OUT, "v6-mobile-talk-final.png"), full_page=True)

    # 콘솔 에러
    real = [e for e in errors if "favicon" not in e]
    check("콘솔 에러 0", len(real) == 0, " | ".join(real[:3]))

    await ctx.close()
    await ctx2.close()
    await browser.close()


async def main():
    async with async_playwright() as pw:
        await run(pw)
    passed = sum(1 for _, ok, _ in checks if ok)
    print(f"\n{passed}/{len(checks)} PASS")
    if passed != len(checks):
        sys.exit(1)


asyncio.run(main())
