"""Capture + verify Times Office v0.5 (709호 위시현 입주 · /709 친구 초대 뷰).

Checks
  · /            : 709호 방·입주 배지·위시현 캐릭터, '402호' 표기 없음, 709호 상세 패널
  · /709         : 대표님 내부 메뉴·수치 미노출, 공개 현황판, 셋이 걷기, 구역 클릭·모션 버튼
  · 모바일(390)·데스크톱(1280) 가로 오버플로 0 · 콘솔 에러 0

Usage: python3 scripts/capture-v5.py [base_url]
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


async def left_of(page, label):
    el = page.locator(f'[aria-label="{label}"]')
    if await el.count() == 0:
        return None
    return await el.evaluate(
        "n => n.closest('div[style*=\"left\"]')?.style.left || n.parentElement.style.left || ''"
    )


async def run(pw):
    browser = await pw.chromium.launch()
    errors = []

    # ── 1) 대표님 화면 (데스크톱) ─────────────────────────
    ctx = await browser.new_context(viewport={"width": 1280, "height": 900}, device_scale_factor=2)
    page = await ctx.new_page()
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.on("pageerror", lambda e: errors.append(str(e)))

    await page.goto(BASE + "/", wait_until="domcontentloaded")
    await settle(page)
    await page.get_by_role("button", name="오피스 맵").first.click()
    await settle(page, 1200)

    body = await page.inner_text("body")
    check("대표님 맵: 709호 표기", "709호" in body)
    check("대표님 맵: 402호 표기 없음", "402호" not in body)
    check("대표님 맵: 위시현 입주 표기", "위시현" in body)
    check("대표님 맵: 입주 완료 배지", "입주 완료" in body)
    await page.screenshot(path=os.path.join(OUT, "v5-desktop-office-709.png"))

    await page.get_by_role("button", name="709호 상세 보기").first.click()
    await settle(page, 700)
    body = await page.inner_text("body")
    check("709 상세: 입주자·핸들", "입주자 · 위시현" in body and "@wisihyeon7" in body)
    check("709 상세: 친한 사이", "친한 사이" in body)
    check("709 상세: 가능 협업", "가능한 협업" in body and "여행 계획" in body)
    check("709 상세: 대기 2명", "강대경" in body and "김기범" in body)
    await page.screenshot(path=os.path.join(OUT, "v5-desktop-office-709-detail.png"))
    await overflow(page, "desktop /")

    # ── 2) 친구 초대 뷰 (데스크톱) ────────────────────────
    page2 = await ctx.new_page()
    page2.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page2.on("pageerror", lambda e: errors.append(str(e)))
    await page2.goto(BASE + "/709", wait_until="domcontentloaded")
    await settle(page2, 1400)

    body2 = await page2.inner_text("body")
    check("/709 헤더", "타임즈 오피스 · 709호" in body2 and "위시현 님 초대 뷰" in body2)
    check("/709 공유 범위 문구", "공유 범위: 친한 사이" in body2)
    check("/709 내부 메뉴 없음", all(k not in body2 for k in ["지휘실", "Needs You", "프라이버시 모드", "⌘K"]))
    check("/709 광고비·고객 수치 없음", all(k not in body2 for k in ["98,324", "23,361", "126,749", "박재현", "추교연", "오늘 소진"]))
    check("/709 공개 현황판 문구", "타임즈 오피스 709호 OPEN" in body2.replace("\n", " "))
    check("/709 위시현 입주 카드", "입주자 · 위시현" in body2 or "위시현" in body2)
    check("/709 세 캐릭터", all(k in body2 for k in ["셔니", "플타", "위시현"]))
    await page2.screenshot(path=os.path.join(OUT, "v5-desktop-709.png"))

    # 캐릭터·구역 클릭 + 1클릭 모션
    before = await left_of(page2, "셔니 상세 보기")
    await page2.get_by_role("button", name="회의실 집합").click()
    await page2.wait_for_timeout(4200)
    after = await left_of(page2, "셔니 상세 보기")
    check("회의실 집합: 셔니 이동", before != after, f"{before} → {after}")
    await page2.screenshot(path=os.path.join(OUT, "v5-desktop-709-meeting.png"))

    await page2.get_by_role("button", name="라운지 상세 보기").click()
    await settle(page2, 600)
    body2 = await page2.inner_text("body")
    check("/709 라운지 패널", "카라멜 소파" in body2)
    await page2.get_by_role("button", name="위시현 상세 보기").click()
    await settle(page2, 600)
    body2 = await page2.inner_text("body")
    check("/709 위시현 상세", "709호 입주" in body2 and "여행 계획" in body2)
    await overflow(page2, "desktop /709")
    await ctx.close()

    # ── 3) 모바일 ────────────────────────────────────────
    m = await browser.new_context(
        viewport={"width": 390, "height": 844}, device_scale_factor=2, is_mobile=True, has_touch=True
    )
    mp = await m.new_page()
    mp.on("console", lambda msg: errors.append(msg.text) if msg.type == "error" else None)
    mp.on("pageerror", lambda e: errors.append(str(e)))
    await mp.goto(BASE + "/709", wait_until="domcontentloaded")
    await settle(mp, 1400)
    await mp.screenshot(path=os.path.join(OUT, "v5-mobile-709.png"))
    await overflow(mp, "mobile /709")
    mb = await mp.inner_text("body")
    check("모바일 /709 텍스트", "위시현" in mb and "회의실" in mb)

    await mp.goto(BASE + "/", wait_until="domcontentloaded")
    await settle(mp, 900)
    await mp.get_by_role("button", name="오피스 맵").last.click()
    await settle(mp, 1200)
    await mp.screenshot(path=os.path.join(OUT, "v5-mobile-office-709.png"))
    await overflow(mp, "mobile /")
    await mp.get_by_role("button", name="709호 상세 보기").first.click()
    await settle(mp, 800)
    await mp.screenshot(path=os.path.join(OUT, "v5-mobile-office-709-detail.png"))
    mbb = await mp.inner_text("body")
    check("모바일 709 상세", "@wisihyeon7" in mbb and "친한 사이" in mbb)

    await m.close()
    await browser.close()

    real_errors = [e for e in errors if "favicon" not in e and "404" not in e]
    check("콘솔 에러 0", len(real_errors) == 0, "; ".join(real_errors[:3]))


async def main():
    async with async_playwright() as pw:
        await run(pw)
    passed = sum(1 for _, ok, _ in checks if ok)
    print(f"\n{passed}/{len(checks)} PASS")
    if passed != len(checks):
        for n, ok, d in checks:
            if not ok:
                print(f"  FAIL: {n} {d}")
        sys.exit(1)


if __name__ == "__main__":
    asyncio.run(main())
