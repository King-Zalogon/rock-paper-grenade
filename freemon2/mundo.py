"""La región de Austra: Ciudad Cruce al medio, cuatro caminos y ocho pueblos con faro.

Los niveles de entrenadores y encuentros son relativos: el juego les suma un nivel base según cuántos faros hay prendidos (JUEGO.nivel),
porque los caminos se pueden recorrer en cualquier orden. `q` es la condición para que alguien o algo esté (ver cumple() en src/juego.js).
"""
from PIL import Image
from mapkit import Map, PROP, connect
from planos import *  # noqa: F403


def cosa(m, k, x, y, q=None, **o): m.npc("*cosa", x, y, "d", k=k, **({"q": q} if q else {}), **o); return m
def pista(m, p, x, y): m.npc("*pista", x, y, "d", p=p, id="pista" + p); return m


def faro(k, pueblo, m, x, y, t):
    """El faro de un pueblo: la torre afuera y, adentro, la escalera y la lámpara."""
    m.bld("faro", x, y, f"faro{k}"); m.kw["faro"] = [x + 4, y + 1, k]
    m.npc("*cosa", x + 4, y + 13, "d", k="cadena", q=f"!k{k}", t=t)
    i = Map(f"faro{k}", f"Faro de {pueblo}", 11, 10, kind="in", music="templo", bg="interior").room(WALLS["madera" if k % 2 else "azul"], (12, 14))
    i.prop("columna", 1, 3).prop("columna", 9, 3).prop("libros", 0, 7).prop("maceta", 10, 7).prop("alfombra_r", 4, 5)
    i.npc("*cosa", 5, 4, "d", k="lampara", sc=f"luz{k}", id=f"luz{k}", f=k); return i.mat(4)


def ruta(id, nombre, w, h, base, music="ruta", bg="pasto", **k): return out(id, nombre, w, h, base=base, music=music, bg=bg, **k)


comunes(sc="cartero")

# ==================== Ciudad Cruce ====================
m = out("cruce", "Ciudad Cruce", 46, 40, base="pasto", music="princesa", fly=[31, 18])
m.open((2, 2, 42, 36), (21, 0, 2, 2), (21, 38, 2, 2), (0, 18, 2, 2), (44, 18, 2, 2))
m.path([(21, 0), (21, 39)], 2, "gris").path([(0, 18), (45, 18)], 2, "gris").path([(8, 9), (21, 9)], 2, "gris").path([(22, 12), (33, 12)], 2, "gris").path([(6, 28), (36, 28)], 2, "gris").path([(11, 15), (11, 18)], 2, "gris").path([(31, 11), (31, 12)], 2, "gris").path([(37, 7), (37, 13), (33, 13)], 2, "tierra").path([(22, 35), (30, 35)], 2, "gris")
m._paths["gris"] |= m.rect(16, 14, 13, 10); m.pathm |= m.rect(16, 14, 13, 10); m.finish_ground().woods("redondo", "dorado", .2)
m.cliff(m.rect(34, 2, 9, 4), "marron").cavedoor(37, 5, "cero", [17, 27, "u"])
m.bld("gim_blanco", 28, 6, "asamblea").bld("lab", 9, 10, "oficina").bld("centro", 30, 14, "centro").bld("tienda", 10, 23, "tienda").bld("oscuro", 6, 4, "reserva").bld("teja", 30, 23, "cruce1").bld("cafe", 24, 30, "cruce2").bld("madera", 10, 31, "cruce3")
m.prop("fuente", 17, 15).prop("banco", 25, 15).prop("banco", 17, 22).prop("farol", 15, 12).prop("farol", 29, 21).prop("banner", 27, 9).prop("banner", 35, 9).flowers(40)
m.sign(24, 13, "CIUDAD CRUCE|Donde se cruzan los cuatro caminos de Austra.").sign(14, 16, "OFICINA DE VOCES|Mediación entre gente y FreeMon. Golpee y espere. O pase, está abierto.").sign(12, 8, "LA VALLA|Reserva número 1. «Cada cual de su lado».").sign(24, 3, "Al norte: Siestal y Última Luz.").sign(41, 17, "Al este: Bahía Candil e isla Balanza.").sign(24, 36, "Al sur: Dínamo y Fragua.").sign(4, 17, "Al oeste: Raigal y Murmullo.")
m.npc("soldado", 21, 1, "d", sc="portero", q="!prologo").npc("soldado", 22, 1, "d", sc="portero", q="!prologo").npc("soldado", 21, 38, "u", sc="portero", q="!prologo").npc("soldado", 22, 38, "u", sc="portero", q="!prologo").npc("soldado", 1, 18, "r", sc="portero", q="!prologo").npc("soldado", 1, 19, "r", sc="portero", q="!prologo").npc("soldado", 44, 18, "l", sc="portero", q="!prologo").npc("soldado", 44, 19, "l", sc="portero", q="!prologo")
m.npc("campista", 23, 20, "d", sc="puestero", q="!prologo", id="pues").npc("soldado", 25, 20, "l", sc="puestero", q="!prologo", id="val0")
cosa(m, "cajonroto", 22, 21, "!prologo"); m.npc("~kroki", 24, 22, "u", sc="kroki0", q="!prologo", id="kr0")
cosa(m, "puesto", 23, 21, "prologo"); m.npc("campista", 25, 21, "l", sc="puestero2", q="prologo")
m.npc("rival", 20, 20, "r", sc="rival1", q="prologo !rival1", id="r1").trig_(16, 18, 13, 2, "rival1", q="prologo !rival1")
m.npc("rival", 24, 18, "l", sc="rival2", q="rival1 !rival2 luz>=2", id="r2").trig_(21, 18, 2, 2, "rival2", q="rival1 !rival2 luz>=2")
m.npc("soldado", 8, 8, "d", sc="valla", q="!res_ini").npc("moza", 11, 9, "l", sc="alma_res", q="luz>=4 !res_ini", id="al1").npc("soldado", 37, 6, "d", sc="guardia_cero", q="!cero_ini")
m.npc("modelo", 31, 13, "d", sc="amparo0", q="prologo !res_fin").npc("cartero", 26, 25, "d", sc="diariero", mv="r").npc("nena", 14, 21, "r", sc="enc_mora", mv="r").npc("abuela", 36, 26, "l", sc="enc_dora").npc("canchero", 32, 34, "l", sc="vecino", mv="r")
# Gente y criaturas que se mudan o vienen de visita según lo que hiciste
m.npc("~grintot", 19, 26, "d", sc="v_grintot", q="m1", mv="r").npc("pescador", 27, 21, "l", sc="v_candil", q="m2").npc("~zumil", 29, 25, "d", sc="v_zumil", q="c3_1", mv="r").npc("florista", 19, 12, "d", sc="v_flores", q="m4").npc("~garbita", 16, 26, "r", sc="v_espiritu", q="c5_1", mv="r").npc("minero", 38, 20, "l", sc="v_fragua", q="m7", mv="r").npc("~eskipup", 8, 20, "d", sc="v_nieve", q="m8", mv="r")
for x, k in ((16, 1), (19, 2), (25, 3), (28, 4), (16, 5), (19, 6), (25, 7), (28, 8)): cosa(m, "farolito", x, 14 if k < 5 else 24, f"m{k}")
for s, p in (("n", 21), ("s", 21), ("w", 18), ("e", 18)): m.exit(s, p)
o = Map("oficina", "Oficina de Voces", 13, 11, kind="in", music="princesa", bg="interior").room(WALLS["casa"], WOOD)
o.prop("libros", 0, 2).prop("libros2", 2, 2).prop("pizarron", 5, 1).prop("pc", 8, 2).prop("lampara", 11, 2).prop("mostrador", 8, 5).prop("mesa", 0, 5).prop("cama", 0, 8).prop("maceta", 12, 9)
o.npc("ines", 6, 4, "d", sc="ines").npc("moza", 4, 6, "r", sc="alma", q="!res_ini|res_fin", id="alma")
for i, s in enumerate(("rumblet", "coglet", "wispurr")): o.npc("*item", 8 + i, 6, "d", sc=f"inicial_{s}", id=f"ini_{s}", q="!starter", dy=-9)
o.b[6][8] = o.b[6][9] = o.b[6][10] = "#"
o.look(8, 3, "!pc").look(9, 3, "!pc").look(5, 2, "En el pizarrón: «1. Escuchar. 2. Volver a escuchar. 3. Recién ahí, opinar.»").look(6, 2, "!luna").look(0, 9, "Tu cama en la Oficina. Tiene una nota de Alma: «Ronca el Eco, no vos».").mat(6)
casa("cruce1", "Casa", [("coleccionista", 2, 5, "r", "Los ocho faros se apagaron de a uno, desde la noche del Alba, en Liria. Hace ocho años.|Antes, dicen, uno le hablaba a un FreeMon y el FreeMon entendía. Mi abuelo discutía con un Kroki."), (("nene", 7, 6, "l"), dict(sc="enc_teo2"))], style=1)
casa("cruce2", "Café La Encrucijada", [("vendedor", 6, 4, "d", "¿Café cortado o café entero? Es un chiste. No me quedan más chistes."), (("mago", 2, 6, "u"), dict(sc="recordador")), (("empresario", 5, 6, "u"), dict(sc="opinion"))], wall="ladrillo", style=0, music="taberna")
casa("cruce3", "Guardería", [(("abuela", 5, 5, "l"), dict(sc="guarderia")), ("mama", 7, 4, "l", "Los FreeMon que nos dejás crecen mientras caminás.")], style=2, wall="hojas")
a = Map("asamblea", "Casa de la Asamblea", 17, 14, kind="in", music="templo", bg="interior").room(WALLS["violeta"], (22, 13)).prop("alfombra_v", 7, 5).prop("mostrador", 6, 3).prop("columna", 0, 3).prop("columna", 16, 3).prop("banner", 4, 2).prop("banner", 12, 2)
for x in (2, 5, 11, 14):
    for y in (7, 10): a.prop("silla", x, y)
