#!/usr/bin/env python3
"""Arma criaturas/: una carpeta por criatura con sus imágenes actuales y su concepto, para que ChatGPT haga las fichas nuevas.

Uso: python3 tools/fichas.py
Los conceptos salen de tools/criaturas.txt, las notas largas de tools/criaturas-extra/ y los datos, del juego. Escribe concepto.md, actual.png y linea.png de cada criatura, e INDICE.md.
No toca lo que haya en referencias/ (originales de Zalo y de Mossvale) ni en nuevo/ (lo que entrega ChatGPT)."""
import json, re, sys
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent; sys.path.insert(0, str(ROOT / "tools"))
from juntar import fusionar

FUERA, FONDO, LADO = ROOT / "criaturas", (238, 240, 234), 512
TODO = ["ficha", "retrato", "espalda", "andar", "combate"]
HAY = {**{k: ["ficha", "andar", "combate"] for k in ("rumblet", "coglet", "wispurr")}, **{k: ["andar", "combate"] for k in ("parrocket", "blastoucan")}, **{k: ["ficha"] for k in ("nebulo", "selenewt", "selenautilus", "selenutria")}}
PIDE = dict(ficha="hoja de personaje completa", retrato="la criatura sola, para el combate", espalda="la criatura vista de atrás, para el combate", andar="caminata en cuatro direcciones", combate="reposo, ataque, golpe, desmayo y festejo")
TIPOS = dict(electrico="eléctrico", cosmico="cósmico", maquina="máquina", espiritu="espíritu")
LUMBRE = set(re.search(r'LUMBRE = """(.*?)"""', (ROOT / "tools/build_monsters.py").read_text(), re.S)[1].split()) | {"albaluna"}
OBJ = dict(caracola="con una Caracola de Marea", p_fuego="con Piedra Fuego", p_hoja="con Piedra Hoja", p_metal="con Piedra Metal", p_hielo="con Piedra Hielo", p_trueno="con Piedra Trueno", p_tierra="con Piedra Tierra", p_agua="con Piedra Agua")
tipos = lambda t: " y ".join(TIPOS.get(x, x) for x in t); num = lambda x: f"{x:g}".replace(".", ",")


def carpeta(s): return f"{s['no']:03d}-{s['id']}"


def como(e): return "por vínculo" if e.get("si") else OBJ[e["item"]] if e.get("item") else f"en el nivel {e['lv']}"


HOJA = Image.open(ROOT / "assets/monsters.png").convert("RGBA")


