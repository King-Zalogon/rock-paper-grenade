#!/usr/bin/env python3
"""Arma assets/monsters.png (criaturas a 128x128) y assets/minis.png (56x56, para el mapa y los menús).

Uso: python3 tools/build_monsters.py RUTA_A_TUXEMON
Las 48 criaturas de Cala Lumbre salen de tools/arte/lumbre*.webp. Las de Tuxemon se amplían suavizando los escalones.
"""
import json, sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageEnhance, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
TUX = Path(sys.argv[1]) / "mods/tuxemon/gfx/sprites/battle"
S, MINI, COLS = 128, 56, 16
CUTS = [[[0, 305, 622, 900, 1254], [0, 282, 634, 900, 1254], [0, 274, 642, 891, 1254], [0, 259, 618, 868, 1254]],
        [[0, 300, 640, 911, 1254], [0, 302, 650, 910, 1254], [0, 280, 640, 896, 1254], [0, 261, 630, 895, 1254]],
        [[0, 301, 623, 905, 1254], [0, 278, 642, 891, 1254], [0, 269, 633, 899, 1254], [0, 276, 616, 874, 1254]]]
ROWS = [[0, 310, 618, 916, 1254], [0, 295, 617, 918, 1254], [0, 310, 605, 912, 1254]]
LUMBRE = """fosquin fogarron brotopo montejon rizal ondaluz zumil voltala guijin monolito garbita candilza copin catedralga brumol abisal
chispana tronarca pizcar granitojo solumbre lunaria coralin cervarrecife velin tajamar carboncho volcazan orqui floraculo nimbel tronero
pual cardon ajito picanteon nevin glaciarca grillin saltavolt fosilin templuga bambu bosquen mechin minabismo eco cavernal""".split()
sheets = [Image.open(ROOT / f"tools/arte/lumbre{k}.webp").convert("RGBA") for k in range(3)]


def largest(im):
    """Deja solo lo que está cerca del dibujo principal (la hoja trae bordes de los vecinos)."""
    a = np.array(im); a[a[..., 3] < 40] = 0; m = a[..., 3] > 0; h, w = m.shape; lab = np.zeros((h, w), int); sizes = {}; n = 0
    for y, x in zip(*np.nonzero(m)):
        if lab[y, x]: continue
        n += 1; st = [(y, x)]; lab[y, x] = n; c = 0; edge = False
        while st:
            j, i = st.pop(); c += 1; edge |= i in (0, w - 1) or j in (0, h - 1)
            for q in range(max(0, j - 1), min(h, j + 2)):
                for r in range(max(0, i - 1), min(w, i + 2)):
                    if m[q, r] and not lab[q, r]: lab[q, r] = n; st.append((q, r))
        sizes[n] = (c, edge)
    top = max(c for c, _ in sizes.values())
    for k, (c, edge) in sizes.items():
        if c < 5 or (edge and c < top * .12): a[lab == k] = 0
    return Image.fromarray(a)


def lumbre(i):
    k, j, r = i >> 4, i % 4, (i % 16) >> 2; sc = 416 / 1254; xs, ys = CUTS[k][r], ROWS[k]; a, b, sw, sh = xs[j], ys[r], xs[j + 1] - xs[j], ys[r + 1] - ys[r]
    if i == 24: sw, sh = 296, 290
    if i == 25: a, sw = 292, 344
    if i == 15: a, sw = 875, 379
    im = largest(sheets[k].crop((round(a * sc), round(b * sc), round((a + sw) * sc), round((b + sh) * sc)))); im = im.crop(im.getbbox())
    first = i % 2 == 0 and i < 20 or (i > 21 and i % 2 == 0); lim = 88 if first else 124; z = min(lim / im.width, lim / im.height, 1.3)
    return im.resize((round(im.width * z), round(im.height * z)), Image.LANCZOS).transpose(Image.FLIP_LEFT_RIGHT)


def epx(a):
    """Scale2x: duplica redondeando diagonales."""
    v = a.astype(np.uint32) @ np.array([1, 256, 65536, 16777216], np.uint32); p = np.pad(v, 1, "edge"); P, A, B, C, D = v, p[:-2, 1:-1], p[1:-1, 2:], p[1:-1, :-2], p[2:, 1:-1]
    o = np.repeat(np.repeat(v, 2, 0), 2, 1)
    o[::2, ::2] = np.where((C == A) & (C != D) & (A != B), A, P); o[::2, 1::2] = np.where((A == B) & (A != C) & (B != D), B, P)
    o[1::2, ::2] = np.where((D == C) & (D != B) & (C != A), C, P); o[1::2, 1::2] = np.where((B == D) & (B != A) & (D != C), D, P)
    return np.stack([o >> s & 255 for s in (0, 8, 16, 24)], -1).astype(np.uint8)


def tuxemon(id):
    im = Image.open(TUX / f"{id}-sheet.png").convert("RGBA").crop((0, 0, 64, 64)); a = np.array(im); a[a[..., 3] < 128] = 0
    big = Image.fromarray(epx(epx(a))); al = big.getchannel("A"); rgb = Image.new("RGBA", big.size); rgb.paste(big, mask=al)
    out = premul(big, (S, S)); return paint(out)