a.npc("mago", 8, 5, "d", sc="ujier", q="!voto_ini").npc("mago", 5, 4, "r", sc="ujier", q="voto_ini", id="juezf").npc("modelo", 10, 5, "l", sc="amparo_final", q="cero_fin !fin", id="amf").trig_(0, 8, 17, 1, "amparo_final", q="cero_fin !fin")
a.look(6, 5, "El libro de la Asamblea. En la primera hoja: «Ley de la Separación. Cada pueblo tiene un voto».").mat(8)

# ==================== Oeste: Senda del Monte y Raigal ====================
m = ruta("monte", "Senda del Monte", 40, 26, "bosque", "bosque", "bosque")
m.open((2, 4, 36, 18), (38, 12, 2, 2), (0, 14, 2, 2)).path([(39, 12), (30, 12), (30, 18), (18, 18), (18, 8), (8, 8), (8, 14), (0, 14)]).finish_ground().woods("pinazul", "redondo", .2)
for x, y in ((24, 4), (24, 7), (24, 10), (12, 12), (12, 15), (12, 18), (34, 15)): m.tree(x, y, "pinazul")
m.grass((31, 14, 6, 7), (19, 5, 5, 6), (13, 9, 5, 3), (3, 16, 7, 5), (24, 13, 5, 4)).prop("tocon", 21, 13).prop("hongo", 14, 20).prop("hongo", 35, 6).flowers(14).sign(36, 10, "SENDA DEL MONTE|Al oeste: Raigal, el pueblo entre raíces.")
m.tr("Montaraz", "Delfina", "campista", 29, 14, "l", [("copin", -1), ("orqui", 0)], "¡Si pisás un hongo, me avisás! Los tengo contados.", "Cuarenta y uno. Perdí la cuenta y el combate.", "En Raigal el piso tiembla desde hace un mes. Mis hongos bailan.", 3).tr("Cazabichos", "Nahuel", "nene", 19, 12, "l", [("vamporm", -1), ("elofly", -1), ("bambu", -1)], "¡Tengo tres! ¡Tres!", "Tengo tres perdedores.", "Los de La Valla me quisieron comprar los tres. ¡Ni loco!", 2).tr("Artista marcial", "Rosendo", "monje", 9, 10, "u", [("bambu", 1)], "Respirá hondo. Ahora, peleá.", "Exhalá.", "Los guardianes de los faros no siempre pelean. A veces solo te miran.", 2)
m.item("supercapsula", 36, 20, 2).item("superpocion", 4, 5).item("p_hoja", 22, 20)
m.enc = dict(g=[["elofly", 14, -4, -1], ["vamporm", 14, -4, -1], ["copin", 14, -4, -1], ["orqui", 12, -4, -1], ["bambu", 12, -4, -1], ["coralin", 12, -4, -1], ["guijin", 12, -4, -1], ["mechin", 8, -3, 0], ["nebulo", 9, -4, -1], ["rumblet", 6, -4, -1]]); m.exit("e", 12).exit("w", 14)

m = out("raigal", "Raigal", 44, 36, base="bosque", music="bosque", bg="bosque", fly=[32, 18])
m.open((2, 2, 40, 32), (42, 16, 2, 2), (0, 22, 2, 2)).path([(43, 16), (8, 16)]).path([(20, 16), (20, 30)]).path([(8, 29), (34, 29)]).path([(8, 16), (8, 22), (0, 22)]).finish_ground().woods("pinazul", "redondo", .15)
faro(1, "Raigal", m, 12, 2, "La puerta del faro tiene una cadena. Dice: «Preguntar por Bento».")
m.bld("centro", 30, 12, "centro").bld("cabana_roja", 26, 22, "raigal1").bld("cabana", 34, 22, "raigal2").bld("madera2", 10, 24, "raigal3")
m.cliff(m.rect(4, 4, 6, 5)).cavedoor(6, 8, "tunel1", [6, 16, "u"]); m.path([(6, 9), (6, 16)])
m.sign(24, 14, "RAIGAL|Acá las raíces llegan primero.").prop("banco", 21, 19).prop("tocon1", 28, 31).flowers(20)
m.npc("bombero", 18, 20, "d", sc="bento", q="!c1_fin", id="bento").npc("abuela", 22, 21, "l", sc="raigal_a").npc("campista", 16, 21, "r", sc="raigal_b", mv="r").npc("nene", 25, 30, "u", sc="enc_simon", mv="r")
m.npc("bombero", 33, 32, "l", sc="bento3", q="k1")
cosa(m, "grieta", 22, 24, "!m1"); cosa(m, "grieta", 14, 18, "!m1"); cosa(m, "pozo", 17, 23, "c1_1"); cosa(m, "grieta", 27, 18, "!c1_fin")
m.prop("tocon", 36, 31); pista(m, "1a", 13, 20); pista(m, "1b", 35, 33); cosa(m, "brote", 31, 32, "c1_fin"); m.npc("~grintot", 29, 33, "d", sc="grintot1", q="c1_fin", mv="r")
m.npc("soldado", 1, 22, "r", sc="barrera_o", q="!m1").npc("soldado", 1, 23, "r", sc="barrera_o", q="!m1"); m.exit("e", 16).exit("w", 22)
casa("raigal1", "Casa", [("abuela", 2, 6, "r", "El Abuelo tenía setecientos años. Mi abuela se casó abajo, mi mamá se casó abajo. Yo me casé en la playa, pero me saqué la foto abajo."), ("nena", 7, 6, "l", "Los Grintot golpean la pared a la noche. Toc, toc. Mi papá dice que son malos. Yo les contesto. Toc, toc.")], style=0, wall="madera")
casa("raigal2", "Tienda de Raigal", [(("vendedor", 5, 5, "l"), dict(sc="tienda"))], style=1, wall="hojas")
casa("raigal3", "Casa de Bento", [("mama", 6, 4, "l", "Bento no duerme. Dice que es por los temblores.|Pero no dormía desde antes de que empezaran.")], style=2, wall="madera")
t = cave("tunel1", "Bajo Raigal", 13, 18, [(0, 3, 13, 15)], base="tierra", style="marron", music="cueva", bg="cueva", dark=.45, gs="piedra")
for y, row in enumerate(["XXXX.....XXXX", "XX....L....XX", "XX.........XX", "XXXXXXAXXXXXX", "..............", ".....XXX...p.", ".....XXX.....", "X.X.o...o.X.X", "..X.......Xp.", "..X.......XXX", "XXXXXX.XXXXXX", ".............", ".............", ".............", "XXXXX..XXXXXX"], 3):
    for x, ch in enumerate(row[:13]):
        if ch == "X": t.prop("roca", x, y)
        elif ch == "L": t.npc("bombero", x, y, "d", sc="bento_duelo", id="ben", q="c1_fin !k1")
        elif ch == "A": t.gate(x, y, "a")
        elif ch == "p": t.piece("p", x, y, "a")
        elif ch == "o": t.ball(x, y)
t.closed("marron", .45); puerta(t, 5, 17, "raigal", [6, 9, "d"]); t.kw["pf"] = "k1"; t.look(4, 16, "Un cartel escrito a las apuradas: «Dos columnas, dos huecos. Empujá las piedras y no te apures. B.»"); t.npc("~grintot", 2, 14, "r", "¡Grin! ¡Grintot! (Señala las piedras. Después señala los huecos.)")

