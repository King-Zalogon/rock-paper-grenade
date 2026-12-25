#!/usr/bin/env python3
"""Genera data/species.json y data/moves.json a partir de las tablas de texto y de la base de Tuxemon.

Uso: python3 tools/build_species.py RUTA_A_TUXEMON
Las estadísticas y los aprendizajes salen de reglas deterministas (misma entrada, misma salida).
"""
import json, random, re, sys, zlib
from pathlib import Path
import yaml

ROOT = Path(__file__).resolve().parent.parent
TUX = Path(sys.argv[1]) / "mods/tuxemon"

TYPE = dict(normal="normal", fire="fuego", water="agua", wood="planta", lightning="electrico", frost="hielo",
            heroic="heroico", venom="veneno", earth="tierra", sky="volador", cosmic="cosmico", shadow="sombra", metal="metal")
STATS = ["hp", "atk", "def", "spa", "spd", "spe"]
# Peso relativo de cada estadística según la forma del cuerpo.
SHAPE = {
    "blob": (1.35, .75, 1.1, 1.0, 1.1, .7), "brute": (1.2, 1.35, 1.1, .7, .85, .8), "dragon": (1.05, 1.2, 1.0, 1.1, .95, .9),
    "flier": (.85, 1.05, .8, 1.0, .85, 1.45), "grub": (.85, 1.15, 1.25, .8, .9, 1.05), "humanoid": (.95, 1.05, .95, 1.1, 1.0, .95),
    "hunter": (.9, 1.25, .85, .9, .85, 1.25), "landrace": (1.15, 1.15, 1.1, .8, .9, .9), "leviathan": (1.25, 1.05, 1.05, 1.0, .95, .7),
    "piscine": (1.0, 1.05, .9, 1.05, .9, 1.1), "polliwog": (1.05, .8, .9, 1.25, 1.1, .9), "serpent": (.9, 1.1, 1.0, 1.0, .95, 1.05),
    "sprite": (.85, .75, .85, 1.35, 1.15, 1.05), "varmint": (1.0, 1.1, .95, .85, .9, 1.2),
}
LEGEND = {"drokoro", "solumbre", "lunaria", "albaluna"}
GRAFT_TYPES = {"velocitile": ["planta", "heroico"], "gectile": ["planta"], "eaglace": ["hielo", "volador"], "vividactil": ["tierra", "volador"],
               "lendos": ["sombra", "cosmico"], "kroki": ["agua"], "drokoro": ["fuego", "sombra"], "manosting": ["agua", "veneno"]}


def seed(s):
    return random.Random(zlib.crc32(s.encode()))


def load_moves():
    out = {}
    for line in (ROOT / "tools/moves.txt").read_text().splitlines():
        if not line or line[0] == "#":
            continue
        i, name, ty, cat, pw, acc, pp, eff, anim = line.split("|")
        out[i] = dict(n=name, t=ty, c=cat, p=int(pw), a=int(acc), pp=int(pp), e=[e for e in eff.split(",") if e], an=anim)
    return out


MOVES = load_moves()


def ladder(ty, cat):
    """Ataques de un tipo ordenados por poder, prefiriendo la categoría indicada."""
    l = [k for k, m in MOVES.items() if m["t"] == ty and m["c"] == cat and k not in ("forcejeo", "autodestruccion", "hiperrayo", "gigaimpacto")]
    return sorted(l, key=lambda k: MOVES[k]["p"] * (3 if "multi" in MOVES[k]["e"] else 2 if "hits:2" in MOVES[k]["e"] else 1))


COVER = dict(normal=["normal", "tierra", "sombra"], fuego=["tierra", "normal", "electrico"], agua=["hielo", "tierra", "normal"],
             planta=["veneno", "normal", "tierra"], electrico=["metal", "normal", "volador"], hielo=["agua", "tierra", "normal"],
             heroico=["tierra", "metal", "normal"], veneno=["sombra", "tierra", "normal"], tierra=["heroico", "normal", "metal"],
             volador=["normal", "metal", "hielo"], cosmico=["sombra", "electrico", "normal"], sombra=["veneno", "cosmico", "normal"],
             metal=["electrico", "tierra", "heroico"])
