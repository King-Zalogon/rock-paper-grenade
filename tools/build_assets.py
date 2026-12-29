#!/usr/bin/env python3
"""Empaqueta criaturas, personajes, animaciones, íconos y fuente en assets/.

Uso: python3 tools/build_assets.py RUTA_A_TUXEMON
Requiere pillow, numpy y pyyaml.
"""
import json, sys
from pathlib import Path
import numpy as np
import yaml
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
TUX = Path(sys.argv[1]) / "mods/tuxemon"
OUT = ROOT / "assets"
OUT.mkdir(exist_ok=True)
META = {}
rgba = lambda p: Image.open(p).convert("RGBA")


def save(im, name, colors=256):
    """Guarda como PNG con paleta (los sprites son pixel art) y alfa de 1 bit."""
    a = np.array(im); a[a[..., 3] < 128] = 0; a[a[..., 3] >= 128, 3] = 255
    Image.fromarray(a).quantize(colors, Image.Quantize.FASTOCTREE if colors < 256 else Image.Quantize.FASTOCTREE).save(OUT / name) if colors else Image.fromarray(a).save(OUT / name, optimize=True)


# ---------- Personajes ----------
CHARS = {  # clave: (sprite del mapa, retrato de combate)
    "chico": ("adventurer", "adventurer"), "chica": ("heroine", "heroine"), "rival": ("rogue", "rogue"), "profe": ("professor", "professor"),
    "cientifico": ("scientist", "scientist"), "cientifica": ("scientist_fiery", "scientist_alt3_fiery"), "enfermera": ("nurse", "nurse"),
    "vendedor": ("shopassistant", "shopassistant"), "jefe": ("spyderboss", "spyder_boss"), "umbra": ("spyderrookie", "spyder_rookie"),
    "admin": ("spyderboss_blonde", "spyder_boss_blonde"), "nene": ("childactor", "childactor"), "nena": ("catgirl", "catgirl"), "florista": ("florist", "florist"),
    "pescador": ("fisher", "fisher"), "minero": ("miner", "miner"), "capataz": ("overseer", "overseer"), "monje": ("monk", "monk"),
    "ninja": ("ninja", "ninja"), "nadador": ("swimmer", "swimmer"), "playero": ("beachcomber", "beachcomber"), "caballero": ("knight", "knight"),
    "mago": ("magician", "magician"), "bruja": ("witch", "witch"), "helada": ("goth", "goth"), "bombero": ("firefighter", "firefighter"),
    "soldado": ("soldier", "soldier"), "campista": ("picnicker", "picnicker"), "cartero": ("postboy", "postboy"), "abuela": ("granny", "granny"),
    "mama": ("homemaker_brown", "homemaker"), "coleccionista": ("maniac", "maniac"), "tenista": ("tennisplayer", "tennisplayer"),
    "dragonero": ("dragonrider", "dragonrider"), "ignea": ("firenymph", "firenymph"), "modelo": ("fashionista", "fashionista"),
    "moza": ("barmaid", "barmaid"), "capitan": ("riverboatcaptain", "riverboatcaptain"), "guerrero": ("warrior", "warrior"),
    "discipulo": ("disciple", "disciple"), "paladin": ("knightlord", "knightlord"), "canchero": ("cooldude", "cooldude"),
    "empresario": ("ceo", "ceo"), "fantasma": ("ghost", None), "robot": ("robot", None),
    "lina": ("enbyasian", "enbyasian"), "tilo": ("maniac_green", "maniac"), "ambar": ("miner_red", "miner_red"), "nilo": ("scientist_black", "scientist_black"),
    "ines": ("heroine_brown", "heroine_brown"), "elio": ("adventurer", "adventurer"),
}
# Cambios de color exactos para que un mismo dibujo sirva para otro personaje: (mapa, retrato)
TINTS = {"elio": ({"7098e0": "f8f8f8", "6080c8": "b8c4dc", "f88060": "3c5ca8", "6048c8": "d8dcec"},
                  {"5186b7": "e4e8f2", "2e7896": "a4b0c8", "7aa6dc": "ffffff", "e7785f": "3c5ca8", "c35136": "2c407c", "882710": "1c2850"})}


def tint(im, table):
    a = np.array(im); src = a[..., :3].copy()
    for k, v in table.items(): a[(src == tuple(bytes.fromhex(k))).all(-1), :3] = tuple(bytes.fromhex(v))
    return Image.fromarray(a)


