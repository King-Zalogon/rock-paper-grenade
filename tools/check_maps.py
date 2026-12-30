#!/usr/bin/env python3
"""Revisa los datos del mundo: que todo exista, que todo se pueda alcanzar y que cada especie se pueda conseguir.

Uso: python3 tools/check_maps.py [freemon2]"""
import json, re, sys
from acertijos import BELT, SPIN, Puzzle
from collections import deque
from pathlib import Path
from juntar import fusionar

BASE = Path(__file__).resolve().parent.parent; JUEGO = sys.argv[1] if len(sys.argv) > 1 else None; R = BASE / JUEGO if JUEGO else BASE; J = lambda n: json.loads(((R if (R / "data" / n).exists() else BASE) / "data" / n).read_text())
M, S, MV, META = J("maps.json"), J("species.json"), J("moves.json"), J("meta.json"); JUEGO and (F := fusionar(JUEGO)) and (S := F["species"], MV := F["moves"]); S = {s["id"]: s for s in S} if isinstance(S, list) else S
ITEMS = set(META["items"]); bad = []
if JUEGO: ITEMS = set(ITEMS) | set(re.findall(r"(\w+): \{ n: \"[^\"]+\", k: \"", (R / "src/juego.js").read_text()))  # objetos propios
def err(*a): bad.append(" ".join(map(str, a)))
at = lambda m, x, y: m["b"][y * m["w"] + x] if 0 <= x < m["w"] and 0 <= y < m["h"] else None
D = dict(u=(0, -1), d=(0, 1), l=(-1, 0), r=(1, 0))

for id, m in M.items():
    for n in m.get("np", []):
        s = n["s"]
        if s == "nadador" and at(m, n["x"], n["y"]) not in ("w", "#"): err(id, "nadador fuera del agua", n["x"], n["y"])  # en los acertijos el agua es sólida; mapkit.py mira el dibujo
        if at(m, n["x"], n["y"]) in ("#", None) and s != "nadador" and not s.startswith("*") and "ini_" not in str(n.get("id")): err(id, "personaje en celda sólida", s, n["x"], n["y"])
        if (s[1:] not in S if s[0] == "~" else s[0] not in "*#" and s not in META["chars"]): err(id, "sin sprite", s)
        for sp, lv in n.get("tr", {}).get("p", []):
            if sp not in S: err(id, "especie", sp)
        if s == "*item" and "it" in n and not (n["it"] in ITEMS or n["it"][3:] in MV): err(id, "objeto", n["it"])
    for k, L in m.get("en", {}).items():
        for sp, w, a, b in L:
            if sp not in S: err(id, "especie", sp)
    for x, y, to, a in m.get("wp", []):
        if to != "@":
            if to not in M: err(id, "puerta a", to); continue
            q = (a if a and a[2] != "=" else a) or M[to].get("sp", {}).get("in")
            if not q: err(id, "puerta sin llegada", to)
            elif at(M[to], q[0], q[1]) in ("#", "w", None): err(id, "puerta cae en sólido", to, q)

def step(id, x, y, d):
    """Resultado de caminar una celda en dirección d (con todas las herramientas)."""
    m = M[id]; dx, dy = D[d]; X, Y = x + dx, y + dy
    if not (0 <= X < m["w"] and 0 <= Y < m["h"]):
        side = dict(u="n", d="s", l="w", r="e")[d]; c = m.get("co", {}).get(side)
        if not c: return None
        B = M[c[0]]; X, Y = (X - c[1], B["h"] - 1 if d == "u" else 0) if d in "ud" else (B["w"] - 1 if d == "l" else 0, Y - c[1]); id, m = c[0], B
    c = at(m, X, Y)
    if c in ("#", None) or (id, X, Y) in block: return None
    if c in "v<>":
        if dict(v="d", **{"<": "l", ">": "r"})[c] != d: return None
        return step(id, X, Y, d)
    kind = "i" if c == "i" else None
    for _ in range(200):
        if c in BELT: (dx, dy), kind = D[BELT[c]], None
        elif c in SPIN: (dx, dy), kind = D[SPIN[c]], "g"
        elif c == "i" and kind: kind = "i"
        elif kind != "g" or c == "s": break
        n = at(m, X + dx, Y + dy)
        if n in ("#", "w", None) or (id, X + dx, Y + dy) in block: break
        X, Y, c = X + dx, Y + dy, n
    return id, X, Y