# ==================== Oeste lejano: Turbera y Murmullo ====================
m = ruta("turbera", "Turbera Honda", 38, 28, "bosque", "marcha", "bosque", tint=1)
m.open((2, 4, 34, 20), (36, 14, 2, 2), (0, 10, 2, 2)).path([(37, 14), (28, 14), (28, 20), (14, 20), (14, 10), (0, 10)]).finish_ground().woods("pinazul:bruma", "pinazul", .3).water(m.rect(18, 5, 8, 7), "gris").water(m.rect(4, 15, 7, 6), "gris")
m.grass((30, 5, 5, 8), (30, 17, 5, 6), (16, 14, 10, 4), (3, 5, 9, 4), (20, 22, 8, 2)).prop("tocon", 26, 16).sign(34, 12, "TURBERA HONDA|Al oeste: Murmullo. No le contestes a la niebla. O sí.")
m.tr("Médium", "Lucrecia", "bruja", 28, 12, "d", [("noctula", 0), ("brumol", 1)], "La niebla me dijo que venías.", "La niebla miente.", "En Murmullo hay tres espíritus que no se van. Cada uno quiere otra cosa.", 2).tr("Pescador", "Anselmo", "pescador", 12, 17, "r", [("axolightl", 0), ("squink", 0)], "¿Trajiste mate?", "Entonces no.", "Mi hermano vive en Bahía Candil. Pesca todavía menos que yo.", 2).tr("Bruja", "Petrona", "bruja", 13, 8, "r", [("banling", 1), ("eco", 1), ("noctula", 1)], "¡Te convierto en sapo!", "Me convertí en perdedora.", "Las placas de la torre dicen más de lo que parece. Leelas todas.", 2)
m.item("revivir", 34, 22).item("tm:bola_sombra", 3, 22).item("hiperpocion", 24, 23)
m.enc = dict(g=[["noctula", 16, -3, 0], ["banling", 16, -3, 0], ["chloragon", 16, -3, 0], ["eco", 14, -3, 0], ["garbita", 14, -3, 0], ["memnomnom", 12, -3, 0], ["selenewt", 12, -3, 0], ["wispurr", 7, -3, 0]], w=[["axolightl", 40, -3, 1], ["brumol", 35, -3, 1], ["kroki", 25, -3, 1], ["selenewt", 25, -3, 1]], f=[["squink", 50, -3, 0], ["axolightl", 50, -3, 0], ["selenewt", 30, -3, 0]]); m.exit("e", 14).exit("w", 10)

m = out("murmullo", "Murmullo", 40, 34, base="bosque", music="templo", bg="noche", tint=1, fly=[26, 18])
m.open((2, 2, 36, 30), (38, 18, 2, 2)).path([(39, 18), (6, 18)], 2, "gris").path([(16, 18), (16, 27)], 2, "gris").path([(8, 27), (30, 27)], 2, "gris").path([(32, 9), (32, 18)], 2, "gris").finish_ground().woods("pinazul:bruma", "pinazul", .3)
faro(5, "Murmullo", m, 10, 4, "Una cadena fría cierra el faro. Del otro lado alguien suspira.")
m.bld("centro", 24, 13, "centro").bld("torre", 31, 4, "torre5").bld("oriental", 5, 23, "murmullo1").bld("oriental2", 24, 22, "murmullo2").bld("dojo", 32, 22, "murmullo3").prop("torii", 31, 11)
for x, y in ((28, 6), (28, 9), (36, 6), (36, 9)): m.prop("estatua", x, y)
m.sign(36, 16, "MURMULLO|Hablar bajito.").sign(35, 10, "TORRE DE LOS NOMBRES|Cada placa guarda uno.").prop("farol", 14, 24).prop("farol", 20, 21)
m.npc("monje", 20, 20, "d", sc="silencio", id="sil", q="!e1|!e2|!e3|c5_fin").npc("abuela", 13, 21, "r", sc="murmullo_a").npc("ninja", 27, 26, "u", sc="murmullo_b", mv="r").npc("nena", 9, 29, "u", sc="enc_bruma", mv="r")
m.npc("~garbita", 18, 24, "l", sc="esp_plaza", q="c5_1", mv="r").npc("~noctula", 12, 30, "d", sc="esp_plaza", q="c5_1", mv="r")
for x, y in ((18, 16), (22, 16), (13, 26), (24, 26), (30, 26)): cosa(m, "vela", x, y, "c5_1")
m.exit("e", 18)
casa("murmullo1", "Casa", [("abuela", 6, 5, "l", "A mi marido lo escucho en la torre. Nunca me dice nada importante. Me pregunta si cerré la garrafa."), ("nene", 2, 6, "r", "No me dan miedo los espíritus. Me da miedo que se vayan y mi abuela se quede sola.")], style=2, wall="sombra")
casa("murmullo2", "Tienda de Murmullo", [(("vendedor", 5, 5, "l"), dict(sc="tienda"))], style=1, wall="sombra")
casa("murmullo3", "Casa de Silencio", [(("discipulo", 5, 5, "l"), dict(sc="regalo_paz"))], style=1, wall="violeta")
TOR = dict(g=[["garbita", 24, -3, 0], ["noctula", 22, -3, 0], ["banling", 22, -3, 0], ["eco", 18, -3, 0], ["wispurr", 10, -3, 0]])
a = cave("torre5", "Torre de los Nombres", 24, 18, [(3, 4, 18, 12), (10, 16, 2, 1)], music="mazmorra", bg="noche", enc=TOR, dark=.3); puerta(a, 10, 17); a.spawns["in"] = [10, 15, "u"]
b = cave("torre5b", "Torre de los Nombres 2P", 24, 18, [(3, 4, 18, 12)], music="mazmorra", bg="noche", dark=.3)
stair(a, 19, 4, "torre5b", [18, 5, "l"]); stair(b, 19, 4, "torre5", [18, 5, "l"], False)
PLACAS = [(5, 6, "«Capitán Eusebio. Prometió volver y volvió. Tarde.»"), (9, 6, "«Nube, un Garbita. Tenía miedo a la oscuridad y dormía sobre la lámpara.»"), (13, 6, "«Ramona, partera. Trajo a medio pueblo. Lo último que pidió fue que alguien le contara cómo estaban todos.»"),
          (5, 10, "«Tito, un Noctula. No era malo: cuidaba la puerta. Nadie le dijo que podía descansar.»"), (9, 10, "«Acá no hay nombre. Alguien lo borró.»"), (13, 10, "«Si un espíritu grita, no le grites. Si llora, no le mientas. Si espera, decile la verdad.»"), (17, 10, "«Los que se quedan no quieren asustar. Quieren terminar una conversación.»")]
for x, y, t in PLACAS: a.prop("estatua", x, y); a.look(x, y, t)
a.tr("Médium", "Baltasar", "mago", 7, 13, "r", [("banling", 1), ("noctula", 1)], "¡Un ser del más allá! Ah, no. Sos vos.", "El más allá me espera. Y la cena.", "Arriba hay tres. Leé las placas antes de subir. En serio.", 3).item("capsula_noche", 4, 14, 3).item("caramelo", 20, 14)
b.npc("~garbita", 6, 8, "d", sc="esp1", q="!e1").npc("~banling", 12, 6, "d", sc="esp2", q="!e2").npc("~noctula", 17, 10, "d", sc="esp3", q="!e3").npc("monje", 4, 13, "r", sc="silencio_torre", q="e1 e2 e3 !c5_fin", id="sil2"); [b.prop("estatua", x, y) for x, y in ((8, 5), (15, 5), (8, 12), (15, 12))]