STATUS = dict(normal=["canto", "danza_espada", "bostezo", "doble_equipo"], fuego=["fuego_fatuo", "dia_soleado"], agua=["danza_lluvia"],
              planta=["drenadoras", "somnifero", "sintesis"], electrico=["onda_trueno"], hielo=["granizo"], heroico=["corpulencia"],
              veneno=["gas_venenoso", "toxico"], tierra=["ataque_arena"], volador=["agilidad"],
              cosmico=["hipnosis", "paz_mental", "rayo_confuso"], sombra=["rayo_confuso", "maquinacion"], metal=["defensa_ferrea", "chirrido"])


def learnset(types, main, r):
    alt = "E" if main == "F" else "F"
    ls = [(1, r.choice(["placaje", "aranazo"]) if main == "F" else r.choice(["placaje", "eco"])), (1, r.choice(["grunido", "latigo"]))]
    a = ladder(types[0], main) or ladder(types[0], alt)
    if len(a) < 3:
        a = sorted(a + ladder(types[0], alt), key=lambda k: MOVES[k]["p"])
    weak = [k for k in a if MOVES[k]["p"] <= 55] or [k for k in ladder(types[0], alt) if MOVES[k]["p"] <= 55] or a[:1]
    mid = [k for k in a if 55 < MOVES[k]["p"] < 85]
    big = [k for k in a if 80 <= MOVES[k]["p"] <= 100] or [k for k in ladder(types[0], alt) if 80 <= MOVES[k]["p"] <= 100]
    huge = [k for k in a if MOVES[k]["p"] > 100]
    ls.append((5, r.choice(weak)))
    if mid: ls.append((17, r.choice(mid)))
    if big: ls.append((32, r.choice(big)))
    if huge: ls.append((47, r.choice(huge)))
    s = STATUS[types[0]]
    ls.append((10, r.choice(s)))
    if len(types) > 1:
        b = ladder(types[1], main) or ladder(types[1], alt)
        for lv, lo, hi in ((13, 0, 60), (25, 56, 84), (40, 78, 130)):
            c = [k for k in b if lo < MOVES[k]["p"] <= hi]
            if c: ls.append((lv, r.choice(c)))
        ls.append((29, r.choice(STATUS[types[1]])))
    cov = [t for t in COVER[types[0]] if t not in types]
    for lv, lo, hi in ((21, 38, 70), (36, 65, 95)):
        c = [k for t in cov[:2] for k in ladder(t, main) if lo <= MOVES[k]["p"] <= hi]
        if c: ls.append((lv, r.choice(c)))
    ls.append((27, r.choice(["proteccion", "doble_equipo", "agilidad", "desarrollo", "fortaleza", "chirrido"])))
    ls.append((43, r.choice(["descanso", "recuperacion", "danza_espada" if main == "F" else "amnesia", "derribo" if main == "F" else "triple_rayo"])))
    if types[0] == "normal" or r.random() < .3: ls.append((52, "gigaimpacto" if main == "F" else "hiperrayo"))
    seen, out = set(), []
    for lv, m in sorted(ls):
        if m not in seen:
            seen.add(m); out.append([lv, m])
    return out


# Discos (MT): cada uno se puede enseñar a las criaturas de tipos compatibles.
TMS = [("golpe_cuerpo", "*"), ("proteccion", "*"), ("descanso", "*"), ("danza_espada", "*"), ("hiperrayo", "*"), ("cuchillada", "*"),
       ("lanzallamas", "fuego normal cosmico"), ("llamarada", "fuego"), ("surf", "agua"), ("rayo_hielo", "agua hielo"), ("ventisca", "agua hielo"),
       ("rayo", "electrico metal normal cosmico"), ("trueno", "electrico"), ("energibola", "planta cosmico"), ("rayo_solar", "planta fuego"),
       ("gigadrenado", "planta"), ("terremoto", "tierra metal heroico normal"), ("tumba_rocas", "tierra heroico metal"), ("roca_afilada", "tierra heroico"),
       ("demolicion", "heroico normal metal"), ("bomba_lodo", "veneno sombra planta"), ("toxico", "veneno sombra planta"),
       ("golpe_aereo", "volador"), ("tajo_aereo", "volador cosmico"), ("psiquico", "cosmico agua"), ("paz_mental", "cosmico hielo agua"),
       ("bola_sombra", "sombra cosmico normal"), ("garra_umbria", "sombra heroico veneno"), ("foco_resplandor", "metal electrico"),
       ("cola_ferrea", "metal tierra normal")]
ABIL = dict(fuego="mar_llamas", agua="torrente", planta="espesura", electrico="estatica", hielo="cuerpo_gelido", heroico="agallas", veneno="punto_toxico",
            tierra="robustez", volador="vista_lince", cosmico="sincronia", sombra="intimidacion", metal="cuerpo_puro", normal="fuga")


