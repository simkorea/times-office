#!/usr/bin/env python3
"""봄이 스프라이트 배경 제거 — 평평한 회색 배경을 테두리에서부터 flood fill 로 지운다.

사용: python3 scripts/cutout-bomi.py <in.png> <out.png>
"""
import sys

import numpy as np
from PIL import Image
from scipy import ndimage

SRC, DST = sys.argv[1], sys.argv[2]

im = Image.open(SRC).convert("RGBA")
arr = np.asarray(im).astype(np.float32)
rgb = arr[..., :3]

# 1) 배경색 추정 — 네 모서리 20x20 중앙값
h, w = rgb.shape[:2]
corners = np.concatenate(
    [
        rgb[:20, :20].reshape(-1, 3),
        rgb[:20, -20:].reshape(-1, 3),
        rgb[-20:, :20].reshape(-1, 3),
        rgb[-20:, -20:].reshape(-1, 3),
    ]
)
bg = np.median(corners, axis=0)

# 2) 배경과 비슷한 색 후보
dist = np.sqrt(((rgb - bg) ** 2).sum(axis=-1))
near_bg = dist < 26.0

# 3) 테두리에서 연결된 후보만 배경으로 확정 (강아지 안쪽 밝은 털은 남긴다)
seed = np.zeros((h, w), bool)
seed[0, :] = seed[-1, :] = seed[:, 0] = seed[:, -1] = True
seed &= near_bg
labels, n = ndimage.label(near_bg)
border_labels = np.unique(labels[seed])
border_labels = border_labels[border_labels != 0]
bg_mask = np.isin(labels, border_labels)

# 4) 경계 안티에일리어싱 — 배경에 붙은 2px 띠에서 거리값으로 알파를 만든다
alpha = np.full((h, w), 255.0, np.float32)
band = ndimage.binary_dilation(bg_mask, iterations=2) & ~bg_mask
t0, t1 = 12.0, 44.0
ramp = np.clip((dist - t0) / (t1 - t0), 0.0, 1.0) * 255.0
alpha[band] = np.minimum(alpha[band], ramp[band])
alpha[bg_mask] = 0.0
# 후보 영역 안쪽의 살짝 남은 회색 테두리 제거
alpha[bg_mask] = 0.0

arr[..., 3] = alpha
out = Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8), "RGBA")

# 5) 여백 잘라내고 살짝 패딩
bbox = out.getbbox()
out = out.crop(bbox)
pad = max(2, int(max(out.size) * 0.02))
canvas = Image.new("RGBA", (out.width + pad * 2, out.height + pad * 2), (0, 0, 0, 0))
canvas.paste(out, (pad, pad))
canvas.save(DST)
print(f"bg={bg.round(1).tolist()} bgpix={int(bg_mask.sum())} size={canvas.size}")
