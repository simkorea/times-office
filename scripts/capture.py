"""Capture the Times Office prototype screens for review.

Usage: python3 scripts/capture.py [base_url]
Requires: playwright (Python) with chromium installed.
"""

import asyncio
import os
import sys

from playwright.async_api import async_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:3100"
OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "screenshots")
os.makedirs(OUT, exist_ok=True)


async def settle(page):
    await page.wait_for_load_state("networkidle")
    await page.evaluate("document.fonts.ready")
    await page.wait_for_timeout(700)


async def metrics(page, label):
    m = await page.evaluate(
        "() => ({sw: document.documentElement.scrollWidth,"
        " cw: document.documentElement.clientWidth,"
        " sh: document.documentElement.scrollHeight,"
        " ch: document.documentElement.clientHeight})"
    )
    over = m["sw"] > m["cw"]
    print(f"  [{label}] {m['cw']}x{m['ch']} scrollW={m['sw']} overflowX={over}")
    return over


async def click_tab(page, label, mobile):
    scope = page.locator("nav").nth(1) if mobile else page.locator("aside")
    await scope.locator("button", has_text=label).first.click()
    await page.wait_for_timeout(650)


async def main():
    errors = []
    async with async_playwright() as p:
        browser = await p.chromium.launch()

        # ── mobile 390x844 ─────────────────────────────
        ctx = await browser.new_context(
            viewport={"width": 390, "height": 844},
            device_scale_factor=1,
            locale="ko-KR",
            timezone_id="Asia/Seoul",
        )
        page = await ctx.new_page()
        page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
        page.on("pageerror", lambda e: errors.append(str(e)))

        await page.goto(BASE, wait_until="networkidle")
        await settle(page)
        print("mobile")
        await metrics(page, "dashboard")
        await page.screenshot(path=os.path.join(OUT, "mobile-dashboard.png"))

        await click_tab(page, "지휘실", mobile=True)
        await metrics(page, "command")
        await page.screenshot(path=os.path.join(OUT, "mobile-command.png"))

        # interactive proof: send a command to 셔니 and wait for the reply
        await page.get_by_label("지시 입력").fill("주말 방문 준비물 체크리스트 지금 올려줘")
        await page.get_by_label("지시 전송").click()
        await page.wait_for_timeout(2200)
        await page.screenshot(path=os.path.join(OUT, "mobile-command-sent.png"))

        await click_tab(page, "오피스 맵", mobile=True)
        await metrics(page, "office")
        await page.screenshot(path=os.path.join(OUT, "mobile-office.png"))

        # clicking 플타 shows its detail (character is continuously animated → force)
        await page.get_by_label("플타 상태 보기").click(force=True)
        await page.wait_for_timeout(600)
        await page.screenshot(path=os.path.join(OUT, "mobile-office-flta.png"))
        await ctx.close()

        # ── desktop 1280x800 ───────────────────────────
        ctx2 = await browser.new_context(
            viewport={"width": 1280, "height": 800},
            device_scale_factor=1,
            locale="ko-KR",
            timezone_id="Asia/Seoul",
        )
        page2 = await ctx2.new_page()
        page2.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
        page2.on("pageerror", lambda e: errors.append(str(e)))

        await page2.goto(BASE, wait_until="networkidle")
        await settle(page2)
        print("desktop")
        await metrics(page2, "dashboard")
        await page2.screenshot(path=os.path.join(OUT, "desktop-dashboard.png"))

        await click_tab(page2, "지휘실", mobile=False)
        await page2.screenshot(path=os.path.join(OUT, "desktop-command.png"))

        await click_tab(page2, "오피스 맵", mobile=False)
        await page2.screenshot(path=os.path.join(OUT, "desktop-office.png"))

        await ctx2.close()
        await browser.close()

    print("console errors:", errors if errors else "none")
    for f in sorted(os.listdir(OUT)):
        path = os.path.join(OUT, f)
        print(f"  {f}  {os.path.getsize(path) // 1024} KB")


asyncio.run(main())