def dibujo(s, n):
    """El mejor dibujo que hay: el recorte grande si es de FreeMon 2, o el del juego. Siempre mirando a la izquierda."""
    p = ROOT / f"freemon2/arte/{s['id']}.png"
    if p.exists(): im = Image.open(p).convert("RGBA"); im = im.transpose(Image.FLIP_LEFT_RIGHT) if s["id"] in ("coglet", "wispurr") else im
    else: im = HOJA.crop((n % 16 * 128, n // 16 * 128, n % 16 * 128 + 128, n // 16 * 128 + 128))
    return im.crop(im.getbbox())


def poner(ims, lado):
    hoja = Image.new("RGB", (lado * len(ims), lado), FONDO)
    for i, im in enumerate(ims):
        z = lado * .86 / max(im.size); t = im.resize((round(im.width * z), round(im.height * z)), Image.LANCZOS); hoja.paste(t, (i * lado + (lado - t.width) // 2, lado - t.height - round(lado * .07)), t)
    return hoja


def paleta(im, n=6):
    """Los colores que más se usan, sin contar el contorno ni los bordes suaves, separados entre sí."""
    c = im.resize((96, 96)).tobytes(); px = [p[:3] for p in zip(*[iter(c)] * 4) if p[3] > 230 and sum(p[:3]) > 90]; q = Image.new("RGB", (len(px), 1)); q.putdata(px); q = q.quantize(24); pal = q.getpalette(); out = []
    for _, i in sorted(q.getcolors(), reverse=True):
        c = pal[i * 3:i * 3 + 3]
        if all(sum(abs(a - b) for a, b in zip(c, d)) > 75 for d in out): out.append(c)
        if len(out) == n: break
    return ", ".join("`#%02x%02x%02x`" % tuple(c) for c in out)


def estado(d, pide):
    falta = [x for x in pide if not (d / "nuevo" / f"{x}.png").exists()]
    return ", ".join(falta) or ("corregir: ver `revision.md`" if (d / "revision.md").exists() else "lista")


def main():
    dos = fusionar("freemon2")["species"]; uno = {s["id"]: s for s in json.loads((ROOT / "data/species.json").read_text())}; por = {s["id"]: s for s in dos}
    con = {f[0]: f[1:] for f in (l.split("|") for l in (ROOT / "tools/criaturas.txt").read_text().splitlines() if l and l[0] != "#")}; assert set(con) == set(por), set(con) ^ set(por)
    antes = {e["to"]: (s, e) for s in dos for e in s["evo"]}; art = {s["id"]: dibujo(s, n) for n, s in enumerate(dos)}; filas = {}
    for s in dos:
        id = s["id"]; idea, aspecto, rasgos, anda, pega = con[id]; d = FUERA / carpeta(s); d.mkdir(parents=True, exist_ok=True)
        familia = [x for x in dos if x["base"] == s["base"]]; hay = HAY.get(id, []); pide = [x for x in TODO if x not in hay]
        poner([art[id]], LADO).quantize(256, dither=0).save(d / "actual.png", optimize=True)
        if len(familia) > 1: poner([art[x["id"]] for x in familia], 320).quantize(128, dither=0).save(d / "linea.png", optimize=True)
        origen = "zalo" if id not in uno else "lumbre" if id in LUMBRE else "tuxemon"; cm = s["h"] * (10 if origen == "lumbre" else 1)
        t = [f"# {s['n']} (n.º {s['no']})", "", f"**{idea}.**", "", "Antes de dibujar, leé la guía general: [../README.md](../README.md). Este archivo dice solo lo propio de esta criatura.", ""]
        t += ["![Imagen actual](actual.png)", "", "## Datos", "", f"- Nombre de la carpeta y de la criatura en el juego: `{id}`"]
        t += [f"- Tipo: {tipos(s['t'])}" + (f" (en el primer FreeMon: {tipos(uno[id]['t'])})" if id in uno and uno[id]["t"] != s["t"] else ""), f"- Tamaño: {num(cm / 100)} m y {num(s['w'])} kg", f"- Aparece en: {'FreeMon y FreeMon 2' if id in uno else 'FreeMon 2'}"]
        link = lambda x: f"[{x['n']}](../{carpeta(x)}/concepto.md)"
        if id in antes: t += [f"- Evoluciona de: {link(antes[id][0])}, {como(antes[id][1])}"]
        if s["evo"]: t += ["- Evoluciona a: " + "; ".join(f"{link(por[e['to']])}, {como(e)}" for e in s["evo"])]
        if id not in antes and not s["evo"]: t += ["- No evoluciona"]
        t += ["", "## Concepto y personalidad", "", s["d"], "", "## Cómo se ve", "", aspecto + ".", "", "Colores principales de la imagen actual: " + paleta(art[id]) + ".", "", "## Rasgos que no se pueden perder", "", *[f"- {r[0].upper() + r[1:]}" for r in rasgos.split(";")]]
        t += ["", "## Cómo se mueve", "", f"- En el mapa: {anda[0].lower() + anda[1:]}.", f"- Al atacar: {pega[0].lower() + pega[1:]}."]
        extra = ROOT / "tools/criaturas-extra" / f"{id}.md"
        if extra.exists(): t += ["", extra.read_text().strip()]
        t += ["", "## Imágenes que hay", "", "- [actual.png](actual.png): la que usa hoy el juego" + (", ampliada (la original mide 128 × 128, por eso se ve borrosa)." if id in uno else ".")]
        if len(familia) > 1: t += ["- [linea.png](linea.png): toda su familia, en este orden: " + ", ".join(x["n"] for x in familia) + ". Tienen que parecer parientes. No está a escala."]
        for r in sorted((d / "referencias").glob("*")) if (d / "referencias").exists() else []: t += [f"- [referencias/{r.name}](referencias/{r.name}): {REF[r.stem]}"]
        t += ["", "## Cuánto se puede cambiar", "", dict(
            zalo="El diseño es de Zalo y ya está aprobado. Respetalo tal cual: solo hace falta mostrarlo en más poses y vistas.",
            lumbre="El diseño gusta: es propio del proyecto (viene de Cala Lumbre, de Zalo). Conservá la idea, la silueta y los colores, y sumale definición y detalle.",
            tuxemon="El dibujo actual es simple y es de los que más hay que mejorar. Rediseñalo con libertad, pero que se reconozca: misma idea, mismos colores principales y los rasgos de la lista de arriba.")[origen]]
        if origen == "tuxemon": t += ["", "Licencia: el dibujo original es de la comunidad de Tuxemon, CC BY-SA 4.0. Un diseño basado en él conserva esa licencia y el crédito. Eso ya está previsto en los créditos del juego; no hay que escribir nada en la imagen."]
        t += ["", "## Qué falta crear", "", "Guardar en `nuevo/`, dentro de esta carpeta, con estos nombres:", "", *[f"- [{'x' if (d / 'nuevo' / (x + '.png')).exists() else ' '}] `nuevo/{x}.png`: {PIDE[x]}" for x in pide]]
        if hay: t += ["", "Ya existe y no hay que rehacerlo (está en `referencias/`): " + ", ".join(hay) + "."]
        (d / "concepto.md").write_text("\n".join(t) + "\n"); filas[id] = f"| {s['no']} | [{s['n']}]({carpeta(s)}/concepto.md) | {tipos(s['t'])} | {idea} | {estado(d, pide)} |"
    base = lambda ids: [s["id"] for s in dos if s["base"] in ids]; g1 = [s["id"] for s in dos if s["id"] not in uno]; g2 = base(("fosquin", "brotopo", "rizal")); g3 = [s["id"] for s in dos if s["id"] in uno and s["id"] not in LUMBRE]; g4 = [s["id"] for s in dos if s["id"] not in g1 + g2 + g3]
    t = ["# Índice y orden de trabajo", "", f"Son {len(dos)} criaturas. Conviene hacerlas en este orden y de a una familia completa por vez (las que evolucionan entre sí). Lo pedido en cada una está en su `concepto.md`.", "", "Para ver qué falta en cualquier momento: `python3 tools/revisar_fichas.py`."]
    for tit, g in (("1. Diseños de Zalo para FreeMon 2", g1), ("2. Iniciales del primer FreeMon y sus evoluciones", g2), ("3. Las de dibujo más simple, que son las que más ganan", g3), ("4. Las que ya tienen buen diseño y necesitan más detalle", g4)): t += ["", f"## {tit}", "", "| N.º | Criatura | Tipo | Idea | Falta crear |", "|---|---|---|---|---|", *[filas[i] for i in g]]
    (FUERA / "INDICE.md").write_text("\n".join(t) + "\n"); print(len(dos), "carpetas;", *map(len, (g1, g2, g3, g4)))


REF = {"ficha": "ficha hecha con ChatGPT, elegida por Zalo. Es la referencia principal.", "ilustracion": "ilustración elegida por Zalo. Es la referencia principal.", "ficha-poses": "ficha con poses, silueta y rasgos, elegida por Zalo. Es la referencia principal.", "ficha-direcciones": "ficha con las ocho direcciones, elegida por Zalo.",
       "andar": "caminata que ya usa o puede usar el juego: filas abajo, arriba, izquierda y derecha; quieta y cuatro pasos.", "combate": "poses de combate: filas reposo, ataque, golpe, desmayo y festejo.", "ficha-nebulo": "ficha de Nébulo. Las tres etapas están abajo a la izquierda, en «Evolución»."}

if __name__ == "__main__": main()