block = {(id, n["x"], n["y"]) for id, m in M.items() for n in m.get("np", []) if n["s"][0] not in "*#" and not n.get("no") and not n.get("si") and not n.get("q") and n.get("mv") != "r"}
start = ("oficina", 1, 7) if JUEGO else ("cuarto", 4, 5); seen = {start}; Q = deque([start]); back = {}
while Q:
    id, x, y = Q.popleft(); nx = []
    for d in D:
        r = step(id, x, y, d)
        if r: nx.append(r)
    for wx, wy, to, a in M[id].get("wp", []):
        if (wx, wy) == (x, y):
            if to == "@":
                nx += [(o, a, b + 1) for o, m in M.items() for a, b, t, _ in m.get("wp", []) if t == id and m["k"] == "out"]; continue
            q = a or M[to]["sp"]["in"]; nx.append((to, q[0], q[1]))
    for r in nx:
        if r not in seen: seen.add(r); Q.append(r)
for id, m in M.items():
    if not any(s[0] == id for s in seen): err(id, "mapa inalcanzable"); continue
    for n in m.get("np", []):
        if not any((id, n["x"] + dx * k, n["y"] + dy * k) in seen for dx, dy in D.values() for k in (1, 2)): err(id, "no se llega a", n["s"], n["x"], n["y"])
    for x, y, to, a in m.get("wp", []):
        if (id, x, y) not in seen: err(id, "no se llega a la puerta", x, y, to)
    for x, y, t in m.get("sg", []):
        if not any((id, x + dx, y + dy) in seen for dx, dy in D.values()): err(id, "no se lee el cartel", x, y)

# Acertijos: desde la entrada se tiene que poder llegar a la meta
GOALS = {"tunel1": ((5, 15), (6, 5)), "gruta2": ((5, 15), (6, 5)), "usina3": ((6, 16), (6, 5)), "vivero": ((6, 16), (6, 5)), "fabrica": ((6, 16), (6, 5)), "reserva": ((6, 16), (6, 5))} if JUEGO else {**{f"gim{i}": ((6, 16), (6, 5)) for i in (1, 2, 3, 4, 6, 8)}, "hq2": ((17, 5), (4, 5)), "victoria1": ((18, 32), (30, 20))}
for id, m in M.items():
    if (m.get("bt") or set(m["b"]) & set("12345678")) and id not in GOALS: err(id, "acertijo sin meta declarada")
for id, (a, b) in GOALS.items():
    n = Puzzle(M[id]).solve(a, b); print(id, "se resuelve en", n, "pasos")
    if not n: err(id, "acertijo sin solución")

GIFT = set((R / "src/regalos.txt").read_text().split()) if (R / "src/regalos.txt").exists() else set()
got = {e[0] for m in M.values() for L in m.get("en", {}).values() for e in L} | {n["s"][1:] for m in M.values() for n in m.get("np", []) if n["s"][0] == "#"} | ({"rumblet", "coglet", "wispurr"} if JUEGO else {"brotopo", "fosquin", "rizal"}) | GIFT
grow = True
while grow:
    new = {e["to"] for s in got for e in S[s].get("evo", [])} - got; got |= new; grow = bool(new)
miss = [s for s in S if s not in got]
print(len(seen), "celdas alcanzables;", len(got), "de", len(S), "especies obtenibles"); print("faltan:", " ".join(miss)); print("\n".join(bad) or "sin errores")
sys.exit(bool(bad))