def premul(im, size):
    a = np.array(im).astype(float); a[..., :3] *= a[..., 3:] / 255; b = np.array(Image.fromarray(a.round().astype(np.uint8)).resize(size, Image.BOX)).astype(float); k = np.maximum(b[..., 3:], 1) / 255; b[..., :3] = np.minimum(255, b[..., :3] / k); return Image.fromarray(b.round().astype(np.uint8))


def paint(im):
    """Volumen: luz arriba a la izquierda, sombra abajo a la derecha y un poco más de color, para acercarlas a las pintadas."""
    al = im.getchannel("A"); soft = al.filter(ImageFilter.GaussianBlur(7)); hi = ImageChops.subtract(soft, ImageChops.offset(soft, 5, 6)); lo = ImageChops.subtract(ImageChops.offset(soft, 5, 6), Image.new("L", im.size, 0)); a = np.array(im).astype(float)
    s = np.array(soft).astype(float) / 255; g = np.gradient(s); l = np.clip((g[0] + g[1]) * 9, -1, 1)[..., None]; yy = np.linspace(.08, -.12, im.height)[:, None, None]
    lum = a[..., :3].mean(-1, keepdims=True); k = 1 + (l * .22 + yy) * (lum > 45); a[..., :3] = np.clip((lum + (a[..., :3] - lum) * 1.1) * k, 0, 255); return Image.fromarray(a.astype(np.uint8))


def alba():
    """Albaluna: la fusión de Solumbre y Lunaria. Las alas de una, el halo y el fuego del otro, con los colores del amanecer."""
    lu, so = lumbre(21), lumbre(20); c = Image.new("RGBA", (S, S)); d = ImageDraw.Draw(c)
    for r, col in ((46, (255, 214, 96, 70)), (40, (255, 226, 140, 110)), (33, (255, 246, 214, 235))): d.ellipse((64 - r, 50 - r, 64 + r, 50 + r), fill=col)
    for k in range(16):
        t = k * np.pi / 8; r = 60 if k % 2 == 0 else 52; w = .1
        d.polygon([(64 + np.cos(t - w) * 36, 50 + np.sin(t - w) * 36), (64 + np.cos(t) * r, 50 + np.sin(t) * r), (64 + np.cos(t + w) * 36, 50 + np.sin(t + w) * 36)], fill=(255, 206, 84, 255))
    d.ellipse((38, 24, 90, 76), fill=(38, 24, 66, 255)); a = np.array(lu).astype(float); l = a[..., :3] @ [.3, .59, .11] / 255
    stops = np.array([[30, 14, 48], [150, 44, 92], [240, 112, 96], [255, 190, 120], [255, 244, 214]], float); q = np.clip(l * 1.08, 0, .999) * 4; i = q.astype(int); f = (q - i)[..., None]; a[..., :3] = stops[i] * (1 - f) + stops[i + 1] * f
    w = Image.fromarray(a.astype(np.uint8)); w = w.resize((round(w.width * 1.0), round(w.height * 1.0))); c.alpha_composite(w, ((S - w.width) // 2, S - w.height - 2)); return c


ids = [s["id"] for s in json.loads((ROOT / "data/species.json").read_text())]; rows = -(-len(ids) // COLS)
big, mini = Image.new("RGBA", (COLS * S, rows * S)), Image.new("RGBA", (COLS * MINI, rows * MINI))
for n, id in enumerate(ids):
    if id == "albaluna": im = alba()
    elif id in LUMBRE:
        k = lumbre(LUMBRE.index(id)); im = Image.new("RGBA", (S, S)); im.alpha_composite(k, ((S - k.width) // 2, S - k.height - 1))
    else: im = tuxemon(id)
    big.paste(im, (n % COLS * S, n // COLS * S)); t = im.crop(im.getbbox()); z = min((MINI - 2) / t.width, (MINI - 2) / t.height, .5); a = np.array(t).astype(float); a[..., :3] *= a[..., 3:] / 255
    b = np.array(Image.fromarray(a.astype(np.uint8)).resize((max(1, round(t.width * z)), max(1, round(t.height * z))), Image.LANCZOS)).astype(float); b[..., :3] = np.minimum(255, b[..., :3] * 255 / np.maximum(b[..., 3:], 1)); t = ImageEnhance.Sharpness(Image.fromarray(b.astype(np.uint8))).enhance(1.4)
    mini.paste(t, (n % COLS * MINI + (MINI - t.width) // 2, n // COLS * MINI + MINI - t.height - 1))
big.save(ROOT / "assets/monsters.png"); mini.save(ROOT / "assets/minis.png"); print(len(ids), "criaturas", big.size)

# ---------- Personajes ilustrados (8 celdas de 136): combates, retratos de los diálogos y mapa ----------
sheet = Image.open(ROOT / "tools/arte/gente.webp").convert("RGBA"); people = Image.new("RGBA", (8 * 136, 136))
for k in range(8):  # Lina, Tilo, Ámbar, Nilo, Vera, Inés, Elio, Rosa
    x, y = k % 4 * 136, (1 + k // 4) * 136; a = np.array(sheet.crop((x, y, x + 136, y + 136))); a[..., 3] = np.where(a[..., 3] < 90, 0, a[..., 3]); im = Image.fromarray(a); im = im.crop(im.getbbox()); people.paste(im, (k * 136 + (136 - im.width) // 2, 136 - im.height - 1))
people.save(ROOT / "assets/gente.png")
