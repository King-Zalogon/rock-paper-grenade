#!/usr/bin/env python3
"""Arma los dibujos de las criaturas que solo existen en FreeMon 2: freemon2/assets/monsters_mas.png y minis_mas.png.

Uso: python3 freemon2/criaturas.py
Los recortes de freemon2/arte/ salen de los diseños de Zalo para Mossvale. Plenewt y Novinewt se componen acá a partir de Selenewt.
tools/juntar.py pega estas hojas a continuación de las comunes."""
import json
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter

AQUI = Path(__file__).resolve().parent; S, MINI, COLS = 128, 56, 16
# id: (recorte, tamaño máximo en la celda, ¿darlo vuelta? Todas miran a la izquierda)
FICHA = dict(rumblet=("rumblet", 98, 0), coglet=("coglet", 100, 1), wispurr=("wispurr", 104, 1), parrocket=("parrocket", 92, 0), blastoucan=("blastoucan", 124, 0),
             nebulo=("nebulo", 90, 0), nebulon=("nebulon", 108, 0), cumulo=("cumulo", 125, 0), selenewt=("selenewt", 98, 0), plenewt=(None, 125, 0), novinewt=(None, 122, 0))


def abrir(k): return Image.open(AQUI / f"arte/{k}.png").convert("RGBA")


def achicar(im, lim):
    """Reduce sin que el fondo transparente ensucie los bordes."""
    z = min(lim / im.width, lim / im.height); a = np.array(im).astype(float); a[..., :3] *= a[..., 3:] / 255
    b = np.array(Image.fromarray(a.round().astype(np.uint8)).resize((max(1, round(im.width * z)), max(1, round(im.height * z))), Image.LANCZOS)).astype(float)
    b[..., :3] = np.minimum(255, b[..., :3] * 255 / np.maximum(b[..., 3:], 1)); return Image.fromarray(b.round().astype(np.uint8))


def degrade(im, paradas, k=1.0):
    """Recolorea según la luz de cada punto."""
    a = np.array(im).astype(float); l = np.clip(a[..., :3] @ [.3, .59, .11] / 255, 0, .999); p = np.array(paradas, float); q = l * (len(p) - 1); i = q.astype(int); f = (q - i)[..., None]
    a[..., :3] = a[..., :3] * (1 - k) + (p[i] * (1 - f) + p[i + 1] * f) * k; return Image.fromarray(a.astype(np.uint8))


def luna(r, claro):
    """Un disco de luna: llena y encendida, o nueva, con apenas un borde de luz."""
    n = r * 2 + 60; im = Image.new("RGBA", (n, n)); c = n // 2; d = ImageDraw.Draw(im)
    for k in range(28, 0, -1): d.ellipse((c - r - k, c - r - k, c + r + k, c + r + k), fill=((255, 240, 180) if claro else (110, 200, 255)) + (int((28 - k) * (5.5 if claro else 3.2)),))
    d.ellipse((c - r, c - r, c + r, c + r), fill=(255, 246, 208, 255) if claro else (150, 226, 255, 255))
    if not claro: d.ellipse((c - r + 9, c - r + 5, c + r + 1, c + r - 7), fill=(26, 24, 48, 255))
    borde = im.copy()
    for x, y, q in ((-.45, -.35, .2), (.3, -.5, .13), (.15, .1, .25), (-.3, .45, .16), (.55, .4, .14), (-.65, .1, .1), (.62, -.1, .1)):
        d.ellipse((c + (x - q) * r, c + (y - q) * r, c + (x + q) * r, c + (y + q) * r), fill=(236, 218, 160, 255) if claro else (40, 38, 70, 255))
    return Image.blend(borde, im, .8)


