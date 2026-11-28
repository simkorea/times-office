"""v0.8 회귀 확인 — 봄이 추가 뒤에도 기존 채팅·말풍선·구역 이동이 그대로인지."""

import asyncio
import os
import sys

from playwright.async_api import async_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:3100"
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "screenshots")
checks = []


def check(name, ok, detail=""):
    checks.append((name, bool(ok), detail))
    print(f"  {'PASS' if ok else 'FAIL'}  {name}{(' — ' + detail) if detail else ''}")


async def bubble(page, name):
    el = page.locator(f'[data-bubble-for="{name}"]').first
    return (await el.inner_text()).strip() if await el.count() else ""


async def main():
    async with async_playwright() as pw:
        browser = await pw.chromium.launch()
        ctx = await browser.new_context(
            viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True,
            locale="ko-KR", timezone_id="Asia/Seoul",
        )
        errs = []
        page = await ctx.new_page()
        page.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
        page.on("pageerror", lambda e: errs.append(str(e)))

        # ── / 업무실 채팅 ─────────────────────────────
        await page.goto(f"{BASE}/")
        await page.wait_for_load_state("networkidle")
        await page.get_by_role("button", name="오피스 맵").first.click()
        await page.wait_for_timeout(700)
        await page.get_by_test_id("office-chat-input").fill("봄이 산책 어때?")
        await page.get_by_test_id("office-chat-send").click()
        await page.wait_for_timeout(1600)
        body = await page.get_by_test_id("office-chat-messages").inner_text()
        check("업무실 채팅 전송·표시", "봄이 산책 어때?" in body)
        desk = await bubble(page, "대표님")
        check("대표님 말풍선 반영", "봄이" in desk, desk[:30])
        check("봄이 말풍선 유지(채팅 뒤)", bool(await bubble(page, "봄이")), (await bubble(page, "봄이"))[:20])
        await page.screenshot(path=os.path.join(OUT, "v8-mobile-office-chat-regress.png"))

        # 산책 ON 다시 켜고 회의실 이동 — 봄이 방해 없이 캐릭터만 이동
        await page.get_by_role("button", name="자동 산책 켜기").click()
        await page.wait_for_timeout(400)
        await page.get_by_role("button", name="회의실 집합").click()
        await page.wait_for_timeout(4200)
        check("회의실 집합 뒤에도 봄이 말풍선", bool(await bubble(page, "봄이")))
        tab = page.get_by_role("button", name="회의실 상세 보기").first
        check("구역 상세 버튼 정상", await tab.count() >= 1)
        await page.screenshot(path=os.path.join(OUT, "v8-mobile-office-meeting.png"))

        # ── /709 채팅 ────────────────────────────────
        await page.goto(f"{BASE}/709")
        await page.wait_for_load_state("networkidle")
        await page.wait_for_timeout(800)
        await page.get_by_test_id("room709-input").fill("봄이도 709호에 놀러왔네")
        await page.get_by_test_id("room709-send").click()
        await page.wait_for_timeout(1800)
        msgs = await page.get_by_test_id("room709-messages").inner_text()
        check("709호 채팅 전송·표시", "봄이도 709호에" in msgs)
        check("콘솔 에러 0", not errs, "; ".join(errs[:3]))

        await browser.close()

    passed = sum(1 for _, ok, _ in checks if ok)
    print(f"\n{passed}/{len(checks)} PASS")
    return 0 if passed == len(checks) else 1


sys.exit(asyncio.run(main()))
