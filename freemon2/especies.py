#!/usr/bin/env python3
"""Criaturas, ataques y retoques que solo existen en FreeMon 2. Escribe freemon2/data/{species,moves,rigs}_mas.json.

Uso: python3 freemon2/especies.py
tools/juntar.py suma estos datos a los comunes (`parche` cambia tipos y ataques de una especie común solo en este juego).
Los diseños, los nombres y los datos de las fichas son de Zalo (Mossvale). Las habilidades y los tipos salen de freemon2/src/juego.js."""
import json, re, sys
from pathlib import Path

AQUI = Path(__file__).resolve().parent; BASE = AQUI.parent
J = lambda p: json.loads(p.read_text())

# id|Nombre|tipo|F físico/E especial/S estado|poder|precisión|PP|efectos|animación (igual que tools/moves.txt)
ATAQUES = """
zarpazo|Zarpazo|bestia|F|40|100|35||claw_blue
embate|Embate Terco|bestia|F|65|100|20|flinch:10|pound_bright
rugido|Rugido Hondo|bestia|E|60|100|20|foe:atk-1:20|pulse
golpe_placa|Golpe de Placa|bestia|F|85|100|15|self:def+1:20|crushingball
bramido|Bramido|bestia|E|90|100|10|flinch:10|pulse_radiate
estampida|Estampida|bestia|F|115|90|5|recoil:20|explosion_big_126
instinto|Instinto|bestia|S|0|0|20|self:atk+1,self:spe+1|buff_rage
engranazo|Engranazo|maquina|F|40|100|35||metal_delete
pulso_optico|Pulso Óptico|maquina|E|45|100|30||beam
piston|Pistón|maquina|F|65|100|20|foe:def-1:20|pound_bright
descarga_lente|Destello de Lente|maquina|E|65|100|20|foe:acc-1:20|metallic_radiate
rueda_dentada|Rueda Dentada|maquina|F|85|95|15|crit|crushingball
rayo_lente|Rayo de Lente|maquina|E|90|100|10|foe:spd-1:10|divinity_beam
martinete|Martinete|maquina|F|115|85|5||explosion_big_126
calibrar|Calibrar|maquina|S|0|0|20|self:spa+1,self:def+1|buff_armour
soplo_alma|Soplo de Alma|espiritu|E|40|100|30||whisp_fire
roce|Roce Helado|espiritu|F|40|100|30|prio:1|shadow_blast
llama_quieta|Llama Quieta|espiritu|E|65|100|20|brn:10|whisp_fire
susto|Susto|espiritu|F|65|100|20|flinch:20|claws_twice_red
lamento|Lamento|espiritu|E|90|100|10|foe:spd-1:10|amethyst_radiate
abrazo_frio|Abrazo Frío|espiritu|F|85|100|15|foe:spe-1:20|tentacles_water
procesion|Procesión|espiritu|E|115|85|5|cnf:20|disintegrate_83
mascara_palida|Máscara Pálida|espiritu|S|0|100|20|foe:atk-1,foe:spa-1|blue_circle
pico_cohete|Pico Cohete|fuego|F|50|100|25|prio:1|flameball_red
canon_pico|Cañón Pico|fuego|E|100|95|10|brn:20|explosion_big_126
lluvia_bienestar|Lluvia de Bienestar|agua|S|0|0|10|heal:50|drip_blue
cambio_forma|Cambio de Forma|volador|S|0|0|20|self:def+1,self:spd+1|smokebomb_puff_128
reflejo_lunar|Reflejo Lunar|cosmico|E|75|100|15|foe:acc-1:10|blue_circle
marea_viva|Marea Viva|agua|E|100|95|10||waterspurt
lado_oculto|Lado Oculto|sombra|E|100|95|10|foe:spa-1:20|shadow_blast
"""
# Ataques de los tres iniciales y del resto, por nivel
INICIAL = lambda *L: [[l, m] for l, m in zip((1, 1, 5, 9, 13, 17, 21, 25, 29, 33, 38, 43, 48), L)]
NUBE = [[1, "placaje"], [1, "latigo"], [4, "tornado"], [8, "cambio_forma"], [12, "pistola_agua"], [15, "agilidad"], [19, "burbujas"], [23, "tajo_aereo"], [27, "lluvia_bienestar"], [32, "rayo_aurora"], [36, "surf"], [41, "vendaval"], [46, "paz_mental"], [51, "rayo_hielo"]]
LORO = [[1, "picotazo"], [1, "grunido"], [5, "ascuas"], [9, "pico_cohete"], [13, "tornado"], [17, "agilidad"], [21, "ataque_ala"], [25, "dia_soleado"], [30, "tajo_aereo"], [35, "lanzallamas"]]
LUNA = [[1, "placaje"], [1, "latigo"], [5, "pistola_agua"], [9, "confusion"], [13, "hipnosis"], [17, "burbujas"], [22, "reflejo_lunar"], [27, "paz_mental"]]

