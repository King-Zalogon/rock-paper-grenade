#!/usr/bin/env python3
"""Compone los mapas de world.py y escribe assets/tiles.png y data/maps.json.  Uso: python3 tools/build_maps.py RUTA_A_TUXEMON [--vista CARPETA]"""
import json, sys
from pathlib import Path
from PIL import Image, ImageDraw
from mapkit import Art, Map, pack

ROOT = Path(__file__).resolve().parent.parent
Map.art = Art(sys.argv[1])
import world  # noqa: E402,F401

atlas, data = pack(ROOT)
atlas.save(ROOT / "assets/tiles.png", optimize=True)
A = Map.art; fx = Image.new("RGBA", (16 * 16, 16))
for i, (sh, x, y) in enumerate([("outdoor", 11, 34), ("outdoor", 12, 34), ("outdoor", 13, 34), ("outdoor_nature", 17, 3), ("outdoor_nature", 9, 3), ("outdoor_nature", 25, 3), ("outdoor_nature", 25, 35)]): fx.paste(A.get(sh, x, y), (i * 16, 0))
fx.save(ROOT / "assets/fx.png")
(ROOT / "data/maps.json").write_text("{\n" + ",\n".join(json.dumps(k) + ":" + json.dumps(v, ensure_ascii=False, separators=(",", ":")) for k, v in data.items()) + "\n}\n")
print(len(data), "mapas, atlas", atlas.size, (ROOT / "data/maps.json").stat().st_size // 1024, "KB")
if "--vista" in sys.argv:
    d = Path(sys.argv[sys.argv.index("--vista") + 1]); d.mkdir(exist_ok=True, parents=True)
    ch = Image.open(ROOT / "assets/chars.png").convert("RGBA"); names = json.loads((ROOT / "data/meta.json").read_text())["chars"]
    for m in Map.all.values():
        im = Image.new("RGBA", m.g.size, (60, 110, 190, 255)); im.alpha_composite(m.g)
        for n in m.npcs:
            if n["s"] in names:
                i = names.index(n["s"]); im.alpha_composite(ch.crop((i % 16 * 48 + 16, i // 16 * 128 + "dlru".index(n["d"]) * 32, i % 16 * 48 + 32, i // 16 * 128 + "dlru".index(n["d"]) * 32 + 32)), (n["x"] * 16, max(0, n["y"] * 16 - 16)))
            else: ImageDraw.Draw(im).ellipse((n["x"] * 16 + 3, n["y"] * 16 + 3, n["x"] * 16 + 12, n["y"] * 16 + 12), fill="red" if n["s"] == "*item" else "purple")
        im.alpha_composite(m.o); dr = ImageDraw.Draw(im)
        for w in m.warps: dr.rectangle((w[0] * 16, w[1] * 16, w[0] * 16 + 15, w[1] * 16 + 15), outline="yellow")
        for t in m.trig: dr.rectangle((t["x"] * 16, t["y"] * 16, (t["x"] + t["w"]) * 16 - 1, (t["y"] + t["h"]) * 16 - 1), outline="cyan")
        im.convert("RGB").save(d / f"{m.id}.png")
