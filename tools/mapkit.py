"""Mini lenguaje para dibujar mapas: cada mapa se compone como imagen y después se corta en tiles de 16x16.

Comportamiento de cada celda (una letra por celda):
  . piso   # sólido   g pasto alto   c piso con encuentros (cuevas)   w agua   v < > escalón que se salta   i hielo
  1 a 8 y s: cintas, flechas y frenos de los acertijos (ver acertijos.py)
"""
import functools, random, zlib
from pathlib import Path
import numpy as np
from PIL import Image

T = 16
JIT = [0, 1, 1, 0, 0, 1, 2, 2, 1, 0, 0, 1, 1, 2, 1, 0]


class Art:
    def __init__(s, tux):
        s.dir = Path(tux) / "mods/tuxemon"; s.c = {}

    def sheet(s, n):
        if n not in s.c:
            p = s.dir / ("gfx/tilesets/core_" + n + ".png")
            im = Image.open(p).convert("RGBA"); a = np.array(im)
            m = (a[..., 3] > 0) & (a[..., 3] < 255) & (a[..., 3] > 60)  # sombras suaves -> semitransparencia uniforme
            a[m, 3] = 90; a[a[..., 3] <= 60, 3] = 0; s.c[n] = Image.fromarray(a)
        return s.c[n]

    def get(s, n, x, y, w=1, h=1):
        return s.sheet(n).crop((round(x * T), round(y * T), round((x + w) * T), round((y + h) * T)))


BASE = dict(pasto=("outdoor_nature", 16, 0), bosque=("outdoor_nature", 8, 0), claro=("outdoor_nature", 24, 0), arena=("outdoor_nature", 32, 0),
            tierra=("outdoor_nature", 0, 32), gris=("outdoor_nature", 8, 32), nieve=("outdoor_nature", 24, 32), menta=("outdoor_nature", 16, 32))
RIM = dict(pasto=(74, 222, 96), bosque=(52, 190, 110), claro=(120, 240, 150), arena=(240, 226, 160), tierra=(228, 196, 132), gris=(196, 196, 206), nieve=(255, 255, 255), menta=(200, 246, 220))
CLIFF = dict(marron=(5, 32), gris=(13, 32), nieve=(29, 32), verde=(21, 0), menta=(21, 32))
LEDGE = dict(pasto=(18, 11), bosque=(10, 11), claro=(26, 11), tierra=(2, 43), gris=(10, 43), nieve=(26, 43), arena=(2, 43), menta=(18, 43))
TALL = dict(pasto=(17, 2), bosque=(9, 2), claro=(25, 2), nieve=(25, 34), arena=(17, 2), tierra=(17, 2), gris=(9, 2), menta=(9, 2))
TREE = dict(pino=(44, 0), redondo=(48, 0), pinazul=(44, 4), dorado=(48, 4), pinonieve=(44, 8), nevado=(48, 8), abeto=(44, 12))
BLD = {  # hoja, x, y, ancho, alto, puerta(dx, dy)
    "centro": (20, 5, 5, 4, 2, 3), "tienda": (10, 5, 5, 4, 2, 3), "amarillo": (15, 5, 5, 4, 2, 3), "verde": (25, 5, 5, 4, 2, 3), "umbra": (30, 5, 5, 4, 2, 3),
    "lab": (30, 1, 5, 4, 2, 3), "gris": (0, 5, 5, 4, 2, 3), "oscuro": (5, 5, 5, 4, 2, 3), "gim_blanco": (0, 0, 7, 5, 3, 4), "gim_gris": (7, 0, 7, 5, 3, 4), "gim_oro": (14, 0, 7, 5, 3, 4),
    "gim_cian": (21, 0, 7, 5, 3, 4), "teja": (0, 9, 5, 4, 3, 3), "vino": (5, 9, 5, 4, 3, 3), "madera": (10, 9, 5, 4, 3, 3), "madera2": (15, 9, 5, 4, 3, 3), "papel": (20, 9, 5, 4, 3, 3),
    "pizarra": (25, 9, 6, 4, 4, 3), "cabana": (7, 19, 5, 6, 3, 5), "cabana_roja": (12, 19, 5, 6, 3, 5), "cabana_gris": (17, 19, 5, 6, 3, 5), "alta": (12, 26, 5, 8, 3, 7), "alta_roja": (17, 26, 5, 8, 3, 7),
    "cafe": (7, 26, 5, 5, 3, 4), "faro": (36, 14, 9, 13, 4, 12), "oriental": (27, 22, 4, 3, 1, 2), "oriental2": (31, 24, 4, 3, 1, 2), "dojo": (27, 25, 4, 3, 1, 2), "torre": (31, 19, 4, 5, 1, 4)}
