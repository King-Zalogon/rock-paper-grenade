#!/usr/bin/env python3
"""Convierte tools/rigs.txt en data/rigs.json y avisa si algo no cierra.

Uso: python3 tools/build_rigs.py
"""
import json, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
BODY = "resp salto flota vuela onda goma vaiven tiembla roca meca".split()
HIT = "emb sal mor gir pic apl lat taj tel".split()
ids = [s["id"] for s in json.loads((ROOT / "data/species.json").read_text())]
out, bad = {}, []


def parts(who, text):
    L = []
    for w in text.split():
        m = re.fullmatch(r"([ACOBHFPTJEZ])(\d+(?:,\d+)*)", w); n = [int(v) for v in m[2].split(",")] if m else []
        if not m or len(n) != {"E": 4, "Z": 2}.get(m[1], 5) or max(n) > 64: bad.append(f"{who}: parte inválida {w}"); continue
        L.append([m[1], *n])
    return L


for line in (ROOT / "tools/rigs.txt").read_text().splitlines():
    if not line or line[0] == "#": continue
    head, front, back = (line.split("|") + ["", ""])[:3]; who, body, hit = head.split()
    if body not in BODY or hit not in HIT: bad.append(f"{who}: {body} {hit}")
    if who in out: bad.append(f"{who}: repetida")
    out[who] = [body, hit, parts(who, front), parts(who, back)]
bad += [f"falta {i}" for i in ids if i not in out] + [f"sobra {i}" for i in out if i not in ids]
if bad: sys.exit("\n".join(bad))
(ROOT / "data/rigs.json").write_text(json.dumps(out, separators=(",", ":")) + "\n")
print(len(out), "criaturas,", sum(len(v[2]) + len(v[3]) for v in out.values()), "partes animadas,", len({(v[0], v[1]) for v in out.values()}), "combinaciones de cuerpo y golpe")
