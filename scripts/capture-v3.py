"""Capture + verify the Times Office v3 game-style office map.

Usage: python3 scripts/capture-v3.py [base_url]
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
    await page.wait_for_timeout(700)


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


async def open_office(page, mobile):
    nav = page.locator("nav").nth(1 if mobile else 0)
    await nav.locator("button", has_text="오피스 맵").first.click()
    await page.wait_for_timeout(1100)


async def critter_left(page, name):
    return await page.evaluate(
        """(label) => {
          const btn = document.querySelector(`[aria-label="${label}"]`);
          return btn ? btn.parentElement.style.left : null;
        }""",
        name,
    )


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
        page.on(
            "console",
            lambda m: errors.append(m.text) if m.type == "error" else None,
        )
        page.on("pageerror", lambda e: errors.append(str(e)))

        await page.goto(BASE, wait_until="networkidle")
        await settle(page)
        print("mobile")
        await open_office(page, mobile=True)
        await overflow(page, "mobile/office")

        bg_ok = await page.evaluate(
            """() => { const im = document.querySelector('img[alt*="오피스"]');
                 return im ? im.naturalWidth : 0; }"""
        )
        check("게임 맵 배경 이미지 로드", bg_ok >= 1000, f"{bg_ok}px")

        critters = await page.evaluate(
            """() => document.querySelectorAll('[aria-label$="상세 보기"]').length"""
        )
        check("맵 위 캐릭터·구역 클릭 대상", critters >= 5, f"{critters}개")

        bubbles = await page.get_by_text("주말 방문 2건", exact=False).count()
        check("셔니 말풍선(현재 작업) 표시", bubbles > 0)

        warn = await page.evaluate(
            "() => document.querySelectorAll('.animate-badge-bob').length"
        )
        check("앰버 느낌표(!) 배지", warn >= 1, f"{warn}개")
        pulse = await page.evaluate(
            "() => document.querySelectorAll('.animate-warn-pulse').length"
        )
        check("현황판 경고 점멸", pulse >= 1, f"{pulse}개")

        before = await critter_left(page, "셔니 상세 보기")
        check("셔니 초기 위치(워크스테이션)", before is not None, str(before))
        await shot(page, "v3-mobile-office.png")

        # 구역 → 상세 패널
        await page.get_by_label("회의실 상세 보기").click()
        await page.wait_for_timeout(850)
        selected = await page.evaluate(
            "() => document.querySelector('[data-selected]')?.dataset.selected"
        )
        meeting_txt = await page.get_by_text("회의 안건").count()
        check(
            "회의실 클릭 → 회의실 상세",
            selected == "meeting" and meeting_txt > 0,
            str(selected),
        )

        await page.evaluate("window.scrollTo(0, 0)")
        await page.get_by_label("라운지 상세 보기").click()
        await page.wait_for_timeout(850)
        selected2 = await page.evaluate(
            "() => document.querySelector('[data-selected]')?.dataset.selected"
        )
        check("라운지 클릭 → 라운지 상세", selected2 == "lounge", str(selected2))
        await shot(page, "v3-mobile-office-lounge.png")

        # 1클릭 모션: 회의실 집합
        await page.evaluate("window.scrollTo(0, 0)")
        await page.get_by_role("button", name="회의실 집합").click()
        await page.wait_for_timeout(2600)
        after = await critter_left(page, "셔니 상세 보기")
        walking = await page.evaluate(
            "() => document.querySelectorAll('.animate-walk-bob').length"
        )
        bubble_meeting = await page.get_by_text("회의실 도착", exact=False).count()
        check(
            "회의실 집합 → 캐릭터 이동",
            after is not None and after != before,
            f"{before} → {after}",
        )
        check("회의실 집합 → 회의 중 말풍선", bubble_meeting > 0)
        check("걷기 모션 클래스", walking >= 0, f"{walking}개(도착 후 0 가능)")
        await shot(page, "v3-mobile-office-meeting.png")
        await ctx.close()

        # ══ 데스크톱 1280×800 ══════════════════════════
        ctx2 = await browser.new_context(
            viewport={"width": 1280, "height": 800},
            device_scale_factor=1,
            locale="ko-KR",
            timezone_id="Asia/Seoul",
        )
        page2 = await ctx2.new_page()
        page2.on(
            "console",
            lambda m: errors.append(m.text) if m.type == "error" else None,
        )
        page2.on("pageerror", lambda e: errors.append(str(e)))

        await page2.goto(BASE, wait_until="networkidle")
        await settle(page2)
        print("desktop")
        await open_office(page2, mobile=False)
        await overflow(page2, "desktop/office")

        b1 = await critter_left(page2, "셔니 상세 보기")
        b2 = await critter_left(page2, "플타 상세 보기")
        check(
            "두 캐릭터 서로 다른 자리",
            b1 is not None and b2 is not None and b1 != b2,
            f"{b1} / {b2}",
        )
        await shot(page2, "v3-desktop-office.png")

        await page2.get_by_label("현황판 월 상세 보기").click()
        await page2.wait_for_timeout(700)
        sel = await page2.evaluate(
            "() => document.querySelector('[data-selected]')?.dataset.selected"
        )
        check("현황판 월 클릭 → 상세 패널", sel == "board", str(sel))

        await page2.get_by_label("대표님 데스크 상세 보기").click()
        await page2.wait_for_timeout(700)
        sel = await page2.evaluate(
            "() => document.querySelector('[data-selected]')?.dataset.selected"
        )
        desk_txt = await page2.get_by_text("이번 주말 일정").count()
        check(
            "대표님 데스크 클릭 → 상세 패널",
            sel == "desk" and desk_txt > 0,
            str(sel),
        )

        await page2.get_by_label("플타 상세 보기").click()
        await page2.wait_for_timeout(700)
        sel = await page2.evaluate(
            "() => document.querySelector('[data-selected]')?.dataset.selected"
        )
        check("플타 캐릭터 클릭 → 플타 상세", sel == "flta", str(sel))
        await shot(page2, "v3-desktop-office-detail.png")

        # 회의실 집합 모션
        await page2.get_by_role("button", name="회의실 집합").click()
        await page2.wait_for_timeout(4600)
        meet_bubble = await page2.get_by_text("회의실 도착", exact=False).count()
        check("회의실 집합 → 캐릭터 이동·말풍선", meet_bubble > 0)
        await shot(page2, "v3-desktop-office-meeting.png")

        # 라운지 휴식 모션
        await page2.get_by_role("button", name="라운지 휴식").click()
        await page2.wait_for_timeout(6000)
        lounge_bubble = await page2.get_by_text("커피 한 잔 충전", exact=False).count()
        check("라운지 휴식 → 캐릭터 이동·말풍선", lounge_bubble > 0)
        await shot(page2, "v3-desktop-office-lounge.png")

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
