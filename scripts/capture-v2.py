"""Capture + verify the Times Office v2 screens.

Usage: python3 scripts/capture-v2.py [base_url]
Requires: playwright (Python) chromium, server already running.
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
    await page.wait_for_timeout(650)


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


async def mobile_tab(page, label):
    await page.locator("nav").nth(1).locator("button", has_text=label).first.click()
    await page.wait_for_timeout(650)


async def main():
    errors = []
    async with async_playwright() as p:
        browser = await p.chromium.launch()

        # ══ 모바일 390x844 ══════════════════════════════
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
        await overflow(page, "mobile/dashboard")

        font_ok = await page.evaluate(
            "() => document.fonts.check('700 28px \"JetBrains Mono\"')"
        )
        check("JetBrains Mono 로드", font_ok)
        kpi_font = await page.evaluate(
            "() => { const el = document.querySelector('.kpi-num');"
            "return el ? getComputedStyle(el).fontFamily : ''; }"
        )
        check("KPI 숫자 폰트 = JetBrains Mono", "JetBrains Mono" in kpi_font, kpi_font)

        # ── Needs You 스트립
        needs = page.get_by_label("Needs You — 대표님 결정 대기")
        check("Needs You 스트립 표시", await needs.count() == 1)
        head = page.get_by_role("button", name="Needs You 접기 또는 펼치기")
        check("Needs You 기본 펼침", await head.get_attribute("aria-expanded") == "true")
        await shot(page, "v2-mobile-dashboard.png")

        await head.click()
        await page.wait_for_timeout(300)
        collapsed = await head.get_attribute("aria-expanded")
        hidden_cards = await page.get_by_role("button", name="GFA -204원", exact=False).count()
        check("Needs You 접기 동작", collapsed == "false" and hidden_cards == 0,
              f"aria-expanded={collapsed}, cards={hidden_cards}")
        await head.click()
        await page.wait_for_timeout(300)

        await page.get_by_role("button", name="GFA -204원", exact=False).first.click()
        await page.wait_for_timeout(350)
        detail_visible = await page.get_by_text("비즈머니가 -204원으로", exact=False).count()
        check("Needs You 항목 클릭 → 상세 표시", detail_visible > 0)
        await shot(page, "v2-mobile-needs.png")

        # ── 프라이버시 모드
        privacy_btn = page.locator('[data-testid="privacy-toggle"]')
        await privacy_btn.click()
        await page.wait_for_timeout(350)
        root_privacy = await page.evaluate(
            "() => document.querySelector('[data-privacy]')?.dataset.privacy"
        )
        check("프라이버시 토글 → data-privacy=on", root_privacy == "on", str(root_privacy))
        masked_phone = await page.get_by_text("010-****-5113").count()
        raw_phone = await page.get_by_text("010-****-5113", exact=True).count()
        check("전화번호 마스킹 (010-****-5113)", masked_phone > 0 and raw_phone == 0,
              f"masked={masked_phone} raw={raw_phone}")
        blurred = await page.evaluate(
            """() => {
              const notes = [...document.querySelectorAll('.p-note')];
              const blurredNotes = notes.filter(e => getComputedStyle(e).filter.includes('blur'));
              const amounts = [...document.querySelectorAll('[data-private="true"]')];
              return {notes: notes.length, blurredNotes: blurredNotes.length,
                      amounts: amounts.length,
                      sample: amounts.map(e => e.textContent).join(' ').slice(0, 60)};
            }"""
        )
        check("금액 마스킹(●●,●●●)", blurred["amounts"] > 0 and "●" in blurred["sample"],
              str(blurred["sample"]))
        check("민감 메모 블러", blurred["blurredNotes"] > 0,
              f'{blurred["blurredNotes"]}/{blurred["notes"]}개 메모 블러')
        await shot(page, "v2-mobile-privacy.png")
        await privacy_btn.click()
        await page.wait_for_timeout(250)

        # ── 지휘실 (모바일 3탭 레이아웃 유지)
        await mobile_tab(page, "지휘실")
        await shot(page, "v2-mobile-command.png")

        # ── 오피스 맵
        await mobile_tab(page, "오피스 맵")
        await overflow(page, "mobile/office")
        pulse = await page.evaluate(
            "() => document.querySelectorAll('.animate-warn-pulse').length"
        )
        check("오피스 맵 앰버 경고 점멸", pulse >= 2, f"{pulse}개")
        eyes = await page.evaluate(
            "() => document.querySelectorAll('.animate-blink-eye').length"
        )
        check("마스코트 눈 깜빡임 요소", eyes >= 4, f"{eyes}개")
        breathe = await page.evaluate(
            "() => document.querySelectorAll('.animate-breathe-char').length"
        )
        check("마스코트 호흡 모션 요소", breathe >= 2, f"{breathe}개")
        await shot(page, "v2-mobile-office.png")

        await page.get_by_label("현황판 월 상세 보기").click()
        await page.wait_for_timeout(850)
        selected = await page.evaluate(
            "() => document.querySelector('[data-selected]')?.dataset.selected"
        )
        check("현황판 월 클릭 → 상세 패널 전환", selected == "board", str(selected))
        await shot(page, "v2-mobile-office-board.png")

        await page.evaluate("window.scrollTo(0, 0)")
        await page.get_by_label("대표님 데스크 상세 보기").click()
        await page.wait_for_timeout(750)
        selected2 = await page.evaluate(
            "() => document.querySelector('[data-selected]')?.dataset.selected"
        )
        desk_text = await page.get_by_text("이번 주말 일정").count()
        check("대표님 데스크 클릭 → 상세 패널 전환", selected2 == "desk" and desk_text > 0,
              str(selected2))
        await shot(page, "v2-mobile-office-desk.png")

        # ── Needs You CTA → 지휘실 지시 프리필
        await mobile_tab(page, "현황판")
        await page.get_by_role("button", name="GFA -204원", exact=False).first.click()
        await page.wait_for_timeout(300)
        await page.get_by_role("button", name="셔니에게 충전 지시", exact=True).click()
        await page.wait_for_timeout(800)
        draft = await page.get_by_label("지시 입력").input_value()
        check("Needs You CTA → 지휘실 이동 + 지시 프리필", "GFA 비즈머니 10만원 충전" in draft, draft[:40])
        await shot(page, "v2-mobile-needs-command.png")
        await ctx.close()

        # ══ 데스크톱 1280x800 ══════════════════════════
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
        await overflow(page2, "desktop/dashboard")
        await shot(page2, "v2-desktop-dashboard.png")

        # ── ⌘K / Ctrl+K 팔레트
        await page2.keyboard.press("Control+k")
        await page2.wait_for_timeout(450)
        check("Ctrl+K → 커맨드 팔레트 열림", await page2.get_by_role("dialog").count() == 1)
        await shot(page2, "v2-desktop-palette.png")

        await page2.get_by_label("명령 입력").fill("오피스")
        await page2.wait_for_timeout(350)
        filtered = await page2.get_by_role("option").count()
        check("팔레트 검색 필터", filtered >= 1, f"{filtered}개")
        await shot(page2, "v2-desktop-palette-search.png")

        await page2.keyboard.press("Enter")
        await page2.wait_for_timeout(700)
        check("팔레트 ↵ → 오피스 맵 이동", await page2.get_by_text("타임즈 오피스 2D").count() > 0)

        # ── 오피스 맵: 현황판 월 / 대표님 데스크
        await page2.get_by_label("현황판 월 상세 보기").click()
        await page2.wait_for_timeout(600)
        await shot(page2, "v2-desktop-office-board.png")
        await page2.get_by_label("대표님 데스크 상세 보기").click()
        await page2.wait_for_timeout(500)
        check("데스크 상세(주말 일정) 표시", await page2.get_by_text("이번 주말 일정").count() > 0)
        await shot(page2, "v2-desktop-office-desk.png")

        # ── 사이드바 '빠른 명령' 버튼 → 팔레트
        await page2.get_by_label("빠른 명령 열기", exact=True).first.click()
        await page2.wait_for_timeout(400)
        check("상단/사이드바 명령 버튼 → 팔레트", await page2.get_by_role("dialog").count() == 1)
        await page2.keyboard.press("Escape")
        await page2.wait_for_timeout(250)
        check("ESC → 팔레트 닫힘", await page2.get_by_role("dialog").count() == 0)

        # ── 대시보드 → 프라이버시
        await page2.locator("aside").get_by_role("button", name="현황판").first.click()
        await page2.wait_for_timeout(500)
        await page2.locator('[data-testid="privacy-toggle"]').click()
        await page2.wait_for_timeout(400)
        await shot(page2, "v2-desktop-privacy.png")

        # ── 팔레트에서 프라이버시 끄기
        await page2.keyboard.press("Control+k")
        await page2.wait_for_timeout(400)
        await page2.get_by_role("option", name="프라이버시 모드 끄기").click()
        await page2.wait_for_timeout(350)
        off = await page2.evaluate(
            "() => document.querySelector('[data-privacy]')?.dataset.privacy"
        )
        check("팔레트 → 프라이버시 토글 실행", off == "off", str(off))

        await ctx2.close()
        await browser.close()

    print("\nconsole errors:", errors if errors else "none")
    failed = [c for c in checks if not c[1]]
    print(f"\n{len(checks) - len(failed)}/{len(checks)} checks passed")
    for name, ok, detail in checks:
        if not ok:
            print(f"  FAILED: {name} {detail}")


asyncio.run(main())
