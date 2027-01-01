#!/usr/bin/env python3
"""Revisa lo que hay en criaturas/*/nuevo/ contra las reglas de criaturas/README.md. Necesita Pillow.

Uso: python3 tools/revisar_fichas.py                 resumen de lo que falta y los problemas
     python3 tools/revisar_fichas.py agnite agnidon  solo esas criaturas"""
import re, sys
from pathlib import Path
from PIL import Image, ImageChops, ImageStat

C = Path(__file__).resolve().parent.parent / "criaturas"
MEDIDA = dict(ficha=(1536, 1024), retrato=(1024, 1024), espalda=(1024, 1024), andar=(1280, 1024), combate=(1024, 1280)); GRILLA = dict(andar=(5, 4), combate=(4, 5))
MAL, OJO = "ERROR", "aviso"


def caja(a):
    """Contorno de lo que se ve, sin contar transparencias casi totales."""
    return a.point(lambda v: 255 if v > 24 else 0).getbbox()


def patas(c):
    """La parte de abajo de un cuadro, en gris y chica, para comparar pasos."""
    f = Image.new("RGBA", c.size, (150, 170, 160, 255)); f.alpha_composite(c); return f.convert("L").resize((256, 256)).crop((0, 150, 256, 256))


def parecido(a, b): return min(ImageStat.Stat(ImageChops.difference(a, ImageChops.offset(b, x, y))).mean[0] for x in range(-10, 11, 2) for y in (-4, -2, 0, 2, 4))


def revisar(p):
    k, out = p.stem, []
    try: im = Image.open(p); im.load()
    except Exception as e: return [(MAL, f"no se puede abrir ({e})")]
    if im.format != "PNG": out.append((MAL, f"es {im.format}, tiene que ser PNG"))
    w, h = MEDIDA[k]
    if im.size != (w, h): out.append((OJO if abs(im.width / im.height - w / h) < .02 else MAL, f"mide {im.width}x{im.height}; se pidió {w}x{h}"))
    if k == "ficha": return out
    a = im.convert("RGBA").getchannel("A"); esq = [a.getpixel(q) for q in ((0, 0), (a.width - 1, 0), (0, a.height - 1), (a.width - 1, a.height - 1))]
    if max(esq) > 24: return out + [(MAL, "el fondo no es transparente")]
    if sum(a.histogram()[1:25]) > a.width * a.height * .03: out.append((OJO, "hay un velo casi transparente alrededor del dibujo"))
    if k not in GRILLA:
        b = caja(a)
        if not b: return out + [(MAL, "está vacía")]
        if b[0] < 8 or b[1] < 8 or b[2] > a.width - 8 or b[3] > a.height - 8: out.append((MAL, "el dibujo toca el borde y puede estar cortado"))
        return out
    n, m = GRILLA[k]; cw, ch = a.width / n, a.height / m; pies, altos, cuadros, lados, pasos, cajas = {}, {}, [], [], {}, {}
    for y in range(m):
        for x in range(n):
            c = im.convert("RGBA").crop((round(x * cw), round(y * ch), round((x + 1) * cw), round((y + 1) * ch))); b = caja(c.getchannel("A")); donde = f"fila {y + 1}, cuadro {x + 1}"
            if not b: out.append((MAL, f"{donde}: vacío")); continue
            if b[0] < 3 or b[1] < 3 or b[2] > c.width - 3 or b[3] > c.height - 3: out.append((MAL, f"{donde}: toca el borde de la celda"))
            cajas.setdefault(y, set()).add(b); pies.setdefault(y, []).append(b[3] / ch); altos.setdefault(y, []).append((b[3] - b[1]) / ch); cuadros.append((donde, y, c.tobytes())); lados.append(max(b[2] - b[0], b[3] - b[1])); pasos[y, x] = patas(c) if k == "andar" else None
    vistos = {}
    for donde, y, t in cuadros:
        if (y, t) in vistos: out.append((OJO, f"{donde}: igual a {vistos[y, t]}"))
        vistos.setdefault((y, t), donde)
    if k == "combate" and len(lados) == n * m:
        medio = sorted(lados)[len(lados) // 2]
        if sum(abs(v - medio) <= 1 for v in lados) > len(lados) * .8: out.append((MAL, "cada pose se amplió por separado hasta llenar la celda: usar una sola escala para toda la hoja"))
        if max(pies[3]) - min(pies[3]) > .06: out.append((OJO, "fila 4: al caer no queda sobre la misma línea de piso"))
    if k == "andar":
        if sum(len(v) == 1 for v in cajas.values()) >= 2: out.append((MAL, "el cuerpo es la misma figura calcada en los cinco cuadros: parece armado con formas por código y hay que dibujarlo"))
        for y in range(m):
            if (y, 1) in pasos and (y, 3) in pasos and parecido(pasos[y, 1], pasos[y, 3]) < 6: out.append((OJO, f"fila {y + 1}: los cuadros 2 y 4 son casi iguales; tienen que adelantar patas contrarias"))
        for y, v in pies.items():
            if max(v) - min(v) > .08: out.append((OJO, f"fila {y + 1}: los pies no quedan a la misma altura en todos los cuadros"))
        for y, v in altos.items():
            if max(v) - min(v) > .15: out.append((OJO, f"fila {y + 1}: el tamaño cambia de un cuadro a otro"))
    return out


def main():
    pedidas = sys.argv[1:]; mal = faltan = listas = vistas = 0; carpetas = sorted(d for d in C.iterdir() if re.match(r"\d{3}-", d.name) and (not pedidas or d.name[4:] in pedidas or d.name in pedidas))
    if pedidas and len(carpetas) != len(set(pedidas)): sys.exit("No encontré alguna de esas criaturas: usá el nombre de la carpeta, con o sin número")
    for d in carpetas:
        pide = re.findall(r"^- \[.\] `nuevo/(\w+)\.png`", (d / "concepto.md").read_text(), re.M); hay = {p.stem: p for p in (d / "nuevo").glob("*") if p.suffix.lower() in (".png", ".jpg", ".jpeg", ".webp")} if (d / "nuevo").exists() else {}
        raros = [p.name for k, p in hay.items() if k not in MEDIDA]; falta = [k for k in pide if k not in hay]; faltan += len(falta); corregir = (d / "revision.md").exists(); listas += not falta and not corregir
        if not hay and not pedidas: continue
        vistas += 1; print(f"\n{d.name}: " + ("falta " + ", ".join(falta) if falta else "corregir lo que dice revision.md" if corregir else "completa"))
        for n in raros: print(f"  {OJO}: {n} no es uno de los nombres pedidos")
        for k, p in sorted(hay.items()):
            for t, q in revisar(p) if k in MEDIDA else []: mal += t == MAL; print(f"  {t}: {p.name}: {q}")
    print(f"\n{listas} de {len(carpetas)} criaturas completas, {faltan} imágenes por crear, {mal} errores en {vistas} carpetas revisadas."); sys.exit(1 if mal else 0)


if __name__ == "__main__": main()
