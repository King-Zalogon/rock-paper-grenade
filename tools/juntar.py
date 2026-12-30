#!/usr/bin/env python3
"""Arma una carpeta completa y jugable de un juego de la serie: el motor y el arte comunes, más lo propio de ese juego encima.

Uso: python3 tools/juntar.py freemon2 [destino]      (por defecto, salida/freemon2)"""
import json, re, shutil, sys
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent; sys.path.insert(0, str(ROOT / "tools"))
from version import sellar

FICHA = {"freemon2": dict(titulo="FreeMon 2: Las ocho voces", corto="FreeMon 2", carga="FREEMON 2", texto="FreeMon 2 es un juego de rol completo de criaturas para el celular o la computadora: ocho pueblos con faro que se recorren en cualquier orden, casos para resolver, decisiones que cambian el mundo y 162 criaturas.")}


def fusionar(juego):
    """Datos comunes más los propios: {nombre: contenido} de species, moves y rigs."""
    d, lee = ROOT / juego / "data", lambda p: json.loads(p.read_text()) if p.exists() else None
    out = {n: lee(d / f"{n}.json") or lee(ROOT / f"data/{n}.json") for n in ("species", "moves", "rigs")}
    for s in out["species"]: s.update((lee(d / "species_parche.json") or {}).get(s["id"], {}))
    out["species"] += lee(d / "species_mas.json") or []; out["moves"].update(lee(d / "moves_mas.json") or {}); out["rigs"].update(lee(d / "rigs_mas.json") or {})
    assert [s["no"] for s in out["species"]] == list(range(1, len(out["species"]) + 1)); return out


def pegar(comun, propia, desde, celda, total, cols=16):
    """Pega las criaturas propias a continuación de las comunes, en la misma hoja."""
    a, b = Image.open(comun).convert("RGBA"), Image.open(propia).convert("RGBA"); hoja = Image.new("RGBA", (cols * celda, -(-total // cols) * celda)); hoja.paste(a)
    for i in range(total - desde): k = desde + i; hoja.paste(b.crop((i % cols * celda, i // cols * celda, (i % cols + 1) * celda, (i // cols + 1) * celda)), (k % cols * celda, k // cols * celda))
    hoja.save(comun)


def juntar(juego, destino):
    propio, f = ROOT / juego, FICHA[juego]
    if destino.exists():
        if not (destino / ".juntado").exists(): sys.exit(f"{destino} ya existe y no la armó este programa: elegí otra carpeta")
        shutil.rmtree(destino)
    destino.mkdir(parents=True); (destino / ".juntado").write_text(juego)
    for d in ("css", "src", "data", "assets", "licencias"): shutil.copytree(ROOT / d, destino / d)
    for a in ("index.html", "manifest.webmanifest", "icono.png", "CREDITS.md", "package.json"): shutil.copy(ROOT / a, destino / a)
    for d in ("src", "data", "assets"): shutil.copytree(propio / d, destino / d, dirs_exist_ok=True)
    datos = fusionar(juego); n = len(datos["species"]); base = len(json.loads((ROOT / "data/species.json").read_text()))
    for k, v in datos.items(): (destino / f"data/{k}.json").write_text(json.dumps(v, ensure_ascii=False, separators=(",", ":")))
    for h, c in (("monsters", 128), ("minis", 56)):
        if (propio / f"assets/{h}_mas.png").exists(): pegar(destino / f"assets/{h}.png", propio / f"assets/{h}_mas.png", base, c, n)
    for a in [*(destino / "data").glob("*_mas.json"), *(destino / "data").glob("*_parche.json"), *(destino / "assets").glob("*_mas.png")]: a.unlink()  # ya están adentro de los comunes
    for a in ("icono.png",):
        if (propio / a).exists(): shutil.copy(propio / a, destino / a)
    p = destino / "index.html"; s = p.read_text(); s = s.replace("<title>FreeMon</title>", f"<title>{f['titulo']}</title>").replace("<b>FREEMON</b>", f"<b>{f['carga']}</b>")
    s = re.sub(r'(<meta name="claude:search" content=")[^"]*', lambda m: m[1] + f["texto"], s); s = re.sub(r'(<meta name="description" content=")[^"]*', lambda m: m[1] + f["texto"], s); p.write_text(s)
    p = destino / "manifest.webmanifest"; m = json.loads(p.read_text()); m.update(name=f["titulo"], short_name=f["corto"]); p.write_text(json.dumps(m, ensure_ascii=False)); return sellar(destino)


if __name__ == "__main__":
    j = sys.argv[1] if len(sys.argv) > 1 else "freemon2"; d = Path(sys.argv[2]).resolve() if len(sys.argv) > 2 else ROOT / "salida" / j; print(f"{j} en {d}, versión", juntar(j, d))
