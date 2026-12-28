"""Acertijos de los mapas: los resuelve con las mismas reglas que src/ruta.js y arma los que salen de una semilla.

Celdas especiales:  1 2 3 4 cinta (arriba, abajo, izquierda, derecha)   5 6 7 8 flecha que lanza hasta chocar   s freno   i hielo
Piezas (`bt`):      b botón que alterna un color   p placa para una piedra   f flor que se abre al pisarla
"""
import random
from collections import deque

DIRS = dict(u=(0, -1), d=(0, 1), l=(-1, 0), r=(1, 0))
BELT, SPIN = dict(zip("1234", "udlr")), dict(zip("5678", "udlr"))


class Puzzle:
    def __init__(s, m):
        """`m` tiene el formato de data/maps.json."""
        s.w, s.h, s.b = m["w"], m["h"], m["b"]; s.bt = {(x, y): (k, c) for x, y, k, c in m.get("bt", [])}; s.gates, s.block, s.balls = {}, set(), set()
        for n in m.get("np", []):
            p = n["x"], n["y"]
            if n["s"] == "*barrera": s.gates[p] = n["col"], n.get("inv", 0)
            elif n["s"] == "*bocha": s.balls.add(p)
            elif n["s"][0] != "*": s.block.add(p)
        s.flowers = {p for p, (k, _) in s.bt.items() if k == "f"}; s.warps = {(w[0], w[1]) for w in m.get("wp", [])}

    def at(s, x, y): return s.b[y * s.w + x] if 0 <= x < s.w and 0 <= y < s.h else "#"
    def start(s, x, y): return x, y, (frozenset(), frozenset(s.balls), frozenset())

    def opens(s, st, col):
        t, balls, bloom = st
        if col == "f": return bloom == s.flowers
        plates = [p for p, (k, c) in s.bt.items() if k == "p" and c == col]
        return all(p in balls for p in plates) if plates else col in t

    def free(s, x, y, st):
        if s.at(x, y) in "#w" or (x, y) in s.block or (x, y) in st[1]: return False
        return (x, y) not in s.gates or s.opens(st, s.gates[x, y][0]) != bool(s.gates[x, y][1])

    def move(s, x, y, st, d):
        """Celda, estado y cantidad de flechas pisadas después de caminar en d, o None si no se puede."""
        dx, dy = DIRS[d]; x, y = x + dx, y + dy
        if (x, y) in st[1]:
            q = x + dx, y + dy
            if s.at(*q) not in ".s" or q in s.warps or s.bt.get(q, "p")[0] != "p" or not s.free(*q, st): return None
            st = st[0], st[1] - {(x, y)} | {q}, st[2]
        if not s.free(x, y, st): return None
        go, kind, spins = d, None, 0
        for i in range(201):
            c = s.at(x, y)
            if c in BELT: go, kind = BELT[c], None
            elif c in SPIN: go, kind, spins = SPIN[c], "g", spins + 1
            elif c == "i" and (kind or i == 0): kind = "i"
            elif kind != "g" or c == "s": break
            X, Y = x + DIRS[go][0], y + DIRS[go][1]
            if not s.free(X, Y, st): break
            x, y = X, Y
        else: return None  # da vueltas para siempre
        k, col = s.bt.get((x, y), (None, None)); t, balls, bloom = st
        if k == "b": st = t ^ {col}, balls, bloom
        if k == "f" and bloom != s.flowers: st = t, balls, frozenset() if (x, y) in bloom else bloom | {(x, y)}
        return x, y, st, spins

    def solve(s, start, goal, limit=600000):
        """Pasos de la solución más corta de `start` a la celda `goal`, o None."""
        a = s.start(*start); D = {a: 0}; Q = deque([a])
        while Q and len(D) < limit:
            c = Q.popleft()
            if c[:2] == tuple(goal): return D[c]
            for d in DIRS:
                n = s.move(*c, d)
                if n and n[:3] not in D and (n[2][2] or not c[2][2]): D[n[:3]] = D[c] + 1; Q.append(n[:3])
        return None

    def survey(s, start, goal):
        """(pasos, flechas de la solución más corta, si desde cualquier situación se puede llegar a la meta y volver) para mapas sin piedras ni flores."""
        a = s.start(*start); D, back, ok = {a: (0, 0)}, {}, True; Q = deque([a]); ends = []
        while Q:
            c = Q.popleft()
            if c[:2] == tuple(goal): ends.append(c)
            for d in DIRS:
                n = s.move(*c, d)
                if not n: continue
                back.setdefault(n[:3], []).append(c)
                if n[:3] not in D: D[n[:3]] = D[c][0] + 1, D[c][1] + n[3]; Q.append(n[:3])
        for target in (ends, [c for c in D if c[:2] == tuple(start)]):
            R = set(target); Q = deque(target)
            while Q:
                for p in back.get(Q.popleft(), []):
                    if p not in R: R.add(p); Q.append(p)
            ok &= len(R) == len(D)
        return (*D[ends[0]], ok) if ends else None


