"""Compose the v2 preview grid from the captured screenshots."""

import os

from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SHOTS = os.path.join(ROOT, "screenshots")
OUT = os.path.join(SHOTS, "v2-preview-grid.png")

BG = (11, 15, 25)
LINE = (30, 41, 59)
TITLE = (241, 245, 249)
MUTED = (148, 163, 184)
ACCENT = (196, 181, 253)

FONT_KO = "/usr/share/fonts/pickle-hwp/NotoSansCJKkr-Regular.otf"
FONT_MONO = "/usr/share/fonts/pickle-hwp/NotoSansMonoCJKkr-Regular.otf"


def font(size, mono=False):
    path = FONT_MONO if mono else FONT_KO
    try:
        return ImageFont.truetype(path, size)
    except OSError:
        return ImageFont.load_default()


def load(name):
    return Image.open(os.path.join(SHOTS, name)).convert("RGB")


def framed(img, radius=14):
    """rounded corners + 1px border"""
    from PIL import ImageDraw as D

    mask = Image.new("L", img.size, 0)
    D.Draw(mask).rounded_rectangle(
        (0, 0, img.size[0] - 1, img.size[1] - 1), radius=radius, fill=255
    )
    out = Image.new("RGB", img.size, BG)
    out.paste(img, (0, 0), mask)
    D.Draw(out).rounded_rectangle(
        (0, 0, img.size[0] - 1, img.size[1] - 1),
        radius=radius,
        outline=LINE,
        width=1,
    )
    return out


def label(draw, xy, text, size=15, color=MUTED, mono=False):
    draw.text(xy, text, font=font(size, mono), fill=color)


def main():
    mobiles = [
        ("v2-mobile-dashboard.png", "모바일 · 현황판 — Needs You 스트립"),
        ("v2-mobile-office.png", "모바일 · 오피스 맵 — 경고 점멸"),
        ("v2-mobile-privacy.png", "모바일 · 프라이버시 모드"),
    ]
    phone_w = 390
    gap = 24
    margin = 40
    width = margin * 2 + phone_w * 3 + gap * 2

    m_imgs = [(framed(load(n)), cap) for n, cap in mobiles]
    desk = framed(load("v2-desktop-dashboard.png"))
    desk_w = width - margin * 2
    desk_h = round(desk.size[1] * desk_w / desk.size[0])
    desk = desk.resize((desk_w, desk_h), Image.LANCZOS)

    office = framed(load("v2-desktop-office-board.png"))
    office = office.resize((desk_w, desk_h), Image.LANCZOS)

    # 디테일 크롭: 커맨드 팔레트 모달 / 대표님 데스크 패널
    detail_h = 520
    pal = load("v2-desktop-palette.png").crop((352, 92, 928, 548))
    pal = pal.resize(
        (round(pal.size[0] * detail_h / pal.size[1]), detail_h), Image.LANCZOS
    )
    desk_panel = load("v2-desktop-office-desk.png").crop((858, 150, 1252, 700))
    desk_panel = desk_panel.resize(
        (
            round(desk_panel.size[0] * detail_h / desk_panel.size[1]),
            detail_h,
        ),
        Image.LANCZOS,
    )
    pair = [framed(pal, 12), framed(desk_panel, 12)]
    pair_w = pair[0].size[0] + pair[1].size[0] + gap

    heights = [
        42,  # title
        22,  # subtitle
        30,  # spacer
        22,  # row1 caption
        12,
        844,
        46,
        22,  # row2 caption
        12,
        desk_h,
        46,
        22,  # row3 caption
        12,
        desk_h,
        46,
        22,  # row4 caption
        12,
        detail_h,
        margin,
    ]
    height = sum(heights)

    canvas = Image.new("RGB", (width, height), BG)
    d = ImageDraw.Draw(canvas)

    # 배경 글로우
    glow = Image.new("RGB", (width, 420), BG)
    gd = ImageDraw.Draw(glow)
    gd.ellipse(
        (-160, -240, 620, 240), fill=(24, 18, 46)
    )
    gd.ellipse(
        (width - 460, -260, width + 160, 200), fill=(12, 34, 32)
    )
    canvas.paste(glow, (0, 0))

    y = 34
    d.text((margin, y), "타임즈 오피스 · 2차 업그레이드", font=font(34), fill=TITLE)
    y += 46
    d.text(
        (margin, y),
        "Needs You · 프라이버시 모드 · 글래스모피즘 + JetBrains Mono · 오피스 맵 인터랙션 · ⌘K 커맨드 팔레트",
        font=font(16),
        fill=MUTED,
    )
    y += 22 + 30

    label(d, (margin, y), "모바일 390×844")
    y += 22 + 12
    x = margin
    for im, cap in m_imgs:
        canvas.paste(im, (x, y))
        label(d, (x + 4, y + 844 + 10), cap, size=14, color=MUTED)
        x += phone_w + gap
    y += 844 + 46

    label(d, (margin, y), "데스크톱 1280×800 · 현황판 — Needs You + 글래스 카드 + 고정폭 숫자")
    y += 22 + 12
    canvas.paste(desk, (margin, y))
    y += desk_h + 46

    label(d, (margin, y), "데스크톱 1280×800 · 오피스 맵 — 현황판 월 상세")
    y += 22 + 12
    canvas.paste(office, (margin, y))
    y += desk_h + 46

    label(d, (margin, y), "디테일 · ⌘K 커맨드 팔레트 / 대표님 데스크 일정 패널")
    y += 22 + 12
    x = margin + (desk_w - pair_w) // 2
    for im in pair:
        canvas.paste(im, (x, y))
        x += im.size[0] + gap

    canvas.save(OUT, optimize=True)
    print(OUT, canvas.size)


if __name__ == "__main__":
    main()
