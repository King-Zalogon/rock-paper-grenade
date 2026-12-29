#!/usr/bin/env python3
"""Compone los mapas de un juego y escribe assets/tiles.png y data/maps.json.

Uso: python3 tools/build_maps.py RUTA_A_TUXEMON [--juego freemon2] [--vista CARPETA]
Sin --juego arma FreeMon (tools/world.py). Con --juego, usa CARPETA/mundo.py y escribe adentro de esa carpeta."""
import json, sys
from pathlib import Path
from PIL import Image, ImageDraw
from mapkit import Art, Map, pack

BASE = ROOT = Path(__file__).resolve().parent.parent
Map.art = Art(sys.argv[1])
if "--juego" in sys.argv:
    ROOT = BASE / sys.argv[sys.argv.index("--juego") + 1]; sys.path.insert(0, str(ROOT)); (ROOT / "assets").mkdir(exist_ok=True); (ROOT / "data").mkdir(exist_ok=True)
    import mundo as mod  # noqa: E402
else:
    import world as mod  # noqa: E402

atlas, data = pack(ROOT)
if hasattr(mod, "terminar"): mod.terminar(ROOT, data)
atlas.save(ROOT / "assets/tiles.png", optimize=True)
(ROOT / "data/maps.json").write_text("{\n" + ",\n".join(json.dumps(k) + ":" + json.dumps(v, ensure_ascii=False, separators=(",", ":")) for k, v in data.items()) + "\n}\n")
print(len(data), "mapas, atlas", atlas.size, (ROOT / "data/maps.json").stat().st_size // 1024, "KB")
if "--vista" in sys.argv:
    d = Path(sys.argv[sys.argv.index("--vista") + 1]); d.mkdir(exist_ok=True, parents=True)
    ch = Image.open(BASE / "assets/chars.png").convert("RGBA"); names = json.loads((BASE / "data/meta.json").read_text())["chars"]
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
