"""Compose the v3 preview grid (mobile + desktop + map detail crops)."""

import os

from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SHOTS = os.path.join(ROOT, "screenshots")
OUT = os.path.join(SHOTS, "v3-preview-grid.png")

BG = (11, 15, 25)
LINE = (30, 41, 59)
TITLE = (241, 245, 249)
MUTED = (148, 163, 184)
ACCENT = (196, 181, 253)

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
    desk_w = 900
    width = margin * 2 + phone_w + gap + desk_w

    phone = framed(load("v3-mobile-office.png"))
    desk = fit(load("v3-desktop-office.png"), desk_w)

    crop_w = (desk_w - gap) // 2
    meeting = load("v3-desktop-office-meeting.png").crop((281, 154, 850, 583))
    lounge = load("v3-desktop-office-lounge.png").crop((281, 154, 850, 583))
    meeting = fit(meeting, crop_w)
    lounge = fit(lounge, crop_w)

    right_h = desk.size[1] + 24 + 18 + meeting.size[1]
    body_h = max(phone.size[1], right_h)

    height = 40 + 46 + 26 + 30 + 26 + body_h + margin
    canvas = Image.new("RGB", (width, height), BG)
    d = ImageDraw.Draw(canvas)

    glow = Image.new("RGB", (width, 480), BG)
    gd = ImageDraw.Draw(glow)
    gd.ellipse((-220, -300, 760, 300), fill=(28, 21, 54))
    gd.ellipse((width - 560, -320, width + 200, 240), fill=(11, 40, 36))
    canvas.paste(glow, (0, 0))

    y = 38
    d.text((margin, y), "타임즈 오피스 · 3차 업그레이드", font=font(34, True), fill=TITLE)
    y += 46
    d.text(
        (margin, y),
        "게임형 탑다운 오피스 맵 — 생성 배경 · 걷는 클레이 캐릭터 · 1클릭 모션(모두 자리로 / 회의실 집합 / 라운지 휴식)",
        font=font(16),
        fill=MUTED,
    )
    y += 26 + 30

    d.text((margin, y), "모바일 390×844", font=font(15, True), fill=ACCENT)
    d.text(
        (margin + phone_w + gap, y),
        "데스크톱 1280×800 · 맵 확대(회의실 집합 / 라운지 휴식)",
        font=font(15, True),
        fill=ACCENT,
    )
    y += 26

    canvas.paste(phone, (margin, y))
    rx = margin + phone_w + gap
    canvas.paste(desk, (rx, y))
    dy = y + desk.size[1] + 24
    canvas.paste(meeting, (rx, dy))
    canvas.paste(lounge, (rx + crop_w + gap, dy))

    canvas.save(OUT, optimize=True)
    print(OUT, canvas.size)


if __name__ == "__main__":
    main()