# ==================== Este: Camino de la Costa y Bahía Candil ====================
m = ruta("costa", "Camino de la Costa", 42, 26, "pasto", "costa", "playa")
m.open((2, 4, 40, 22), (0, 12, 2, 2), (40, 10, 2, 2)); m._paths = {"arena": m.rect(2, 18, 40, 3)}; m.path([(0, 12), (12, 12), (12, 7), (26, 7), (26, 14), (34, 14), (34, 10), (41, 10)]).finish_ground().woods("redondo", "pino").water(m.rect(0, 21, 42, 5))
for x, y in ((16, 10), (16, 13), (20, 10), (30, 4), (30, 7), (8, 4), (8, 7)): m.tree(x, y)
m.ledge(22, 17, 8).grass((3, 14, 8, 4), (13, 14, 3, 4), (18, 13, 7, 4), (13, 4, 12, 3), (32, 4, 8, 5), (36, 13, 5, 4)).flowers(18).pebbles(8).sign(4, 10, "CAMINO DE LA COSTA|Al este: Bahía Candil.")
m.tr("Nadadora", "Maite", "nadador", 14, 21, "u", [("dollfin", -1), ("kroki", 0)], "¡El agua está helada y yo también!", "Me hundiste.", "A la noche se ven luces violetas en la bahía. Antes no estaban.", 3).tr("Chica", "Jazmín", "nena", 24, 9, "u", [("parrocket", -1), ("flacono", -1)], "¡Mi Flacono sabe silbar!", "Silbó una derrota.", "¿Vos sos de la Oficina de Voces? ¿Y qué dicen las voces?", 2).tr("Pescador", "Rufino", "pescador", 32, 16, "u", [("fosilin", 0), ("poinchin", 0)], "¡Mis redes! ¡Me rompieron las redes!", "Y ahora el orgullo.", "Dicen que son los Velín. Yo no sé. Un Velín me salvó en el 98.", 2)
m.item("supercapsula", 39, 19, 2).item("perla", 3, 19).item("antiparalisis", 25, 4)
m.enc = dict(g=[["flacono", 16, -4, -1], ["zumil", 14, -4, -1], ["nimbel", 14, -4, -1], ["poinchin", 12, -4, -1], ["pual", 14, -4, -1], ["fosilin", 10, -4, -1], ["kroki", 12, -4, -1], ["parrocket", 14, -4, -1]], f=[["dollfin", 34, -4, 0], ["fosilin", 33, -4, 0], ["pharfan", 33, -4, 0]], w=[["dollfin", 50, -3, 1], ["nebufin", 50, -3, 1]]); m.exit("w", 12).exit("e", 10)

m = out("candil", "Bahía Candil", 46, 38, base="pasto", music="puerto", bg="playa", fly=[13, 17])
sea = m.rect(0, 30, 46, 8) | m.rect(38, 0, 8, 38)
m.open((2, 2, 44, 36), (0, 14, 2, 2), (0, 30, 46, 8)); m._paths = {"arena": m.rect(0, 26, 38, 4) | m.rect(34, 6, 4, 24)}
m.path([(0, 14), (34, 14)]).path([(18, 14), (18, 26)]).finish_ground().woods("redondo", "pino").water(sea - m.rect(26, 30, 3, 5))
m.fill(26, 30, 3, 5, "gris"); [m.set(x, y, ".") for x in (26, 27, 28) for y in range(30, 35)]
faro(2, "Bahía Candil", m, 22, 0, "Una cadena llena de sal cierra el faro. «Preguntar por Remo».")
m.bld("centro", 11, 13 - 1, "centro").bld("tienda", 5, 18, "tienda").bld("teja", 11, 20, "candil1").bld("cafe", 24, 18, "candil2").bld("pizarra", 5, 7, "candil3")
m.cliff(m.rect(33, 2, 5, 4), "marron").cavedoor(35, 5, "gruta2", [6, 16, "u"])
m.sign(16, 12, "BAHÍA CANDIL|El faro no guía a los barcos. Los barcos vienen por el pescado.").prop("barril", 31, 26).prop("cajon", 32, 26).flowers(16)
m.npc("pescador", 20, 23, "d", sc="remo", q="!m2", id="remo").npc("pescador", 27, 32, "u", sc="remo3", q="m2").npc("elio", 14, 27, "d", sc="candil_a", mv="r").npc("nadador", 32, 30, "u", sc="candil_b", mv="r").npc("modelo", 10, 27, "r", sc="enc_perla")
for x, y in ((25, 29), (29, 29), (33, 24), (33, 18)): cosa(m, "violeta", x, y, "!c2_1"); cosa(m, "violeta0", x, y, "c2_1")
cosa(m, "red", 22, 28, "!c2_2"); cosa(m, "red", 24, 28, "!c2_2"); cosa(m, "red", 5, 28, "c2_2"); cosa(m, "red", 7, 28, "c2_2"); pista(m, "2a", 30, 29)
cosa(m, "velin", 27, 34, "c2_fin", sc="velin2"); m.npc("admin", 28, 34, "l", sc="vera", q="m2", id="vera"); m.enc = dict(f=[["velin", 30, -3, 0], ["nebufin", 30, -3, 0], ["squink", 20, -3, 0], ["fluoresfin", 20, -3, 0]], w=[["velin", 35, -2, 1], ["nebufin", 35, -2, 1], ["dollfin", 30, -2, 1]])
m.npc("canchero", 35, 6, "d", sc="barrera_gruta", q="!c2_v"); m.exit("w", 14).exit("e", 28); m.b[28][45] = m.b[29][45] = "w"
casa("candil1", "Casa del viejo capitán", [(("capitan", 5, 5, "l"), dict(sc="pista2b", p="2b"))], style=3)
casa("candil2", "Café del Muelle", [("moza", 6, 4, "d", "Hoy no hay pescado. Ayer tampoco. Mañana, medialunas."), (("coleccionista", 2, 6, "u"), dict(sc="regalo_piedra"))], wall="ladrillo", style=0, music="taberna")
casa("candil3", "Casa", [("mama", 6, 4, "l", "Mi hijo quería salir con arpón. Quince años tiene. Le escondí las botas.")], style=0)
g = cave("gruta2", "Gruta del Zumbido", 13, 18, [(0, 3, 13, 15)], base="gris", style="gris", music="cueva", bg="agua", dark=.4, sl="agua"); C = set()
for y, row in enumerate(["XXXX.....XXXX", "X...........X", "X...........X", "X^XXXXXXXXXvX", "X^Xv<<<<<<<vX", "X^XvXXXXXX^vX", "X...X...>...X", "X...X...X...X", "XXvXXv^XXXvXX", "X...........X", "X...........X", "X...XX.XX...X", ".............", ".............", "XXXXX..XXXXXX"], 3):
    for x, ch in enumerate(row):
        if ch == "X" and y < 17 and y > 3: C.add((x, y))
        elif ch in "^v<>": g.set(x, y, str("^v<>".index(ch) + 1))
g.water(C, "gris"); [g.set(x, y, "#") for x, y in C]; g.cliff([(x, 17) for x in range(13) if x not in (5, 6)] + [(x, 3) for x in (0, 1, 2, 3, 9, 10, 11, 12)], "gris", .4)
g.closed("gris", .4); puerta(g, 5, 17, "candil", [35, 6, "d"]); cosa(g, "maquina", 6, 4, "!c2_fin", sc="maquina2")
g.npc("umbra", 5, 5, "d", sc="faroleros2", q="!far2", id="fa1").npc("umbra", 7, 5, "d", sc="faroleros2", q="!far2", id="fa2").tr("Nadador", "Ciro", "nadador", 12, 12, "l", [("nebufin", 0), ("velin", 1)], "¡Acá zumba todo! ¡Zzzzum!", "¡Zzzz! Digo, me dormí.", "Hay dos tipos raros al fondo. Uno llora.", 2)

# ==================== Este lejano: el mar y Balanza ====================
m = ruta("mar", "Paso de las Boyas", 50, 28, "pasto", "costa", "agua")
i1, i2 = m.rect(12, 6, 8, 5), m.rect(30, 17, 9, 5); m._paths = {"arena": i2 | (i1 - m.rect(14, 7, 4, 3))}; m.finish_ground().water(m.rect(0, 0, 50, 28) - i1 - i2); m.grass((14, 7, 4, 3))
for x, y in ((8, 14), (9, 20), (24, 8), (25, 9), (40, 11), (22, 22), (44, 20)): m.prop("roca", x, y)
m.tr("Marinero", "Ulpiano", "capitan", 16, 10, "d", [("tajamar", 0), ("squink", 1)], "¡Alto! ¿Contraseña?", "La contraseña era «me rindo».", "En Balanza están juzgando a un Dollfin. El juez es justo. Lento, pero justo.", 3).tr("Nadadora", "Ondina", "nadador", 26, 14, "d", [("fluoresfin", 1), ("dollfin", 1)], "¡Hasta la boya y vuelta!", "Me ganaste por una boya.", "El ferry se hundió justo ahí. No murió nadie, por suerte.", 3).tr("Pescadora", "Nélida", "pescador", 34, 19, "u", [("pharfan", 0), ("incandesfin", 1)], "¡Shh! Pican.", "Ya no pican.", "Vi al Dollfin esa noche. Empujaba el barco para arriba. ¿Quién hunde un barco para arriba?", 2)
m.item("p_agua", 37, 18).item("caramelo", 13, 9).item("caracola", 31, 20).sign(18, 6, "Boya 7: «Cuidado con el arrecife. Mirar la carta nueva».")
m.enc = dict(g=[["rizal", 34, -2, 1], ["wrougon", 33, -2, 1], ["fosilin", 33, -2, 1]], w=[["dollfin", 30, -2, 1], ["nebufin", 26, -2, 1], ["pharfan", 22, -2, 1], ["fluoresfin", 22, -2, 1]], f=[["fluoresfin", 34, -2, 1], ["squink", 33, -2, 1], ["pharfan", 33, -2, 1]]); m.exit("w", 14).exit("e", 13)