PROP = {  # hoja, x, y, ancho, alto, filas sólidas (desde abajo)
    "cartel": ("set pieces", 13, 5.94, 1, 1, 1), "cartel_metal": ("set pieces", 12, 5.94, 1, 1, 1), "buzon": ("set pieces", 8, 5.7, 1, 1.3, 1),
    "fuente": ("city_and_country", 22, 9, 3, 3, 2), "puesto": ("city_and_country", 18, 22, 5, 6, 3), "banco": ("city_and_country", 28, 4, 3, 2, 1), "tocon": ("outdoor_nature", 54, 2, 2, 2, 2),
    "tocon1": ("outdoor_nature", 53, 2, 1, 1, 1), "tocon_n": ("outdoor_nature", 53, 10, 1, 1, 1), "rocan1": ("outdoor_nature", 43, 9, 1, 1, 1), "arbolito": ("outdoor_nature", 52, 0, 1, 2, 1), "cajon1": ("city_and_country", 31, 2, 1, 1, 1), "barril1": ("city_and_country", 33, 0, 1, 1.4, 1),
    "roca": ("outdoor_nature", 42, 4, 1, 1, 1), "roca2": ("outdoor_nature", 43, 5, 1, 1, 1), "rocag": ("outdoor_nature", 42, 6, 2, 2, 2), "rocam": ("outdoor_nature", 42, 2, 2, 2, 2), "rocan": ("outdoor_nature", 42, 14, 2, 2, 2),
    "tronco": ("outdoor_nature", 53, 0, 4, 1, 1), "arbusto": ("outdoor_nature", 16, 2, 1, 1, 1), "farol": ("set pieces", 8, 35.7, 1, 2.3, 1), "cajon": ("city_and_country", 30, 0, 1, 2, 1), "barril": ("city_and_country", 33, 0, 1, 2, 1),
    "estatua": ("set pieces", 6, 34, 1, 2, 1), "maceta": ("set pieces", 8, 34, 1, 1, 1), "banner": ("city_and_country", 5, 27, 1, 2, 1), "cristal": ("outdoor", 22, 68, 1, 1, 1), "cristal2": ("outdoor", 24, 68, 1, 1, 1),
    "columna": ("outdoor", 27, 63, 1, 3, 1), "idolo": ("outdoor", 18, 55.5, 1, 2.3, 1), "hongo": ("outdoor", 23, 67, 1, 1, 1), "nenufar": ("outdoor", 24, 30, 1, 1, 1), "torii": ("buildings", 31.4, 27, 2.2, 2, 0), "camion": ("outdoor", 21, 45.5, 3, 2, 1),
    "maquina": ("outdoor", 28, 42.5, 6, 4.6, 3), "tambores": ("set pieces", 5, 4, 1, 1, 1), "tuberia": ("set pieces", 10, 7, 3, 3, 2), "silo": ("set pieces", 15, 12, 4, 4, 2),
    # interiores
    "pc": ("set pieces", 1, 5, 2, 2, 1), "tv": ("set pieces", 14, 0, 3, 2, 1), "cama": ("set pieces", 10, 3, 1, 2, 2), "planta": ("set pieces", 9, 3, 1, 2, 1), "lampara": ("set pieces", 8, 3, 1, 2, 1), "heladera": ("set pieces", 3, 3.5, 1, 1.5, 1),
    "cocina": ("set pieces", 0, 17, 4, 2, 1), "mesa": ("set pieces", 14, 34.4, 3, 2.2, 2), "mesita": ("set pieces", 3, 38, 2, 2, 1), "silla": ("set pieces", 14, 39, 1, 1, 0), "sillon": ("set pieces", 17, 39, 3, 1, 1),
    "libros": ("set pieces", 0, 30, 2, 2, 1), "libros2": ("set pieces", 2, 30, 2, 2, 1), "estante": ("set pieces", 16, 29, 3, 2, 1), "gondola": ("set pieces", 1, 7, 2, 2, 1), "gondola2": ("set pieces", 0, 7, 1, 2, 1),
    "mostrador": ("set pieces", 14, 5, 4, 2, 1), "mostrador2": ("set pieces", 15, 5, 2, 2, 1), "curadora": ("set pieces", 7, 7, 2, 2, 1), "pizarron": ("set pieces", 10, 29, 2, 1, 0), "alfombra": ("indoor_floors", 26, 9, 3, 3, 0), "alfombra_r": ("indoor_floors", 26, 3, 3, 3, 0),
    "alfombra_v": ("indoor_floors", 26, 0, 3, 3, 0), "cuadro": ("set pieces", 15, 27.5, 1, 1, 0), "cuadro2": ("set pieces", 23, 34, 2, 2, 0), "armadura": ("set pieces", 8, 24, 1, 2, 1), "computadora": ("set pieces", 7, 17.5, 1, 1.5, 1), "matraz": ("set pieces", 17, 34.2, 2, 1.8, 1),
    "camaheladera": ("set pieces", 0, 25.5, 1, 2.2, 2), "tapete": ("indoor_floors", 28, 18, 3, 2, 0), "ventana": ("set pieces", 22, 21.2, 2, 1.8, 0), "trofeo": ("outdoor", 10, 43, 1, 1, 1), "expendedora": ("outdoor", 18, 49, 1, 2, 1), "arcade": ("outdoor", 13, 49, 1, 2, 1)}