# id, nombre, tipos, PS/Ataque/Defensa/At.Esp./Def.Esp./Velocidad, evolución, ataques, captura, altura en cm, peso en kg, habilidad, descripción, cuerpo y partes que se mueven (ver tools/rigs.txt)
ESPECIES = [
    ("rumblet", "Rumblet", "bestia", (95, 115, 110, 50, 75, 80), [], INICIAL("placaje", "grunido", "zarpazo", "instinto", "golpe_cabeza", "embate", "tumba_rocas", "proteccion", "avalancha", "golpe_placa", "danza_espada", "estampida", "terremoto"), 60, 55, 14, "terquedad",
     "Valiente, impulsivo y leal. Baja la placa de la frente y embiste con una terquedad que da ternura, hasta que duele.", "resp emb | E21,37,8,9 O38,37,41,32,4 C49,46,54,40,6 P35,26,39,16,7"),
    ("coglet", "Coglet", "maquina", (80, 75, 115, 105, 85, 65), [], INICIAL("placaje", "chirrido", "pulso_optico", "calibrar", "impactrueno", "descarga_lente", "piston", "defensa_ferrea", "foco_resplandor", "rayo_lente", "onda_trueno", "rayo", "martinete"), 60, 40, 18, "sobremarcha",
     "Curioso, metódico y persistente. El engranaje del lomo hace clic con cada paso. Si se traba, lo intenta de nuevo.", "meca gir | E13,43,6,9 E23,43,8,10 H32,33,32,14,8 Z31,26"),
    ("wispurr", "Wispurr", "espiritu", (75, 60, 70, 120, 95, 105), [], INICIAL("eco", "grunido", "soplo_alma", "mascara_palida", "fuego_fatuo", "llama_quieta", "psicorrayo", "rayo_confuso", "bola_sombra", "lamento", "paz_mental", "psiquico", "procesion"), 60, 50, 1, "llama_queda",
     "Tímido, sensible e inteligente. Su máscara pálida muestra lo que siente y el cuerpo le tiembla como una llama quieta.", "flota tel | E25,36,8,9 E18,38,4,7 P22,29,23,13,5 P39,28,42,12,6 C32,58,16,54,6 P44,50,47,40,4 Z16,54 Z47,41"),
    ("parrocket", "Parrocket", "fuego volador", (43, 45, 40, 65, 42, 75), [dict(to="blastoucan", lv=28)], LORO, 170, 45, 4.8, "vista_lince",
     "Un explorador atrevido: sale disparado, mira qué hay adelante y vuelve para guiar a sus amigos.", "vuela pic | E21,32,7,9 A33,44,38,54,6 P25,29,29,18,7 C38,48,51,47,8 F43,48,51,47,6 J16,40,12,42,4"),
    ("blastoucan", "Blastoucan", "fuego volador", (78, 70, 75, 122, 70, 75), [], LORO + [[28, "canon_pico"], [40, "vendaval"], [46, "llamarada"], [52, "hiperrayo"]], 70, 125, 24.6, "vista_lince",
     "Orgulloso y alerta. Clava las patas, abre las alas para no moverse y recién entonces dispara con el pico.", "resp tel | E26,24,5,7 A33,43,52,30,7 A17,45,6,36,6 P27,20,34,11,7 F48,49,60,43,8 Z4,27"),
    ("nebulo", "Nébulo", "volador", (70, 45, 60, 80, 60, 90), [dict(to="nebulon", lv=16)], NUBE, 150, 60, 12, "cuerpo_vapor",
     "El perro nube. Su pelaje es vapor condensado: flota bajito y se cuela como niebla. Siempre busca compañía.", "flota sal | E14,31,5,6 O22,29,24,40,5 C35,50,46,36,9"),
    ("nebulon", "Nébulon", "volador", (80, 55, 70, 90, 72, 98), [dict(to="cumulo", lv=36)], NUBE, 90, 90, 21, "cuerpo_vapor",
     "La cola le creció más que el cuerpo. Cuando va a llover se le pone gris y se esconde atrás de su gente.", "flota sal | E14,32,4,5 E20,32,4,5 O12,31,9,39,5 O28,30,31,39,5 C42,46,44,18,10"),
    ("cumulo", "Cúmulo", "volador", (95, 65, 80, 105, 85, 100), [], NUBE, 45, 150, 38, "cuerpo_vapor",
     "Donde hay nubes, hay un Cúmulo cuidándolas. Lleva a los Nébulo perdidos en el lomo, de vuelta a casa.", "flota taj | E11,21,5,7 O5,19,4,28,5 O27,18,30,28,5 A32,40,50,25,9 C46,42,56,22,10 J10,28,10,31,3"),
    ("selenewt", "Selenewt", "agua cosmico", (55, 45, 50, 62, 58, 45), [dict(to="selenautilus", item="caracola", min=26), dict(to="selenutria", lv=26, si="vinculo")], LUNA, 150, 30, 2, "luz_lunar",
     "Tímido y curioso. Su piel es una luna chiquita: clara, con cráteres y un lado oscuro que se corre según su energía.", "resp lat | E15,48,7,7 C37,54,46,36,9 P22,43,26,39,4"),
    ("selenautilus", "Selenautilus", "agua cosmico", (90, 60, 115, 85, 110, 30), [], LUNA + [[18, "fortaleza"], [26, "marea_viva"], [30, "psicorrayo"], [35, "recuperacion"], [40, "defensa_ferrea"], [46, "lluvia_astral"]], 70, 130, 58, "concha_marea",
     "Una antigua criatura mareal. Guarda los ciclos de la Luna en la concha, y su calma ordena las mareas de la noche.", "resp apl | E6,36,7,5 O17,34,25,26,5 O21,39,31,33,5 Z44,42"),
    ("selenutria", "Selenutria", "agua cosmico", (75, 75, 65, 100, 75, 100), [], LUNA + [[18, "acua_jet"], [26, "doble_equipo"], [31, "surf"], [36, "agilidad"], [41, "psiquico"], [47, "lluvia_astral"]], 70, 110, 19, "espejismo",
     "Sociable y juguetona. Rema con la cola y deja en el agua estelas de luz que parecen lunas en movimiento.", "salto sal | E9,33,6,5 C42,51,56,37,12 P19,37,28,40,5 B9,52,5,57,5"),
]
# Especies comunes que en Austra tienen uno de los tipos nuevos: [tipos, ataque nuevo al nivel 13, ataque nuevo al nivel 30]
PARCHE = {
    **{k: ("tierra bestia", "zarpazo", "embate") for k in ("rockitten", "rockat")}, **{k: ("hielo bestia", "zarpazo", "embate") for k in ("eskipup", "houndice")}, **{k: ("fuego bestia", "zarpazo", "golpe_placa") for k in ("pantherafira", "criniotherme")},
    "memnomnom": ("bestia", "zarpazo", "embate"), **{k: ("metal maquina", "engranazo", "rueda_dentada") for k in ("boltnu", "exclawvate", "grimachin", "tigrock")},
    **{k: ("planta espiritu", "roce", "abrazo_frio") for k in ("banling", "bansaken", "banvengeance")}, **{k: ("hielo espiritu", "soplo_alma", "lamento") for k in ("waysprite", "angesnow", "seraphice")},
}
DISCOS = {"bestia": "tumba_rocas terremoto demolicion garra_umbria cola_ferrea", "maquina": "rayo trueno foco_resplandor cola_ferrea demolicion", "espiritu": "bola_sombra psiquico paz_mental toxico energibola", "fuego": "lanzallamas llamarada rayo_solar", "volador": "golpe_aereo tajo_aereo",
          "agua": "surf rayo_hielo ventisca psiquico paz_mental", "cosmico": "psiquico paz_mental tajo_aereo bola_sombra rayo", "sombra": "bola_sombra garra_umbria toxico"}