m = out("balanza", "Isla Balanza", 42, 34, base="claro", music="puerto", bg="playa", fly=[27, 20])
m._paths = {"arena": m.rect(3, 4, 37, 27)}; m.openm = m.rect(0, 0, 42, 34); m.finish_ground(); m.terrain(m.rect(5, 6, 33, 23), "claro"); m.water(m.openm - m.rect(3, 4, 37, 27))
m.path([(3, 16), (34, 16)], 2, "gris").path([(20, 16), (20, 26)], 2, "gris"); m.terrain(m.line([(3, 16), (34, 16)]) | m.line([(20, 16), (20, 26)]), "gris")
faro(6, "Balanza", m, 9, 2, "El faro está precintado: «Prueba judicial. No tocar. Ni mirar mucho».")
m.bld("gim_blanco", 25, 9, "tribunal").bld("centro", 25, 19, "centro").bld("tienda", 12, 19, "tienda").bld("cabana", 32, 18, "balanza1")
m.path([(27, 23), (20, 23)], 2, "gris"); m.terrain(m.line([(20, 23), (35, 23)], 2), "gris"); m.tree(6, 8, "redondo").tree(6, 24, "redondo").tree(35, 8, "redondo").tree(8, 26, "redondo").flowers(30)
m.sign(23, 13, "TRIBUNAL DE BALANZA|Se escucha a las dos partes. Y a la tercera, si aparece.").prop("banco", 16, 13)
m.npc("cartero", 22, 19, "l", sc="balanza_a", mv="r").npc("abuela", 17, 25, "r", sc="enc_nelida").npc("capitan", 32, 25, "l", sc="pista6b", p="6b").npc("playero", 36, 12, "l", sc="pista6c", p="6c")
cosa(m, "restos", 6, 28, "!m6"); pista(m, "6a", 7, 29); cosa(m, "dollfin", 2, 20, "c6_fin", sc="dollfin6")
m.exit("w", 16)
casa("balanza1", "Casa del práctico", [("mama", 6, 4, "l", "Mi marido lleva los barcos desde hace treinta años. No habla del tema. Y él habla de todo.")], style=3)
t = Map("tribunal", "Tribunal de Balanza", 15, 13, kind="in", music="templo", bg="interior").room(WALLS["blanca"], (18, 13)).prop("mostrador", 5, 3).prop("columna", 0, 3).prop("columna", 14, 3).prop("banner", 3, 2).prop("banner", 11, 2).mat(7)
t.npc("mago", 7, 3, "d", sc="juez", id="juez").npc("*cosa", 3, 6, "d", k="tina", q="!c6_fin", sc="tina").npc("empresario", 11, 6, "l", sc="fiscal", q="!c6_fin", id="fis").npc("coleccionista", 2, 9, "r", "Vengo a todos los juicios. Traigo sanguchitos.").npc("nena", 12, 9, "l", "El Dollfin me miró. No tiene cara de hundir barcos."); [t.prop("silla", x, y) for x in (4, 6, 9, 11) for y in (9, 11)]
t.b[3][7] = "."

# ==================== Sur: Pampa Larga y Dínamo ====================
m = ruta("pampa", "Pampa Larga", 30, 40, "tierra", "marcha", "montana")
m.open((3, 2, 24, 36), (14, 0, 2, 2), (14, 38, 2, 2)).path([(14, 0), (14, 8), (6, 8), (6, 20), (20, 20), (20, 30), (14, 30), (14, 39)], name="arena").finish_ground(); m.cliff({(x, y) for x in range(30) for y in range(40)} - m.openm).cliff(m.rect(10, 13, 14, 3)).cliff(m.rect(4, 24, 12, 3))
m.grass((17, 3, 9, 7), (8, 16, 14, 4), (4, 28, 9, 9), (22, 22, 4, 9), (4, 3, 8, 4)).pebbles(20).prop("rocam", 24, 34).prop("rocam", 11, 10).sign(17, 2, "PAMPA LARGA|Al sur: Dínamo. Si no ves la luz, es que no hay.")
m.tr("Excursionista", "Oscar", "minero", 8, 11, "l", [("grintot", -1), ("pizcar", 0)], "¡Hasta el horizonte y vuelta!", "Me quedé en la mitad.", "Antes, de noche, Dínamo se veía desde acá. Ahora, nada.", 2).tr("Domador", "Facundo", "dragonero", 18, 22, "r", [("cardiling", 0), ("rockitten", 0)], "¡Jinete sin caballo!", "Y sin victoria.", "En la usina hay jaulas. Las vi yo. No me gustó nada.", 2).tr("Guitarrista", "Milo", "canchero", 16, 33, "l", [("chispana", 0), ("ajito", 1)], "Esta zamba va sin enchufe.", "Se me cortó la prima.", "Sin luz no hay recital. Sin recital no como.", 2)
m.item("superpocion", 5, 36).item("supercapsula", 25, 4, 2).item("p_trueno", 25, 28)
m.enc = dict(g=[["rockitten", 14, -4, -1], ["grintot", 14, -4, -1], ["pizcar", 13, -4, -1], ["selket", 12, -4, -1], ["ajito", 9, -4, -1], ["chispana", 13, -4, -1], ["boltnu", 12, -4, -1], ["cardiling", 13, -4, -1], ["parrocket", 10, -4, -1], ["coglet", 7, -4, -1]]); m.exit("n", 14).exit("s", 14)

m = out("dinamo", "Dínamo", 44, 38, base="pasto", music="voltaje", bg="pasto", fly=[8, 18])
m.open((2, 2, 40, 34), (20, 0, 2, 2), (20, 36, 2, 2)).path([(20, 0), (20, 37)], 2, "gris").path([(6, 17), (38, 17)], 2, "gris").path([(8, 28), (36, 28)], 2, "gris").finish_ground().woods("pinazul", "redondo")
faro(3, "Dínamo", m, 27, 2, "El faro está cerrado con una cadena. «Sin luz no hay faro. Dra. Ohm».")
m.bld("centro", 6, 12, "centro").bld("tienda", 13, 12, "tienda").bld("oscuro", 30, 23, "usina3").bld("verde", 8, 23, "dinamo1").bld("amarillo", 14, 23, "dinamo2").bld("gris", 24, 31, "dinamo3")
m.sign(23, 15, "DÍNAMO|La ciudad que se enchufa sola.").sign(36, 28, "USINA DE DÍNAMO|Peligro: gente trabajando.").prop("farol", 17, 14).prop("farol", 24, 21).prop("farol", 11, 31).prop("camion", 35, 31).flowers(12)
m.npc("cientifica", 32, 27, "d", sc="ohm", q="!c3_pase", id="ohm").npc("cientifica", 29, 28, "r", sc="ohm", q="c3_pase !m3", id="ohmb").npc("cientifica", 24, 18, "l", sc="ohm3", q="m3").npc("nilo", 17, 20, "r", sc="nilo", mv="r").npc("canchero", 10, 20, "d", sc="dinamo_a", mv="r").npc("nena", 26, 29, "l", sc="enc_chispa", mv="r")
for x, y, s in ((27, 26, "zumil"), (27, 23 + 1, "chispana"), (36, 26, "grillin")): cosa(m, "jaula", x, y, "!c3_fin", e=s)
m.npc("~zumil", 18, 18, "d", sc="zumil3", q="c3_1", mv="r").npc("~chispana", 23, 29, "d", sc="zumil3", q="c3_1", mv="r").npc("~grillin", 12, 29, "d", sc="zumil3", q="c3_1", mv="r").npc("~zumil", 38, 34, "l", sc="zumil3b", q="c3_2")
pista(m, "3a", 36, 24); m.npc("soldado", 20, 36, "u", sc="barrera_s", q="!m3").npc("soldado", 21, 36, "u", sc="barrera_s", q="!m3"); m.exit("n", 20).exit("s", 20)
casa("dinamo1", "Casa", [(("cientifico", 6, 4, "l"), dict(sc="pista3b", p="3b"))], style=3, wall="verde")
casa("dinamo2", "Sala de juegos", [(("empresario", 2, 4, "d"), dict(sc="tragamonedas"))], style=9, wall="rayas", floor=[(9, 18), (12, 18)], w=11, music="taberna").prop("arcade", 4, 2).prop("arcade", 5, 2).prop("arcade", 6, 2).prop("arcade", 8, 2)
casa("dinamo3", "Casa", [("abuela", 6, 5, "l", "Con el apagón volvimos a contarnos cuentos. Nos salen horribles. Es lindísimo.")], style=2)
u = gym("gim3", "Usina de Dínamo", "metal", (15, 14), [r.replace("L", ".") for r in salas("ab", 0, 13)], "tambores", "cientifico", "x", gs="luz", hx=7, hy=15); u.id = "usina3"; Map.all["usina3"] = Map.all.pop("gim3"); u.kw["pf"] = "c3_fin"; u.music = "umbra"
u.npcs = [n for n in u.npcs if n.get("id") != "cj"]; u.npc("robot", 7, 15, "l", "BIP. CADA BOTÓN CAMBIA TODAS LAS BARRERAS DE SU COLOR. BIP. ME PAGAN POR DECIR ESTO.")
u.npc("soldado", 6, 4, "d", sc="cruz", q="!c3_fin", id="cruz").tr("Inspector de La Valla", "", "soldado", 1, 13, "r", [("boltnu", 0), ("pantherafira", 0)], "¡Zona de La Valla! ¡Circule!", "Circulo yo, entonces.", "A mí me dijeron que cuidara el cable. No pregunté qué cable.", 4).tr("Inspectora de La Valla", "", "soldado", 11, 13, "l", [("nimbel", 0), ("grimachin", 1)], "¿Y su autorización?", "Autorización concedida, supongo.", "El inspector Cruz está al fondo.", 4)

