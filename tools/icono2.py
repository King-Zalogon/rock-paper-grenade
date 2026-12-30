"""Ícono de FreeMon 2: Axolightl delante de un faro de noche."""
from pathlib import Path
from PIL import Image, ImageDraw
import json

R = Path(__file__).resolve().parent.parent; n = [s["id"] for s in json.loads((R / "data/species.json").read_text())].index("axolightl")
im = Image.new("RGB", (128, 128), "#0c1c40"); d = ImageDraw.Draw(im)
for x, y in ((12, 14), (30, 30), (108, 12), (118, 40), (56, 10), (90, 26), (20, 52)): d.point((x, y), "#ffffff")
d.polygon([(64, 26), (-10, 2), (-10, 40)], "#3c6478"); d.polygon([(64, 26), (138, 2), (138, 40)], "#3c6478"); d.polygon([(64, 26), (-10, 12), (-10, 30)], "#c8c070"); d.polygon([(64, 26), (138, 12), (138, 30)], "#c8c070")
d.polygon([(57, 34), (71, 34), (78, 128), (50, 128)], "#f0f0f0"); d.polygon([(56, 48), (72, 48), (73.5, 62), (54.5, 62)], "#d84838"); d.rectangle((56, 20, 72, 33), "#fff4b0"); d.polygon([(54, 20), (74, 20), (64, 11)], "#d84838"); d.rectangle((54, 33, 74, 35), "#283040")
d.ellipse((-20, 104, 148, 190), "#186878")
m = Image.open(R / "assets/monsters.png").convert("RGBA").crop((n % 16 * 128, n // 16 * 128, n % 16 * 128 + 128, n // 16 * 128 + 128)); b = m.getbbox(); m = m.crop(b); im.paste(m, (64 - m.width // 2, 118 - m.height), m)
im.resize((512, 512), Image.NEAREST).save(R / "freemon2/icono.png", optimize=True)