def main():
    comunes, tms, meta = J(BASE / "data/species.json"), J(BASE / "data/tms.json"), J(BASE / "data/meta.json"); mv = {}
    for r in ATAQUES.strip().splitlines():
        i, n, t, c, p, a, pp, e, an = r.split("|"); assert an in meta["anims"], an; mv[i] = dict(n=n, t=t, c=c, p=int(p), a=int(a), pp=int(pp), e=[x for x in e.split(",") if x], an=an)
    todos = {**J(BASE / "data/moves.json"), **mv}; assert not set(mv) & set(J(BASE / "data/moves.json")); sp, rig, base = [], {}, {}
    for id, n, t, st, evo, ls, cr, h, w, ab, d, r in ESPECIES:
        t = t.split(); base.setdefault(id, id); [base.setdefault(e["to"], base[id]) for e in evo]; assert all(m in todos for _, m in ls), id
        sirve = set("golpe_cuerpo proteccion descanso danza_espada hiperrayo cuchillada".split()) | {m for x in t for m in DISCOS[x].split()}
        sp.append(dict(id=id, no=len(comunes) + len(sp) + 1, n=n, t=t, st=list(st), evo=evo, ls=sorted(ls, key=lambda x: x[0]), cr=cr, xp=round(sum(st) * (.22 if evo else .3)), g="medio", h=h, w=w, d=d, ab=ab, tm=[m for m in tms if m in sirve], base=base[id], **({"crece": [8, 40, .62]} if t[0] in ("bestia", "maquina", "espiritu") else {})))
        a, partes = r.split(" | "); L = []
        for p in partes.split(): k = re.fullmatch(r"([ACOBHFPTJEZ])(\d+(?:,\d+)*)", p); L.append([k[1], *map(int, k[2].split(","))]); assert len(L[-1]) == {"E": 5, "Z": 3}.get(k[1], 6), (id, p)
        rig[id] = [*a.split(), L]
    por = {s["id"]: s for s in comunes}; pa = {k: dict(t=t.split(), ls=sorted([x for x in por[k]["ls"] if x[0] not in (13, 30)] + [[13, a], [30, b]], key=lambda x: x[0])) for k, (t, a, b) in PARCHE.items()}
    fila = lambda L: "[\n" + ",\n".join(json.dumps(x, ensure_ascii=False, separators=(",", ":")) for x in L) + "\n]\n"; dic = lambda o: "{\n" + ",\n".join(json.dumps(k) + ":" + json.dumps(v, ensure_ascii=False, separators=(",", ":")) for k, v in o.items()) + "\n}\n"
    (AQUI / "data/species_mas.json").write_text(fila(sp)); (AQUI / "data/moves_mas.json").write_text(dic(mv)); (AQUI / "data/rigs_mas.json").write_text(dic(rig)); (AQUI / "data/species_parche.json").write_text(dic(pa)); print(len(sp), "especies,", len(mv), "ataques,", len(pa), "retoques")


main()
