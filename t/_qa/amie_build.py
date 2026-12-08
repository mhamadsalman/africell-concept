# amie_build.py : Amie's particle portrait from Africell's own Amie image (assets/img/af/amie-whatsapp.jpg).
# Crops her head + shoulders, keys out the cyan backdrop and the poster's 3D letters, samples a hex grid into dots
# (her colours, darks lifted to Africell plum, size by light) and writes assets/amie-dots-data.js + a preview PNG.
import sys, os, base64, struct, json
import numpy as np
from PIL import Image, ImageFilter, ImageDraw
HERE = os.path.dirname(os.path.abspath(__file__)); SITE = os.path.dirname(HERE)
SRC = os.path.join(SITE, "assets", "img", "af", "amie-whatsapp.jpg")
OUT = os.path.join(SITE, "assets", "amie-dots-data.js")
PREV = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, "amie_preview.png")
X0, Y0, X1, Y1 = 636, 0, 1004, 476          # crop in the 1740x900 poster
STEP = float(os.environ.get("STEP", "3.7"))  # hex grid step in source px
im = Image.open(SRC).convert("RGB").crop((X0, Y0, X1, Y1))
a = np.asarray(im).astype(np.float32) / 255.0
H, W = a.shape[:2]
R, G, B = a[..., 0], a[..., 1], a[..., 2]
yy, xx = np.mgrid[0:H, 0:W]; gx = xx + X0; gy = yy + Y0
bg = (G > R + 0.07) & (B > R + 0.07) & (G > 0.30)                     # cyan / teal backdrop
pink = (R > 0.55) & (B > 0.30) & (G < 0.45) & (R > G + 0.25)            # the 3D poster letters (and her jacket)
letters = pink & (((gx < 718) & (gy > 248)) | ((gx > 978) & (gy > 258)))
m = (~bg & ~letters).astype(np.float32)
m[(gx < 706) & (gy > 256)] = 0                                          # the T of MEET
m[(gx > 990) & (gy > 268)] = 0                                          # the A of AMIE
mi = Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.MinFilter(5)).filter(ImageFilter.GaussianBlur(2.0))
m = np.asarray(mi).astype(np.float32) / 255.0
fade = np.clip((Y1 - 14 - gy) / 96.0, 0, 1) ** 1.4                      # soft dissolve below the collar
m *= fade
sp = np.clip(np.minimum(G, B) - R, 0, 1)                               # despill the cyan edge light
a[..., 1] -= sp; a[..., 2] -= sp * 0.5; a[..., 0] += sp * 0.25; a = np.clip(a, 0, 1)
R, G, B = a[..., 0], a[..., 1], a[..., 2]
L = 0.2126 * R + 0.7152 * G + 0.0722 * B
# light grade: a touch of contrast, warm skin kept, darks lifted toward plum so hair reads on night
plum = np.array([0.36, 0.13, 0.44])
c = np.clip((a - 0.5) * 1.08 + 0.53, 0, 1)
k = (1 - np.clip(L / 0.42, 0, 1)) ** 2 * 0.62
c = c * (1 - k[..., None]) + plum * k[..., None]
# edge light: magenta rim on strong edges (hair strands, jaw, headset)
gimg = Image.fromarray((L * 255).astype(np.uint8)).filter(ImageFilter.FIND_EDGES).filter(ImageFilter.GaussianBlur(0.8))
E = np.clip(np.asarray(gimg).astype(np.float32) / 255.0 * 2.2, 0, 1)
dots = []
row = 0; y = STEP * 0.5
while y < H - 1:
    x = STEP * (0.5 if row % 2 else 0.0) + STEP * 0.25
    while x < W - 1:
        ix, iy = int(x), int(y)
        al = m[iy, ix]
        if al > 0.06:
            # area average for colour, nearest for light
            x0, x1, y0, y1 = max(ix - 1, 0), min(ix + 2, W), max(iy - 1, 0), min(iy + 2, H)
            col = c[y0:y1, x0:x1].reshape(-1, 3).mean(0)
            l = float(L[y0:y1, x0:x1].mean()); e = float(E[iy, ix])
            col = np.clip(col + e * np.array([0.10, 0.02, 0.12]), 0, 1)
            size = 0.42 + 0.58 * (min(1.0, l * 1.15) ** 0.75) + 0.10 * e      # 0..1 of the max dot
            dots.append((x / W, y / H, col, min(size, 1.0), al))
        x += STEP
    y += STEP * 0.8660254; row += 1
# pack: u16 x, u16 y, u8 r,g,b, u8 size*alpha (alpha folded in as a size+fade code: hi nibble size, lo nibble alpha)
buf = bytearray()
for (x, y, col, s, al) in dots:
    buf += struct.pack("<HHBBBBB", int(x * 65535), int(y * 65535), int(col[0] * 255), int(col[1] * 255), int(col[2] * 255),
                       int(round(s * 255)), int(round(al * 255)))
meta = {"n": len(dots), "w": W, "h": H, "step": STEP, "stride": 9, "src": "assets/img/af/amie-whatsapp.jpg crop %d,%d-%d,%d" % (X0, Y0, X1, Y1),
        "face": [round((880 - X0) / W, 4), round((290 - Y0) / H, 4)]}
with open(OUT, "w", encoding="ascii") as f:
    f.write("/* Amie's dot portrait (1207b): sampled from Africell's own Amie image (%s) by site-t/_qa/amie_build.py.\n" % meta["src"])
    f.write("   %d dots, 9 bytes each: u16 x, u16 y (0..1 of the crop), u8 r g b, u8 size, u8 alpha. */\n" % len(dots))
    f.write("window.__amieMeta=%s;\nwindow.__amieDots='%s';\nwindow.__amieDotsReady&&window.__amieDotsReady();\n" % (json.dumps(meta), base64.b64encode(bytes(buf)).decode()))
# preview: the dots on night at 2x phone size (portrait ~270 css px wide)
SC = 2 * 270 / W; pw, ph = int(W * SC) + 40, int(H * SC) + 40
pv = Image.new("RGB", (pw, ph), (11, 6, 18)); dr = ImageDraw.Draw(pv)
rmax = STEP * SC * 0.5
for (x, y, col, s, al) in dots:
    r = rmax * s * (0.55 + 0.45 * al); cx, cy = 20 + x * W * SC, 20 + y * H * SC
    cc = tuple(int(v * 255 * (0.35 + 0.65 * al)) for v in col)
    dr.ellipse([cx - r, cy - r, cx + r, cy + r], fill=cc)
pv.save(PREV)
print(len(dots), "dots", os.path.getsize(OUT) // 1024, "KB")