def arrows(m, cells, start, goal, rocks, spins, stops, tries=4000, least=3):
    """Reparte piedras, flechas y frenos en `cells` hasta dar con un recorrido largo del que siempre se puede salir. Devuelve {celda: letra}."""
    base = m.plain(); cells = sorted(cells); best = None
    for seed in range(tries):
        r = random.Random(seed); L = r.sample(cells, rocks + spins + stops); P = {c: "#" if i < rocks else r.choice("5678") if i < rocks + spins else "s" for i, c in enumerate(L)}
        b = list(base["b"])
        for (x, y), c in P.items(): b[y * m.w + x] = c
        z = Puzzle({**base, "b": "".join(b)}); q = z.survey(start, goal)
        if q and q[2] and q[1] >= least and (not best or (q[1], q[0]) > best[0]): best = (q[1], q[0]), P
    assert best, "flechas sin solución: " + m.id
    return best[1]


def rooms(cols, seed0, want, tries=6000):
    """Nueve salas (3x3) con barreras y un botón por sala. Devuelve ({(sala, sala): color o None o '#'}, {sala: color}) con una solución de `want` acciones o lo más cercano.
    La sala 7 (abajo al medio) es la entrada y la 1 (arriba al medio), la meta. En mayúscula, la barrera empieza abierta."""
    E = [(i, i + 1) for i in range(9) if i % 3 < 2] + [(i, i + 3) for i in range(6)]; best = None
    for seed in range(seed0, seed0 + tries):
        r = random.Random(seed); door = {e: r.choice([None, "#"] + [k for c in cols for k in (c, c, c.upper())]) for e in E}; btn = {i: r.choice(cols) for i in r.sample([0, 2, 3, 4, 5, 6, 8], len(cols) + 2)}
        if set(btn.values()) != set(cols): continue
        def go(st):
            i, t = st
            if i in btn: yield i, t ^ {btn[i]}
            for (a, b), k in door.items():
                if i in (a, b) and k != "#" and (k is None or (k.lower() in t) != k.isupper()): yield a + b - i, t
        a = (7, frozenset()); D = {a: 0}; Q = deque([a]); back = {}
        while Q:
            c = Q.popleft()
            for n in go(c):
                back.setdefault(n, []).append(c)
                if n not in D: D[n] = D[c] + 1; Q.append(n)
        ends = [c for c in D if c[0] == 1]
        if not ends or {c[0] for c in D} != set(range(9)): continue
        fine = True
        for target in (ends, [c for c in D if c[0] == 7]):
            R = set(target); Q = deque(target)
            while Q:
                for p in back.get(Q.popleft(), []):
                    if p not in R: R.add(p); Q.append(p)
            fine &= len(R) == len(D)
        n = D[ends[0]]
        if fine and (not best or abs(n - want) < best[0]): best = abs(n - want), door, btn, n
        if best and best[0] == 0: break
    assert best, "salas sin solución"
    return best[1], best[2]