# ==================== Sur lejano: Cañadón Rojo y Fragua ====================
m = ruta("canadon", "Cañadón Rojo", 32, 40, "tierra", "marcha", "montana")
m.open((3, 2, 26, 36), (14, 0, 2, 2), (16, 38, 2, 2)).path([(14, 0), (14, 10), (24, 10), (24, 22), (8, 22), (8, 32), (16, 32), (16, 39)], name="arena").finish_ground(); m.cliff({(x, y) for x in range(32) for y in range(40)} - m.openm).cliff(m.rect(4, 13, 18, 4)).cliff(m.rect(12, 25, 17, 3))
m.cavedoor(18, 27, "crater", [10, 20, "u"]); m.grass((4, 3, 8, 8), (18, 3, 10, 5), (6, 18, 14, 3), (4, 33, 9, 5), (20, 30, 8, 8)).pebbles(24).prop("rocam", 26, 14).prop("rocam", 5, 26).sign(17, 3, "CAÑADÓN ROJO|Al sur: Fragua, donde nunca es de noche.").sign(20, 29, "EL CRÁTER|Algo duerme acá. Dejalo.")
m.tr("Bombera", "Inca", "bombero", 23, 14, "l", [("carboncho", 0), ("ignibus", 1)], "¡Control de incendios!", "Se me escapó uno.", "Un horno de Fragua explotó la semana pasada. Se vio desde acá.", 2).tr("Montañista", "Aldo", "minero", 12, 21, "r", [("devidin", 1), ("metesaur", 0)], "Subo, bajo, subo.", "Bajo.", "Los obreros de Fragua están en huelga. Hacen bien.", 2).tr("Domadora", "Ceci", "dragonero", 10, 30, "l", [("hissiorite", 1), ("pantherafira", 1), ("grimachin", 1)], "¡Mis bichos comen piedras!", "Hoy comieron tierra.", "Dicen que en el Cráter duerme el que abre el día.", 2)
m.item("hiperpocion", 27, 4).item("p_fuego", 5, 37).item("tm:tumba_rocas", 27, 37).item("p_metal", 4, 19)
m.enc = dict(g=[["carboncho", 14, -3, 0], ["ignibus", 14, -3, 0], ["hissiorite", 14, -3, 0], ["metesaur", 10, -3, 0], ["devidin", 13, -3, 0], ["grimachin", 13, -3, 0], ["pantherafira", 12, -3, 0], ["selket", 10, -3, 0], ["rumblet", 8, -3, 0]]); m.exit("n", 14).exit("s", 16)
v = cave("crater", "El Cráter", 22, 22, [(8, 16, 6, 5), (4, 8, 14, 9), (8, 3, 6, 6)], base="tierra", style="marron", dark=.45, music="mazmorra", bg="montana", enc=dict(g=[["carboncho", 30, 0, 3], ["ignibus", 30, 0, 3], ["hissiorite", 20, 0, 3], ["metesaur", 20, 0, 3]])); puerta(v, 10, 21, "canadon", [18, 28, "d"])
v.npc("#solumbre", 11, 5, "d", sc="solumbre", q="!sol_ok", id="leg1").prop("cristal", 5, 9).prop("rocam", 14, 12).item("tm:llamarada", 4, 15)

m = out("fragua", "Fragua", 44, 38, base="tierra", music="forja", bg="montana", fly=[8, 19])
m.open((2, 2, 40, 34), (20, 0, 2, 2)).path([(20, 0), (20, 30)], 2, "gris").path([(6, 18), (38, 18)], 2, "gris").path([(8, 29), (36, 29)], 2, "gris").finish_ground().woods("pino", "pinazul")
faro(7, "Fragua", m, 27, 3, "Alguien soldó una placa sobre la cadena del faro: «Cerrado por conflicto».")
m.bld("centro", 6, 13, "centro").bld("tienda", 13, 13, "tienda").bld("gim_oro", 27, 23, "fabrica").bld("vino", 6, 24, "fragua1").bld("pizarra", 12, 24, "fragua2")
m.prop("maquina", 36, 31).prop("silo", 36, 21).prop("cajon", 22, 26).prop("barril", 23, 26).prop("farol", 17, 21).sign(23, 16, "FRAGUA|Fierro, humo y vecinos.").sign(35, 28, "FAROLES UNIDOS S. A.|Dueño: N. Nox.")
m.npc("lina", 30, 29, "d", sc="lina", q="!m7", id="lina").npc("lina", 12, 20, "d", sc="lina3", q="m7").npc("minero", 24, 30, "r", sc="obrero", q="!c7_fin").npc("minero", 26, 30, "d", sc="obrero", q="!c7_fin").npc("capataz", 22, 31, "r", sc="pista7a", p="7a").npc("jefe", 33, 32, "l", sc="nox", q="!c7_fin", id="nox").npc("jefe", 32, 20, "d", sc="nox2", q="c7_fin").npc("nene", 14, 30, "u", sc="enc_tuerca", mv="r")
cosa(m, "cartel_huelga", 25, 28, "!c7_fin"); cosa(m, "humo", 40, 21, "!c7_2"); pista(m, "7b", 38, 29); m.npc("~boltnu", 19, 24, "d", "¡Clin! ¡Clan! (Está orgulloso de su moño de cooperativista.)", q="c7_1", mv="r"); m.exit("n", 20)
casa("fragua1", "Casa", [("mama", 6, 4, "l", "Tres meses sin cobrar. El almacenero nos fía. Al almacenero le fía el molino. Al molino no sé quién le fía."), ("nena", 7, 6, "l", "Mi papá hace faroles. En casa usamos velas.")], style=0, wall="ladrillo")
casa("fragua2", "Taller de Lina", [(("ambar", 5, 5, "l"), dict(sc="ambar"))], style=1, wall="piedra")
f = gym("gim7", "Faroles Unidos S. A.", "metal", (8, 15), [r.replace("L", ".") for r in FLECHAS], "roca2", "caballero", "x", "minero"); f.id = "fabrica"; Map.all["fabrica"] = Map.all.pop("gim7"); f.kw["pf"] = "valvula"; f.music = "umbra"
f.npcs = [n for n in f.npcs if n.get("id") != "cj"]; f.npc("robot", 9, 16, "l", "LAS FLECHAS LANZAN. LOS CUADROS VERDES FRENAN. YO, POR SUERTE, ESTOY QUIETO.")
f.npc("umbra", 5, 4, "d", sc="faroleros7", q="!valvula", id="fb1").npc("umbra", 7, 4, "d", sc="faroleros7", q="!valvula", id="fb2").tr("Capataz", "Ledesma", "capataz", 2, 15, "r", [("exclawvate", 0), ("grimachin", 1)], "¡Acá no entra nadie hasta que se levante la huelga!", "Bueno, uno.", "Yo también estoy sin cobrar, eh.", 4)

