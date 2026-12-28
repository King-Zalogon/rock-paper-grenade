#!/usr/bin/env python3
"""Pone en index.html una versión que cambia con el contenido, para que ningún navegador mezcle archivos viejos con nuevos.

Uso: python3 tools/version.py          escribe la versión (correrlo antes de publicar)
     python3 tools/version.py --check  avisa si quedó vieja"""
import hashlib, json, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent; PAGE = ROOT / "index.html"
files = sorted((f for d in ("css", "src", "data", "assets", "assets/music") for f in (ROOT / d).glob("*") if f.is_file()), key=lambda f: f.relative_to(ROOT).as_posix())
h = hashlib.sha256()
for f in files: h.update(f.name.encode() + b"\0" + f.read_bytes())
v = h.hexdigest()[:10]
maps = json.dumps({"imports": {f"./src/{f.name}": f"./src/{f.name}?v={v}" for f in files if f.suffix == ".js"}}, separators=(",", ":"))
old = PAGE.read_text(); s = re.sub(r'<html lang="es"[^>]*>', f'<html lang="es" data-v="{v}">', old)
s = re.sub(r'href="css/style\.css[^"]*"', f'href="css/style.css?v={v}"', s)
s = re.sub(r'(<script type="importmap">[^\n]*</script>\n)?<script type="module" src="src/main\.js[^"]*">', lambda _: f'<script type="importmap">{maps}</script>\n<script type="module" src="src/main.js?v={v}">', s)
if "--check" in sys.argv:
    print("versión al día" if s == old else "index.html quedó con una versión vieja: corré python3 tools/version.py"); sys.exit(s != old)
PAGE.write_text(s); print("versión", v)
