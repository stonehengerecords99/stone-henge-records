from pathlib import Path
import math
import random
import sys

import fitz
from PIL import Image, ImageDraw, ImageFilter, ImageOps

OUT = Path(r"C:\Users\Jacques\Desktop\Stone Henge Records\public\images")
SIZE = 2048


def build_face(src: Path, name: str, seed: int):
    doc = fitz.open(src)
    pix = doc[0].get_pixmap(matrix=fitz.Matrix(4, 4), alpha=True)
    raw = OUT / f"_{name}-raw.png"
    pix.save(raw)

    im = Image.open(raw).convert("RGBA")
    w, h = im.size
    px = im.load()
    minx, miny, maxx, maxy = w, h, 0, 0
    for y in range(0, h, 2):
        for x in range(0, w, 2):
            r, g, b, a = px[x, y]
            if max(r, g, b) > 18:
                minx = min(minx, x)
                miny = min(miny, y)
                maxx = max(maxx, x)
                maxy = max(maxy, y)

    pad = 24
    crop = im.crop((max(0, minx - pad), max(0, miny - pad), min(w, maxx + pad), min(h, maxy + pad)))
    cw, ch = crop.size
    side = max(cw, ch)
    sq = Image.new("RGBA", (side, side), (0, 0, 0, 255))
    sq.paste(crop, ((side - cw) // 2, (side - ch) // 2), crop)

    cx = cy = (SIZE - 1) / 2
    sq = sq.resize((SIZE, SIZE), Image.Resampling.LANCZOS)
    gray = ImageOps.grayscale(sq)

    mask = Image.new("L", (SIZE, SIZE), 0)
    ImageDraw.Draw(mask).ellipse((2, 2, SIZE - 3, SIZE - 3), fill=255)
    mp = mask.load()

    stamp_mask = gray.point(lambda v: 255 if v > 48 else 0)
    bevel = stamp_mask.filter(ImageFilter.GaussianBlur(2.3))
    field = Image.new("L", (SIZE, SIZE), 52)
    height = Image.composite(bevel.point(lambda v: 52 + int(v * 168 / 255)), field, bevel)
    height = Image.composite(height, Image.new("L", (SIZE, SIZE), 0), mask)
    hp = height.load()
    rnd = random.Random(seed)
    face_r = SIZE * 0.5
    inner = face_r - SIZE * 0.055

    def on_face(x, y):
        return math.hypot(x - cx, y - cy) <= inner

    def cut_point(x, y, depth):
        ix, iy = int(round(x)), int(round(y))
        if not (0 <= ix < SIZE and 0 <= iy < SIZE) or mp[ix, iy] < 20:
            return
        if not on_face(ix, iy):
            return
        hp[ix, iy] = max(0, hp[ix, iy] - depth)

    def stamp(x, y, depth, radius):
        r = max(0.4, radius)
        for oy in range(-2, 3):
            for ox in range(-2, 3):
                d = math.hypot(ox, oy) / r
                if d <= 1:
                    cut_point(x + ox, y + oy, int(depth * (1 - d) ** 1.4))

    def envelope(i, length, fade):
        if i < fade:
            return i / fade
        if i > length - fade:
            return max(0.0, (length - i) / fade)
        return 1.0

    def organic_scratch(x, y, heading, length, peak):
        ang = heading
        px, py = x, y
        bend = rnd.uniform(-0.012, 0.012)
        skip_until = -1
        fade = max(18, int(length * 0.08))
        for i in range(length):
            if not on_face(px, py) and i > 8:
                break
            env = envelope(i, length, fade) * rnd.uniform(0.75, 1.0)
            ang += bend + math.sin(i * 0.045 + rnd.random()) * 0.04 + rnd.uniform(-0.07, 0.07)
            if rnd.random() < 0.018:
                bend = rnd.uniform(-0.018, 0.018)
            px += math.cos(ang) * rnd.uniform(0.55, 1.35)
            py += math.sin(ang) * rnd.uniform(0.55, 1.35)
            if i < skip_until:
                continue
            if env < 0.16 and rnd.random() < 0.45:
                skip_until = i + rnd.randint(3, 14)
                continue
            depth = int(peak * env * rnd.uniform(0.4, 1.15))
            width = 0.45 + env * rnd.uniform(0.2, 1.6)
            stamp(px, py, depth, width)
            if rnd.random() < 0.08:
                stamp(
                    px + math.cos(ang + 1.2) * rnd.uniform(1.0, 2.4),
                    py + math.sin(ang + 1.2) * rnd.uniform(1.0, 2.4),
                    max(6, depth - 10),
                    0.6,
                )

    def straight_scratch(x, y, heading, length, peak):
        dx, dy = math.cos(heading), math.sin(heading)
        px, py = x, y
        fade = 14
        for i in range(length):
            if not on_face(px, py) and i > 4:
                break
            env = envelope(i, length, fade)
            cut_point(px, py, int(peak * env))
            cut_point(px - dy * 0.4, py + dx * 0.4, int(peak * env * 0.32))
            px += dx
            py += dy

    def face_point(r0=inner * 0.32, r1=inner):
        ang = rnd.uniform(0, math.tau)
        rad = math.sqrt(rnd.uniform(r0 * r0, r1 * r1))
        return cx + math.cos(ang) * rad, cy + math.sin(ang) * rad

    marks = (
        [("straight", (70, 150), (30, 44))] * 5
        + [("straight", (180, 300), (28, 40))] * 3
        + [("organic", (55, 140), (20, 36))] * 6
        + [("organic", (160, 250), (20, 34))] * 3
    )
    rnd.shuffle(marks)
    for kind, lengths, peaks in marks:
        sx, sy = face_point(inner * 0.3, inner * 0.94)
        heading = rnd.uniform(0, math.tau)
        length = rnd.randint(*lengths)
        peak = rnd.randint(*peaks)
        if kind == "straight":
            straight_scratch(sx, sy, heading, length, peak)
        else:
            organic_scratch(sx, sy, heading, length, peak)

    for _ in range(16):
        px0, py0 = face_point(inner * 0.3, inner * 0.96)
        px0, py0 = int(px0), int(py0)
        rad = rnd.randint(2, 7)
        depth = rnd.randint(10, 22)
        for y in range(py0 - rad, py0 + rad + 1):
            for x in range(px0 - rad, px0 + rad + 1):
                if 0 <= x < SIZE and 0 <= y < SIZE and mp[x, y] > 20:
                    if not on_face(x, y):
                        continue
                    d = ((x - px0) ** 2 + (y - py0) ** 2) / (rad * rad + 0.01)
                    if d < 1:
                        hp[x, y] = max(0, hp[x, y] - int(depth * (1 - d)))

    def bake_normal(himg, strength=1.8):
        hx = himg.load()
        nw, nh = himg.size
        normal = Image.new("RGB", (nw, nh), (128, 128, 255))
        npx = normal.load()
        for y in range(1, nh - 1):
            for x in range(1, nw - 1):
                dx = (hx[x + 1, y - 1] + 2 * hx[x + 1, y] + hx[x + 1, y + 1]) - (
                    hx[x - 1, y - 1] + 2 * hx[x - 1, y] + hx[x - 1, y + 1]
                )
                dy = (hx[x - 1, y + 1] + 2 * hx[x, y + 1] + hx[x + 1, y + 1]) - (
                    hx[x - 1, y - 1] + 2 * hx[x, y - 1] + hx[x + 1, y - 1]
                )
                nx = -dx / 255.0 * strength
                ny = -dy / 255.0 * strength
                nz = 1.0
                inv = 1.0 / math.sqrt(nx * nx + ny * ny + nz * nz + 1e-6)
                npx[x, y] = (
                    int((nx * inv * 0.5 + 0.5) * 255),
                    int((ny * inv * 0.5 + 0.5) * 255),
                    int((nz * inv * 0.5 + 0.5) * 255),
                )
        return normal

    normal = bake_normal(height)
    normal.putalpha(mask)
    height.save(OUT / f"{name}-height.png")
    normal.save(OUT / f"{name}-normal.png")
    mask.save(OUT / f"{name}-alpha.png")
    raw.unlink(missing_ok=True)
    print(f"{name} maps written")


if __name__ == "__main__":
    side = sys.argv[1] if len(sys.argv) > 1 else "back"
    if side == "front":
        build_face(Path(r"c:\Users\Jacques\Downloads\Main Coin.ai"), "coin", 119)
    else:
        build_face(Path(r"c:\Users\Jacques\Downloads\Main Coin second side.ai"), "coin-back", 131)
