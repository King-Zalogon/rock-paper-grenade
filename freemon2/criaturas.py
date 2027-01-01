#!/usr/bin/env python3
"""Arma los dibujos de las criaturas que solo existen en FreeMon 2: freemon2/assets/monsters_mas.png y minis_mas.png,
y la caminata en cuatro direcciones de los iniciales: freemon2/assets/andar.png.
También acuesta al Floraculo del vivero, que se queda dormido después de la pelea: freemon2/assets/dormido.png.

Uso: python3 freemon2/criaturas.py
Los recortes de freemon2/arte/ salen de los diseños de Zalo para Mossvale.
tools/juntar.py pega estas hojas a continuación de las comunes."""
import json
from pathlib import Path
import numpy as np
from PIL import Image, ImageEnhance

AQUI = Path(__file__).resolve().parent; S, MINI, COLS = 128, 56, 16
# id: (recorte, tamaño máximo en la celda, ¿darlo vuelta? Todas miran a la izquierda)
FICHA = dict(rumblet=("rumblet", 98, 0), coglet=("coglet", 100, 1), wispurr=("wispurr", 104, 1), parrocket=("parrocket", 92, 0), blastoucan=("blastoucan", 124, 0),
             nebulo=("nebulo", 90, 0), nebulon=("nebulon", 108, 0), cumulo=("cumulo", 125, 0), selenewt=("selenewt", 98, 0), selenautilus=("selenautilus", 126, 0), selenutria=("selenutria", 126, 0))


def abrir(k): return Image.open(AQUI / f"arte/{k}.png").convert("RGBA")


def achicar(im, lim):
    """Reduce sin que el fondo transparente ensucie los bordes."""
    z = min(lim / im.width, lim / im.height); a = np.array(im).astype(float); a[..., :3] *= a[..., 3:] / 255
    b = np.array(Image.fromarray(a.round().astype(np.uint8)).resize((max(1, round(im.width * z)), max(1, round(im.height * z))), Image.LANCZOS)).astype(float)
    b[..., :3] = np.minimum(255, b[..., :3] * 255 / np.maximum(b[..., 3:], 1)); return Image.fromarray(b.round().astype(np.uint8))


# Caminata: arte/andar/ID.png trae celdas de 200x200, una fila por dirección (abajo, arriba, izquierda, derecha) y cinco cuadros (quieto y cuatro del paso).
# El orden es el de JUEGO.andar.ids en src/juego.js; el número es la escala, para que midan en el mapa lo mismo que su miniatura.
ANDAR, PASO = dict(rumblet=.30, coglet=.275, wispurr=.29), 64


def andar():
    hoja = Image.new("RGBA", (5 * PASO, len(ANDAR) * 4 * PASO))
    for n, (id, z) in enumerate(ANDAR.items()):
        im, lado = abrir(f"andar/{id}"), round(200 * z)
        for k in range(20):
            x, y = k % 5, k // 5; t = ImageEnhance.Sharpness(achicar(im.crop((x * 200, y * 200, x * 200 + 200, y * 200 + 200)), lado)).enhance(1.4)
            hoja.alpha_composite(t, (x * PASO + (PASO - lado) // 2, (n * 4 + y) * PASO + PASO - lado))
    hoja.save(AQUI / "assets/andar.png", optimize=True)


def dormido():
    """El último cuadro del desmayo del Floraculo: acostado entre sus pétalos, con los ojos cerrados."""
    im = Image.open(AQUI.parent / "criaturas/056-floraculo/nuevo/combate.png").convert("RGBA").crop((768, 768, 1024, 1024)); im = achicar(im.crop(im.getchannel("A").point(lambda v: 255 if v > 24 else 0).getbbox()), 176)
    ImageEnhance.Sharpness(im).enhance(1.3).save(AQUI / "assets/dormido.png", optimize=True)


def main():
    ids = [s["id"] for s in json.loads((AQUI / "data/species_mas.json").read_text())]; assert set(ids) == set(FICHA), set(ids) ^ set(FICHA); rows = -(-len(ids) // COLS)
    big, mini = Image.new("RGBA", (COLS * S, rows * S)), Image.new("RGBA", (COLS * MINI, rows * MINI))
    for n, id in enumerate(ids):
        k, lim, vuelta = FICHA[id]; im = achicar(abrir(k), lim); im = im.transpose(Image.FLIP_LEFT_RIGHT) if vuelta else im
        im = ImageEnhance.Sharpness(im).enhance(1.3); big.alpha_composite(im, (n % COLS * S + (S - im.width) // 2, n // COLS * S + S - im.height - 1))
        t = ImageEnhance.Sharpness(achicar(im, min(MINI - 2, max(im.size) / 2))).enhance(1.4); mini.alpha_composite(t, (n % COLS * MINI + (MINI - t.width) // 2, n // COLS * MINI + MINI - t.height - 1))
    big.save(AQUI / "assets/monsters_mas.png", optimize=True); mini.save(AQUI / "assets/minis_mas.png", optimize=True); andar(); dormido(); print(len(ids), "criaturas propias")


if __name__ == "__main__": main()
