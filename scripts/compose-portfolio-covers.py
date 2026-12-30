"""Builds the SaaS-style portfolio cover for every demo card: public/covers/card/<slug>.jpg (1200x675).
Each cover frames a REAL screenshot of the demo's own interface (sample data) in a browser window, with the title and an honest
("Demo in development" if item.get("soon") else "Interactive demo · sample data") label. Input: a JSON manifest [{kind,slug,no,title,src,crop,path}] (see the commit that added this file).
Usage: python3 scripts/compose-portfolio-covers.py manifest.json"""
import json, math, sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter, ImageFont

S = 2                       # supersample
W, H = 1200 * S, 675 * S
F = "/usr/share/fonts/opentype/inter/Inter-%s.otf"
font = lambda w, s: ImageFont.truetype(F % w, int(s * S))
GREEN = (52, 130, 29); LIGHT = (134, 214, 96)
LABEL = {"cad": "CAD · BIM · AUTOMATION", "cv": "COMPUTER VISION", "ai": "AI DEVELOPMENT", "erp": "CRM · HRM · ERP"}
out = Path("public/covers/card"); out.mkdir(parents=True, exist_ok=True)

def short(t):
    for sep in (":", " (", " — "):
        if sep in t: t = t.split(sep)[0]
    return t.strip()

def wrap(d, text, f, maxw):
    lines, cur = [], ""
    for w in text.split():
        t = (cur + " " + w).strip()
        if d.textlength(t, font=f) <= maxw: cur = t
        else: lines.append(cur); cur = w
    return lines + [cur]

def background():
    bg = Image.new("RGB", (W, H), (9, 16, 12))
    px = bg.load()
    # diagonal gradient, deep green-black to dark green
    for y in range(0, H, 3):
        for x in range(0, W, 3):
            t = (x / W) * 0.55 + (y / H) * 0.45
            c = (int(8 + 16 * t), int(15 + 44 * t), int(11 + 20 * t))
            for dy in range(3):
                for dx in range(3):
                    if x + dx < W and y + dy < H: px[x + dx, y + dy] = c
    glow = Image.new("RGB", (W, H), (0, 0, 0)); g = ImageDraw.Draw(glow)
    g.ellipse((int(W * .50), int(-H * .35), int(W * 1.15), int(H * .55)), fill=(52, 130, 29))
    g.ellipse((int(-W * .20), int(H * .60), int(W * .30), int(H * 1.30)), fill=(30, 90, 60))
    glow = glow.filter(ImageFilter.GaussianBlur(160 * S / 2))
    bg = Image.blend(bg, Image.eval(glow, lambda v: v), 0.0)
    from PIL import ImageChops
    bg = ImageChops.add(bg, glow.point(lambda v: int(v * 0.42)))
    d = ImageDraw.Draw(bg, "RGBA")
    for gy in range(40 * S, H, 36 * S):            # dot grid
        for gx in range(40 * S, int(W * .46), 36 * S): d.ellipse((gx - 2, gy - 2, gx + 2, gy + 2), fill=(255, 255, 255, 22))
    return bg

