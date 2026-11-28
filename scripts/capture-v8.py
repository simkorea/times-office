"""Capture + verify Times Office v0.8 (봄이 강아지 캐릭터).

Checks
  · /        : 봄이 스프라이트 로드 · 이름표 · 짧은 말풍선 · 자유 산책 · 쓰다듬기 반응 ·
               산책 OFF 시 자기 자리로 복귀 · 기존 채팅/탭/구역 기능 유지 · 콘솔 에러 0
  · /709     : 봄이 렌더 · 쓰다듬기 반응 · 기존 기능 유지
  · 모바일(390)·데스크톱(1280) 가로 오버플로 0

Usage: python3 scripts/capture-v8.py [base_url]
"""

import asyncio
import os
import sys

from playwright.async_api import async_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:3100"
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "screenshots")
os.makedirs(OUT, exist_ok=True)

LINES = [
    "대표님 보고 싶었어요! ❤️", "꼬리 살랑살랑~ 🐾", "간식 주시면 뽀뽀! 😘",
    "배 긁어주세요~ 헤헤", "셔니 언니 뭐해? 🐾", "플타 일 열심히 해!",
    "나 예쁘죠? 💕", "산책 가자아~ 멍!", "오늘도 파이팅! 🐾",
    "부비부비~ 좋아해요 ❤️", "멍멍! 여기 있어요 🐾", "대표님 최고! 💖",
    "안아줘요~ 🥰", "나 잘했죠? 칭찬해줘 💕", "심심해요… 놀아줘요 🐾",
    "헥헥헥 신난다! 🎾", "냄새 맡으러 갈래요 🐽", "뽀뽀 쪽! 😘",
    "오늘 간식 뭐예요? 🍖", "손! 하면 이거예요 🐾", "대표님 옆에 있을래요 ❤️",
    "뒹굴뒹굴~ 🐶", "꼬리 흔들흔들~ 💕", "같이 놀아요! 멍!",
    "플타도 셔니도 사랑해요 ❤️", "대표님 웃는 얼굴 좋아요 💗",
    "쿨쿨... 💤", "신난다! 🐾",
]
PATS = [
    "헥헥! 좋아요 🐾", "꼬리 살랑살랑~ ❤️", "한 번 더요! 뽀뽀 😘", "부비부비~ 💕",
    "대표님 손 최고! 🐾", "배도 긁어주세요~ 헤헤", "눈 감고 행복해요 💗",
    "더 쓰다듬어 주세요 🥰", "멍! 사랑해요 ❤️", "여기 긁어주세요~ 🐾",
    "아이 좋아~ 💖", "쪽쪽! 😘",
]

checks = []


def check(name, ok, detail=""):
    checks.append((name, bool(ok), detail))
    print(f"  {'PASS' if ok else 'FAIL'}  {name}{(' — ' + detail) if detail else ''}")


async def settle(page, ms=900):
    await page.wait_for_load_state("networkidle")
    await page.evaluate("document.fonts.ready")
    await page.wait_for_timeout(ms)


async def open_office(page):
    btn = page.get_by_role("button", name="오피스 맵").first
    if await btn.count() == 0:
        btn = page.get_by_text("오피스 맵", exact=True).first
    if await btn.count():
        await btn.click()
        await page.wait_for_timeout(700)


async def bubble(page, name):
    el = page.locator(f'[data-bubble-for="{name}"]').first
    if await el.count() == 0:
        return ""
    return (await el.inner_text()).strip()


async def bomi_box(page):
    btn = page.get_by_role("button", name="봄이 쓰다듬기").first
    if await btn.count() == 0:
        return None
    return await btn.bounding_box()


async def shot_near(page, box, path, pad=90):
    """봄이 주변을 확대 캡처 — 스프라이트 테두리·얼굴 확인용"""
    if not box:
        return
    clip = {
        "x": max(0, box["x"] - pad),
        "y": max(0, box["y"] - pad * 1.4),
        "width": box["width"] + pad * 2,
        "height": box["height"] + pad * 2,
    }
    await page.screenshot(path=path, clip=clip)