def main():
    lines, desc, own = [], {}, {}
    for line in (ROOT / "tools/species.txt").read_text().splitlines():
        if line.startswith("L "): lines.append(line[2:].split())
        elif line.startswith("N "):
            i, n, ty, sh, h, w, d = line[2:].split("|"); own[i] = dict(slug=i, name=n, types=ty.split(), shape=sh, height=int(h), weight=int(w)); desc[i] = d
        elif line.startswith("D "):
            k, d = line[2:].split("|", 1); desc[k] = d
    order, evo, stage, of = [], {}, {}, {}
    for l in lines:
        slots = [[l[0]]]; i = 1
        if any(x.startswith("@") for x in l):
            opts = " ".join(l[1:]).split("|"); slots.append([])
            for o in opts:
                it, s = o.split(); evo.setdefault(l[0], []).append(dict(to=s, item=it[1:])); slots[1].append(s)
        else:
            while i < len(l):
                nxt = l[i + 1].split("|")
                for p in slots[-1]: evo[p] = [dict(to=s, lv=int(l[i])) for s in nxt]
                slots.append(nxt); i += 2
        for d, sl in enumerate(slots):
            for s in sl: order.append(s); stage[s] = (d, len(slots)); of[s] = l[0]
    def info(s): return own.get(s) or yaml.safe_load((TUX / f"db/monster/{s}.yaml").read_text())
    # Una línea evolutiva comparte estilo (físico o especial): lo define su última forma.
    style = {}
    for s in order:
        a, b = (SHAPE[info(s)["shape"]][i] for i in (1, 3))
        style[of[s]] = "F" if a >= b else "E"
    out = []
    for n, s in enumerate(order, 1):
        y = info(s)
        ty = y["types"] if s in own else GRAFT_TYPES.get(s) or [TYPE[t] for t in y["types"]]
        d, tot = stage[s]; r = seed(of[s])
        bst = {(0, 1): 455, (0, 2): 305, (1, 2): 480, (0, 3): 300, (1, 3): 400, (2, 3): 525}[(d, tot)]
        if s in LEGEND: bst = 680 if s == "albaluna" else 600
        if n in (2, 4, 6): bst = 520
        w = SHAPE[y["shape"]]; w = [a * r.uniform(.88, 1.12) for a in w]; k = bst / sum(w)
        st = {a: max(20, round(b * k)) for a, b in zip(STATS, w)}
        name = y.get("name") if s in own else y["slug"].replace("_", " ").title()
        catch = {(0, 1): 75, (0, 2): 190, (1, 2): 75, (0, 3): 200, (1, 3): 100, (2, 3): 45}[(d, tot)]
        if n <= 6: catch = 45
        if s in LEGEND: catch = 3 if s == "albaluna" else 5
        out.append(dict(id=s, no=n, n=name, t=ty, st=[st[a] for a in STATS], evo=evo.get(s, []), ls=learnset(ty, style[of[s]] if len(evo.get(of[s], [])) < 5 else ("F" if st["atk"] >= st["spa"] else "E"), seed(of[s])),
                        cr=catch, xp=round(bst * (.22 if d == 0 and tot > 1 else .38)), g="lento" if s in LEGEND else "medio",
                        h=y["height"], w=y["weight"], d=desc[s], ab=ABIL[ty[0]], tm=[m for m, c in TMS if c == "*" or set(c.split()) & set(ty)]))
    ids = {o["id"] for o in out}
    assert len(ids) == len(out)
    # Etapa inicial de cada línea (para huevos, rivales y pruebas)
    for o in out: o["base"] = of[o["id"]]
    (ROOT / "data").mkdir(exist_ok=True)
    rows = ",\n".join(json.dumps(o, ensure_ascii=False, separators=(",", ":")) for o in out)
    (ROOT / "data/species.json").write_text("[\n" + rows + "\n]\n")
    rows = ",\n".join(f"{json.dumps(k)}:" + json.dumps(m, ensure_ascii=False, separators=(",", ":")) for k, m in MOVES.items())
    (ROOT / "data/moves.json").write_text("{\n" + rows + "\n}\n")
    (ROOT / "data/tms.json").write_text(json.dumps([m for m, _ in TMS]) + "\n")
    print(len(out), "especies,", len(MOVES), "movimientos,", len(TMS), "discos")


main()
