"""Compose the v4 preview grid (mobile + desktop, 3 rows)."""

import os

from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SHOTS = os.path.join(ROOT, "screenshots")
OUT = os.path.join(SHOTS, "v4-preview-grid.png")

BG = (11, 15, 25)
LINE = (30, 41, 59)
TITLE = (241, 245, 249)
MUTED = (148, 163, 184)
ACCENT = (196, 181, 253)
GOOD = (110, 231, 183)

FONT_KO = "/usr/share/fonts/pickle-hwp/NotoSansCJKkr-Regular.otf"
FONT_BOLD = "/usr/share/fonts/pickle-hwp/NotoSansCJKkr-Bold.otf"


def font(size, bold=False):
    for path in (FONT_BOLD if bold else FONT_KO, FONT_KO):
        try:
            return ImageFont.truetype(path, size)
        except OSError:
            continue
    return ImageFont.load_default()


def load(name):
    return Image.open(os.path.join(SHOTS, name)).convert("RGB")


def framed(img, radius=14):
    mask = Image.new("L", img.size, 0)
    ImageDraw.Draw(mask).rounded_rectangle(
        (0, 0, img.size[0] - 1, img.size[1] - 1), radius=radius, fill=255
    )
    out = Image.new("RGB", img.size, BG)
    out.paste(img, (0, 0), mask)
    ImageDraw.Draw(out).rounded_rectangle(
        (0, 0, img.size[0] - 1, img.size[1] - 1), radius=radius, outline=LINE, width=1
    )
    return out


def fit(img, width, radius=12):
    w, h = img.size
    return framed(img.resize((width, round(h * width / w)), Image.LANCZOS), radius)


def main():
    margin, gap = 44, 26
    phone_w = 390
    desk_w = 880
    width = margin * 2 + phone_w + gap + desk_w

    rows = [
        (
            "① 현황판 — '실시간 동기화(기준 시각)' · 실측 값 반영",
            "v4-mobile-dashboard.png",
            "v4-desktop-dashboard.png",
        ),
        (
            "② 오피스 맵 — 옆 사무실(입주사) 존 · 데모 입주사 체험",
            "v4-mobile-office.png",
            "v4-desktop-office-neighbor.png",
        ),
        (
            "③ 지휘실 — 데모 응답 제거 · '피클 앱에서 보내세요' + 로컬 메모",
            "v4-mobile-command.png",
            "v4-desktop-command.png",
        ),
    ]

    panels = []
    for label, mobile, desk in rows:
        panels.append((label, framed(load(mobile)), fit(load(desk), desk_w)))

    head_h = 40 + 46 + 26 + 22
    body = sum(max(p[1].size[1], p[2].size[1]) + 34 for p in panels) + (len(panels) - 1) * gap
    height = head_h + body + 60 + margin

    canvas = Image.new("RGB", (width, height), BG)
    d = ImageDraw.Draw(canvas)

    glow = Image.new("RGB", (width, 520), BG)
    gd = ImageDraw.Draw(glow)
    gd.ellipse((-220, -300, 760, 320), fill=(28, 21, 54))
    gd.ellipse((width - 560, -320, width + 200, 260), fill=(11, 40, 36))
    canvas.paste(glow, (0, 0))

    y = 38
    d.text((margin, y), "타임즈 오피스 v0.4 · 실전 버전", font=font(34, True), fill=TITLE)
    y += 46
    d.text(
        (margin, y),
        "옆 사무실(건물 입주사) · 라운지 손님 · 실시간 동기화 배지 · 실측 데이터 · 지휘실 로컬 메모",
        font=font(16),
        fill=MUTED,
    )
    y += 26 + 22

    for label, left, right in panels:
        d.text((margin, y), label, font=font(15, True), fill=ACCENT)
        d.text((margin + phone_w + gap, y), "", font=font(13), fill=MUTED)
        y += 24
        canvas.paste(left, (margin, y))
        canvas.paste(right, (margin + phone_w + gap, y))
        y += max(left.size[1], right.size[1]) + gap

    d.text(
        (margin, y + 6),
        "검증 · python3 scripts/capture-v4.py → 23/23 PASS · 콘솔 에러 0 · 모바일/데스크톱 가로 오버플로 0",
        font=font(14),
        fill=GOOD,
    )

    canvas.save(OUT, optimize=True)
    print(OUT, canvas.size)


if __name__ == "__main__":
    main()
