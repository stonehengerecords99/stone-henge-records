from pathlib import Path
import math
import random

from PIL import Image, ImageFilter

out = Path(r"C:\Users\Jacques\Desktop\Stone Henge Records\public\images")
SIZE = 2048
height = Image.open(out / "coin-height.png").convert("L")
mask = Image.open(out / "coin-alpha.png").convert("L")
hp = height.load()
mp = mask.load()

wear = Image.new("L", (SIZE, SIZE), 0)
wp = wear.load()
rnd = random.Random(23)

# long hairline scratches
for _ in range(48):
    x = rnd.uniform(180, SIZE - 180)
    y = rnd.uniform(180, SIZE - 180)
    ang = rnd.uniform(0, math.tau)
    length = rnd.randint(90, 420)
    width = rnd.choice([1, 1, 1, 2, 2, 3])
    depth = rnd.randint(70, 160)
    dx, dy = math.cos(ang), math.sin(ang)
    pxn, pyn = -dy, dx
    for t in range(length):
        fall = 1.0
        if t < 18:
            fall = t / 18
        elif t > length - 18:
            fall = (length - t) / 18
        jitter = rnd.uniform(-0.35, 0.35)
        cx = x + dx * t + pxn * jitter
        cy = y + dy * t + pyn * jitter
        for o in range(-width, width + 1):
            ix = int(cx + pxn * o)
            iy = int(cy + pyn * o)
            if 0 <= ix < SIZE and 0 <= iy < SIZE and mp[ix, iy] > 20:
                wp[ix, iy] = max(wp[ix, iy], int(depth * fall * (1 - abs(o) / (width + 1))))

# irregular dents / dings
for _ in range(36):
    cx = rnd.randint(220, SIZE - 220)
    cy = rnd.randint(220, SIZE - 220)
    rad = rnd.randint(6, 22)
    depth = rnd.randint(50, 130)
    stretch = rnd.uniform(0.55, 1.0)
    rot = rnd.uniform(0, math.tau)
    cr, sr = math.cos(rot), math.sin(rot)
    for y in range(max(0, cy - rad * 2), min(SIZE, cy + rad * 2)):
        for x in range(max(0, cx - rad * 2), min(SIZE, cx + rad * 2)):
            if mp[x, y] <= 20:
                continue
            lx, ly = x - cx, y - cy
            rx = (lx * cr + ly * sr) / rad
            ry = (-lx * sr + ly * cr) / (rad * stretch)
            d = rx * rx + ry * ry
            if d < 1:
                wp[x, y] = max(wp[x, y], int(depth * (1 - d) ** 1.4))

wear = wear.filter(ImageFilter.GaussianBlur(0.8))
wp = wear.load()

# stamp stays dominant; wear carves it a little
combined = Image.new("L", (SIZE, SIZE), 0)
cp = combined.load()
for y in range(SIZE):
    for x in range(SIZE):
        if mp[x, y] == 0:
            continue
        cp[x, y] = max(0, hp[x, y] - int(wp[x, y] * 0.55))

# roughness: chrome base + scratches/dents go matte
rough = Image.new("L", (SIZE, SIZE), 0)
rp = rough.load()
for y in range(SIZE):
    grain = 4 * math.sin(y * 0.11) + 3 * math.sin(x * 0.07) if False else 0
    for x in range(SIZE):
        if mp[x, y] == 0:
            continue
        base = 32 + int(6 * math.sin((x + y) * 0.04))
        rp[x, y] = min(210, base + int(wp[x, y] * 1.15))

# normals from combined height
normal = Image.new("RGB", (SIZE, SIZE), (128, 128, 255))
npx = normal.load()
k = 1.85
for y in range(1, SIZE - 1):
    for x in range(1, SIZE - 1):
        dx = (cp[x + 1, y - 1] + 2 * cp[x + 1, y] + cp[x + 1, y + 1]) - (
            cp[x - 1, y - 1] + 2 * cp[x - 1, y] + cp[x - 1, y + 1]
        )
        dy = (cp[x - 1, y + 1] + 2 * cp[x, y + 1] + cp[x + 1, y + 1]) - (
            cp[x - 1, y - 1] + 2 * cp[x, y - 1] + cp[x + 1, y - 1]
        )
        nx = -dx / 255.0 * k
        ny = -dy / 255.0 * k
        nz = 1.0
        inv = 1.0 / math.sqrt(nx * nx + ny * ny + nz * nz + 1e-6)
        npx[x, y] = (
            int((nx * inv * 0.5 + 0.5) * 255),
            int((ny * inv * 0.5 + 0.5) * 255),
            int((nz * inv * 0.5 + 0.5) * 255),
        )

rough = Image.composite(rough, Image.new("L", (SIZE, SIZE), 0), mask)
combined = Image.composite(combined, Image.new("L", (SIZE, SIZE), 0), mask)
normal.putalpha(mask)
combined.save(out / "coin-height.png")
normal.save(out / "coin-normal.png")
rough.save(out / "coin-rough.png")
print("wear maps written")