def plenewt():
    """Luna llena: la cola abraza un disco encendido y las manchas oscuras se vuelven plateadas."""
    b = degrade(abrir("selenewt"), [[44, 48, 84], [112, 128, 182], [186, 202, 232], [240, 238, 236], [255, 252, 238]], .85); a = np.array(abrir("selenewt")).astype(int); w, h = b.size
    ojos = Image.new("L", b.size); d = ImageDraw.Draw(ojos); d.ellipse((104, 232, 236, 346), fill=255); d.ellipse((0, 250, 48, 340), fill=255); b.paste(abrir("selenewt"), mask=Image.fromarray(np.minimum(np.array(ojos), np.where(a[..., :3].max(-1) < 140, 255, 0)).astype(np.uint8)))
    c = Image.new("RGBA", (w + 40, h + 60)); m = luna(142, True); c.alpha_composite(m, (440 - m.width // 2 + 10, 0)); c.alpha_composite(b, (10, 40)); return c.crop(c.getbbox())


def novinewt():
    """Luna nueva: el lado oculto. Cuerpo de noche, manchas que brillan y un eclipse detrás de la cabeza."""
    o = abrir("selenewt_alerta").resize((627, 579), Image.LANCZOS); a = np.array(o).astype(float); l = a[..., :3] @ [.3, .59, .11] / 255
    p = np.array([[8, 8, 20], [118, 222, 255], [70, 118, 190], [46, 44, 92], [34, 30, 68], [58, 54, 112]], float); x = np.array([0, .3, .52, .72, .86, 1.])
    n = np.stack([np.interp(l, x, p[:, k]) for k in range(3)], -1); osc = np.clip((.34 - l) / .1, 0, 1)[..., None]  # lo que ya era oscuro sigue oscuro; las manchas grises se encienden
    a[..., :3] = n * (1 - osc) + np.array([16, 15, 34]) * osc; b = Image.fromarray(a.astype(np.uint8))
    e = Image.new("L", b.size); ImageDraw.Draw(e).ellipse((112, 164, 252, 290), fill=255); e = e.filter(ImageFilter.GaussianBlur(2)); ojo = degrade(o, [[4, 6, 20], [30, 110, 170], [120, 240, 255], [220, 255, 255]]); b.paste(ojo, mask=Image.fromarray(np.minimum(np.array(e), np.array(b)[..., 3])))
    halo = b.getchannel("A").filter(ImageFilter.MaxFilter(7)); c = Image.new("RGBA", (b.width + 80, b.height + 60)); m = luna(150, False); c.alpha_composite(m, (300 - m.width // 2, 0)); f = Image.new("RGBA", b.size, (120, 210, 255, 255)); f.putalpha(halo); c.alpha_composite(f, (40, 50)); c.alpha_composite(b, (40, 50)); return c.crop(c.getbbox())


def main():
    ids = [s["id"] for s in json.loads((AQUI / "data/species_mas.json").read_text())]; assert set(ids) == set(FICHA), set(ids) ^ set(FICHA); rows = -(-len(ids) // COLS)
    big, mini = Image.new("RGBA", (COLS * S, rows * S)), Image.new("RGBA", (COLS * MINI, rows * MINI))
    for n, id in enumerate(ids):
        k, lim, vuelta = FICHA[id]; im = achicar(abrir(k) if k else globals()[id](), lim); im = im.transpose(Image.FLIP_LEFT_RIGHT) if vuelta else im
        im = ImageEnhance.Sharpness(im).enhance(1.3); big.alpha_composite(im, (n % COLS * S + (S - im.width) // 2, n // COLS * S + S - im.height - 1))
        t = ImageEnhance.Sharpness(achicar(im, min(MINI - 2, max(im.size) / 2))).enhance(1.4); mini.alpha_composite(t, (n % COLS * MINI + (MINI - t.width) // 2, n // COLS * MINI + MINI - t.height - 1))
    big.save(AQUI / "assets/monsters_mas.png", optimize=True); mini.save(AQUI / "assets/minis_mas.png", optimize=True); print(len(ids), "criaturas propias")


if __name__ == "__main__": main()