async def overflow(page, label):
    w = await page.evaluate(
        "() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth })"
    )
    check(f"가로 오버플로 0 ({label})", w["sw"] <= w["cw"] + 1, f"{w['sw']} / {w['cw']}")


async def bomi_checks(page, label, map_shot):
    """두 화면 공통 봄이 검증"""
    imgs = page.locator('img[src="/images/bomi.png"]')
    n = await imgs.count()
    loaded = 0
    if n:
        loaded = await imgs.first.evaluate("el => el.complete && el.naturalWidth")
    check(f"봄이 스프라이트 로드 ({label})", n >= 1 and loaded > 0, f"img {n} · naturalWidth {loaded}")

    tag = page.get_by_text("봄이", exact=True)
    check(f"이름표 '봄이' 표시 ({label})", await tag.count() >= 1, f"{await tag.count()}개")

    text = await bubble(page, "봄이")
    check(f"봄이 짧은 말풍선 ({label})", text in LINES, text or "없음")

    box0 = await bomi_box(page)
    shiny_box = await page.get_by_role("button", name="셔니 상세 보기").first.bounding_box()
    smaller = (
        bool(box0 and shiny_box)
        and box0["height"] <= shiny_box["height"]
        and box0["height"] >= shiny_box["height"] * 0.75
    )
    check(
        f"봄이 크기 — 셔니보다 살짝 아담 ({label})",
        smaller,
        f"봄이 {box0['height']:.0f}px / 셔니 {shiny_box['height']:.0f}px" if box0 and shiny_box else "없음",
    )

    if map_shot:
        await page.screenshot(path=map_shot, full_page=False)

    # 쓰다듬기 → 반가운 반응 + 폴짝
    if box0:
        await shot_near(page, box0, os.path.join(OUT, f"v8-{label}-bomi-close.png"))
        btn = page.get_by_role("button", name="봄이 쓰다듬기").first
        await btn.click()
        await page.wait_for_timeout(260)
        pat = await bubble(page, "봄이")
        check(f"봄이 쓰다듬기 반응 ({label})", pat in PATS, pat or "없음")
        hop = await page.evaluate(
            """() => {
                const img = document.querySelector('img[src="/images/bomi.png"]');
                if (!img) return '';
                const a = getComputedStyle(img).animationName;
                const cheer = document.querySelector('[data-bubble-for="봄이"]')?.closest('div')?.parentElement;
                return a + '|' + Boolean(document.querySelector('.animate-cheer'));
            }"""
        )
        check(f"쓰다듬으면 폴짝 모션 ({label})", hop.startswith("pet-hop") or "|true" in hop, hop)
        b2 = await bomi_box(page)
        await shot_near(page, b2, os.path.join(OUT, f"v8-{label}-bomi-pat.png"))

    # 자유 산책 — 12초 사이 위치가 바뀐다
    await page.wait_for_timeout(200)
    a = await bomi_box(page)
    await page.wait_for_timeout(12000)
    b = await bomi_box(page)
    moved = bool(a and b) and (abs(a["x"] - b["x"]) > 2 or abs(a["y"] - b["y"]) > 2)
    detail = ""
    if a and b:
        detail = f"({a['x']:.0f},{a['y']:.0f}) → ({b['x']:.0f},{b['y']:.0f})"
    check(f"봄이 자유 산책 이동 ({label})", moved, detail)
    if map_shot:
        await page.screenshot(path=map_shot.replace(".png", "-walk.png"), full_page=False)

    # 말풍선이 거의 쉬지 않고 바뀐다 — 6초 안에 새 대사
    first = await bubble(page, "봄이")
    changed = first
    for _ in range(8):
        await page.wait_for_timeout(1000)
        changed = await bubble(page, "봄이")
        if changed and changed != first:
            break
    check(
        f"봄이 말풍선 자주 바뀜 ({label})",
        bool(changed) and changed != first,
        f"{first[:16]} → {(changed or '없음')[:16]}",
    )
    # 걷기 모션 — 통통 튀는 bomi-walk 애니메이션
    anim = await page.evaluate(
        """() => {
            const img = document.querySelector('img[src="/images/bomi.png"]');
            return img ? getComputedStyle(img).animationName : '';
        }"""
    )
    check(
        f"봄이 통통 모션 ({label})",
        anim in ("bomi-idle", "bomi-walk", "pet-hop"),
        anim or "없음",
    )