# ==================== Norte: Vega Mansa y Siestal ====================
m = ruta("vega", "Vega Mansa", 30, 38, "claro", "ruta", "pasto")
m.open((3, 2, 24, 34), (14, 36, 2, 2), (12, 0, 2, 2)).path([(14, 37), (14, 30), (22, 30), (22, 20), (8, 20), (8, 10), (12, 10), (12, 0)]).finish_ground().woods("redondo:lila", "redondo", .4).water(m.rect(12, 23, 7, 5))
for x in (12, 14, 16, 18, 20, 22, 24): m.tree(x, 14, "redondo:lila")
m.grass((4, 28, 8, 7), (16, 32, 10, 4), (12, 17, 9, 3), (4, 3, 7, 6), (16, 4, 9, 8), (24, 20, 3, 9)).flowers(50).sign(17, 35, "VEGA MANSA|Al norte: Siestal. No hacer ruido después de comer. Ni antes.")
m.tr("Florista", "Amelia", "florista", 21, 26, "r", [("cardiling", -1), ("fordin", 0)], "¿Viste qué flores? ¡Ahora, viste qué golpes!", "Se me marchitaron.", "Mi prima de Siestal no me contesta las cartas. Desde el martes.", 2).tr("Joven", "Lautaro", "nene", 14, 19, "d", [("grillin", 0), ("nimbel", -1)], "¡Tengo sueño pero peleo igual!", "Ahora sí me duermo.", "Fui a Siestal y me senté un ratito. Me desperté dos días después.", 2).tr("Tenista", "Paz", "tenista", 9, 13, "d", [("eco", 0), ("vivipere", 0)], "¡Saco!", "Doble falta.", "En el invernadero de Siestal crece de todo. Demasiado.", 3)
m.item("supercapsula", 25, 34, 2).item("despertar", 5, 30, 3).item("superpocion", 24, 5)
m.enc = dict(g=[["grillin", 14, -4, -1], ["cardiling", 12, -4, -1], ["nimbel", 12, -4, -1], ["fordin", 7, -4, -1], ["vivipere", 9, -4, -1], ["memnomnom", 12, -4, -1], ["pual", 12, -4, -1], ["eco", 11, -4, -1], ["copin", 11, -4, -1], ["nebulo", 14, -4, -1]], f=[["kroki", 50, -4, 0], ["axolightl", 50, -4, 0]]); m.exit("s", 14).exit("n", 12)

m = out("siestal", "Siestal", 44, 36, base="claro", music="jacaranda", bg="pasto", fly=[8, 17])
m.open((2, 2, 40, 32), (20, 34, 2, 2), (20, 0, 2, 2)).path([(20, 0), (20, 35)]).path([(6, 16), (36, 16)]).path([(8, 27), (34, 27)]).finish_ground().woods("redondo:lila", "redondo", .12)
faro(4, "Siestal", m, 26, 1, "Una enredadera dormida abraza la puerta del faro.")
m.bld("centro", 6, 11, "centro").bld("tienda", 13, 11, "tienda").bld("verde", 28, 22, "vivero").bld("cabana", 6, 20, "siestal1").bld("madera", 13, 22, "siestal2").prop("fuente", 23, 19).prop("banco", 16, 19).flowers(70)
m.sign(23, 14, "SIESTAL|Horario de atención: después.").sign(34, 27, "VIVERO DE MELISA|Plantas felices.")
m.npc("florista", 31, 28, "d", sc="melisa", q="!m4", id="mel").npc("florista", 25, 23, "d", sc="melisa3", q="m4").npc("campista", 18, 24, "d", sc="dormido", mv=None).npc("abuela", 11, 18, "d", sc="dormido").npc("nene", 24, 29, "u", sc="enc_siesta", q="c4_fin", mv="r").npc("nena", 9, 28, "r", sc="lola", id="lola").npc("soldado", 20, 1, "d", sc="barrera_n", q="!m4").npc("soldado", 21, 1, "d", sc="barrera_n", q="!m4")
m.npc("~orqui", 23, 23, "d", sc="orqui4", q="!c4_fin").npc("~orqui", 17, 29, "d", sc="orqui4b", q="c4_fin", mv="r"); pista(m, "4a", 22, 20); m.exit("s", 20).exit("n", 20)
cosa(m, "ing_menta", 39, 31, "c4_v !ing1", id="ing1", sc="ing1"); cosa(m, "ing_aji", 4, 31, "c4_v !ing2", id="ing2", sc="ing2")
casa("siestal1", "Casa", [("mama", 6, 4, "l", "Zzz... la polenta... zzz..."), ("nene", 7, 6, "l", "Zzz...")], style=0, wall="rosa")
casa("siestal2", "Casa", [(("abuela", 5, 5, "l"), dict(sc="pista4b", p="4b"))], style=1, wall="violeta")
g = gym("gim4", "Vivero de Melisa", "hojas", (10, 24), [r.replace("L", ".") for r in FLORES], "arbusto", "florista", "x", gs="planta"); g.id = "vivero"; Map.all["vivero"] = Map.all.pop("gim4"); g.kw["pf"] = "flo_ok"; g.music = "jacaranda"; g.npcs = [n for n in g.npcs if n.get("id") != "cj"]
g.npc("robot", 9, 16, "l", "REGAR CADA FLOR UNA SOLA VEZ. PISAR ES REGAR. NO REPETIR FLOR. YO NO ME DUERMO.")
g.npc("#floraculo", 6, 4, "d", sc="floraculo", q="!flo_ok", id="flo").npc("*cosa", 6, 4, "d", k="floraculo", sc="floraculo2", q="flo_ok", id="flo2")
for n in g.npcs:
    if n["s"] == "*barrera": n["no"] = "flo_ok"  # vencido el Floraculo, se puede volver a verlo sin repetir las flores

# ==================== Norte lejano: Paso Helado y Última Luz ====================
m = ruta("helado", "Paso Helado", 34, 36, "nieve", "nieve", "nieve", nieva=1)
m.open((3, 4, 28, 30), (16, 34, 2, 2), (10, 0, 2, 4)); m.path([(16, 35), (16, 26), (26, 26), (26, 16), (10, 16), (10, 0)], 2, "gris").finish_ground().woods("pinonieve", "abeto"); [m.tree(x, 21, "abeto") for x in range(4, 22, 2)]; [m.tree(x, 11, "pinonieve") for x in range(14, 28, 2)]
m.grass((4, 24, 10, 9), (20, 28, 10, 5), (12, 18, 12, 3), (3, 5, 6, 12), (14, 5, 14, 5)).sign(19, 32, "PASO HELADO|Al norte: Última Luz.").prop("rocan", 28, 18)
m.tr("Esquiadora", "Greta", "helada", 24, 24, "d", [("tweesher", 0), ("caper", 1)], "¡Pista!", "¡Contra el pino otra vez!", "En Última Luz le echan la culpa a Lunaria. Yo la vi volar. Llora.", 2).tr("Montañés", "Yeti", "bombero", 15, 18, "u", [("chillimp", 1), ("eskipup", 0)], "No soy un yeti. Es mi apellido.", "Tampoco soy campeón.", "Llevá abrigo. Llevá dos.", 2).tr("Patinadora", "Olaya", "helada", 9, 9, "r", [("nevin", 1), ("tadcool", 1), ("waysprite", 1)], "¡Triple giro!", "Doble caída.", "La gruta está pasando el pueblo. El fuego no dura mucho ahí adentro.", 3)
m.item("p_hielo", 4, 32).item("hiperpocion", 28, 30).item("tm:rayo_hielo", 27, 6)
m.enc = dict(g=[["eskipup", 14, -3, 0], ["caper", 14, -3, 0], ["chillimp", 14, -3, 0], ["nevin", 15, -3, 0], ["tweesher", 14, -3, 0], ["tadcool", 14, -3, 0], ["waysprite", 12, -3, 0], ["nebulo", 10, -3, 0], ["selenewt", 12, -3, 0]]); m.exit("s", 16).exit("n", 10)

