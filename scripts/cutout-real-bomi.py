#!/usr/bin/env python3
"""봄이 실물 사진 누끼 — 투명 PNG 스프라이트.

두 신경망 마스크를 합친다:
  · isnet(1024) : 귀 끝·얼굴·발가락 같은 가는 윤곽이 정확
  · u2net       : 꼬리 전체를 놓치지 않음
  합친 뒤 분홍 강아지집 잔여물만 색으로 걸러내고, 1px 페더 + 테두리 색 번짐 제거.

사용: python3 scripts/cutout-real-bomi.py <in.jpg> <out.png> [--debug]
"""
import sys

import numpy as np
from PIL import Image
from scipy import ndimage

SRC, DST = sys.argv[1], sys.argv[2]
DEBUG = "--debug" in sys.argv
ISNET = ".cutout/bomi-isnet.png"
U2NET = ".cutout/bomi-u2net.png"

src = Image.open(SRC).convert("RGB")
W, H = src.size

# 마스크가 없으면 rembg 로 먼저 만든다(파이프라인 재현용)
import os

if not (os.path.exists(ISNET) and os.path.exists(U2NET)):
    from rembg import new_session, remove

    os.makedirs(os.path.dirname(ISNET), exist_ok=True)
    big = Image.open(SRC).convert("RGB")
    small = big.copy()
    small.thumbnail((1200, 1200), Image.LANCZOS)
    remove(big, session=new_session("isnet-general-use"), post_process_mask=True).save(
        ISNET
    )
    remove(small, session=new_session("u2net"), post_process_mask=False).save(U2NET)
    print(f"rembg 마스크 생성 — {ISNET} · {U2NET}")

rgb = np.asarray(src).astype(np.float32)
r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
mx, mn = rgb.max(axis=-1), rgb.min(axis=-1)
v = mx / 255.0
s = np.where(mx > 1, (mx - mn) / np.maximum(mx, 1), 0.0)
d = np.maximum(mx - mn, 1e-6)
hue = np.where(
    mx == r, ((g - b) / d) % 6,
    np.where(mx == g, (b - r) / d + 2, (r - g) / d + 4),
) * 60.0


def load_mask(path):
    a = np.asarray(Image.open(path).split()[-1].resize((W, H), Image.BILINEAR)) > 127
    lab, n = ndimage.label(a)
    if n > 1:
        sizes = ndimage.sum(a, lab, range(1, n + 1))
        a = lab == (1 + int(np.argmax(sizes)))
    return a


isn = load_mask(ISNET)
u2 = load_mask(U2NET)

# ── 꼬리: 그 구역만 u2net 마스크를 그대로 쓴다(흰 털만) ──
tail_box = np.zeros((H, W), bool)
tail_box[int(0.20 * H):int(0.52 * H), int(0.60 * W):int(0.88 * W)] = True
whiteish = (v > 0.66) & (r - g < 20) & (r - b < 46) & (g - b < 32)
add = tail_box & u2 & whiteish
add = ndimage.binary_closing(add, structure=np.ones((7, 7)))
lab, n = ndimage.label(add)
if n > 1:  # 꼬리 덩어리(가장 큰 것)만
    sizes = ndimage.sum(add, lab, range(1, n + 1))
    add = lab == (1 + int(np.argmax(sizes)))

hard = isn | add
hard = ndimage.binary_closing(hard, structure=np.ones((5, 5)))
# 꼬리 테두리에 붙은 분홍집 조각·톱니 제거: 꼬리 구역만 작게 열기(가는 털은 살짝 둥글게)
tx0 = int(0.62 * W)
tband = hard[:, tx0:].astype(np.uint8)
import cv2 as _cv2

_tb = _cv2.morphologyEx(tband, _cv2.MORPH_OPEN, _cv2.getStructuringElement(_cv2.MORPH_ELLIPSE, (9, 9))) > 0
_tb = _cv2.morphologyEx(_tb.astype(np.uint8), _cv2.MORPH_CLOSE, _cv2.getStructuringElement(_cv2.MORPH_ELLIPSE, (7, 7))) > 0
hard[:, tx0:] = _tb
# 꼬리 테두리에 남은 진한 갈색 조각(분홍집 테두리) 제거 — 꼬리는 순백/크림색이다
tailzone = np.zeros((H, W), bool)
tailzone[int(0.18 * H):int(0.55 * H), int(0.63 * W):] = True
hard &= ~(tailzone & (v < 0.66))

# ── 발밑 쿠션(아래쪽 진한 갈색 덩어리) 제거 ──────────────
bottom = np.zeros((H, W), bool)
bottom[int(0.86 * H):, :] = True
cushion = bottom & (r - b > 60) & (hue < 55) & (s > 0.35)
hard &= ~cushion
# ── 발 사이 얇은 부스러기(어두운 조각) 제거: 바닥 띠만 살짝 깎기 ──
y0 = int(0.74 * H)
band = hard[y0:, :].astype(np.uint8)
import cv2

