#!/usr/bin/env python3
"""Pone en index.html una versión que cambia con el contenido, para que ningún navegador mezcle archivos viejos con nuevos.

Uso: python3 tools/version.py          escribe la versión (correrlo antes de publicar)
     python3 tools/version.py --check  avisa si quedó vieja"""
import hashlib, json, re, sys
from pathlib import Path


def sellar(root, check=False):
    """Devuelve la versión. Con check=True no escribe y devuelve None si index.html quedó viejo."""
    page = root / "index.html"; files = sorted((f for d in ("css", "src", "data", "assets", "assets/music", "assets/criaturas") for f in (root / d).glob("*") if f.is_file()), key=lambda f: f.relative_to(root).as_posix())
    h = hashlib.sha256()
    for f in files: h.update(f.name.encode() + b"\0" + f.read_bytes())
    v = h.hexdigest()[:10]
    maps = json.dumps({"imports": {f"./src/{f.name}": f"./src/{f.name}?v={v}" for f in files if f.suffix == ".js"}}, separators=(",", ":"))
    old = page.read_text(); s = re.sub(r'<html lang="es"[^>]*>', f'<html lang="es" data-v="{v}">', old)
    s = re.sub(r'href="css/style\.css[^"]*"', f'href="css/style.css?v={v}"', s)
    s = re.sub(r'(<script type="importmap">[^\n]*</script>\n)?<script type="module" src="src/main\.js[^"]*">', lambda _: f'<script type="importmap">{maps}</script>\n<script type="module" src="src/main.js?v={v}">', s)
    if check: return v if s == old else None
    page.write_text(s); return v


if __name__ == "__main__":
    R = Path(__file__).resolve().parent.parent
    if "--check" in sys.argv: ok = sellar(R, True); print("versión al día" if ok else "index.html quedó con una versión vieja: corré python3 tools/version.py"); sys.exit(not ok)
    print("versión", sellar(R))
