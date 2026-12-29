"""Planos que comparten los mundos de los dos juegos: casas, cuevas, escaleras, gimnasios y pisos con acertijo."""
from acertijos import arrows, rooms
from mapkit import Map

WOOD, WOOD2, STONE, TILE = (0, 7), (2, 7), (20, 14), [(8, 14), (11, 16)]
WALLS = dict(casa=(0, 0), crema=(7, 0), rosa=(14, 0), verde=(21, 0), blanca=(21, 7), metal=(14, 7), gris=(0, 14), violeta=(7, 14), azul=(14, 14), madera=(21, 14), hielo=(0, 21), negro=(7, 21),
             hojas=(14, 21), piedra=(21, 21), sombra=(0, 28), ladrillo=(7, 28), rayas=(14, 28), salmon=(21, 28), fuego=(21, 35), agua=(14, 42))


def out(*a, **k): return Map(*a, **k)


def casa(id, name, npcs=(), wall="crema", floor=WOOD, w=9, h=8, style=0, music="pueblo"):
    m = Map(id, name, w, h, kind="in", music=music, bg="interior").room(WALLS[wall], floor)
    if style == 0: m.prop("cocina", 0, 2).prop("lampara", 5, 2).prop("mesa", 1, 3).prop("planta", w - 1, 2)
    elif style == 1: m.prop("libros", 0, 2).prop("libros2", 2, 2).prop("tv", 5, 2).prop("alfombra", 3, 4).prop("planta", 0, 5)
    elif style == 2: m.prop("estante", 0, 2).prop("lampara", 4, 2).prop("cama", w - 1, 3).prop("mesita", 3, 4).prop("maceta", 0, h - 2)
    elif style == 3: m.prop("tv", 0, 2).prop("sillon", 0, 5).prop("cama", w - 1, 3).prop("computadora", w - 3, 2).prop("tapete", 4, 4)
    for n in npcs: m.npc(*n[0], **n[1]) if isinstance(n[0], tuple) else m.npc(*n)
    return m.mat(w // 2 - 1)


def puerta(m, x, y, to="@", at=None):
    """Salida de dos celdas en el borde de abajo de una cueva, con luz entrando."""
    from PIL import Image
    for i in (0, 1):
        m.fill(x + i, y, 1, 1, m.base); m.set(x + i, y, "."); m.warp(x + i, y, to, at)
        for r in range(16): m.g.alpha_composite(Image.new("RGBA", (16, 1), (255, 255, 230, 14 * r)), ((x + i) * 16, y * 16 + r))


def cave(id, name, w, h, opens, base="gris", style="gris", music="cueva", bg="cueva", dark=.42, enc=None, **k):
    m = Map(id, name, w, h, kind="cave", base=base, music=music, bg=bg, **k); m.fill(0, 0, w, h, base); m.open(*opens)
    m.cliff({(x, y) for x in range(w) for y in range(h)} - m.openm, style, dark)
    if enc:
        m.enc = enc
        for x, y in m.openm: m.set(x, y, "c")
    return m


def stair(p, x, y, to, at, up=True): p.paste(p.art.get("set pieces", 10, 24.4 if up else 26, 1, 1.6 if up else 1), x, y - (.6 if up else 0)); p.set(x, y, "."); p.warp(x, y, to, at)


def base(id, name, plan, w=22, h=18):
    p = cave(id, name, w, h, plan, base="gris", music="umbra", bg="interior", dark=.25); return p


TOP = ["XXXX.....XXXX", "XX....L....XX", "XX.........XX"]
# X obstáculo   L líder   A B C barreras (D E F, las que empiezan abiertas)   a b c botones   p placa   o piedra que se empuja   * flor   ^ v < > cintas
BOCHAS = TOP + ["XXXXXXAXXXXXX", ".............", ".p...XXX.....", ".....XXX.....", "X.Xo.....oX.X", "..X.......Xp.", "..X.......XXX", "XXXXXX.XXXXXX", ".............", ".............", "............."]
CORRIENTE = ["XXXX.....XXXX", "X.....L.....X", "X...........X", "X^XXXXXXXXXvX", "X^Xv<<<<<<<vX", "X^XvXXXXXX^vX", "X...X...>...X", "X...X...X...X", "XXvXXv^XXXvXX", "X...........X", "X...........X", "X...XX.XX...X", "............."]
FLORES = TOP + ["XXXXXXZXXXXXX", ".............", "XXXX.....XXXX", "XXXX**X**XXXX", "XXXX*****XXXX", "XXXXX****XXXX", "XXXX*****XXXX", "XXXX.....XXXX", ".............", ".............", "............."]
FLECHAS = TOP + ["XXXXXX.XXXXXX"] + ["............."] * 10


def salas(cols, seed, want):
    """Plano de un gimnasio con nueve salas y barreras de colores."""
    door, btn = rooms(cols, seed, want); g = [list("X" * 13) for _ in range(14)]
    for y, row in enumerate(TOP): g[y] = list(row)
    for i in range(9):
        cx, y0, h = 2 + i % 3 * 4, (4, 8, 12)[i // 3], (3, 3, 2)[i // 3]
        for x in (cx - 1, cx, cx + 1):
            for y in range(y0, y0 + h): g[y][x] = "."
        if i in btn: g[y0][cx + 1] = btn[i]
    for (a, b), k in door.items():
        if k == "#": continue
        cx, y0 = 2 + a % 3 * 4, (4, 8, 12)[a // 3]; x, y = (cx + 2, y0 + 1) if b == a + 1 else (cx, y0 + 3); g[y][x] = "." if k is None else {"a": "A", "b": "B", "c": "C", "A": "D", "B": "E", "C": "F"}[k]
    g[3][6] = "."; return ["".join(r) for r in g]


def gym(id, name, wall, floor, plan, block, leader, sc, helper="canchero", bg="interior", water=False, hx=9, hy=16, **kw):
    m = Map(id, name, 13, 18, kind="in", music="gimnasio", bg=bg, pf="m" + id[3:], **kw).room(WALLS[wall], floor); cells = set()
    for y, row in enumerate(plan, 3):
        for x, ch in enumerate(row):
            if ch == "X": cells.add((x, y))
            elif ch == "L": m.npc(leader, x, y, "d", sc=sc, id=sc)
            elif ch in "ABCDEF": m.gate(x, y, "abcabc"["ABCDEF".index(ch)], ch in "DEF")
            elif ch == "Z": m.gate(x, y, "f")
            elif ch in "abc": m.piece("b", x, y, ch)
            elif ch == "p": m.piece("p", x, y, "a")
            elif ch == "o": m.ball(x, y)
            elif ch == "*": m.piece("f", x, y)
            elif ch in "^v<>": m.set(x, y, str("^v<>".index(ch) + 1))
    if water: m.water(cells, "gris"); [m.set(x, y, "#") for x, y in cells]
    else: [m.prop(block, x, y) for x, y in sorted(cells, key=lambda c: c[1])]
    m.mat(6); m.npc(helper, hx, hy, "l" if hx > 6 else "r", sc="consejo_" + id, id="cj"); return m


def flechas(m, cells, start, goal, rock, *n, **k):
    """Pone en el mapa las flechas, los frenos y las piedras que encontró la semilla."""
    taken = {(q["x"], q["y"]) for q in m.npcs}
    for (x, y), c in sorted(arrows(m, set(cells) - taken, start, goal, *n, **k).items(), key=lambda q: q[0][1]): m.prop(rock, x, y) if c == "#" else m.set(x, y, c)


def ice(m, x0, y0, w, h, start, goal, rocks, rock="roca2"):
    """Piso resbaladizo con piedras al azar; prueba semillas hasta que haya una solución larga."""
    from collections import deque
    import random
    tex = m.art.get("outdoor_nature", 28, 55, 2, 2)
    for y in range(y0, y0 + h):
        for x in range(x0, x0 + w):
            if m.at(x, y) in ".c": m.paste(tex.crop((x % 2 * 16, y % 2 * 16, x % 2 * 16 + 16, y % 2 * 16 + 16)), x, y); m.set(x, y, "i")
    cells = [(x, y) for y in range(y0, y0 + h) for x in range(x0, x0 + w) if m.at(x, y) == "i"]; best = None
    for seed in range(400):
        r = random.Random(seed); R = set(r.sample(cells, rocks)); free = lambda x, y: m.at(x, y) != "#" and (x, y) not in R
        D = {start: 0}; Q = deque([start])
        while Q:
            c = Q.popleft()
            for dx, dy in ((0, 1), (0, -1), (1, 0), (-1, 0)):
                x, y = c
                while free(x + dx, y + dy):
                    x += dx; y += dy
                    if m.at(x, y) != "i": break
                if (x, y) not in D: D[x, y] = D[c] + 1; Q.append((x, y))
        # desde cualquier parada se tiene que poder volver a la salida
        if goal in D and 7 <= D[goal] <= 14 and (not best or D[goal] > best[0]): best = (D[goal], R)
    assert best, "hielo sin solución: " + m.id
    for x, y in sorted(best[1], key=lambda c: c[1]): m.prop(rock, x, y)
    m.steps = best[0]


def comunes(**cartero):
    """El Centro FreeMon y la tienda, que son los mismos en todas las ciudades. `cartero` cambia lo que hace el cartero del Centro."""
    c = Map("centro", "Centro FreeMon", 13, 9, kind="in", music="centro", bg="interior").room(WALLS["blanca"], [(9, 3), (9, 4)])
    c.prop("curadora", 2, 2).prop("mostrador", 4, 3).prop("planta", 0, 2).prop("planta", 12, 2).prop("pc", 9, 2).prop("sillon", 0, 5).prop("expendedora", 11, 2).prop("alfombra_r", 5, 5).mat(5)
    c.b[2][5] = c.b[2][6] = "."; c.npc("enfermera", 6, 3, "d", sc="curar"); c.b[4][6] = "#"; c.b[4][5] = "#"
    c.look(6, 4, "!curar").look(5, 4, "!curar").look(9, 3, "!pc").look(10, 3, "!pc")
    c.npc("abuela", 2, 7, "r", "¿Sabías que si dejás a tus FreeMon en el primer lugar del equipo salen a pelear primero?|A mí me lo dijo mi nieto y me cambió la vida.")
    c.npc("cartero", 11, 6, "l", None if cartero else "La computadora guarda a todos los FreeMon que no entran en tu equipo.|¡Usala sin miedo, es gratis!", mv="r", **cartero)
    t = Map("tienda", "Tienda", 11, 8, kind="in", music="tienda", bg="interior").room(WALLS["agua"], [(8, 3), (8, 4)])
    t.prop("mostrador2", 0, 4).prop("gondola", 4, 2).prop("gondola", 6, 2).prop("gondola2", 8, 2).prop("libros", 7, 4).prop("maceta", 10, 6).mat(5)
    t.npc("vendedor", 1, 3, "d", sc="tienda"); t.look(1, 5, "!tienda").look(0, 5, "!tienda")
    t.npc("campista", 9, 6, "l", "Las cápsulas funcionan mejor si el FreeMon está cansado, dormido o paralizado.|¡Bajale la vida antes de tirar!")