band = cv2.morphologyEx(band, cv2.MORPH_OPEN, np.ones((9, 9), np.uint8)) > 0
hard[y0:, :] = band

# ── 작은 구멍(눈·코 그림자)만 메운다 ────────────────────
holes = ndimage.binary_fill_holes(hard) & ~hard
hlab, hn = ndimage.label(holes)
fill_max = int(W * H * 0.0025)
for i in range(1, hn + 1):
    if (hlab == i).sum() <= fill_max:
        hard |= hlab == i

# ── 분홍 강아지집 잔여물 제거(강한 분홍만 — 털·귀는 건드리지 않음) ──
pink = (r - g > 45) & (r - b > 38) & (v > 0.50) & ((hue > 336) | (hue < 8))
hard &= ~pink
# 테두리에 끼는 연분홍 띠는 아래 페더 단계에서 마스크를 2px 깎아 없앤다.
# 하네스 밑단처럼 안쪽에 남는 분홍 실선은 강한 분홍만 골라 지운다(크림색 털은 r-g 20, hue 12 부근이라 안 걸림)
pink2 = (
    (r - g > 22)
    & (g >= b - 6)
    & (v > 0.50)
    & (s > 0.10)
    & ((hue > 338) | (hue < 10))
)
# 하네스 안쪽 봉제선은 건드리지 않도록 테두리 3px 띠에서만 지운다
band = ndimage.binary_dilation(hard, iterations=3) & ~ndimage.binary_erosion(
    hard, iterations=3
)
hard &= ~(band & pink2)
hole2 = ndimage.binary_fill_holes(hard) & ~hard
h2lab, h2n = ndimage.label(hole2)
for i in range(1, h2n + 1):
    if (h2lab == i).sum() <= 400:
        hard |= h2lab == i

# 다시 가장 큰 덩어리
lab, n = ndimage.label(hard)
if n > 1:
    sizes = ndimage.sum(hard, lab, range(1, n + 1))
    hard = lab == (1 + int(np.argmax(sizes)))

# ── 발 사이로 비치는 어두운 강아지집 속(아치 모양) 제거 ──
#    코·눈은 y<0.6 에 있고, 발가락 선은 1500px 미만이라 건드리지 않는다
dark_int = (v < 0.50) & (s > 0.12) & (v > 0.18) & (hue < 62)
lab, n = ndimage.label(dark_int & hard)
sizes = ndimage.sum(dark_int & hard, lab, range(1, n + 1))
for i in range(1, n + 1):
    if sizes[i - 1] < 1500:
        continue
    ys = np.where(lab == i)[0]
    if ys.mean() / H > 0.62:
        hard &= lab != i

# ── 알파: 테두리 2px 깎아 분홍 번짐 띠를 없애고 1px 페더 ─────
core = ndimage.binary_erosion(hard, iterations=2, border_value=0)
alpha = ndimage.gaussian_filter(core.astype(np.float32), sigma=1.1)
alpha = np.clip((alpha - 0.52) / 0.42, 0.0, 1.0)
alpha[alpha < 0.10] = 0.0
alpha[alpha > 0.94] = 1.0

# ── 테두리 색 번짐 제거 ─────────────────────────────────
opaque = alpha > 0.94
idx = ndimage.distance_transform_edt(~opaque, return_distances=False, return_indices=True)
clean = rgb[idx[0], idx[1]]
edge = (~opaque) & (alpha > 0)
out_rgb = rgb.copy()
out_rgb[edge] = rgb[edge] * 0.30 + clean[edge] * 0.70

res = np.dstack([out_rgb, alpha * 255.0])
out = Image.fromarray(np.clip(res, 0, 255).astype(np.uint8), "RGBA")
out = out.crop(out.getbbox())
pad = max(4, int(max(out.size) * 0.02))
canvas = Image.new("RGBA", (out.width + pad * 2, out.height + pad * 2), (0, 0, 0, 0))
canvas.paste(out, (pad, pad))
th = 720
if canvas.height > th:
    canvas = canvas.resize((round(canvas.width * th / canvas.height), th), Image.LANCZOS)
canvas.save(DST, optimize=True)
print(f"src={W}x{H} isnet={int(isn.sum())} u2={int(u2.sum())} tail_add={int(add.sum())} fg={int(hard.sum())} out={canvas.size}")

if DEBUG:
    dbg = rgb.copy()
    dbg[hard] = dbg[hard] * 0.35 + np.array([0, 255, 0]) * 0.65
    dbg[add] = dbg[add] * 0.3 + np.array([255, 0, 255]) * 0.7
    dbg[~hard] = dbg[~hard] * 0.25
    Image.fromarray(dbg.astype(np.uint8)).resize((W // 2, H // 2)).save(
        DST.replace(".png", "-debug.png")
    )
