#!/usr/bin/env python3
"""
GBELearning 模組化美術資產批次處理工具
- sprite 模式：從四周洪泛去背（移除純白底並柔化邊緣，避免咬掉角色內部的白色眼睛／高光），等比例縮放至目標正方形透明 PNG。
- bg 模式：等比例裁切填滿寬銀幕（1280×420），輸出最佳化 PNG。
"""

import argparse
from collections import deque
from pathlib import Path
from PIL import Image


def remove_white_bg_floodfill(img: Image.Image, threshold: int = 238, soft_band: int = 22) -> Image.Image:
    rgba = img.convert("RGBA")
    w, h = rgba.size
    px = rgba.load()

    visited = [[False] * w for _ in range(h)]
    q: deque[tuple[int, int]] = deque()

    def is_bg_like(r: int, g: int, b: int) -> bool:
        # 接近純白且飽和度低
        return min(r, g, b) >= threshold and (max(r, g, b) - min(r, g, b)) <= 24

    for x in range(w):
        for y in (0, h - 1):
            r, g, b, _ = px[x, y]
            if is_bg_like(r, g, b):
                visited[y][x] = True
                q.append((x, y))
    for y in range(h):
        for x in (0, w - 1):
            if not visited[y][x]:
                r, g, b, _ = px[x, y]
                if is_bg_like(r, g, b):
                    visited[y][x] = True
                    q.append((x, y))

    while q:
        x, y = q.popleft()
        px[x, y] = (255, 255, 255, 0)
        for nx, ny in ((x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)):
            if 0 <= nx < w and 0 <= ny < h and not visited[ny][nx]:
                r, g, b, _ = px[nx, ny]
                if is_bg_like(r, g, b):
                    visited[ny][nx] = True
                    q.append((nx, ny))

    # 羽化緊鄰透明像素的淺灰白邊（消除鋸齒白暈）
    soft_min = threshold - soft_band
    for y in range(1, h - 1):
        for x in range(1, w - 1):
            r, g, b, a = px[x, y]
            if a == 0:
                continue
            if min(r, g, b) >= soft_min and (max(r, g, b) - min(r, g, b)) <= 28:
                neighbors_clear = sum(
                    1
                    for nx, ny in ((x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1))
                    if px[nx, ny][3] == 0
                )
                if neighbors_clear >= 1:
                    lum = (r + g + b) / 3.0
                    ratio = max(0.0, min(1.0, (threshold - lum) / max(1, soft_band)))
                    px[x, y] = (r, g, b, int(a * ratio))

    return rgba


def process_sprite(src: Path, dst: Path, size: int = 512) -> None:
    img = Image.open(src)
    cutout = remove_white_bg_floodfill(img)
    bbox = cutout.getbbox()
    if bbox:
        cutout = cutout.crop(bbox)
    # 留 8% 呼吸邊距置中於正方形畫布
    inner = int(size * 0.88)
    cutout.thumbnail((inner, inner), Image.Resampling.LANCZOS)
    canvas = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    ox = (size - cutout.width) // 2
    oy = (size - cutout.height) // 2
    canvas.paste(cutout, (ox, oy), cutout)
    dst.parent.mkdir(parents=True, exist_ok=True)
    canvas.save(dst, "PNG", optimize=True)


def process_background(src: Path, dst: Path, width: int = 1280, height: int = 420) -> None:
    img = Image.open(src).convert("RGB")
    src_ratio = img.width / img.height
    dst_ratio = width / height
    if src_ratio > dst_ratio:
        new_h = height
        new_w = int(round(height * src_ratio))
    else:
        new_w = width
        new_h = int(round(width / src_ratio))
    resized = img.resize((new_w, new_h), Image.Resampling.LANCZOS)
    # 稍微偏下保留地面站立平台（底部 30%）
    left = (new_w - width) // 2
    top = int((new_h - height) * 0.62)
    cropped = resized.crop((left, top, left + width, top + height))
    dst.parent.mkdir(parents=True, exist_ok=True)
    cropped.save(dst, "PNG", optimize=True)


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--mode", choices=["sprite", "bg"], required=True)
    parser.add_argument("--src", required=True)
    parser.add_argument("--dst", required=True)
    parser.add_argument("--size", type=int, default=512)
    parser.add_argument("--width", type=int, default=1280)
    parser.add_argument("--height", type=int, default=420)
    args = parser.parse_args()

    if args.mode == "sprite":
        process_sprite(Path(args.src), Path(args.dst), size=args.size)
    else:
        process_background(Path(args.src), Path(args.dst), width=args.width, height=args.height)
    print(f"Processed {args.mode}: {args.dst}")


if __name__ == "__main__":
    main()