BG = None
def cover(item):
    global BG
    if BG is None: BG = background()
    im = BG.copy(); d = ImageDraw.Draw(im, "RGBA")
    # ---- browser window (bleeds off the right and bottom edges)
    wx, wy = 520 * S, 96 * S; ww, wh = W - wx + 40 * S, H - wy + 40 * S; bar = 40 * S
    sh = Image.new("RGBA", (W, H), (0, 0, 0, 0)); sd = ImageDraw.Draw(sh)
    sd.rounded_rectangle((wx, wy + 18 * S, wx + ww, wy + wh), 22 * S, fill=(0, 0, 0, 190))
    im.paste(Image.new("RGB", (W, H), (0, 0, 0)), (0, 0), sh.filter(ImageFilter.GaussianBlur(26 * S)).split()[3].point(lambda v: int(v * .75)))
    win = Image.new("RGB", (ww, wh), (22, 28, 25)); wd = ImageDraw.Draw(win)
    wd.rectangle((0, 0, ww, bar), fill=(34, 42, 38))
    for i, c in enumerate(((255, 95, 87), (254, 188, 46), (40, 200, 64))): wd.ellipse(((16 + i * 22) * S, 14 * S, (30 + i * 22) * S, 28 * S), fill=c)
    url = "neoforgetechnologies.com" + item["path"]
    uf = font("Medium", 13)
    wd.rounded_rectangle((100 * S, 8 * S, min(ww - 24 * S, 100 * S + wd.textlength(url, font=uf) + 36 * S), 32 * S), 12 * S, fill=(18, 24, 21))
    wd.text((118 * S, 20 * S), url, font=uf, fill=(150, 165, 156), anchor="lm")
    shot = Image.open(item["src"]).convert("RGB") if not item.get("soon") else Image.new("RGB", (1200, 675), (16, 22, 19))
    if item.get("soon"):   # not built yet: no screenshot exists, so show an honest "in development" panel instead of a fake interface
        sd2 = ImageDraw.Draw(shot)
        for i in range(0, 1200, 40): sd2.line((i, 0, i, 675), fill=(24, 32, 28))
        for i in range(0, 675, 40): sd2.line((0, i, 1200, i), fill=(24, 32, 28))
        sd2.rounded_rectangle((110, 215, 670, 460), 24, outline=(96, 175, 66), width=3)
        sd2.text((390, 310), "IN DEVELOPMENT", font=ImageFont.truetype(F % "Bold", 40), fill=(134, 214, 96), anchor="mm")
        sd2.text((390, 375), "Demo coming soon", font=ImageFont.truetype(F % "Medium", 30), fill=(170, 186, 176), anchor="mm")
    if item.get("croptop"): shot = shot.crop((0, item["croptop"], shot.width, shot.height))
    if item["crop"]: shot = shot.crop((0, 0, shot.width, shot.height - item["crop"]))
    aw, ah = ww, wh - bar
    sc = max(aw / shot.width, ah / shot.height)
    shot = shot.resize((math.ceil(shot.width * sc), math.ceil(shot.height * sc)), Image.LANCZOS).crop((0, 0, aw, ah))
    win.paste(shot, (0, bar))
    mask = Image.new("L", (ww, wh), 0); ImageDraw.Draw(mask).rounded_rectangle((0, 0, ww + 60 * S, wh + 60 * S), 22 * S, fill=255)
    im.paste(win, (wx, wy), mask)
    d = ImageDraw.Draw(im, "RGBA"); d.rounded_rectangle((wx, wy, wx + ww + 60 * S, wy + wh + 60 * S), 22 * S, outline=(255, 255, 255, 38), width=2 * S)
    # ---- left column
    x = 56 * S
    lf = font("SemiBold", 13); lab = LABEL[item["kind"]]; lw = d.textlength(lab, font=lf) + 28 * S
    d.rounded_rectangle((x, 64 * S, x + lw, 96 * S), 16 * S, fill=(52, 130, 29, 70), outline=(134, 214, 96, 120), width=S)
    d.text((x + 14 * S, 80 * S), lab, font=lf, fill=LIGHT, anchor="lm")
    tf = font("Bold", 40); lines = wrap(d, short(item["title"]), tf, 420 * S)
    if len(lines) > 4: tf = font("Bold", 38); lines = wrap(d, short(item["title"]), tf, 420 * S)
    y = 132 * S
    for ln in lines: d.text((x, y), ln, font=tf, fill=(255, 255, 255)); y += int(tf.size * 1.16)
    d.rounded_rectangle((x, y + 14 * S, x + 56 * S, y + 18 * S), 2 * S, fill=GREEN)
    sf = font("Medium", 18)
    d.ellipse((x, y + 48 * S, x + 10 * S, y + 58 * S), fill=LIGHT)
    d.text((x + 22 * S, y + 53 * S), ("Demo in development" if item.get("soon") else "Interactive demo · sample data"), font=sf, fill=(200, 214, 205), anchor="lm")
    d.text((x, H - 54 * S), "NEO FORGE TECHNOLOGY", font=font("SemiBold", 13), fill=(120, 140, 128), anchor="lm")
    d.text((x + 230 * S, H - 54 * S), f"No. {item['no']}", font=font("SemiBold", 13), fill=(96, 175, 66), anchor="lm")
    im = im.resize((1200, 675), Image.LANCZOS)
    im.save(out / f"{item['slug']}.jpg", quality=80, optimize=True, progressive=True)

items = json.load(open(sys.argv[1]))
for it in items: cover(it)
print("covers:", len(items))