async def run(browser, mobile):
    label = "mobile" if mobile else "desktop"
    ctx_args = dict(viewport={"width": 390 if mobile else 1280, "height": 844 if mobile else 900}, locale="ko-KR", timezone_id="Asia/Seoul")
    if mobile:
        ctx_args.update(is_mobile=True, has_touch=True)
    ctx = await browser.new_context(**ctx_args)
    errors = []

    # ── / (대표님 화면) ────────────────────────────────
    print(f"\n[{label}] / 오피스 맵")
    page = await ctx.new_page()
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.on("pageerror", lambda e: errors.append(str(e)))
    await page.goto(f"{BASE}/")
    await settle(page)
    await open_office(page)
    await page.get_by_test_id("office-map").scroll_into_view_if_needed()
    await page.wait_for_timeout(400)

    await bomi_checks(page, label, os.path.join(OUT, f"v8-{label}-office-map.png"))

    # 기존 기능 — 채팅 입력·구역 탭·말풍선
    check("업무실 채팅 입력창 유지", await page.get_by_test_id("office-chat-input").count() >= 1)
    tabs = page.locator('[data-selected] button')
    check("구역 탭 유지 (8개)", await tabs.count() >= 8, f"{await tabs.count()}개")
    check("셔니 말풍선 유지", bool(await bubble(page, "셔니")), (await bubble(page, "셔니"))[:24])
    check("플타 말풍선 유지", bool(await bubble(page, "플타")), (await bubble(page, "플타"))[:24])

    # 산책 OFF → 봄이가 자기 자리로
    before = await bomi_box(page)
    await page.get_by_role("button", name="모두 자리로").click()
    await page.wait_for_timeout(3200)
    sleep_line = await bubble(page, "봄이")
    check("산책 OFF 시 봄이 대기 말풍선", "쿨쿨" in sleep_line, sleep_line)
    after = await bomi_box(page)
    check("산책 OFF 시 봄이 자기 자리 이동",
          bool(before and after) and (abs(before["y"] - after["y"]) > 2 or abs(before["x"] - after["x"]) > 2),
          f"({after['x']:.0f},{after['y']:.0f})" if after else "없음")
    await page.screenshot(path=os.path.join(OUT, f"v8-{label}-office-rest.png"))
    check(f"콘솔 에러 0 (/{label})", not errors, "; ".join(errors[:3]))
    await overflow(page, f"/ {label}")
    await page.close()

    # ── /709 (위시현 초대 뷰) ─────────────────────────
    print(f"[{label}] /709 초대 뷰")
    errors2 = []
    page = await ctx.new_page()
    page.on("console", lambda m: errors2.append(m.text) if m.type == "error" else None)
    page.on("pageerror", lambda e: errors2.append(str(e)))
    await page.goto(f"{BASE}/709")
    await settle(page)
    await page.get_by_test_id("friend-map").scroll_into_view_if_needed()
    await page.wait_for_timeout(400)
    await bomi_checks(page, f"{label}-709", os.path.join(OUT, f"v8-{label}-709-map.png"))
    check("709 채팅 입력창 유지", await page.get_by_test_id("room709-chat").count() >= 1)
    check(f"콘솔 에러 0 (/709 {label})", not errors2, "; ".join(errors2[:3]))
    await overflow(page, f"/709 {label}")
    await page.close()
    await ctx.close()


async def main():
    async with async_playwright() as pw:
        browser = await pw.chromium.launch()
        await run(browser, True)
        await run(browser, False)
        await browser.close()

    print("\n" + "=" * 56)
    passed = sum(1 for _, ok, _ in checks if ok)
    print(f"{passed}/{len(checks)} PASS")
    for name, ok, detail in checks:
        if not ok:
            print(f"  FAIL  {name} — {detail}")
    return 0 if passed == len(checks) else 1


sys.exit(asyncio.run(main()))
