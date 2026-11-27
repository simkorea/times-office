"""운영 배포 검증 — 709호 채팅 (실제 전송 → 말풍선 → 새로고침 유지).

Usage: python3 scripts/verify-prod.py [base_url]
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
SEND = "주말에 한강 가면 좋겠다 🌊"


def check(name, ok, detail=""):
    checks.append((name, bool(ok), detail))
    print(f"  {'PASS' if ok else 'FAIL'}  {name}{(' — ' + detail) if detail else ''}")


async def settle(page, ms=1000):
    await page.wait_for_load_state("networkidle")
    await page.evaluate("document.fonts.ready")
    await page.wait_for_timeout(ms)


async def bubbles(page):
    return await page.evaluate(
        """() => {
            const out = {};
            document.querySelectorAll('[data-bubble-for]').forEach((el) => {
                out[el.getAttribute('data-bubble-for')] = el.innerText.trim();
            });
            return out;
        }"""
    )


async def run(pw):
    browser = await pw.chromium.launch()
    errors = []

    ctx = await browser.new_context(viewport={"width": 1280, "height": 900}, device_scale_factor=2)
    page = await ctx.new_page()
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.on("pageerror", lambda e: errors.append(str(e)))

    await page.goto(BASE + "/", wait_until="domcontentloaded")
    await settle(page)
    await page.get_by_role("button", name="오피스 맵").first.click()
    await settle(page, 900)
    await page.get_by_role("button", name="709호 상세 보기").first.click()
    await settle(page, 1600)

    detail = await page.get_by_test_id("room-709-detail").inner_text()
    check("운영: / 709 상세에 저장된 대화", "709호 채팅 오픈" in detail)
    check("운영: 셔니 답장 보임", "비어 있어요" in detail)

    await page.get_by_test_id("room709-input").first.fill(SEND)
    await page.get_by_test_id("room709-send").first.click()
    await page.wait_for_timeout(2200)
    detail = await page.get_by_test_id("room-709-detail").inner_text()
    check("운영: 데스크톱에서 전송 저장", SEND in detail)

    b = await bubbles(page)
    check("운영: 셔니 말풍선 즉시 반영", SEND[:8] in b.get("셔니", ""), str(b.get("셔니")))
    await page.screenshot(path=os.path.join(OUT, "v6-prod-desktop-709.png"))

    # ── 친구 뷰 ─────────────────────────────────────────
    page2 = await ctx.new_page()
    page2.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page2.on("pageerror", lambda e: errors.append(str(e)))
    await page2.set_viewport_size({"width": 390, "height": 844})
    await page2.goto(BASE + "/709", wait_until="domcontentloaded")
    await settle(page2, 1800)

    msgs = await page2.get_by_test_id("room709-messages").first.inner_text()
    check("운영: 친구 뷰에 대표님 말 도착", SEND in msgs)
    check("운영: 친구 뷰에 셔니 답장", "비어 있어요" in msgs)
    b2 = await bubbles(page2)
    check("운영: 친구 뷰 셔니 말풍선", SEND[:8] in b2.get("셔니", ""), str(b2.get("셔니")))

    await page2.reload(wait_until="domcontentloaded")
    await settle(page2, 1800)
    msgs = await page2.get_by_test_id("room709-messages").first.inner_text()
    check("운영: 새로고침 뒤에도 유지(Blob)", SEND in msgs and "비어 있어요" in msgs)
    await page2.screenshot(path=os.path.join(OUT, "v6-prod-mobile-709.png"))
    await page2.screenshot(path=os.path.join(OUT, "v6-prod-mobile-full.png"), full_page=True)

    real = [e for e in errors if "favicon" not in e]
    check("운영: 콘솔 에러 0", len(real) == 0, " | ".join(real[:3]))

    await ctx.close()
    await browser.close()


async def main():
    async with async_playwright() as pw:
        await run(pw)
    passed = sum(1 for _, ok, _ in checks if ok)
    print(f"\n{passed}/{len(checks)} PASS")
    if passed != len(checks):
        sys.exit(1)


asyncio.run(main())