def chain(f):
    """Los métodos de dibujo que no devuelven nada devuelven el mapa, para poder encadenarlos."""
    @functools.wraps(f)
    def g(s, *a, **k):
        r = f(s, *a, **k); return s if r is None else r
    return g


class Map:
    art = None
    all = {}

    def __init__(s, id, name, w, h, base="pasto", music="ruta", bg="pasto", kind="out", **kw):
        s.id, s.name, s.w, s.h, s.base, s.music, s.bg, s.kind, s.kw = id, name, w, h, base, music, bg, kind, kw
        s.g = Image.new("RGBA", (w * T, h * T), (0, 0, 0, 255)); s.o = Image.new("RGBA", (w * T, h * T)); s.c = Image.new("RGBA", (w * T, T))  # c: copas que asoman por arriba del mapa
        s.b = [["."] * w for _ in range(h)]; s.r = random.Random(zlib.crc32(id.encode()))
        s.warps, s.npcs, s.signs, s.trig, s.exits, s.con, s.enc = [], [], [], [], {}, {}, {}; s.bt, s.props = [], []
        s.pathm = set(); s.openm = None; s.keep = set(); s.spawns = {}
        s.houses, s.lights = [], []; s.rock, s.wall = set(), None
        if kind == "out": s.fill(0, 0, w, h, base); base == "nieve" or s.patches()
        assert id not in Map.all; Map.all[id] = s

    # --- piezas básicas ---
    @chain
    def paste(s, im, x, y, over=0, layer=None):
        """Dibuja im con su esquina en la celda (x, y). Las primeras `over` filas van también en la capa superior."""
        px, py = round(x * T), round(y * T); (layer or s.g).alpha_composite(im, (max(0, px), max(0, py)), (max(0, -px), max(0, -py))) if px < s.w * T and py < s.h * T else None
        if over and not layer: s.paste(im.crop((0, 0, im.width, over * T)), x, y, 0, s.o)

    def tex(s, name):
        a = np.array(s.art.get(*BASE[name], 2, 2)); return np.tile(a, (s.h // 2 + 1, s.w // 2 + 1, 1))[:s.h * T, :s.w * T]

    @chain
    def fill(s, x, y, w, h, name):
        s.g.paste(Image.fromarray(s.tex(name)).crop((x * T, y * T, (x + w) * T, (y + h) * T)), (x * T, y * T)); return s

    @chain
    def set(s, x, y, c):
        if 0 <= x < s.w and 0 <= y < s.h: s.b[y][x] = c

    def at(s, x, y): return s.b[y][x] if 0 <= x < s.w and 0 <= y < s.h else "#"

    def blob(s, cells, r=5):
        """Máscara de píxeles de un conjunto de celdas, con bordes irregulares y esquinas redondeadas."""
        m = np.zeros((s.h * T, s.w * T), bool)
        has = lambda x, y: (min(max(x, 0), s.w - 1), min(max(y, 0), s.h - 1)) in cells
        yy, xx = np.mgrid[0:T, 0:T]; J = np.array(JIT)
        for x, y in cells:
            if not (0 <= x < s.w and 0 <= y < s.h): continue
            t = np.ones((T, T), bool); L, R, U, D = has(x - 1, y), has(x + 1, y), has(x, y - 1), has(x, y + 1)
            if not L: t &= xx >= J[yy]
            if not R: t &= 15 - xx >= J[yy]
            if not U: t &= yy >= J[xx]
            if not D: t &= 15 - yy >= J[xx]
            for a, b, cx, cy in ((L, U, r, r), (R, U, 15 - r, r), (L, D, r, 15 - r), (R, D, 15 - r, 15 - r)):
                if not a and not b:
                    q = ((xx < cx) if cx == r else (xx > cx)) & ((yy < cy) if cy == r else (yy > cy)); t &= ~(q & ((xx - cx) ** 2 + (yy - cy) ** 2 > (r + .5) ** 2))
            m[y * T:y * T + T, x * T:x * T + T] = t
        return m

    @staticmethod
    def grow(m, n=1):
        for _ in range(n):
            p = np.pad(m, 1, mode="edge"); m = p[1:-1, 1:-1] | p[:-2, 1:-1] | p[2:, 1:-1] | p[1:-1, :-2] | p[1:-1, 2:]
        return m

    @chain
    def terrain(s, cells, name, rim=None):
        cells = {(x, y) for x, y in cells if 0 <= x < s.w and 0 <= y < s.h}
        if not cells: return s
        m = s.blob(cells); a = np.array(s.g); a[m] = s.tex(name)[m]; inner = ~s.grow(~m); edge = m & ~inner
        c = np.array(rim or RIM[name]); a[edge, :3] = (a[edge, :3] * .75).astype("uint8"); out = s.grow(m) & ~m; a[out, :3] = np.array(RIM[s.base] if s.kind == "out" and s.base in RIM else c)
        s.g = Image.fromarray(a); return s

    @chain
    def water(s, cells, shore="arena"):
        cells = set(cells); m = s.blob(cells, 7); a = np.array(s.g); g1, g3 = s.grow(m), s.grow(m, 3)
        a[g3 & ~g1, :3] = RIM[shore]; a[g1 & ~m] = (58, 92, 140, 255)
        down = np.roll(m, 2, 0); down[:2] = m[:2]; a[m] = (0, 0, 0, 0); a[m & ~down] = (40, 80, 150, 255); s.g = Image.fromarray(a)
        for x, y in cells: s.set(x, y, "w")
        return s

    def rect(s, x, y, w, h): return {(i, j) for i in range(x, x + w) for j in range(y, y + h)}

    def line(s, pts, w=2):
        """Celdas de un camino de ancho w que une los puntos con tramos rectos."""
        out = set()
        for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
            out |= s.rect(min(x0, x1), min(y0, y1), abs(x1 - x0) + w, abs(y1 - y0) + w)
        return out

    # --- exterior ---
    def path(s, pts, w=2, name="tierra"): c = s.line(pts, w); s.pathm |= c; s._paths = getattr(s, "_paths", {}); s._paths.setdefault(name, set()).update(c); return s

    def open(s, *rects):
        """Zonas abiertas (x, y, ancho, alto); el resto del mapa se llena de árboles o montaña."""
        s.openm = s.openm or set()
        for r in rects: s.openm |= s.rect(*r)
        return s

    def finish_ground(s): 
        for n, c in getattr(s, "_paths", {}).items(): s.terrain(c, n)
        return s

    @chain
    def tree(s, x, y, kind="redondo"):
        im = s.art.get("outdoor_nature", *TREE[kind.split(":")[0]], 2, 3)
        if ":" in kind: im = s.tint(im, kind.split(":")[1])
        s.paste(im, x, y - 1, 1)
        if y == 0: s.c.alpha_composite(im.crop((0, 0, im.width, T)), (x * T, 0)) if 0 <= x < s.w - 1 else None
        for i, j in s.rect(x, y, 2, 2): s.set(i, j, "#")

    @staticmethod
    def tint(im, k):
        a = np.array(im).astype(int); g = (a[..., 1] > a[..., 0]) & (a[..., 1] > a[..., 2]); l = a[..., 1:2] / 255
        c = dict(lila=(190, 130, 240), otono=(250, 140, 50), bruma=(120, 150, 170))[k]; a[g, :3] = (l * np.array(c) * 1.05).clip(0, 255)[g]; return Image.fromarray(a.astype("uint8"))

    def woods(s, kind="redondo", mix=None, p=.25):
        """Árboles en cada bloque de 2x2 que no toca una zona abierta."""
        for y in range(0, s.h, 2):
            for x in range(0, s.w, 2):
                if not (s.rect(x, y, 2, 2) & s.openm): s.tree(x, y, mix if mix and s.r.random() < p else kind)
        return s

    def cliff(s, cells, style="marron", dark=1.0, face_only=False):
        cx, cy = CLIFF[style]; cells = {(x, y) for x, y in cells}; s.rock |= cells
        inn = lambda x, y: (min(max(x, 0), s.w - 1), min(max(y, 0), s.h - 1)) in cells; face = lambda x, y: inn(x, y) and not (y + 1 >= s.h or inn(x, y + 1))
        tiles = {}
        for x, y in sorted(cells, key=lambda c: c[::-1]):
            if not (0 <= x < s.w and 0 <= y < s.h): continue
            f = face(x, y); L = inn(x - 1, y) and (f or not face(x - 1, y)); R = inn(x + 1, y) and (f or not face(x + 1, y)); U = inn(x, y - 1)
            i = 0 if not L else 2 if not R else 1; j = 2 if f else 0 if not U else 1; k = (i, j, not L and not R)
            if k not in tiles:
                im = s.art.get("outdoor_nature", cx + i, cy + j)
                if k[2]: im.paste(s.art.get("outdoor_nature", cx + 2, cy + j).crop((8, 0, 16, 16)), (8, 0))
                if j < 2 and dark < 1: a = np.array(im).astype(float); e = a[..., :3].sum(-1); a[..., :3] *= dark; im = Image.fromarray(a.astype("uint8"))
                tiles[k] = im
            s.paste(tiles[k], x, y); s.set(x, y, "#")
        return s

    def ledge(s, x, y, w, style=None):
        lx, ly = LEDGE[style or s.base]
        for i in range(w): s.paste(s.art.get("outdoor_nature", lx + (0 if i == 0 else 2 if i == w - 1 else 1), ly), x + i, y); s.set(x + i, y, "v")
        return s

    def grass(s, *rects, style=None):
        im = s.art.get("outdoor_nature", *TALL[style or s.base])
        for r in rects:
            for x, y in sorted(s.rect(*r)):
                if s.at(x, y) == "." and (x, y) not in s.pathm and (x, y) not in s.keep: s.paste(im, x, y); s.set(x, y, "g")
        return s

    def flowers(s, n=20, rows=(1, 4, 7, 10)):
        """Flores en manchones de un mismo color: más tupidas en el medio y sueltas en los bordes."""
        for _ in range(n):
            cx, cy, row, k = s.r.randrange(s.w), s.r.randrange(s.h), s.r.choice(rows), s.r.randint(3, 7)
            if n <= 0 or s.at(cx, cy) != "." or (cx, cy) in s.pathm: continue
            for _ in range(k):
                x, y = round(cx + s.r.gauss(0, 1.1)), round(cy + s.r.gauss(0, .9))
                if s.at(x, y) == "." and (x, y) not in s.pathm and (x, y) not in s.keep: s.paste(s.art.get("outdoor_nature", 59, row + (1 if (x, y) == (cx, cy) else s.r.choice((-1, 0)))), x, y); s.keep.add((x, y)); n -= 1
        return s

    def pebbles(s, n=10, y0=4):
        for _ in range(n * 4):
            x, y = s.r.randrange(s.w), s.r.randrange(s.h)
            if n and s.at(x, y) in ".c" and (x, y) not in s.keep: s.paste(s.art.get("outdoor_nature", 40 + s.r.choice([0, 1]), y0 + (0 if s.r.random() < .4 else 1)), x, y) if s.r.random() < .7 else None; n -= 1
        return s

    def prop(s, name, x, y):
        s.props.append((name, x, y)); sh, sx, sy, w, h, solid = PROP[name]; im = s.art.get(sh, sx, sy, w, h); H = -(-round(h * 100) // 100); oy = y + (H - h); W = -(-round(w * 100) // 100)
        s.paste(im, x, oy)
        if solid < H and solid: 
            top = (H - solid) * T - round((H - h) * T); s.paste(im.crop((0, 0, im.width, max(1, top))), x, oy, 0, s.o)
        for i, j in s.rect(x, y + H - solid, W, solid): s.set(i, j, "#")
        return s

    def fence(s, x, y, w):
        for i in range(w): s.paste(s.art.get("outdoor", 16 if i == 0 else 18 if i == w - 1 else 17, 26), x + i, y); s.set(x + i, y, "#")
        return s

    def bld(s, name, x, y, to=None, sign=None):
        """Edificio con su puerta. `to` es el mapa interior."""
        sx, sy, w, h, dx, dy = BLD[name]; s.houses.append([x, y, w, h, dx, name]); s.paste(s.art.get("buildings", sx, sy, w, h), x, y, 1)
        for i, j in s.rect(x, y, w, h): s.set(i, j, "#")
        if to: s.warp(x + dx, y + dy, to); s.set(x + dx, y + dy, ".")
        s.keep |= s.rect(x + dx, y + dy + 1, 1, 2)
        if sign: s.prop("cartel", x + dx + 2 if dx + 2 < w + 1 else x + dx - 2, y + dy + 1); s.signs.append([x + dx + 2 if dx + 2 < w + 1 else x + dx - 2, y + dy + 1, sign])
        return s

    def cavedoor(s, x, y, to, at=None, style="marron"):
        cx = {"marron": 7, "gris": 15, "nieve": 31, "menta": 23, "verde": 23}[style]; cy = 3 if style == "verde" else 35
        s.paste(s.art.get("outdoor_nature", cx, cy), x, y); s.set(x, y, "."); s.warp(x, y, to, at); s.keep |= s.rect(x, y + 1, 1, 2); return s

    # --- interior ---
    def room(s, wall, floor, doors=None):
        """Habitación: 3 filas de pared arriba, piso, y el felpudo de salida en la última fila."""
        wx, wy = wall
        for x in range(s.w):
            c = 0 if x == 0 else 2 if x == s.w - 1 else 1
            for j in range(3): s.paste(s.art.get("indoor_walls", wx + c, wy + 2 + j), x, j); s.set(x, j, "#")
            for y in range(3, s.h - 1): s.paste(s.art.get("indoor_floors", *(floor if isinstance(floor, tuple) else floor[(x + y) % 2])), x, y)
            s.set(x, s.h - 1, "#")
        s.floor = floor; return s

    def mat(s, x, to=None, at=None):
        for i in range(2):
            s.paste(s.art.get("indoor_floors", *(s.floor if isinstance(s.floor, tuple) else s.floor[0])), x + i, s.h - 1); m = Image.new("RGBA", (16, 9), (178, 44, 52, 255)); m.paste((222, 92, 84, 255), (0, 2, 16, 7)); s.paste(m, x + i, s.h - 1); s.set(x + i, s.h - 1, "."); s.warp(x + i, s.h - 1, to or "@", at)
        s.spawns["in"] = [x, s.h - 2, "u"]; return s

    # --- acertijos ---
    def plain(s): return dict(w=s.w, h=s.h, b="".join("".join(r) for r in s.b), bt=s.bt, np=s.npcs, wp=s.warps)
    def gate(s, x, y, col, inv=0): s.npcs.append(dict(s="*barrera", x=x, y=y, d="d", col=col, **({"inv": 1} if inv else {}), **({"no": s.kw["pf"]} if "pf" in s.kw else {}))); return s
    def ball(s, x, y): s.npcs.append(dict(s="*bocha", x=x, y=y, d="d")); return s
    def piece(s, k, x, y, col="f"): s.bt.append([x, y, k, col]); return s

    # --- detalles automáticos ---
    def patches(s):
        """Manchones de pasto un poco más oscuro, para que el suelo no sea un color parejo."""
        r = random.Random(s.w * 31 + s.h); spots = [(r.uniform(0, s.w), r.uniform(0, s.h), r.uniform(1.6, 4.2), r.uniform(1.2, 2.8)) for _ in range(s.w * s.h // 55)]
        cells = {(x, y) for x in range(s.w) for y in range(s.h) if any(((x - a) / c) ** 2 + ((y - b) / d) ** 2 < 1 for a, b, c, d in spots)}
        m = s.blob(cells, 7); a = np.array(s.g); f = a[..., :3].astype(float) * (.93, .945, .95); a[m, :3] = f[m].astype("uint8"); s.g = Image.fromarray(a)

    def spare(s):
        """Celdas de piso donde se puede poner un adorno sin tapar nada importante."""
        used = set(s.keep) | {(n["x"] + i, n["y"] + j) for n in s.npcs for i in (-1, 0, 1) for j in (-1, 0, 1)} | {(w[0] + i, w[1] + j) for w in s.warps for i in (-1, 0, 1) for j in (-1, 0, 1, 2)} | {(q[0], q[1] + j) for q in s.signs for j in (0, 1)}
        for t in s.trig: used |= s.rect(t["x"] - 1, t["y"] - 1, t["w"] + 2, t["h"] + 2)
        for n in s.npcs:
            if "tr" in n: dx, dy = dict(u=(0, -1), d=(0, 1), l=(-1, 0), r=(1, 0))[n["d"]]; used |= {(n["x"] + dx * i, n["y"] + dy * i) for i in range(n.get("see", 4) + 2)}
        return used | s.pathm

    def open_after(s, x, y):
        """¿Se puede seguir pasando alrededor si (x, y) queda sólida? Mira que sus vecinas libres sigan unidas entre sí."""
        ring = [(x + i, y + j) for i, j in ((-1, -1), (0, -1), (1, -1), (1, 0), (1, 1), (0, 1), (-1, 1), (-1, 0))]; f = [s.at(*c) in ".gc" for c in ring]
        if s.at(x, y) not in ".c" or not (0 < x < s.w - 1 and 0 < y < s.h - 1): return False
        turns = sum(f[i] != f[i - 1] for i in range(8)); return all(f) or (turns == 2 and sum(f) >= 4)

    def decal(s, im, x, y, dx=0, dy=0): s.paste(im, x + dx / T, y + dy / T); s.keep.add((x, y))

    def adorn(s):
        r = random.Random(zlib.crc32(s.id.encode()) + 7); used = s.spare(); nature = lambda x, y, w=1, h=1: s.art.get("outdoor_nature", x, y, w, h); snow = s.base == "nieve"
        def solid(name, x, y):
            _, _, _, w, h, _ = PROP[name]
            if (x, y) in used or not s.open_after(x, y) or (h > 1 and (x, y - 1) in used and s.at(x, y - 1) != "#"): return False
            s.prop(name, x, y - (-(-round(h * 100) // 100) - 1)); used.add((x, y)); return True
        if s.kind == "cave":
            lit = [(n, x, y) for n, x, y in s.props if n in ("cristal", "cristal2", "hongo")]
            for y in range(1, s.h - 1):
                for x in range(1, s.w - 1):
                    if s.at(x, y) not in ("c" if "pf" in s.kw else ".c") or (x, y) in used: continue
                    wall = sum(s.at(x + i, y + j) == "#" for i, j in ((0, -1), (-1, 0), (1, 0), (0, 1)))
                    if wall and r.random() < .16:
                        n = r.choice(["roca", "roca2", "roca", "cristal", "cristal2", "hongo"])
                        if solid(n, x, y) and n[0] in "ch": lit.append((n, x, y))
                    elif r.random() < .05: s.decal(nature(40 + r.randrange(2), 4 + r.randrange(2)), x, y)
            s.lights = [[x, y, {"cristal": 0, "cristal2": 1, "hongo": 2}[n]] for n, x, y in lit]; return
        if s.kind != "out": return
        town = "fly" in s.kw
        for x, y, w, h, dx, n in s.houses:  # canteros al frente y buzón en las casas
            row = {"centro": 10, "tienda": 4}.get(n, r.choice((1, 4, 7, 10)))
            for i in range(w):
                c = x + i, y + h
                if not snow and s.at(*c) == "." and c not in used and i != dx: s.decal(nature(59 + i % 3, row + 1), *c); used.add(c)
            for c in ((x - 1, y + h - 1), (x + w, y + h - 1)):
                if n not in ("centro", "tienda") and s.at(*c) == "." and c not in used and r.random() < .7: solid(r.choice(("rocan1" if snow else "arbusto", "barril1", "cajon1")) if town else "arbusto", *c)
        if town:  # faroles al borde de los caminos
            n = 0
            for x, y in sorted(s.pathm, key=lambda c: (c[1], c[0])):
                for q in ((x, y - 1), (x - 1, y)):
                    if n < 7 and q not in used and s.at(*q) == "." and (q[0] * 3 + q[1] * 5) % 11 == 0 and not any(abs(q[0] - a) + abs(q[1] - b) < 6 for k, a, b in s.props if k == "farol") and solid("farol", *q): n += 1
        edge = [(x, y) for y in range(1, s.h - 1) for x in range(1, s.w - 1) if s.at(x, y) == "." and (x, y) not in used]
        for x, y in edge:
            near = sum(s.at(x + i, y + j) == "#" for i, j in ((0, -1), (-1, 0), (1, 0), (0, 1))); q = r.random()
            if near and q < .10: solid(r.choice(("rocan1", "tocon_n") if snow else ("arbolito", "tocon1", "roca2", "arbusto") if s.base != "arena" else ("roca", "roca2")), x, y)
            elif near and q < .34 and not snow: s.decal(nature(53 + r.randrange(4), 16 if s.base in ("pasto", "bosque", "claro") else 18), x, y)
            elif q > .985 and not town: s.decal(nature(40 + r.randrange(2), 5 + (8 if snow else 0)), x, y)
        lake = [(x, y) for y in range(s.h) for x in range(s.w) if s.at(x, y) == "w"]
        if not snow and len(lake) < 70:  # nenúfares en las lagunas
            for x, y in lake: s.paste(s.art.get("outdoor", 24, 30), x, y) if r.random() < .12 else None

    # --- marco ---
    EDGE = 3  # igual que en image() de src/world.js

    def closed(s, style, dark): s.wall = (style, dark); return s

    def frame(s):
        """Lo que se ve alrededor de una cueva angosta: pared de roca, y piedras donde el piso llega al borde de los costados.
        Devuelve la imagen del mapa con EDGE celdas más por lado; más afuera, el juego repite la última."""
        n = s.EDGE; w, h = s.w + n * 2, s.h + n * 2; f = Map(s.id + "+", s.name, w, h, s.base, kind="cave"); del Map.all[f.id]; f.fill(0, 0, w, h, s.base)
        floor = lambda i, y: 0 <= y < s.h and (i, y) not in s.rock and s.g.getpixel((i * T + 8, y * T + 8))[3]
        gaps = [(x, y + n) for x, i in ((n - 1, 0), (w - n, s.w - 1)) for y in range(s.h) if floor(i, y) or (floor(i, y + 1) and (i, y) not in s.rock)]
        rock = {(x, y) for x in range(w) for y in range(h) if not (n <= x < w - n and n <= y < h - n)} - set(gaps)
        f.cliff(rock | {(x + n, y + n) for x, y in s.rock}, *s.wall)
        for i, c in enumerate(gaps): f.prop("roca2" if i % 3 == 1 else "roca", *c)
        return np.array(f.g)

    # --- datos ---
    def warp(s, x, y, to, at=None): s.warps.append([x, y, to, at]); return s
    def sign(s, x, y, text, p="cartel"): s.prop(p, x, y); s.signs.append([x, y, text]); return s
    def look(s, x, y, text): s.signs.append([x, y, text]); return s
    def npc(s, spr, x, y, d="d", t=None, **k): s.npcs.append(dict(s=spr, x=x, y=y, d=d, **({"t": t} if t else {}), **k)); return s
    def item(s, it, x, y, n=1): s.npcs.append(dict(s="*item", x=x, y=y, d="d", it=it, n=n, id=f"i_{s.id}_{x}_{y}")); return s
    def obst(s, kind, x, y): s.npcs.append(dict(s="*" + kind, x=x, y=y, d="d", id=f"o_{s.id}_{x}_{y}")); return s

    def tr(s, cls, name, spr, x, y, d, team, intro, lose, after, see=4, **k):
        s.npcs.append(dict(s=spr, x=x, y=y, d=d, id=f"t_{s.id}_{len([n for n in s.npcs if 'tr' in n])}", tr=dict(c=cls, n=name, p=[[*p] for p in team], i=intro, l=lose), t=after, see=see, **k)); return s

    def trig_(s, x, y, w, h, sc, **k): s.trig.append(dict(x=x, y=y, w=w, h=h, sc=sc, **k)); return s
    def exit(s, side, p): s.exits[side] = p; return s


def connect(a, side, b):
    """Une dos mapas por sus salidas; el desplazamiento alinea los caminos."""
    A, B = Map.all[a], Map.all[b]; op = dict(n="s", s="n", e="w", w="e")[side]; off = A.exits[side] - B.exits[op]
    A.con[side] = [b, off]; B.con[op] = [a, -off]


def pack(root, order=None):
    """Corta todos los mapas en tiles únicos y devuelve (atlas, datos)."""
    ids, tiles, data = {}, [], {}
    def tid(a):
        k = a.tobytes()
        if k not in ids: ids[k] = len(tiles); tiles.append(a.copy())
        return ids[k]
    tid(np.zeros((T, T, 4), "uint8"))
    for m in Map.all.values():
        m.adorn()
        for n in m.npcs:  # el dibujo del nadador es solo la cabeza: afuera del agua parece una pelota
            if n["s"] == "nadador" and m.g.getpixel((n["x"] * T + 8, n["y"] * T + 8))[3]: raise SystemExit(f"{m.id}: nadador fuera del agua en {n['x']},{n['y']}")
        L = []
        for im in (m.g, m.o):
            a = np.array(im); a[a[..., 3] == 0] = 0
            L.append([tid(a[y * T:y * T + T, x * T:x * T + T]) for y in range(m.h) for x in range(m.w)])
        d = dict(n=m.name, w=m.w, h=m.h, k=m.kind, mu=m.music, bg=m.bg, g=L[0], o={i: t for i, t in enumerate(L[1]) if t}, b="".join("".join(r) for r in m.b), base=m.base)
        for k, v in (("wp", m.warps), ("np", m.npcs), ("sg", m.signs), ("tg", m.trig), ("co", m.con), ("en", m.enc), ("sp", m.spawns), ("bt", m.bt), ("li", m.lights), ("fa", [[x, y] for n, x, y in m.props if n == "farol"]), ("bl", [q[:4] for q in m.houses] if m.kind == "out" else 0)):
            if v: d[k] = v
        a = np.array(m.c); a[a[..., 3] == 0] = 0; c = {x: t for x in range(m.w) if (t := tid(a[:, x * T:x * T + T]))}
        if c: d["c"] = c
        if m.wall:
            a = m.frame(); n = m.EDGE; W = m.w + n * 2
            d["ma"] = {y * W + x: tid(a[y * T:y * T + T, x * T:x * T + T]) for y in range(m.h + n * 2) for x in range(W) if not (n <= x < W - n and n <= y < m.h + n)}
        d.update(m.kw); data[m.id] = d
    cols = 64; atlas = Image.new("RGBA", (cols * T, (len(tiles) + cols - 1) // cols * T))
    for i, t in enumerate(tiles): atlas.paste(Image.fromarray(t), (i % cols * T, i // cols * T))
    return atlas, data