names = list(CHARS)
over = Image.new("RGBA", (16 * 48, (len(names) + 15) // 16 * 128))
front = Image.new("RGBA", (16 * 64, (len(names) + 15) // 16 * 64))
for i, (k, (o, f)) in enumerate(CHARS.items()):
    tm, tf = TINTS.get(k, ({}, {})); over.paste(tint(rgba(TUX / f"sprites/{o}.png"), tm), (i % 16 * 48, i // 16 * 128))
    if f: front.paste(tint(rgba(TUX / f"gfx/sprites/player/{f}.png").crop((64, 0, 128, 64)), tf), (i % 16 * 64, i // 16 * 64))
save(over, "chars.png", 0); save(front, "trainers.png", 0)
META["chars"] = names
backs = Image.new("RGBA", (128, 128))
for i, n in enumerate(("adventurer", "heroine")):
    backs.paste(rgba(TUX / f"gfx/sprites/player/{n}.png").crop((0, 0, 64, 128)), (i * 64, 0))
save(backs, "backs.png", 0)

# ---------- Animaciones de ataques ----------
defs = {}
for f in (TUX / "db/animation").glob("*.yaml"):
    y = yaml.safe_load(f.read_text())
    for e in y if isinstance(y, list) else [y]: defs[e["slug"]] = e
used = sorted({m["an"] for m in json.loads((ROOT / "data/moves.json").read_text()).values()} | {"constantburn", "lightning_spheres", "sparks_white", "heal_burst_120", "smokebomb_puff_128", "starfall"})
sheets, y, W = [], 0, 2048
META["anims"] = {}
for a in used:
    d = defs[a]; im = rgba(TUX / f"animations/technique/{a}.png"); fw, fh = d["frame_x"], d["frame_y"]; n = im.width // fw
    META["anims"][a] = [y, fw, fh, n]; sheets.append((y, im.crop((0, 0, min(W, n * fw), fh)))); y += fh
    assert n * fw <= W, a
sheet = Image.new("RGBA", (W, y))
for yy, im in sheets: sheet.paste(im, (0, yy))
save(sheet, "anims.png", 0)

# ---------- Íconos ----------
ITEMS = dict(capsula="tuxeball", supercapsula="tuxeball_hardened", ultracapsula="tuxeball_majestic", capsula_maestra="tuxeball_omni", capsula_red="tuxeball_water",
             capsula_noche="tuxeball_nocturnal", pocion="potion", superpocion="super_potion", hiperpocion="mega_potion", pocion_max="imperial_potion",
             antidoto="antidote-grapes", quemadura="red-potion", antiparalisis="yellow-potion", despertar="blue-potion", descongelar="green-potion", curatotal="luminescent-potion",
             revivir="revive", revivir_max="elixir_of_life", eter="tea", elixir="imperial_tea", repelente="sweet_sand", superrepelente="petrified_dung", cuerda="escape_key", caramelo="tuxeball_candy",
             proteina="raise_melee", hierro="raise_armour", calcio="raise_ranged", zinc="raise_dodge", carburante="raise_speed", masvida="raise_hp",
             p_fuego="gem_red_emerald", p_agua="gem_blue_emerald", p_hoja="gem_green_emerald", p_trueno="gem_yellow_emerald", p_hielo="gem_cyan_emerald", p_metal="gem_gray_emerald", p_tierra="gem_pink_emerald",
             disco="tm_generic", machete="hatchet", pico="sledgehammer", tabla="surfboard", cana="fishing_rod", silbato="flute", mapa="app_map", pase="key-card", perla="marble", pepita="good_penny",
             reliquia_sol="pyramidion", reliquia_luna="starry_night", medallon="gold_pass", fosil="rhincus_fossil", carta="friendship_scroll", restos="apple", repartir="xp_transmitter", dex="app_tuxepedia")
ic = Image.new("RGBA", (16 * 24, (len(ITEMS) + 15) // 16 * 24))
for i, n in enumerate(ITEMS.values()):
    im = rgba(TUX / f"gfx/items/{n}.png"); im = im.crop(im.getbbox())
    if max(im.size) > 24: im = im.resize([max(1, round(v * 24 / max(im.size))) for v in im.size], 0)
    ic.paste(im, (i % 16 * 24 + (24 - im.width) // 2, i // 16 * 24 + (24 - im.height) // 2))
save(ic, "items.png", 0); META["items"] = list(ITEMS)

# Objetos del mapa: cápsula en el suelo, arbusto cortable, roca rompible, roca empujable, dragón, cartel
ob = Image.new("RGBA", (16 * 8, 48)); nat = rgba(TUX / "gfx/tilesets/core_outdoor_nature.png"); out = rgba(TUX / "gfx/tilesets/core_outdoor.png")
CAPSULA = ["....kkkk....", "..kkrrrrkk..", ".krrwwrrrrk.", ".krwwrrrrRk.", "krrwrrrrrRRk", "krrrrkkrrRRk", "kkkkkwwkkkkk", "kwwwkwwkwwgk", "kwwwwkkwwwgk", ".kwwwwwwwgk.", "..kgwwwggk..", "....kkkk...."]  # la hoja original deja este cuadro vacío
for y, r in enumerate(CAPSULA):
    for x, c in enumerate(r):
        if c != ".": ob.putpixel((2 + x, 3 + y), dict(k=(40, 32, 48, 255), r=(224, 64, 56, 255), R=(168, 40, 48, 255), w=(248, 248, 248, 255), g=(184, 192, 208, 255))[c])
ob.paste(nat.crop((52 * 16, 5 * 16, 53 * 16, 6 * 16)), (16, 0)); ob.paste(nat.crop((43 * 16, 5 * 16, 44 * 16, 6 * 16)), (32, 0))
ob.paste(nat.crop((42 * 16, 4 * 16, 43 * 16, 5 * 16)), (48, 0))
im = rgba(TUX / "sprites_obj/drokoro.png"); print("drokoro", im.size)
save(ob, "objetos.png", 0)

# ---------- Fuente 5x7 proporcional propia, con acentos ----------
G = """ 0000000000|!00005F0000|"0007000700|#147F147F14|$242A7F2A12|%2313086462|&3649562050|'0004030000|(001C224100|)0041221C00|*2A1C7F1C2A|+08083E0808|,0080700000|-0008080800|.0060600000|/6010080403|03E4141413E|100427F4000|27249494946|32141494D33|41814127F10|52745454539|63C4A494931|74121110907|83649494936|9464949291E|:0036360000|;0080760000|<0814224100|=1414141414|>0041221408|?0201590906|@3E415D594E|A7E0909097E|B7F49494936|C3E41414122|D7F4141413E|E7F49494941|F7F09090901|G3E41415132|H7F0808087F|I00417F4100|J2040413F01|K7F08142241|L7F40404040|M7F021C027F|N7F0408107F|O3E4141413E|P7F09090906|Q3E4151215E|R7F09192946|S2649494932|T01017F0101|U3F4040403F|V1F2040201F|W3F4038403F|X6314081463|Y0304780403|Z6151494543|[007F414100|\\0304081060|]0041417F00|_4040404040|a2054545478|b7F48444438|c3844444420|d384444487F|e3854545418|f00087E0902|g18A4A4A47C|h7F08040478|i00007D0000|j0080847D00|k7F10284400|l003F400000|m7C04180478|n7C08040478|o3844444438|pFC24242418|q18242418FC|r7C08040408|s4854545420|t00043F4400|u3C4040207C|v1C2040201C|w3C4030403C|x4428102844|y1CA0A0A07C|z4464544C44|~0804080804|♂1824251B07|♀0629792906|×2214081422|▶7F3E1C0800|▼0C1C3C1C0C|★143E1F3E14|…4000400040|ı00007C0000|·0000180000|°0609090600|{0008364100|}0041360800|^0402010204|`0001020000|€143E555541"""
glyph = {}
for part in G.split("|"):
    ch, h = part[0], part[1:]; cols = [int(h[i:i + 2], 16) for i in range(0, 10, 2)]
    g = np.zeros((11, 5), bool)  # filas 0-1 para acentos, 2-8 cuerpo, 9-10 descendentes
    for x, c in enumerate(cols):
        for b in range(8): g[b + 2, x] = c >> b & 1
    if ch != " ":
        k = np.flatnonzero(g.any(0)); g = g[:, k[0]:k[-1] + 1]
    else: g = g[:, :3]
    glyph[ch] = g


def accent(base, kind):
    g = glyph["ı" if base == "i" else base].copy(); low = base.islower(); top = 2 if low else 0; w = g.shape[1]; m = (w - 1) // 2
    if w < 3 and kind in "´¨~":
        p = np.zeros((11, 3), bool); p[:, 1:1 + w] = g; g = p; w = 3; m = 1
    if kind == "´": g[top + (0 if low else 0), min(w - 1, m + 1)] = 1; g[top + 1 if low else top + 1, m] = 1
    if kind == "¨": g[top + (0 if low else 0), max(0, m - 1)] = g[top, min(w - 1, m + 1)] = 1
    if kind == "~": g[top, 1:w - 1] = 1; g[top + 1 if low else 1, 0] = 1; g[top + (0 if low else 0), w - 1] = 1
    return g


for a, b, k in [*zip("áéíóúÁÉÍÓÚ", "aeiouAEIOU", "´" * 10), ("ü", "u", "¨"), ("Ü", "U", "¨"), ("ñ", "n", "~"), ("Ñ", "N", "~")]: glyph[a] = accent(b, k)
for a, b in (("¡", "!"), ("¿", "?")):
    g = np.zeros_like(glyph[b]); g[3:10] = glyph[b][2:9][::-1] if a == "¡" else glyph[b][2:9][::-1, ::-1]; glyph[a] = g
glyph["▲"] = np.zeros((11, 5), bool); glyph["▲"][3:8] = glyph["▼"][4:9][::-1] if glyph["▼"][4:9].any() else 0
tw = sum(g.shape[1] + 1 for g in glyph.values()); fnt = Image.new("RGBA", (tw, 11)); px = fnt.load(); x = 0; META["font"] = {}
for ch, g in glyph.items():
    META["font"][ch] = [x, g.shape[1]]
    for yy, xx in zip(*np.nonzero(g)): px[x + int(xx), int(yy)] = (255, 255, 255, 255)
    x += g.shape[1] + 1
fnt.save(OUT / "font.png")

(ROOT / "data/meta.json").write_text(json.dumps(META, ensure_ascii=False, separators=(",", ":")) + "\n")