m = out("ultima", "Última Luz", 42, 36, base="nieve", music="nieve", bg="nieve", nieva=1, fly=[8, 18])
m.open((2, 2, 38, 32), (20, 34, 2, 2)).path([(20, 35), (20, 17)], 2, "gris").path([(6, 17), (36, 17)], 2, "gris").path([(8, 28), (34, 28)], 2, "gris").finish_ground().woods("pinonieve", "abeto")
faro(8, "Última Luz", m, 16, 2, "La cadena del faro está congelada.")
m.bld("centro", 6, 12, "centro").bld("cabana_gris", 6, 21, "ultima1").bld("cabana_gris", 13, 21, "ultima2").bld("cabana_gris", 26, 21, "ultima3").cliff(m.rect(30, 3, 9, 6), "nieve").cavedoor(34, 8, "gruta8", [14, 26, "u"], "nieve").prop("rocan", 28, 12)
m.sign(23, 19, "ÚLTIMA LUZ|Después de acá, nada. Bueno, hielo.")
m.npc("discipulo", 23, 22, "d", sc="nahuel", q="!m8", id="nah").npc("discipulo", 18, 19, "d", sc="nahuel3", q="m8").npc("coleccionista", 26, 20, "l", sc="evaristo", q="!c8_fin", id="eva").npc("abuela", 17, 30, "u", sc="ultima_a", mv="r").npc("nene", 28, 30, "l", sc="enc_mufla", mv="r").npc("coleccionista", 34, 10, "d", sc="evaristo_gruta", q="!c8_v")
cosa(m, "brasero0", 21, 24, "!c8_1"); cosa(m, "brasero", 21, 24, "c8_1"); pista(m, "8a", 24, 16); m.npc("~eskipup", 24, 26, "d", "¡Guau! (Está acostado contra la puerta, haciendo de burlete.)", q="c8_2").npc("~eskipup", 11, 27, "d", "¡Guau! (Huele a sopa y a frazada.)", q="c8_2"); m.exit("s", 20)
casa("ultima1", "Tienda de Última Luz", [(("vendedor", 5, 5, "l"), dict(sc="tienda"))], style=1, wall="hielo")
casa("ultima2", "Casa", [(("nena", 6, 5, "l"), dict(sc="pista8b", p="8b")), ("mama", 2, 6, "r", "Quemamos las sillas. Después las mesas. Comemos en el piso, pero calentitos.")], style=2, wall="madera")
casa("ultima3", "Casa", [(("pescador", 5, 5, "l"), dict(sc="regalo_cachorro"))], style=1, wall="hielo")
g = cave("gruta8", "Gruta del Aliento", 30, 28, [(12, 23, 6, 4), (4, 9, 22, 14), (12, 4, 6, 5)], base="nieve", style="nieve", dark=.55, music="nieve", bg="hielo"); puerta(g, 14, 27, "ultima", [34, 9, "d"]); g.npc("#lunaria", 14, 5, "d", sc="lunaria8", q="!lun_ok", id="leg2").item("tm:ventisca", 5, 10)

# ==================== La Reserva y Villa Cero ====================
r = gym("gim9", "Reserva número 1", "gris", (15, 14), [q.replace("L", ".") for q in salas("abc", 0, 18)], "tambores", "soldado", "x", gs="luz", hx=7, hy=15); r.id = "reserva"; Map.all["reserva"] = Map.all.pop("gim9"); r.kw["pf"] = "res_fin"; r.music = "umbra"; r.npcs = [n for n in r.npcs if n.get("id") != "cj"]
r.npc("rival", 7, 15, "l", sc="rival_res", id="rr", q="!res_fin").npc("umbra", 5, 15, "r", sc="beto", id="beto").npc("modelo", 6, 4, "d", sc="amparo1", q="!res_fin", id="am1").npc("moza", 8, 4, "l", sc="amparo1", q="!res_fin", id="alr").tr("Inspector de La Valla", "", "soldado", 1, 9, "r", [("grimachin", 1), ("pantherafira", 1)], "¡Esto es una reserva! ¡Está reservada!", "Se terminó la reserva.", "De noche los oigo rascar. Yo tampoco duermo.", 4).tr("Inspectora de La Valla", "", "soldado", 9, 13, "r", [("nimbel", 1), ("selket", 1)], "¡Identifíquese!", "Identificación aceptada.", "Entré porque pagaban bien. Nada más.", 3)
for x, y, s in ((4, 4, "kroki"), (9, 4, "copin")): cosa(r, "jaula", x, y, "!res_fin", e=s)
m = out("cero", "Villa Cero", 36, 34, base="gris", music="mazmorra", bg="montana", tint=1, dark=0)
m.open((3, 3, 30, 26)).path([(17, 28), (17, 12)], 2, "tierra").path([(8, 19), (27, 19)], 2, "tierra").finish_ground(); m.cliff(m.rect(0, 0, 36, 34) - m.openm, "gris").cliff(m.rect(3, 3, 30, 4), "gris"); puerta(m, 17, 28, "cruce", [37, 6, "d"])
m.bld("gris", 6, 13, None).bld("oscuro", 24, 13, None).bld("pizarra", 6, 22, None); m.houses = []; m.cavedoor(17, 6, "origen2", [11, 20, "u"], "gris"); m.pebbles(40).prop("rocam", 12, 9).prop("rocam", 25, 9).prop("rocag", 21, 24).prop("roca", 14, 22).prop("roca", 23, 21).prop("roca", 11, 20).prop("columna", 14, 10).prop("columna", 21, 10).grass((25, 22, 7, 6), (4, 8, 6, 4), (13, 24, 3, 4), (27, 7, 5, 5))
m.npc("*cosa", 17, 7, "d", k="cadena", q="luz<8|!fin", t="Una puerta de luz, cerrada. Hay ocho marcas talladas, una por cada faro. Y una novena, más grande.")
pista(m, "9a", 12, 17); pista(m, "9b", 27, 17); pista(m, "9c", 21, 22); m.npc("#drokoro", 18, 11, "d", sc="drokoro9", q="!dro_ok", id="leg3").npc("modelo", 16, 15, "u", sc="amparo9", q="dro_visto !cero_fin", id="am9")
m.sign(20, 26, "VILLA CERO|Habitantes: (la cifra está tachada).").enc = dict(g=[["fosquin", 18, -3, 1], ["brotopo", 18, -3, 1], ["agnite", 16, -3, 1], ["wrougon", 16, -3, 1], ["devidin", 16, -3, 1], ["boltnu", 16, -3, 1]])
o = cave("origen2", "La Novena Puerta", 22, 22, [(8, 17, 6, 4), (5, 5, 12, 12)], base="gris", style="gris", dark=.25, music="alba", bg="cueva"); puerta(o, 11, 21, "cero", [17, 7, "d"]); o.npc("#albaluna", 11, 7, "d", sc="albaluna", q="!alb_ok", id="leg4"); [o.prop("columna", x, y) for x in (6, 15) for y in (6, 11)]

flechas(f, f.rect(0, 7, 13, 7), (6, 16), (6, 6), "roca2", 20, 18, 7)
ice(g, 4, 9, 22, 14, (14, 23), (14, 8), 34, "roca2")

for a, s, b in (("cruce", "w", "monte"), ("monte", "w", "raigal"), ("raigal", "w", "turbera"), ("turbera", "w", "murmullo"), ("cruce", "e", "costa"), ("costa", "e", "candil"), ("candil", "e", "mar"), ("mar", "e", "balanza"),
                ("cruce", "s", "pampa"), ("pampa", "s", "dinamo"), ("dinamo", "s", "canadon"), ("canadon", "s", "fragua"), ("cruce", "n", "vega"), ("vega", "n", "siestal"), ("siestal", "n", "helado"), ("helado", "n", "ultima")): connect(a, s, b)


def terminar(root, data):
    """Dibujos de las cosas que cambian con la historia, sacados de las mismas hojas que los mapas."""
    art = Map.art; P = dict(tocon1=PROP["tocon1"], brote=PROP["arbolito"], cajon=PROP["cajon1"], barril=PROP["barril1"], tambores=PROP["tambores"], cristal=PROP["cristal"], farol=PROP["farol"], banner=PROP["banner"], roca=PROP["roca"], hongo=PROP["hongo"], maceta=PROP["maceta"], matraz=PROP["matraz"], computadora=PROP["computadora"], silla=PROP["silla"], tronco=PROP["tronco"])
    im = Image.new("RGBA", (16 * 34, 48)); x = 0; tabla = {}
    for k, (sh, sx, sy, w, h, _) in P.items():
        t = art.get(sh, sx, sy, w, h); im.paste(t, (x, 48 - t.height)); tabla[k] = [x, 48 - t.height, t.width, t.height]; x += t.width
    im.crop((0, 0, x, 48)).save(root / "assets/cosas.png", optimize=True)
    import json; (root / "src/cosas-tabla.js").write_text("// Generado por mundo.py: dónde está cada dibujo en assets/cosas.png [x, y, ancho, alto].\nexport const TABLA = " + json.dumps(tabla) + ";\n")
