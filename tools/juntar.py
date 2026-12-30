#!/usr/bin/env python3
"""Arma una carpeta completa y jugable de un juego de la serie: el motor y el arte comunes, más lo propio de ese juego encima.

Uso: python3 tools/juntar.py freemon2 [destino]      (por defecto, salida/freemon2)"""
import json, re, shutil, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent; sys.path.insert(0, str(ROOT / "tools"))
from version import sellar

FICHA = {"freemon2": dict(titulo="FreeMon 2: Las ocho voces", corto="FreeMon 2", carga="FREEMON 2", texto="FreeMon 2 es un juego de rol completo de criaturas para el celular o la computadora: ocho pueblos con faro que se recorren en cualquier orden, casos para resolver, decisiones que cambian el mundo y 151 criaturas.")}


def juntar(juego, destino):
    propio, f = ROOT / juego, FICHA[juego]
    if destino.exists():
        if not (destino / ".juntado").exists(): sys.exit(f"{destino} ya existe y no la armó este programa: elegí otra carpeta")
        shutil.rmtree(destino)
    destino.mkdir(parents=True); (destino / ".juntado").write_text(juego)
    for d in ("css", "src", "data", "assets", "licencias"): shutil.copytree(ROOT / d, destino / d)
    for a in ("index.html", "manifest.webmanifest", "icono.png", "CREDITS.md", "package.json"): shutil.copy(ROOT / a, destino / a)
    for d in ("src", "data", "assets"): shutil.copytree(propio / d, destino / d, dirs_exist_ok=True)
    for a in ("icono.png",):
        if (propio / a).exists(): shutil.copy(propio / a, destino / a)
    p = destino / "index.html"; s = p.read_text(); s = s.replace("<title>FreeMon</title>", f"<title>{f['titulo']}</title>").replace("<b>FREEMON</b>", f"<b>{f['carga']}</b>")
    s = re.sub(r'(<meta name="claude:search" content=")[^"]*', lambda m: m[1] + f["texto"], s); s = re.sub(r'(<meta name="description" content=")[^"]*', lambda m: m[1] + f["texto"], s); p.write_text(s)
    p = destino / "manifest.webmanifest"; m = json.loads(p.read_text()); m.update(name=f["titulo"], short_name=f["corto"]); p.write_text(json.dumps(m, ensure_ascii=False)); return sellar(destino)


if __name__ == "__main__":
    j = sys.argv[1] if len(sys.argv) > 1 else "freemon2"; d = Path(sys.argv[2]).resolve() if len(sys.argv) > 2 else ROOT / "salida" / j; print(f"{j} en {d}, versión", juntar(j, d))
