"""La región de Liria: ciudades, rutas, cuevas, interiores, entrenadores y encuentros."""
from acertijos import arrows, rooms
from mapkit import Map, connect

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


# ==================== Interiores compartidos ====================
c = Map("centro", "Centro FreeMon", 13, 9, kind="in", music="centro", bg="interior").room(WALLS["blanca"], [(9, 3), (9, 4)])
c.prop("curadora", 2, 2).prop("mostrador", 4, 3).prop("planta", 0, 2).prop("planta", 12, 2).prop("pc", 9, 2).prop("sillon", 0, 5).prop("expendedora", 11, 2).prop("alfombra_r", 5, 5).mat(5)
c.b[2][5] = c.b[2][6] = "."; c.npc("enfermera", 6, 3, "d", sc="curar"); c.b[4][6] = "#"; c.b[4][5] = "#"
c.look(6, 4, "!curar").look(5, 4, "!curar").look(9, 3, "!pc").look(10, 3, "!pc")
c.npc("abuela", 2, 7, "r", "¿Sabías que si dejás a tus FreeMon en el primer lugar del equipo salen a pelear primero?|A mí me lo dijo mi nieto y me cambió la vida.")
c.npc("cartero", 11, 6, "l", "La computadora guarda a todos los FreeMon que no entran en tu equipo.|¡Usala sin miedo, es gratis!", mv="r")
t = Map("tienda", "Tienda", 11, 8, kind="in", music="tienda", bg="interior").room(WALLS["agua"], [(8, 3), (8, 4)])
t.prop("mostrador2", 0, 4).prop("gondola", 4, 2).prop("gondola", 6, 2).prop("gondola2", 8, 2).prop("libros", 7, 4).prop("maceta", 10, 6).mat(5)
t.npc("vendedor", 1, 3, "d", sc="tienda"); t.look(1, 5, "!tienda").look(0, 5, "!tienda")
t.npc("campista", 9, 6, "l", "Las cápsulas funcionan mejor si el FreeMon está cansado, dormido o paralizado.|¡Bajale la vida antes de tirar!")

# ==================== Pueblo Albor ====================
m = out("albor", "Pueblo Albor", 24, 20, music="albor", fly=[6, 9])
m.open((2, 2, 20, 16), (12, 0, 2, 2)).path([(12, 0), (12, 8)]).path([(5, 9), (19, 9)]).path([(16, 9), (16, 15), (11, 15)]).finish_ground().woods("redondo", "pino")
m.water(m.rect(3, 13, 5, 3)).bld("cabana", 3, 3, "casa_j").bld("cabana_roja", 16, 3, "casa_r").bld("lab", 10, 11, "lab")
m.sign(9, 8, "PUEBLO ALBOR|Donde empieza cada día.").sign(15, 14, "Laboratorio FreeMon de la profesora Ceibo.").flowers(26)
m.npc("nena", 18, 13, "l", sc="enc_mili", mv="r").npc("pescador", 8, 15, "l", "Acá no pica nada. Vengo por la paz.")
m.exit("n", 12).trig_(12, 1, 2, 1, "alto_ruta", no="starter")
j = casa("casa_j", "Tu casa", wall="crema", w=10); j.npc("mama", 7, 4, "l", sc="mama").npc("ines", 4, 5, "d", sc="ines", si="fin_a", id="ines"); j.prop("tapete", 6, 5); j.warp(9, 3, "cuarto", [7, 4, "l"]); j.set(9, 3, ".").paste(j.art.get("indoor_floors", *WOOD), 9, 3).paste(j.art.get("set pieces", 10, 24.5, 1, 1.5), 9, 2.5)
q = Map("cuarto", "Tu cuarto", 9, 7, kind="in", music="pueblo").room(WALLS["azul"], WOOD).prop("cama", 0, 3).prop("cama", 1, 3).prop("pc", 2, 2).prop("tv", 4, 2).prop("tapete", 3, 4)
q.look(2, 3, "!pc").look(3, 3, "!pc").look(5, 3, "En las noticias: «Hoy oscureció cuatro minutos antes que ayer. Umbra Energía ofrece lámparas en doce cuotas.»").look(1, 4, "La cama de Inés sigue hecha. Hace un año que nadie la usa.").warp(8, 3, "casa_j", [8, 4, "l"]); q.paste(q.art.get("set pieces", 10, 26, 1, 1), 8, 3); q.spawns["in"] = [4, 5, "u"]
casa("casa_r", "Casa de {R}", [("abuela", 6, 4, "l", "{R} salió corriendo temprano. Siempre apurado, ese chico.|Cuidense entre ustedes, ¿sí?")], style=1)
l = Map("lab", "Laboratorio", 13, 11, kind="in", music="princesa", bg="interior").room(WALLS["metal"], [(11, 1), (11, 2)])
l.prop("libros", 0, 2).prop("libros2", 2, 2).prop("pc", 9, 2).prop("matraz", 11, 2).prop("libros", 0, 6).prop("libros2", 2, 6).prop("libros", 9, 6).prop("libros2", 11, 6).prop("mostrador", 8, 4)
l.npc("profe", 6, 4, "d", sc="profe").npc("rival", 4, 4, "r", sc="rival_lab", no="starter")
for i, s in enumerate(("brotopo", "fosquin", "rizal")): l.npc("*item", 8 + i, 5, "d", sc=f"inicial_{s}", id=f"ini_{s}", no="starter", dy=-9)
l.b[5][8] = l.b[5][9] = l.b[5][10] = "#"
l.npc("cientifico", 2, 9, "r", "Estudiamos cómo evolucionan los FreeMon. Algunos cambian por nivel y otros con piedras especiales.").npc("cientifica", 10, 9, "l", "Hay 151 especies registradas en Liria. ¡Y vos vas a verlas todas!").mat(6)
l.trig_(6, 9, 2, 1, "salir_lab", si="starter", no="rival1")

# ==================== Ruta 1 ====================
m = out("ruta1", "Ruta 1", 24, 36)
m.open((4, 2, 16, 32), (12, 0, 2, 2), (12, 34, 2, 2)).path([(12, 34), (12, 26), (7, 26), (7, 17), (14, 17), (14, 8), (12, 8), (12, 0)]).finish_ground().woods("redondo", "pino")
m.tree(10, 28).tree(10, 30).tree(16, 20, "pino").tree(4, 12).tree(6, 12).tree(18, 12)
m.ledge(4, 23, 3).ledge(9, 23, 11).ledge(4, 14, 10).ledge(16, 14, 4)
m.grass((14, 28, 6, 5), (4, 29, 5, 4), (10, 18, 4, 4), (15, 9, 5, 4), (4, 4, 6, 6), (15, 3, 4, 3)).flowers(16).sign(15, 33, "RUTA 1|Al norte: Villa Sauce. Al sur: Pueblo Albor.")
m.npc("campista", 9, 20, "d", "¿Ves esos escalones? Podés saltarlos para abajo, pero no para arriba.|Sirven para volver rápido a casa.").npc("vendedor", 10, 12, "d", sc="muestra")
m.tr("Joven", "Tito", "nene", 11, 6, "r", [("guijin", 4)], "¡Te vi! ¡Eso quiere decir que tenemos que pelear!", "¡Uy, perdí!", "Mi Aardorn come hormigas hasta en la cama.", 3)
m.item("pocion", 5, 3).item("capsula", 19, 32)
m.enc = dict(g=[["elofly", 26, 2, 4], ["guijin", 22, 2, 4], ["vamporm", 18, 2, 4], ["grillin", 18, 2, 4], ["mechin", 10, 2, 4], ["copin", 6, 2, 4]]); m.exit("s", 12).exit("n", 12)

# ==================== Villa Sauce ====================
m = out("sauce", "Villa Sauce", 30, 26, music="pueblo", fly=[8, 9])
m.open((2, 2, 26, 22), (14, 0, 2, 2), (14, 24, 2, 2)).path([(14, 0), (14, 24)]).path([(7, 9), (22, 9)]).path([(6, 18), (23, 18)]).finish_ground().woods("redondo", "pinazul")
m.bld("centro", 5, 5, "centro").bld("tienda", 19, 5, "tienda").bld("teja", 4, 14, "sauce1").bld("madera", 20, 14, "sauce2").water(m.rect(6, 20, 6, 3))
m.sign(17, 11, "VILLA SAUCE|La sombra más fresca de Liria.").prop("banco", 18, 20).flowers(30).prop("nenufar", 8, 21); m.set(8, 21, "w")
m.npc("playero", 12, 12, "d", "El edificio de techo rojo es el Centro FreeMon: curan a tu equipo gratis.|El azul es la tienda. Ahí no es gratis nada.", mv="r").npc("nena", 19, 22, "u", "Al norte está el Bosque Susurro. Dicen que los árboles hablan.|A mí me dijeron que me peine.")
m.npc("abuela", 9, 17, "d", sc="enc_chola"); m.exit("s", 14).exit("n", 14)
casa("sauce1", "Casa", [("canchero", 2, 5, "r", "Cada tipo le gana a otro: el agua apaga el fuego, el fuego quema la planta y la planta se toma el agua.|Con eso ya sabés más que la mitad de los entrenadores."), ("nene", 7, 6, "l", "¡Cuando sea grande voy a tener un Fogarrón!")], style=1)
casa("sauce2", "Casa", [(("moza", 6, 5, "l"), dict(sc="regalo_repartir"))], style=0, wall="rosa")

# ==================== Ruta 2 ====================
m = out("ruta2", "Ruta 2", 26, 34)
m.open((4, 2, 18, 30), (12, 0, 2, 2), (12, 32, 2, 2)).path([(12, 32), (12, 27), (18, 27), (18, 18), (8, 18), (8, 8), (12, 8), (12, 0)]).finish_ground().woods("redondo", "pino")
m.tree(4, 22).tree(6, 22).tree(8, 22).tree(10, 22).tree(12, 22, "pino").tree(14, 22).tree(12, 12).tree(14, 12).tree(16, 12, "pino").tree(18, 12).tree(20, 12)
m.grass((4, 26, 7, 5), (15, 29, 6, 3), (12, 14, 9, 4), (4, 10, 4, 6), (14, 3, 8, 6)).flowers(18).sign(15, 31, "RUTA 2|Al norte: Bosque Susurro.").ledge(14, 24, 4).ledge(20, 24, 2)
m.tr("Chica", "Luli", "nena", 14, 19, "u", [("coralin", 5), ("copin", 5)], "¡Mis FreeMon son los más tiernos!", "¡Tiernos pero flojitos!", "Los voy a entrenar con mimos.", 2)
m.tr("Joven", "Rocco", "nene", 10, 10, "l", [("elofly", 5), ("guijin", 6)], "¡Los shorts son cómodos para correr!", "¡Y para perder también!", "Dicen que Roco, el líder de Ciudad Roble, usa FreeMon de tierra. ¡Llevá agua o planta!", 4)
m.item("capsula", 21, 3, 3).item("antidoto", 4, 31).npc("tenista", 16, 6, "d", "Con el botón B podés correr. ¡Dale, que la vida es corta!", mv="r")
m.enc = dict(g=[["elofly", 18, 3, 6], ["bambu", 16, 3, 6], ["copin", 18, 3, 6], ["pual", 14, 3, 6], ["eco", 12, 3, 6], ["mechin", 12, 3, 6], ["vivipere", 10, 3, 6]]); m.exit("s", 12).exit("n", 12)

# ==================== Bosque Susurro ====================
m = out("bosque", "Bosque Susurro", 38, 40, base="bosque", music="bosque", bg="bosque", dark=0)
m.open((18, 34, 4, 6), (4, 30, 30, 5), (4, 22, 6, 8), (4, 18, 20, 5), (28, 8, 6, 22), (18, 10, 6, 8), (4, 8, 16, 4), (4, 4, 6, 6), (8, 3, 14, 4), (16, 0, 4, 4), (22, 24, 6, 4), (12, 12, 4, 4))
m.path([(18, 39), (18, 32), (6, 32), (6, 20), (20, 20), (20, 10), (10, 10)], name="tierra").path([(18, 0), (18, 4)]).finish_ground().woods("pinazul", "redondo", .15)
m.grass((22, 30, 12, 5), (4, 22, 2, 8), (8, 24, 2, 6), (8, 18, 10, 2), (28, 8, 6, 8), (28, 18, 6, 8), (12, 12, 4, 4), (4, 4, 6, 4), (10, 3, 6, 3), (22, 24, 6, 4), (4, 11, 6, 1)).prop("tocon", 30, 16).prop("hongo", 5, 31).prop("hongo", 23, 11).prop("hongo", 9, 9).flowers(14)
m.sign(21, 36, "BOSQUE SUSURRO|No hagas ruido: los árboles escuchan.")
m.tr("Cazabichos", "Nico", "nene", 12, 31, "d", [("vamporm", 6), ("grillin", 6), ("guijin", 6)], "¡Shh! Vas a espantar a los bichos.", "¡Los espantaste vos!", "Los FreeMon de bosque suelen envenenar. Llevá antídotos.", 2)
m.tr("Cazabichos", "Wanda", "nena", 5, 25, "r", [("dracune", 8), ("grillin", 8)], "¡Mi Katacoon es duro como una piedra!", "Bueno, como una piedra blandita.", "Cuando evolucione te busco.", 3)
m.tr("Montaraz", "Gael", "campista", 21, 14, "l", [("orqui", 9), ("mechin", 9)], "Este bosque es mi living.", "Me ensuciaste el living.", "Al fondo hay unos tipos de violeta molestando a un científico. ¡Qué gente rara!", 2)
m.npc("umbra", 11, 5, "r", sc="umbra_bosque", no="bosque_ok", id="ub1").npc("umbra", 11, 6, "r", sc="umbra_bosque", no="bosque_ok", id="ub2").npc("tilo", 13, 5, "l", sc="cient_bosque", id="cb")
m.trig_(10, 3, 1, 4, "umbra_bosque", no="bosque_ok").item("superpocion", 32, 9).item("supercapsula", 33, 28).item("despertar", 13, 13).item("p_hoja", 23, 26)
m.enc = dict(g=[["vamporm", 16, 5, 8], ["copin", 14, 5, 8], ["orqui", 14, 5, 8], ["grillin", 12, 5, 8], ["eco", 14, 5, 8], ["noctula", 10, 5, 8], ["nimbel", 8, 5, 8], ["pual", 12, 5, 8]]); m.exit("s", 18).exit("n", 18)

# ==================== Ciudad Roble (gimnasio 1) ====================
m = out("roble", "Ciudad Roble", 34, 32, music="pueblo", fly=[8, 23])
m.open((2, 2, 30, 28), (16, 30, 2, 2), (32, 14, 2, 2)).path([(16, 31), (16, 8)]).path([(6, 14), (32, 14)]).path([(7, 23), (26, 23)]).path([(6, 14), (6, 9), (26, 9)], name="tierra").finish_ground().woods("redondo", "dorado")
m.bld("gim_gris", 13, 3, "gim1", None).bld("centro", 5, 19, "centro").bld("tienda", 22, 19, "tienda").bld("teja", 4, 5, "roble1").bld("vino", 24, 5, "roble2").bld("madera2", 21, 25, "roble3").prop("fuente", 21, 11)
m.sign(19, 28, "CIUDAD ROBLE|Firme como sus raíces.").sign(20, 8, "GIMNASIO DE CIUDAD ROBLE|Líder: ROCO|¡El hombre de los puños de piedra!").prop("banco", 25, 12).prop("farol", 14, 11).prop("farol", 19, 17).flowers(30)
m.npc("capataz", 12, 16, "d", "Roco, nuestro líder, entrena rompiendo piedras con la cabeza.|No lo intentes en tu casa.", mv="r").npc("modelo", 28, 17, "l", "Hacia el este está la Ruta 3 y después el mar. ¡Qué ganas de playa!", mv="r").npc("nene", 9, 25, "u", sc="enc_tito")
m.npc("soldado", 31, 14, "l", sc="guardia_roble", no="m1", id="gr").npc("soldado", 31, 15, "l", sc="guardia_roble", no="m1", id="gr2").exit("s", 16).exit("e", 14)
casa("roble1", "Casa", [("abuela", 2, 5, "r", "Los FreeMon con dos tipos tienen más ventajas, pero también más puntos débiles.")], style=2)
casa("roble2", "Casa del hachero", [(("bombero", 5, 5, "l"), dict(sc="machete"))], style=1, wall="madera")
casa("roble3", "Casa", [("coleccionista", 4, 4, "d", "Colecciono fotos de Vivipere. Dicen que con distintas piedras evoluciona en siete serpientes diferentes."), ("nena", 7, 6, "l", "Papá tiene un póster de cada una. Mamá está cansada.")], style=3)

# ==================== Ruta 3 ====================
m = out("ruta3", "Ruta 3", 50, 24, bg="montana")
m.open((2, 6, 46, 12), (0, 10, 2, 2), (48, 12, 2, 2), (10, 2, 10, 4), (30, 18, 12, 4)).path([(0, 10), (12, 10), (12, 14), (26, 14), (26, 8), (38, 8), (38, 12), (49, 12)]).finish_ground()
hill = {(x, y) for x in range(50) for y in range(24)} - m.openm
m.openm |= {(x, y) for x in range(50) for y in range(0, 6)}; m.woods("redondo", "pino")
m.cliff(m.rect(0, 0, 50, 6) - m.rect(10, 2, 10, 4)).cliff(m.rect(16, 7, 6, 4)).cliff(m.rect(31, 11, 5, 4))
m.ledge(2, 13, 9).ledge(39, 10, 7).grass((3, 14, 8, 4), (14, 16, 10, 2), (11, 3, 8, 3), (28, 14, 3, 4), (40, 14, 6, 4), (31, 18, 10, 4), (28, 6, 8, 2)).pebbles(14).flowers(12)
m.sign(3, 8, "RUTA 3|Al este: Puerto Coral.").npc("rival", 14, 14, "l", sc="rival2", no="rival2", id="r2").trig_(12, 12, 2, 4, "rival2", no="rival2")
m.tr("Excursionista", "Beto", "minero", 24, 12, "d", [("grintot", 12), ("pual", 12)], "¡Las montañas me llaman por mi nombre!", "Dijeron que me vuelva.", "Con un pico podrías romper las rocas agrietadas del camino.", 4)
m.tr("Campista", "Mora", "campista", 33, 9, "u", [("nimbel", 13), ("tweesher", 13)], "¿Armamos la carpa o peleamos?", "Armemos la carpa.", "De noche se ven miles de estrellas desde acá.", 2)
m.tr("Luchador", "Kenta", "monje", 42, 12, "u", [("bambu", 13), ("pizcar", 14)], "Mi puño es una montaña.", "Mi puño es una lomita.", "Marina, la líder de Puerto Coral... perdón, el capitán Marino, usa agua.", 2)
m.item("tm:tumba_rocas", 18, 3).item("supercapsula", 40, 20, 2).item("superpocion", 3, 6)
m.enc = dict(g=[["flacono", 16, 11, 14], ["pizcar", 14, 11, 14], ["grintot", 12, 11, 14], ["nimbel", 12, 11, 14], ["zumil", 14, 11, 14], ["rockitten", 10, 11, 14], ["agnite", 6, 11, 14], ["tweesher", 8, 11, 14], ["selket", 8, 11, 14]]); m.exit("w", 10).exit("e", 12)

# ==================== Puerto Coral (gimnasio 2) ====================
m = out("coral", "Puerto Coral", 40, 34, base="pasto", music="puerto", bg="playa", fly=[11, 17])
sea = m.rect(0, 26, 40, 8) | m.rect(32, 6, 8, 28)
m.open((2, 2, 38, 32), (0, 14, 2, 2), (18, 0, 2, 2), (0, 24, 2, 10)); m._paths = {"arena": m.rect(0, 23, 32, 3) | m.rect(29, 6, 3, 20)}
m.path([(0, 14), (28, 14), (28, 20)]).path([(18, 0), (18, 22)]).finish_ground().woods("redondo", "pino").water(sea)
m.bld("centro", 9, 13, "centro").bld("tienda", 21, 16, "tienda").bld("gim_blanco", 21, 7, "gim2").bld("teja", 4, 7, "coral1").bld("pizarra", 11, 7, "coral2").bld("cafe", 3, 17, "coral3")
m.sign(16, 12, "PUERTO CORAL|Donde el mar te saluda primero.").sign(28, 12, "GIMNASIO DE PUERTO CORAL|Líder: CAPITÁN MARINO|¡Marea alta todo el año!").prop("barril", 27, 22).prop("cajon", 28, 22).flowers(18)
m.npc("ines", 22, 25, "d", sc="ines", si="fin_b", id="ines").npc("pescador", 24, 25, "d", sc="cana").npc("elio", 14, 24, "u", sc="enc_elio", mv="r").npc("playero", 30, 16, "r", "Al norte, por la Ruta 4, está el Túnel Eco. Del otro lado: Ciudad Voltaje, la que nunca duerme.").npc("modelo", 14, 20, "d", sc="enc_coqui", mv="r")
m.npc("soldado", 18, 2, "d", sc="guardia_coral", no="m2", id="gc").npc("soldado", 19, 2, "d", sc="guardia_coral", no="m2", id="gc2")
m.enc = dict(f=[["velin", 26, 12, 20], ["nebufin", 20, 12, 20], ["squink", 20, 12, 20], ["rizal", 6, 12, 20], ["fosilin", 14, 12, 20], ["kroki", 14, 12, 20]], w=[["brumol", 34, 19, 27], ["nebufin", 28, 19, 27], ["dollfin", 24, 19, 27], ["velin", 14, 19, 27]]); m.item("perla", 31, 25).exit("w", 14).exit("n", 18)
casa("coral1", "Casa del marinero", [("capitan", 5, 5, "l", "Navegué por los siete mares y perdí las llaves en los siete.|El Alba salió de este puerto. La capitana era la mejor de todas. Nadie entiende cómo no volvió.")], style=3)
casa("coral2", "Casa", [(("abuela", 6, 5, "l"), dict(sc="cambio1")), ("nene", 2, 6, "r", "¡La abuela cambia FreeMon con todo el mundo!")], style=0)
casa("coral3", "Café del Puerto", [("moza", 6, 4, "d", "¡Bienvenido al Café del Puerto! Hoy hay medialunas."), (("coleccionista", 2, 6, "u"), dict(sc="regalo_piedra")), ("empresario", 5, 6, "u", "Las noches son cada vez más largas y Umbra Energía vende cada vez más lámparas. Qué casualidad, ¿no?")], wall="ladrillo", style=0, music="taberna")

# ==================== Ruta 4 y Túnel Eco ====================
m = out("ruta4", "Ruta 4", 26, 34, music="marcha", bg="montana")
m.open((4, 6, 18, 26), (12, 32, 2, 2), (10, 4, 8, 2)).path([(12, 33), (12, 26), (18, 26), (18, 16), (8, 16), (8, 9), (13, 9), (13, 5)]).finish_ground(); m.openm |= m.rect(0, 0, 26, 6); m.woods("pino", "redondo")
m.cliff(m.rect(0, 0, 26, 6) - m.rect(10, 5, 8, 1)).cavedoor(13, 4, "tunel", [20, 32, "u"]).tree(4, 20).tree(6, 20).tree(8, 20).tree(10, 20).tree(12, 20).tree(12, 12).tree(14, 12).tree(16, 12)
m.grass((4, 24, 7, 7), (14, 28, 8, 4), (4, 10, 3, 6), (10, 13, 8, 3), (16, 6, 6, 5)).pebbles(10).flowers(10).ledge(14, 22, 3).ledge(20, 22, 2).sign(14, 31, "RUTA 4|Al norte: Túnel Eco.").sign(15, 6, "TÚNEL ECO|Cuidado con las piedras y con el eco... eco... eco...")
m.tr("Pescador", "Omar", "pescador", 5, 23, "d", [("velin", 16), ("mechin", 16), ("fosilin", 17)], "Hoy el río no está, pero yo sí.", "Se me escapó el más grande.", "¿Pescaste algún Fluoresfin? Brillan de noche.", 3)
m.tr("Ciclista", "Dante", "canchero", 15, 17, "u", [("pantherafira", 17), ("flacono", 17)], "¡Voy tan rápido que no me ves!", "Me viste.", "Dejé la bici adentro del túnel. Error.", 2)
m.tr("Chica", "Abril", "nena", 9, 11, "l", [("eco", 17), ("copin", 17)], "¡Mis hojitas vuelan solas!", "¡Se volaron!", "¿Sabías que Copín termina siendo una catedral de hongos?", 3)
m.obst("arbusto", 20, 7).item("tm:golpe_aereo", 21, 6).item("antiparalisis", 4, 30)
m.enc = dict(g=[["flacono", 12, 16, 19], ["pantherafira", 12, 16, 19], ["zumil", 14, 16, 19], ["cardiling", 12, 16, 19], ["bambu", 12, 16, 19], ["caper", 10, 16, 19], ["ajito", 14, 16, 19], ["coralin", 14, 16, 19]]); m.exit("s", 12)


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


m = cave("tunel", "Túnel Eco", 40, 34, [(18, 28, 6, 5), (6, 24, 18, 5), (6, 14, 5, 10), (6, 12, 14, 4), (16, 6, 5, 7), (16, 4, 18, 4), (29, 4, 5, 14), (22, 15, 12, 4), (22, 19, 4, 4), (13, 18, 6, 4), (29, 22, 7, 6), (31, 18, 3, 4), (4, 4, 8, 4), (8, 8, 3, 4)],
         enc=dict(g=[["noctula", 20, 18, 21], ["eco", 18, 18, 21], ["guijin", 16, 18, 21], ["grintot", 14, 18, 21], ["pizcar", 12, 18, 21], ["boltnu", 14, 18, 21], ["poinchin", 6, 18, 21]]))
puerta(m, 20, 33, "ruta4", [13, 5, "d"])
m.cavedoor(31, 3, "voltaje", [18, 27, "u"], "gris"); m.prop("cristal", 7, 13).prop("cristal2", 33, 27).prop("cristal", 5, 5).pebbles(20)
m.obst("piedra", 23, 18).obst("piedra", 24, 18).obst("piedra", 25, 18).item("p_trueno", 24, 21).item("revivir", 6, 5).item("ultracapsula", 34, 26).item("tm:excavar", 14, 20).item("superrepelente", 32, 14)
m.b[21][13] = "c"; m.cliff(m.rect(12, 17, 1, 4), "gris", .42); 
for x in (14, 15): m.set(x, 17, "c"); m.fill(x, 16, 1, 2, "gris"); m.set(x, 16, "c")
m.tr("Minero", "Rufo", "minero", 12, 25, "d", [("grintot", 19), ("boltnu", 19)], "¡Pico y pala, pico y pala!", "¡Me tapó el derrumbe!", "Unos de Umbra están excavando más adelante.", 3)
m.tr("Recluta Umbra", "", "umbra", 9, 17, "u", [("noctula", 19), ("vamporm", 19)], "¡Acá no se puede pasar! ¡Propiedad de Umbra!", "¿Propiedad de quién? No sé, me lo dijeron.", "La admin Vera me va a retar.", 3)
m.tr("Recluta Umbra", "", "umbra", 18, 9, "d", [("eco", 20), ("cavernal", 21)], "¡Buscamos la energía de las piedras antiguas!", "¡Volvé cuando sea mi hora de descanso!", "El jefe Nox quiere apagar el sol. Ah, eso no lo tenía que decir.", 3)
m.npc("admin", 27, 5, "l", sc="vera1", no="tunel_ok", id="vera1").npc("umbra", 27, 4, "l", sc="vera1", no="tunel_ok", id="vu1").npc("umbra", 27, 6, "l", sc="vera1", no="tunel_ok", id="vu2").npc("umbra", 27, 7, "l", sc="vera1", no="tunel_ok", id="vu3")
m.trig_(26, 4, 1, 4, "vera1", no="tunel_ok")

# ==================== Ciudad Voltaje (gimnasio 3) ====================
m = out("voltaje", "Ciudad Voltaje", 38, 32, base="pasto", music="voltaje", fly=[9, 19])
m.open((2, 2, 34, 26), (0, 14, 2, 2)); m.path([(0, 14), (33, 14)], 3, "gris").path([(18, 14), (18, 27)], 2, "gris").path([(8, 19), (30, 19)], 2, "gris").path([(8, 9), (31, 9)], 2, "gris").path([(8, 9), (8, 14)], 2, "gris").finish_ground(); m.openm |= m.rect(0, 28, 38, 4); m.woods("pinazul", "redondo")
m.cliff(m.rect(0, 25, 38, 7) - m.rect(12, 25, 14, 3) - m.rect(2, 25, 10, 1) - m.rect(26, 25, 10, 1)); m.cliff(m.rect(12, 27, 14, 5) - m.rect(16, 27, 6, 1), "marron")
# la puerta del túnel mira al norte: se usa una boca en el piso
m.paste(m.art.get("outdoor_nature", 4, 36, 1, 2), 18, 27); m.set(18, 27, "."); m.set(19, 27, "."); m.warp(18, 28, "tunel", [31, 4, "d"]); m.set(18, 28, "."); m.fill(18, 28, 1, 1, "gris")
m.bld("gim_oro", 15, 4, "gim3").bld("centro", 6, 5, "centro")
m.bld("tienda", 28, 5, "tienda")
m.bld("oscuro", 28, 21, "usina").bld("verde", 5, 21, "volt1").bld("amarillo", 12, 21, "volt2").bld("gris", 21, 21, "volt3")
m.sign(20, 12, "CIUDAD VOLTAJE|La ciudad que nunca duerme (y se le nota).").sign(22, 10, "GIMNASIO DE CIUDAD VOLTAJE|Líder: DR. VOLTIO|¡Una personalidad electrizante!").prop("farol", 13, 11).prop("farol", 26, 11).prop("camion", 31, 17).flowers(10).sign(33, 26, "USINA DE VOLTAJE")
m.npc("nilo", 24, 14, "d", "Nilo: ¡Se cortó la luz y mi antena quedó muda! Algo pasa en la usina.|Justo ahora, que había captado una señal rarísima.", si=None, no="usina_ok", mv="r").npc("nilo", 24, 13, "d", sc="enc_nilo", si="usina_ok", mv="r").npc("canchero", 12, 17, "d", "Dicen que Umbra compró la usina por dos pesos.", mv="r").npc("nena", 5, 16, "r", sc="enc_luz", mv="r")
m.npc("soldado", 18, 9, "d", "Gimnasio cerrado: no hay electricidad para abrir la puerta.|Alguien tendría que revisar la usina, al sureste.", no="usina_ok", id="gv").npc("bombero", 2, 15, "r", sc="guardia_volt", no="m3", id="gv2").npc("bombero", 2, 14, "r", sc="guardia_volt", no="m3", id="gv3").npc("bombero", 2, 16, "r", sc="guardia_volt", no="m3", id="gv4").exit("w", 14)
casa("volt1", "Casa", [("cientifica", 6, 4, "l", "Zumil, Chispana, Grillín... La Ruta 5 está llena de FreeMon eléctricos.")], style=3, wall="verde")
casa("volt2", "Sala de juegos", [(("empresario", 2, 4, "d"), dict(sc="tragamonedas")), (("coleccionista", 6, 6, "u"), dict(sc="enc_beto"))], style=9, wall="rayas", floor=[(9, 18), (12, 18)], w=11, music="taberna").prop("arcade", 4, 2).prop("arcade", 5, 2).prop("arcade", 6, 2).prop("arcade", 8, 2).prop("arcade", 9, 2)
casa("volt3", "Casa del recordador", [(("mago", 5, 5, "l"), dict(sc="recordador"))], style=1, wall="violeta")
u = cave("usina", "Usina de Voltaje", 26, 24, [(10, 18, 6, 5), (4, 14, 18, 4), (4, 8, 4, 6), (18, 8, 4, 6), (4, 4, 18, 4), (10, 8, 6, 3)], base="gris", music="umbra", bg="interior", dark=.3,
         enc=None); puerta(u, 12, 23); u.spawns["in"] = [12, 21, "u"]
u.prop("tuberia", 4, 3).prop("silo", 17, 0).prop("tambores", 10, 18).prop("tambores", 15, 18).prop("tambores", 4, 17).prop("computadora", 10, 7).prop("computadora", 15, 7).prop("tuberia", 19, 14)
u.tr("Recluta Umbra", "", "umbra", 8, 16, "r", [("boltnu", 23), ("eco", 23)], "¡La luz de esta ciudad ahora es nuestra!", "¡Se me quemaron los tapones!", "Tanta energía es para despertar algo muy grande.", 4)
u.tr("Recluta Umbra", "", "umbra", 6, 11, "u", [("pantherafira", 23), ("noctalo", 24)], "¡Ningún chico va a frenar a Umbra!", "¡Me frenó un chico!", "Vera está enojadísima con vos.", 2)
u.tr("Recluta Umbra", "", "umbra", 19, 10, "d", [("banling", 24), ("vamporm", 24)], "¡Tocaste el botón rojo!", "Era el botón equivocado...", "¿Viste qué lindo uniforme? El mío me queda chico.", 3)
u.npc("admin", 12, 5, "d", sc="vera2", no="usina_ok", id="vera2").trig_(10, 8, 6, 1, "vera2", no="usina_ok").item("tm:rayo", 20, 5).item("ultracapsula", 5, 6)

# ==================== Ruta 5 ====================
m = out("ruta5", "Ruta 5", 50, 26)
m.open((2, 4, 46, 18), (48, 14, 2, 2), (0, 10, 2, 2)).path([(49, 14), (40, 14), (40, 7), (28, 7), (28, 17), (14, 17), (14, 10), (0, 10)]).finish_ground().woods("redondo", "redondo:lila", .2)
m.water(m.rect(31, 11, 7, 6)).water(m.rect(5, 15, 7, 5))
for x in range(16, 28, 2): m.tree(x, 10)
m.tree(20, 4).tree(20, 6).tree(20, 8).tree(42, 10).tree(44, 10).tree(46, 10)
m.grass((41, 16, 7, 6), (22, 4, 5, 6), (42, 4, 6, 5), (16, 12, 11, 4), (16, 19, 10, 3), (2, 4, 8, 5)).flowers(24).sign(46, 12, "RUTA 5|Al oeste: Villa Jacarandá.").ledge(29, 19, 9)
m.tr("Tenista", "Pili", "tenista", 41, 12, "l", [("grillin", 25), ("caper", 25)], "¡Quince a cero!", "¡Game, set y partido!", "La raqueta es para espantar Tumblebees.", 2)
m.tr("Guitarrista", "Luca", "canchero", 32, 9, "u", [("chispana", 25), ("zumil", 26)], "¡Este solo es para vos!", "Se me cortó una cuerda.", "Los Chispana son excelentes amplificadores.", 3)
m.tr("Florista", "Ámbar", "florista", 27, 13, "r", [("orqui", 26), ("copin", 26), ("catedralga", 27)], "Cada pétalo cuenta una historia.", "Final triste.", "Flora, la líder de Jacarandá, fue mi maestra.", 2)
m.tr("Pescador", "Hugo", "pescador", 13, 19, "l", [("squink", 27), ("fluoresfin", 27)], "¡Silencio, que espanto a los peces!", "Los espanté yo.", "En Jacarandá regalan una tabla para surfear. ¿Raro, no? No hay mar.", 0)
m.tr("Mago", "Merlo", "mago", 7, 9, "d", [("eco", 26), ("memnomnom", 27)], "¡Nada por aquí, nada por allá!", "Nada de victorias.", "El truco está en la manga. Literal.", 3)
m.obst("piedra", 26, 5).item("caramelo", 23, 4).item("hiperpocion", 47, 4).item("ultracapsula", 3, 20, 2).npc("vendedor", 20, 14, "d", "¡Los FreeMon intercambiados o los que evolucionan con piedras son los más codiciados!", mv="r")
m.enc = dict(g=[["chispana", 14, 24, 27], ["ajito", 12, 24, 27], ["zumil", 12, 24, 27], ["orqui", 12, 24, 27], ["garbita", 14, 24, 27], ["fordin", 10, 24, 27], ["memnomnom", 10, 24, 27], ["cardiling", 8, 24, 27], ["pantherafira", 8, 24, 27]],
             w=[["brumol", 40, 22, 28], ["axolightl", 35, 22, 28], ["squink", 25, 22, 28]], f=[["axolightl", 40, 18, 26], ["kroki", 30, 18, 26], ["fluoresfin", 30, 18, 26]]); m.exit("e", 14).exit("w", 10)

# ==================== Villa Jacarandá (gimnasio 4) ====================
m = out("jacaranda", "Villa Jacarandá", 34, 32, base="claro", music="jacaranda", fly=[9, 19])
m.open((2, 2, 30, 28), (32, 14, 2, 2), (16, 0, 2, 2)).path([(33, 14), (6, 14)]).path([(16, 0), (16, 25)]).path([(7, 20), (27, 20)]).path([(8, 25), (26, 25)]).finish_ground().woods("redondo:lila", "redondo", .12)
m.bld("verde", 20, 9, "gim4").bld("centro", 6, 15, "centro").bld("tienda", 23, 15, "tienda").bld("cabana", 5, 7, "jaca1").bld("teja", 9, 21, "jaca2").bld("madera", 20, 21, "jaca3")
m.tree(4, 3, "redondo:lila").tree(10, 3, "redondo:lila").tree(24, 4, "redondo:lila").tree(28, 7, "redondo:lila").tree(5, 27, "redondo:lila").tree(28, 25, "redondo:lila").prop("fuente", 19, 3).prop("banco", 12, 17).flowers(60)
m.sign(18, 16, "VILLA JACARANDÁ|Alfombra violeta todo el año.").sign(26, 13, "GIMNASIO DE VILLA JACARANDÁ|Líder: FLORA|¡La jardinera imbatible!")
m.npc("florista", 13, 10, "d", "Los jacarandás florecen dos veces: una para nosotros y otra para los FreeMon.", mv="r").npc("abuela", 22, 27, "u", "Al norte está la Ruta 6 y después Pueblo Bruma.|Mi hermana vive ahí. Dice que ve fantasmas, pero ella ve mal.").npc("nene", 28, 21, "l", sc="enc_benja", mv="r")
m.npc("campista", 16, 2, "d", sc="guardia_jaca", no="m4", id="gj").npc("campista", 17, 2, "d", sc="guardia_jaca", no="m4", id="gj2").exit("e", 14).exit("n", 16)
casa("jaca1", "Casa del surfista", [(("nadador", 5, 5, "l"), dict(sc="tabla"))], style=3, wall="agua")
casa("jaca2", "Guardería", [(("abuela", 5, 5, "l"), dict(sc="guarderia")), ("mama", 7, 6, "l", "Los FreeMon que nos dejás crecen caminando con vos: un punto de experiencia por paso.")], style=0, wall="hojas")
casa("jaca3", "Casa", [(("nena", 6, 5, "l"), dict(sc="cambio2"))], style=2, wall="violeta")

# ==================== Ruta 6 ====================
m = out("ruta6", "Ruta 6", 28, 38, music="marcha", base="pasto")
m.open((4, 2, 20, 34), (14, 36, 2, 2), (14, 0, 2, 2)).path([(14, 37), (14, 30), (7, 30), (7, 22), (20, 22), (20, 12), (10, 12), (10, 6), (14, 6), (14, 0)]).finish_ground().woods("redondo:otono", "dorado", .4)
for x in (10, 12, 14, 16, 18, 20, 22): m.tree(x, 26, "dorado")
for x in (4, 6, 8, 10, 12, 14): m.tree(x, 16, "redondo:otono")
m.tree(16, 8, "dorado").tree(18, 8, "dorado").tree(20, 8, "dorado").tree(22, 8, "dorado")
m.ledge(4, 26, 3).ledge(16, 18, 4).grass((16, 29, 8, 6), (4, 32, 8, 4), (9, 18, 7, 4), (4, 18, 3, 6), (12, 9, 8, 3), (17, 3, 7, 5), (4, 3, 6, 6)).pebbles(8).sign(17, 34, "RUTA 6|Al norte: Pueblo Bruma.")
m.tr("Paracaidista", "Iris", "canchero", 13, 32, "r", [("corvix", 30), ("tronero", 30)], "¡Caí justo a tiempo!", "Caí. A secas.", "El viento de esta ruta te despeina las ideas.", 2)
m.tr("Montaraz", "Silvio", "campista", 6, 24, "r", [("cervarrecife", 31), ("cardon", 31)], "Las hojas secas delatan tus pasos.", "Las mías también.", "Los bansaken aparecen cuando baja la niebla.", 2)
m.tr("Bruja", "Morgana", "bruja", 19, 16, "r", [("cavernal", 31), ("noctula", 31)], "¡Te leo la suerte... mala!", "La mala era la mía.", "Elvira, la líder de Bruma, tiene una risa que da más miedo que sus FreeMon.", 2)
m.tr("Artista marcial", "Bruno", "monje", 11, 10, "l", [("granitojo", 30), ("bosquen", 32)], "¡Hiaaa!", "¡Auch!", "La paz interior duele un poco.", 2)
m.obst("arbusto", 9, 9).item("tm:gigadrenado", 5, 4).item("revivir", 23, 4).item("p_metal", 22, 35).item("curatotal", 4, 14)
m.enc = dict(g=[["banling", 14, 29, 32], ["cervarrecife", 6, 29, 32], ["corvix", 12, 29, 32], ["garbita", 14, 29, 32], ["memnomnom", 12, 29, 32], ["waysprite", 8, 29, 32], ["nimbel", 12, 29, 32], ["caper", 12, 29, 32], ["floraculo", 6, 29, 32], ["vivipere", 4, 29, 32]]); m.exit("s", 14).exit("n", 14)

# ==================== Pueblo Bruma (gimnasio 5) y torre ====================
m = out("bruma", "Pueblo Bruma", 36, 30, base="bosque", music="templo", bg="noche", tint=1, fly=[9, 20])
m.open((2, 2, 34, 26), (14, 28, 2, 2)); m.path([(14, 29), (14, 9)], 2, "gris").path([(6, 14), (30, 14)], 2, "gris").path([(8, 21), (25, 21)], 2, "gris").finish_ground().woods("pinazul:bruma", "pinazul", .3).water(m.rect(31, 2, 5, 26), "gris")
m.bld("dojo", 19, 11, "gim5").bld("centro", 7, 16, "centro").bld("tienda", 21, 17, "tienda").bld("oriental", 4, 11, "bruma1").bld("oriental2", 25, 11, "bruma2").bld("torre", 12, 4, "torre1").prop("torii", 12, 10)
m.sign(17, 16, "PUEBLO BRUMA|Si ves a alguien, saludá. Si no lo ves, también.").sign(23, 13, "GIMNASIO DE PUEBLO BRUMA|Líder: ELVIRA|¡Buuu!").sign(17, 8, "TORRE DEL RECUERDO|Acá descansan los FreeMon que nos acompañaron.")
m.prop("estatua", 6, 5).prop("estatua", 9, 5).prop("estatua", 20, 5).prop("estatua", 23, 5).prop("farol", 11, 23).prop("farol", 18, 23)
m.npc("abuela", 20, 23, "u", "En la torre se oyen llantos desde que llegaron los de Umbra.", no="torre_ok").npc("abuela", 20, 23, "u", "La torre volvió a estar en silencio. Gracias, corazón.", si="torre_ok").npc("monje", 26, 20, "l", "Cruzando el mar hacia el este está Ciudad Forja. Necesitás una tabla.", mv="r").npc("bruja", 29, 16, "d", sc="enc_hecuba", mv="r")
m.npc("discipulo", 20, 14, "u", "Elvira está en la torre calmando a los espíritus. El gimnasio está cerrado.", no="torre_ok", id="gb"); m.exit("s", 14).exit("e", 14)
m.enc = dict(w=[["brumol", 40, 29, 34], ["galasces", 30, 29, 34], ["abisal", 30, 29, 34]], f=[["incandesfin", 40, 25, 32], ["fosilin", 30, 25, 32], ["squink", 30, 25, 32]])
casa("bruma1", "Casa", [(("ninja", 5, 5, "l"), dict(sc="silbato"))], style=2, wall="sombra")
casa("bruma2", "Casa", [("abuela", 6, 5, "l", "Un Garbita puede volverse Candilza si crece lo suficiente. No le digas que te lo conté."), (("nene", 2, 6, "r"), dict(sc="cambio3"))], style=1, wall="sombra")
TOR = dict(g=[["garbita", 24, 30, 33], ["noctalo", 18, 30, 33], ["banling", 22, 30, 33], ["eco", 18, 30, 33], ["candilza", 8, 30, 33], ["noctula", 10, 30, 33]])
a = cave("torre1", "Torre del Recuerdo 1P", 20, 18, [(4, 4, 12, 12), (8, 16, 4, 1)], music="mazmorra", bg="noche", enc=TOR, dark=.3); puerta(a, 9, 17); a.spawns["in"] = [9, 15, "u"]
b = cave("torre2", "Torre del Recuerdo 2P", 20, 18, [(4, 4, 12, 12)], music="mazmorra", bg="noche", enc=TOR, dark=.3)
d = cave("torre3", "Torre del Recuerdo 3P", 20, 16, [(4, 4, 12, 10)], music="mazmorra", bg="noche", dark=.3)
def stair(p, x, y, to, at, up=True): p.paste(p.art.get("set pieces", 10, 24.4 if up else 26, 1, 1.6 if up else 1), x, y - (.6 if up else 0)); p.set(x, y, "."); p.warp(x, y, to, at)
stair(a, 15, 4, "torre2", [14, 5, "l"]); stair(b, 15, 4, "torre1", [14, 5, "l"], False); stair(b, 4, 15, "torre3", [5, 12, "r"]); stair(d, 4, 13, "torre2", [5, 14, "r"], False)
for p, L in ((a, [(5, 6), (8, 6), (11, 6), (5, 9), (8, 9), (11, 9), (14, 9), (5, 12), (14, 12)]), (b, [(6, 5), (9, 5), (12, 5), (6, 8), (9, 8), (12, 8), (6, 11), (9, 11), (12, 11)]), (d, [(5, 5), (14, 5), (5, 8), (14, 8)])):
    for x, y in L: p.prop("estatua", x, y)
a.tr("Médium", "Celeste", "bruja", 9, 12, "u", [("brumol", 31), ("noctula", 32)], "Los espíritus dicen... ¡que peleemos!", "Los espíritus se equivocaron.", "El fantasma del segundo piso solo quiere jugar.", 3).item("revivir", 4, 8)
b.tr("Recluta Umbra", "", "umbra", 14, 9, "l", [("cavernal", 32), ("dracune", 32)], "¡Estos espíritus tienen muchísima energía!", "¡Se me congeló la sangre!", "Vinimos a buscar la Reliquia de la Luna.", 3)
b.tr("Médium", "Olga", "bruja", 8, 13, "r", [("abisal", 33)], "¿Quién anda ahííí?", "Ah, eras vos.", "Elvira está arriba.", 4).npc("rival", 7, 14, "l", sc="rival3", no="rival3", id="r3").trig_(6, 13, 1, 3, "rival3", no="rival3").item("tm:bola_sombra", 15, 14)
d.npc("umbra", 9, 7, "d", sc="torre", no="torre_ok", id="tu1").npc("umbra", 11, 7, "d", sc="torre", no="torre_ok", id="tu2").npc("bruja", 10, 5, "d", sc="torre", no="torre_ok", id="tel").trig_(8, 9, 6, 1, "torre", no="torre_ok").trig_(7, 5, 1, 5, "torre", no="torre_ok").trig_(13, 5, 1, 5, "torre", no="torre_ok")

# ==================== Ruta 7 (mar) ====================
m = out("ruta7", "Ruta 7", 56, 28, base="pasto", music="costa", bg="agua")
isl = m.rect(24, 6, 10, 8) | m.rect(26, 14, 6, 2); isl2 = m.rect(40, 19, 6, 4); isl3 = m.rect(12, 20, 4, 3); land = isl | isl2 | isl3
m._paths = {"arena": isl2 | isl3 | (isl - m.rect(26, 7, 6, 5))}; m.finish_ground().water(m.rect(0, 0, 56, 28) - land)
m.cliff(m.rect(26, 6, 6, 3), "marron").cavedoor(29, 8, "origen", None).grass((26, 9, 6, 3)); m.set(29, 9, "."); m.paste(m.art.get("outdoor_nature", 16, 0), 29, 9)
m.npc("caballero", 29, 9, "d", sc="guardia_origen", no="campeon", id="go").item("p_agua", 41, 21).item("caramelo", 13, 21)
for x, y in ((8, 9), (9, 10), (19, 17), (20, 5), (36, 10), (37, 16), (48, 8), (49, 9), (34, 23)): m.prop("roca", x, y)
m.tr("Nadador", "Tobías", "nadador", 14, 13, "d", [("bigfin", 33), ("minabismo", 33)], "¡El agua está riquísima!", "¡Me agarró un calambre!", "En la isla hay una cueva cerradísima.", 3)
m.tr("Nadadora", "Cora", "nadador", 38, 13, "u", [("sharpfin", 34), ("galasces", 34)], "¡Te corro una carrera!", "Me ganaste por una aleta.", "Forja queda a unas brazadas hacia el este.", 3)
m.tr("Pescador", "Ramón", "pescador", 14, 20, "u", [("tajamar", 33), ("incandesfin", 33), ("fosilin", 34)], "Mi islita, mis reglas.", "Nueva regla: no pelear.", "Tengo sándwiches. No, no convido.", 0)
m.tr("Marinero", "Popi", "capitan", 43, 20, "u", [("squink", 33), ("hectapod", 35)], "¡Ahoy!", "¡Al agua, pato!", "Mi barco es ese. ¿No lo ves? Yo tampoco.", 2)
m.enc = dict(g=[["brotopo", 18, 28, 32], ["fosquin", 18, 28, 32], ["rizal", 18, 28, 32], ["chloragon", 20, 28, 32], ["wrougon", 14, 28, 32], ["agnite", 12, 28, 32]], w=[["dollfin", 34, 30, 35], ["galasces", 30, 30, 35], ["abisal", 20, 30, 35], ["tajamar", 16, 30, 35]], f=[["fosilin", 34, 28, 34], ["incandesfin", 33, 28, 34], ["kroki", 33, 28, 34]]); m.exit("w", 13).exit("e", 13)

# ==================== Ciudad Forja (gimnasio 6) y Umbra ====================
m = out("forja", "Ciudad Forja", 40, 34, base="pasto", music="forja", fly=[12, 21])
m.open((0, 2, 38, 30), (18, 0, 2, 2)); m._paths = {"arena": m.rect(3, 2, 3, 30)}; m.path([(4, 15), (34, 15)], 2, "gris").path([(18, 0), (18, 27)], 2, "gris").path([(8, 21), (32, 21)], 2, "gris").finish_ground().woods("pino", "pinazul").water(m.rect(0, 2, 3, 30))
m.bld("gim_gris", 8, 9, "gim6").bld("centro", 10, 17, "centro").bld("tienda", 23, 17, "tienda").bld("gim_oro", 23, 8, "hq1").bld("vino", 9, 24, "forja1").bld("pizarra", 24, 24, "forja2")
m.prop("maquina", 31, 22).prop("silo", 33, 7).prop("tuberia", 32, 3).prop("farol", 16, 11).prop("farol", 21, 11).prop("cajon", 7, 27).prop("cajon", 8, 27).prop("barril", 15, 27)
m.sign(21, 14, "CIUDAD FORJA|Acero, humo y buen corazón.").sign(15, 14, "GIMNASIO DE CIUDAD FORJA|Líder: ACERINA|¡La dama de hierro!").sign(30, 13, "UMBRA ENERGÍA|Casa central. «Apagá la luz, prendé el futuro».")
m.npc("minero", 22, 23, "d", "Los obreros de Umbra dejaron de cobrar. Están furiosos y nadie los escucha.", mv="r").npc("ambar", 29, 16, "u", sc="ambar").npc("nena", 12, 23, "d", "¡El tanque amarillo es para sacar fotos! Dejó de andar hace años.", mv="r")
m.npc("caballero", 11, 14, "u", "Acerina salió a investigar el edificio de Umbra. Volvé cuando se calme todo.", no="hq_ok", id="gf").npc("soldado", 18, 2, "d", sc="guardia_forja", no="m6", id="gf2").npc("soldado", 19, 2, "d", sc="guardia_forja", no="m6", id="gf3").exit("w", 15).exit("n", 18)
m.enc = dict(w=[["dollfin", 50, 30, 35], ["brumol", 50, 30, 35]], f=[["squink", 50, 28, 34], ["velin", 50, 28, 34]])
casa("forja1", "Casa del herrero", [(("lina", 5, 5, "l"), dict(sc="enc_lina")), ("mama", 7, 4, "l", "Le digo que no traiga a los Grintot adentro de casa y no hay caso.")], style=0, wall="ladrillo")
casa("forja2", "Casa del maestro de discos", [(("guerrero", 5, 5, "l"), dict(sc="regalo_disco"))], style=1, wall="piedra")


def base(id, name, plan, w=22, h=18):
    p = cave(id, name, w, h, plan, base="gris", music="umbra", bg="interior", dark=.25); return p


h1 = base("hq1", "Umbra Energía PB", [(3, 4, 16, 5), (3, 9, 4, 5), (15, 9, 4, 5), (8, 11, 6, 6)] + [(5, 11, 12, 2)]); puerta(h1, 10, 17); h1.spawns["in"] = [10, 15, "u"]
h2 = base("hq2", "Umbra Energía 1P", [(3, 4, 5, 10), (8, 11, 6, 3), (12, 4, 7, 7), (14, 11, 5, 3)]); h3 = base("hq3", "Umbra Energía 2P", [(3, 4, 16, 10)])
stair(h1, 18, 4, "hq2", [17, 5, "l"]); stair(h2, 18, 4, "hq1", [17, 5, "l"], False); stair(h2, 3, 4, "hq3", [4, 12, "r"]); stair(h3, 3, 12, "hq2", [4, 5, "r"], False)
h1.prop("mostrador", 9, 10).prop("planta", 3, 4).prop("computadora", 5, 3).prop("computadora", 6, 3).prop("arcade", 14, 4); h2.prop("silo", 13, 1).prop("tambores", 7, 13).prop("libros", 5, 3).prop("computadora", 15, 12); h3.prop("computadora", 8, 3).prop("computadora", 9, 3).prop("tuberia", 15, 3).prop("computadora", 12, 3).prop("columna", 5, 7).prop("columna", 16, 7)
h1.tr("Recluta Umbra", "", "umbra", 5, 12, "r", [("dracune", 36), ("criniotherme", 36)], "¡Sin credencial no se pasa!", "¡Pasá, pasá!", "El ascensor no anda. Hay que subir por la escalera.", 4).tr("Científico", "Klaus", "cientifico", 16, 7, "l", [("exclawvate", 36), ("voltala", 37)], "¡Mis cálculos dicen que perdés!", "Error de redondeo.", "El generador de eclipses funciona con FreeMon encerrados. No estoy orgulloso.", 4)
h2.tr("Recluta Umbra", "", "umbra", 15, 8, "u", [("abisal", 37), ("noctalo", 37)], "¡Alarma! ¡Intruso!", "¡Falsa alarma! ¡No hay nadie!", "Nox está en el último piso.", 3).tr("Recluta Umbra", "", "umbra", 10, 12, "r", [("noctalo", 37), ("cavernal", 37)], "¡De acá no pasás!", "Bueno, un poquito.", "Me hubiera dedicado a la panadería.", 3).tr("Científica", "Ada", "cientifica", 5, 9, "u", [("tronarca", 38), ("exclawvate", 38)], "¡Probá mi último experimento!", "Vuelta al pizarrón.", "Liberá a los FreeMon, por favor. Yo no me animo.", 3).item("tm:bomba_lodo", 13, 10).item("hiperpocion", 17, 13)
h2.kw["pf"] = "p_hq2"
h3.npc("jefe", 11, 6, "d", sc="nox1", no="hq_ok", id="nox1").npc("admin", 9, 7, "d", sc="nox1", no="hq_ok", id="nv").trig_(6, 9, 13, 1, "nox1", no="hq_ok").trig_(6, 5, 1, 4, "nox1", no="hq_ok").item("capsula_maestra", 17, 5)

# ==================== Ruta 8 y Monte Brasa ====================
m = out("ruta8", "Ruta 8", 30, 40, base="tierra", music="marcha", bg="montana")
m.open((4, 20, 22, 18), (18, 38, 2, 2), (8, 4, 18, 16), (14, 0, 2, 4)).path([(18, 39), (18, 33), (8, 33), (8, 25), (20, 25), (20, 14), (12, 14), (12, 6), (14, 6), (14, 0)], name="arena").finish_ground()
m.cliff({(x, y) for x in range(30) for y in range(40)} - m.openm).cliff(m.rect(11, 28, 15, 3)).cliff(m.rect(4, 19, 14, 4)).cliff(m.rect(16, 8, 10, 3))
m.cavedoor(6, 22, "volcan", [12, 28, "u"]); m.grass((4, 34, 10, 4), (20, 31, 6, 6), (4, 27, 4, 5), (22, 14, 4, 9), (8, 12, 4, 7), (16, 4, 10, 4)).pebbles(24).prop("rocam", 22, 26).prop("rocam", 14, 17).prop("rocam", 9, 8).sign(21, 36, "RUTA 8|Al norte: Villa Nevada. ¡Abrigate!").sign(8, 24, "MONTE BRASA|Prohibido asar malvaviscos.")
m.tr("Montañista", "Ulises", "minero", 15, 35, "u", [("grintrock", 39), ("selket", 38)], "¡La cumbre es de quien la pisa!", "Me resbalé.", "Dicen que en el Monte Brasa duerme el guardián del sol.", 2)
m.tr("Bombera", "Sasha", "bombero", 14, 27, "u", [("volcazan", 39), ("cobarett", 39)], "¡Fuego contra fuego!", "Me apagaste.", "Un consejo: agua. Siempre agua.", 2)
m.tr("Domador", "Facón", "dragonero", 22, 18, "l", [("devidra", 40), ("allagon", 40)], "¡Mis dragones no comen verdura!", "Tendrían que comer verdura.", "Más al norte empieza la nieve.", 2)
m.tr("Excursionista", "Marta", "abuela", 11, 10, "r", [("cardon", 39), ("crankus", 40)], "Subo este cerro todos los domingos desde 1962.", "Hoy bajo más temprano.", "La nieve de Villa Nevada tiene gusto a limón. No preguntes por qué.", 3)
m.obst("piedra", 25, 12).item("p_fuego", 24, 5).item("tm:cola_ferrea", 5, 36)
ENC8 = [["carboncho", 16, 37, 40], ["metesaur", 9, 37, 40], ["ignibus", 14, 37, 40], ["devidin", 12, 37, 40], ["selket", 12, 37, 40], ["hissiorite", 13, 37, 40], ["grimachin", 12, 37, 40], ["pizcar", 12, 37, 40], ["pharfan", 8, 37, 40]]
m.enc = dict(g=ENC8); m.exit("s", 18).exit("n", 14)
v = cave("volcan", "Monte Brasa", 26, 32, [(10, 24, 6, 6), (4, 20, 18, 5), (4, 10, 5, 10), (17, 12, 5, 8), (4, 6, 18, 5), (10, 3, 6, 4), (11, 14, 4, 4)], base="tierra", style="marron", dark=.45, music="mazmorra", bg="montana", enc=dict(g=[["carboncho", 22, 39, 42], ["ignibus", 20, 39, 42], ["hissiorite", 16, 39, 42], ["monolito", 14, 39, 42], ["metesaur", 12, 39, 42], ["cobarett", 10, 39, 42], ["volcazan", 6, 39, 42]]))
puerta(v, 12, 30, "ruta8", [6, 23, "d"]); v.npc("#solumbre", 12, 4, "d", sc="mingdyn", si="reliquias", no="mingdyn_ok", id="leg1")
v.prop("rocam", 7, 13).prop("cristal", 5, 7).item("ultracapsula", 21, 13, 3).item("revivir_max", 5, 18).item("tm:llamarada", 12, 15)
for x in (11, 12, 13, 14): v.set(x, 18, "c")
v.fill(12, 18, 2, 2, "tierra"); v.set(12, 18, "c"); v.set(13, 18, "c"); v.set(12, 19, "c"); v.set(13, 19, "c"); v.set(11, 18, "#"); v.set(14, 18, "#")

# ==================== Villa Nevada (gimnasio 7) ====================
m = out("nevada", "Villa Nevada", 34, 30, base="nieve", music="nieve", bg="nieve", nieva=1, fly=[9, 18])
m.open((2, 2, 30, 26), (14, 28, 2, 2), (0, 12, 2, 2)).path([(14, 29), (14, 12)], 2, "gris").path([(0, 12), (27, 12)], 2, "gris").path([(7, 19), (26, 19)], 2, "gris").finish_ground().woods("pinonieve", "abeto")
m.bld("gim_cian", 17, 6, "gim7").bld("centro", 7, 14, "centro").bld("tienda", 21, 14, "tienda").bld("cabana_gris", 4, 5, "nev1").bld("cabana_gris", 25, 20, "nev2").prop("rocan", 27, 4).prop("rocan", 4, 23)
m.sign(17, 17, "VILLA NEVADA|El invierno se mudó acá y no se quiere ir.").sign(24, 11, "GIMNASIO DE VILLA NEVADA|Líder: NIEVES|¡Fría como un témpano!")
m.npc("nene", 11, 23, "d", sc="enc_pipo", mv="r").npc("helada", 18, 22, "l", "Hacia el oeste, por la Ruta 9, se llega a Ciudad Cenit, donde se toca el cielo.", mv="r").npc("abuela", 25, 19, "d", "En la Gruta Escarcha el piso patina. Pensá antes de pisar.")
m.npc("soldado", 1, 12, "r", sc="guardia_nev", no="m7", id="gn").npc("soldado", 1, 13, "r", sc="guardia_nev", no="m7", id="gn2").exit("s", 14).exit("w", 12)
casa("nev1", "Casa", [("mama", 6, 4, "l", "¡Pasá, pasá, que se va el calor!|Sentate cerca del fuego."), ("nena", 7, 6, "l", "Lunaria sale de noche a mirar la nieve. Yo lo vi. Bueno, casi.")], style=0, wall="madera")
casa("nev2", "Casa", [(("pescador", 5, 5, "l"), dict(sc="regalo_eskipup"))], style=1, wall="hielo")

# ==================== Ruta 9 y Gruta Escarcha ====================
m = out("ruta9", "Ruta 9", 50, 26, base="nieve", music="nieve", bg="nieve", nieva=1)
m.open((2, 6, 46, 16), (48, 12, 2, 2), (0, 14, 2, 2)); m.path([(49, 12), (38, 12), (38, 18), (24, 18), (24, 9), (12, 9), (12, 14), (0, 14)], 2, "gris").finish_ground(); m.openm |= m.rect(26, 0, 14, 6); m.woods("pinonieve", "nevado")
m.cliff(m.rect(26, 0, 14, 6), "nieve").cavedoor(32, 5, "gruta", [16, 28, "u"], "nieve"); [m.tree(28, y, "abeto") for y in (12, 14)]; [m.tree(x, 14, "pinonieve") for x in (30, 32, 34)]; [m.tree(18, y, "abeto") for y in (12, 14, 16, 18, 20)]
m.grass((40, 14, 8, 7), (26, 10, 2, 8), (19, 12, 4, 9), (13, 17, 5, 5), (3, 7, 8, 6), (30, 7, 7, 3)).sign(46, 10, "RUTA 9|Al oeste: Ciudad Cenit.").sign(34, 6, "GRUTA ESCARCHA").prop("rocan", 8, 18)
m.tr("Esquiador", "Franz", "canchero", 42, 11, "d", [("snowrilla", 43), ("houndice", 43)], "¡Pista libre!", "¡Me di contra un pino!", "La curva del pino es traicionera.", 2)
m.tr("Patinadora", "Greta", "helada", 27, 20, "u", [("glaciarca", 43), ("angesnow", 44)], "¡Un giro y te gano!", "Me mareé.", "Los Waysprite aparecen en los cruces de caminos.", 2)
m.tr("Montaraz", "Oso", "bombero", 23, 12, "r", [("volcazan", 45)], "No me llamo Oso por nada.", "Me voy a hibernar.", "¿Vos también tenés hambre?", 2)
m.tr("Entrenadora", "Zoe", "modelo", 10, 12, "r", [("heronquak", 44), ("tronero", 44), ("ampystoma", 44)], "Entreno en la nieve para tener sangre fría.", "Me hiciste transpirar.", "En Cenit está la última medalla.", 3)
m.item("tm:rayo_hielo", 4, 20).item("pocion_max", 47, 20).item("p_hielo", 36, 7)
m.enc = dict(g=[["eskipup", 14, 42, 45], ["nevin", 18, 42, 45], ["chillimp", 14, 42, 45], ["tadcool", 14, 42, 45], ["heronquak", 12, 42, 45], ["caper", 8, 42, 45], ["waysprite", 12, 42, 45], ["monolito", 8, 42, 45]]); m.exit("e", 12).exit("w", 14)
g = cave("gruta", "Gruta Escarcha", 34, 32, [(14, 26, 6, 4), (4, 10, 26, 16), (14, 5, 6, 5)], base="nieve", style="nieve", dark=.55, music="nieve", bg="hielo", enc=dict(g=[["nevin", 28, 43, 46], ["tadcool", 22, 43, 46], ["chillimp", 20, 43, 46], ["noctalo", 16, 43, 46], ["waysprite", 8, 43, 46], ["glaciarca", 6, 43, 46]]))
puerta(g, 16, 29, "ruta9", [32, 6, "d"]); g.npc("#lunaria", 16, 6, "d", sc="lunight", si="reliquias", no="lunight_ok", id="leg2").item("tm:ventisca", 5, 11).item("caramelo", 28, 24)

# ==================== Ciudad Cenit (gimnasio 8) ====================
m = out("cenit", "Ciudad Cenit", 42, 36, base="menta", music="princesa", bg="pasto", fly=[11, 23])
m.open((2, 2, 38, 32), (40, 14, 2, 2), (20, 0, 2, 2)).path([(41, 14), (7, 14)], 2, "gris").path([(20, 0), (20, 29)], 2, "gris").path([(9, 23), (32, 23)], 2, "gris").path([(8, 29), (32, 29)], 2, "gris").path([(8, 8), (8, 14)], 2, "gris").finish_ground().woods("pinazul", "redondo", .3)
m.cliff(m.rect(4, 2, 10, 5), "menta").cavedoor(8, 6, "templo", [14, 24, "u"], "menta").bld("gim_blanco", 26, 8, "gim8").bld("centro", 9, 18, "centro").bld("tienda", 27, 18, "tienda").bld("alta", 34, 7, "cen1").bld("alta_roja", 34, 20, "cen2").bld("lab", 8, 25, "cen3")
m.prop("fuente", 15, 9).prop("fuente", 24, 26).prop("farol", 18, 11).prop("farol", 23, 11).prop("farol", 18, 25).prop("farol", 23, 20).prop("columna", 6, 7).prop("columna", 11, 7).flowers(40)
m.sign(23, 13, "CIUDAD CENIT|A un paso del cielo.").sign(33, 12, "GIMNASIO DE CIUDAD CENIT|Líder: ASTOR|¡El que lee las estrellas!").sign(10, 9, "TEMPLO DEL ECLIPSE|Dos luces, un equilibrio.")
m.npc("discipulo", 29, 13, "u", "El maestro Astor fue al Templo del Eclipse, al noroeste. ¡Umbra lo tiene rodeado!", no="templo_ok", id="gc8").npc("mago", 15, 17, "d", "Más allá de la Calle Victoria está la Meseta de la Liga. Ahí solo llegan los que tienen las ocho medallas.", mv="r").npc("nena", 27, 31, "u", sc="enc_guada", si="templo_ok", mv="r")
m.npc("paladin", 20, 2, "d", sc="guardia_liga", no="m8", id="gl").npc("paladin", 21, 2, "d", sc="guardia_liga", no="m8", id="gl2").exit("e", 14).exit("n", 20)
casa("cen1", "Casa", [("coleccionista", 6, 4, "l", "Un campeón no es el que nunca pierde. Es el que vuelve del Centro FreeMon y lo intenta otra vez.")], style=1, wall="azul")
casa("cen2", "Casa", [(("empresario", 5, 5, "l"), dict(sc="regalo_maestro"))], style=2, wall="rosa")
casa("cen3", "Instituto de fósiles", [(("cientifico", 5, 5, "l"), dict(sc="fosil"))], style=1, wall="metal", floor=[(11, 1), (11, 2)])
t = cave("templo", "Templo del Eclipse", 30, 28, [(12, 20, 6, 6), (4, 16, 22, 4), (4, 10, 4, 6), (22, 10, 4, 6), (4, 6, 22, 5), (11, 2, 8, 4), (12, 11, 6, 2)], base="menta", style="menta", dark=.4, music="mazmorra", bg="cueva")
puerta(t, 14, 25, "cenit", [8, 7, "d"]); 
for x, y in ((12, 21), (17, 21), (6, 17), (23, 17), (9, 6), (20, 6)): t.prop("columna", x, y - 1 if y > 7 else y)
t.tr("Recluta Umbra", "", "umbra", 9, 18, "u", [("tronero", 45), ("noctalo", 45)], "¡El eclipse ya empieza!", "¿Alguien prende la luz?", "Nox no nos escucha más. Está fuera de sí.", 2).tr("Recluta Umbra", "", "umbra", 20, 18, "u", [("fluttaflap", 46), ("bansaken", 45)], "¡Llegaste tarde!", "Llegaste justo.", "Tené cuidado ahí arriba.", 2)
t.tr("Recluta Umbra", "", "umbra", 5, 13, "r", [("saltavolt", 46), ("cavernal", 46)], "¡Por Umbra!", "¡Por favor, no más!", "Voy a renunciar. Ahora sí.", 2)
t.npc("admin", 14, 9, "d", sc="vera3", no="vera3", id="v3").trig_(8, 6, 1, 5, "vera3", no="vera3").trig_(21, 6, 1, 5, "vera3", no="vera3").trig_(14, 13, 2, 1, "vera3", no="vera3").npc("jefe", 14, 4, "u", sc="nox2", no="templo_ok", id="nox2").npc("mago", 12, 4, "r", sc="nox2", no="templo_ok", id="ast").trig_(11, 5, 8, 1, "nox2", si="vera3", no="templo_ok").item("pocion_max", 24, 13).item("tm:psiquico", 14, 11)
for y in (13, 14, 15): t.fill(14, y, 2, 1, "menta"); t.set(14, y, "."); t.set(15, y, ".")

# ==================== Ruta 10, Calle Victoria y Meseta ====================
m = out("ruta10", "Ruta 10", 30, 36, music="marcha", base="menta", bg="montana")
m.open((4, 6, 22, 28), (14, 34, 2, 2)); m.path([(14, 35), (14, 28), (22, 28), (22, 18), (6, 18), (6, 10), (14, 10), (14, 6)], 2, "gris").finish_ground(); m.openm |= m.rect(0, 0, 30, 6); m.woods("pinazul", "redondo", .2)
m.cliff(m.rect(0, 0, 30, 6), "menta").cavedoor(14, 5, "victoria1", [18, 32, "u"], "menta"); [m.tree(x, 22, "pinazul") for x in range(4, 20, 2)]; [m.tree(x, 14, "pinazul") for x in range(10, 26, 2)]
m.grass((4, 24, 9, 8), (17, 30, 8, 4), (8, 20, 12, 2), (4, 10, 2, 8), (17, 7, 9, 6)).flowers(16).sign(17, 32, "RUTA 10|Al norte: Calle Victoria.").npc("rival", 14, 8, "d", sc="rival4", no="rival4", id="r4").trig_(13, 9, 4, 1, "rival4", no="rival4").trig_(4, 8, 22, 1, "rival4", no="rival4")
m.tr("Veterano", "Amadeo", "soldado", 23, 24, "l", [("exclawvate", 49), ("banvengeance", 49), ("abisal", 49)], "Peleo desde antes de que nacieras.", "Y sigo aprendiendo.", "La Calle Victoria es larga. Llevá pociones.", 2)
m.tr("Entrenadora", "Kiara", "tenista", 12, 20, "u", [("candilza", 49), ("cavernal", 50)], "¡Voy a ser campeona!", "Más adelante.", "Nos vemos en la Meseta.", 3)
m.tr("Mago", "Orión", "mago", 9, 12, "u", [("jemuar", 50), ("angesnow", 50)], "Las estrellas hablan de vos.", "Decían que ganabas. Tendría que haberles creído.", "El universo es grande y tus FreeMon también.", 2)
m.enc = dict(g=[["elowind", 12, 46, 49], ["miaownolith", 14, 46, 49], ["tronarca", 12, 46, 49], ["cervarrecife", 12, 46, 49], ["bosquen", 12, 46, 49], ["candilza", 12, 46, 49], ["cardon", 14, 46, 49], ["floraculo", 12, 46, 49]]); m.exit("s", 14); m.item("caramelo", 24, 11).item("revivir_max", 5, 31)
EV = [["monolito", 14, 49, 52], ["granitojo", 12, 49, 52], ["minabismo", 12, 49, 52], ["cavernal", 14, 49, 52], ["grinflare", 10, 49, 52], ["allagon", 10, 49, 52], ["tigrock", 10, 49, 52], ["selmatek", 10, 49, 52], ["seraphice", 4, 49, 52], ["templuga", 4, 49, 52]]
v = cave("victoria1", "Calle Victoria", 38, 36, [(16, 28, 6, 6), (4, 24, 30, 5), (4, 14, 5, 10), (4, 12, 18, 4), (28, 10, 6, 14), (18, 16, 6, 5), (18, 4, 16, 4), (28, 6, 6, 5)], base="gris", music="mazmorra", bg="cueva", enc=dict(g=EV))
puerta(v, 18, 33, "ruta10", [14, 6, "d"]); stair(v, 19, 4, "victoria2", [5, 26, "u"])
v.obst("piedra", 28, 9).obst("piedra", 29, 9).obst("piedra", 30, 9).obst("piedra", 31, 9).obst("piedra", 32, 9).obst("piedra", 33, 9).prop("cristal", 6, 25).prop("cristal2", 30, 14).prop("cristal", 21, 13).pebbles(20)
v.tr("Entrenador", "Dorian", "caballero", 20, 27, "u", [("ferricran", 51), ("selmatek", 50)], "¡En guardia!", "¡Qué honor!", "Los cuatro de la Liga no descansan entre combate y combate. Vos tampoco.", 3).tr("Entrenadora", "Lena", "modelo", 32, 17, "l", [("cardinale", 50), ("novaquarius", 51)], "¿Llegaste hasta acá con esos zapatos?", "Tus zapatos son geniales.", "Uso tacos hasta en la montaña.", 3).tr("Monje", "Tenzin", "monje", 7, 18, "l", [("granitojo", 51), ("cardon", 51)], "La victoria está dentro tuyo.", "Y la derrota, dentro mío.", "Respirá hondo. Falta poco.", 2)
v.kw.update(pf="p_victoria1", gs="piedra"); [v.prop("rocag" if x == 29 else "rocam", x, 21) for x in (28, 32)]; v.gate(30, 22, "a").gate(31, 22, "a")
for x, y in ((25, 24), (25, 25), (28, 26), (28, 27), (31, 28), (32, 28), (33, 28), (22, 26), (22, 27)): v.prop("roca", x, y)
[v.set(x, y, ".") for x in range(21, 34) for y in range(24, 29) if v.at(x, y) == "c"]; v.ball(24, 26).ball(30, 26).piece("p", 26, 28, "a").piece("p", 33, 25, "a").look(29, 22, "Dos placas, dos piedras. Quien llega hasta acá sabe empujar.")
v.item("tm:terremoto", 20, 18).item("revivir_max", 20, 13).item("ultracapsula", 5, 13, 3)
for y in (15, 16): v.fill(19, y, 2, 1, "gris"); [v.set(x, y, "c") for x in (19, 20)]
v2 = cave("victoria2", "Calle Victoria 2P", 36, 32, [(4, 22, 8, 7), (12, 24, 16, 4), (24, 14, 6, 10), (6, 12, 24, 4), (6, 5, 6, 8), (12, 5, 18, 4), (14, 17, 6, 4)], base="gris", music="mazmorra", bg="cueva", enc=dict(g=EV))
stair(v2, 4, 27, "victoria1", [19, 5, "d"], False); v2.cavedoor(27, 4, "meseta", [13, 25, "u"], "gris"); v2.npc("#drokoro", 16, 18, "d", sc="drokoro", no="drokoro_ok", id="leg3")
for y in (16,): v2.fill(16, y, 2, 1, "gris"); [v2.set(x, y, "c") for x in (16, 17)]
v2.tr("Domadora", "Isis", "dragonero", 20, 25, "u", [("dragarbor", 52), ("agnigon", 52)], "¡El dragón de esta cueva es mío!", "Todo tuyo.", "Drokoro no obedece a cualquiera.", 2).tr("Ninja", "Kuro", "ninja", 28, 18, "l", [("floraculo", 52), ("saltavolt", 52)], "...", "¡...!", "...(asiente con respeto).", 4).tr("Entrenador", "Máximo", "guerrero", 9, 9, "l", [("volcazan", 52), ("banvengeance", 52), ("lightmare", 53)], "¡Soy la última pared!", "Era de durlock.", "La Meseta está ahí nomás. ¡Suerte!", 3)
v2.item("pocion_max", 10, 28).item("tm:hiperrayo", 26, 26).prop("cristal", 14, 5).prop("cristal2", 22, 12).prop("cristal", 6, 23)
m = out("meseta", "Meseta de la Liga", 28, 30, base="menta", music="templo", fly=[7, 17])
m.open((2, 2, 24, 26)); m.path([(13, 27), (13, 10)], 2, "gris").path([(6, 17), (20, 17)], 2, "gris").finish_ground(); m.woods("pinazul", "redondo", .1).cliff(m.rect(0, 0, 28, 4), "menta").cliff(m.rect(0, 28, 28, 2), "menta")
m.bld("gim_blanco", 10, 5, "liga0").bld("centro", 5, 13, "centro").bld("tienda", 18, 13, "tienda").prop("columna", 9, 9).prop("columna", 17, 9).prop("banner", 11, 11).prop("banner", 16, 11).flowers(30).sign(16, 20, "MESETA DE LA LIGA|Que gane el mejor equipo.")
m.paste(m.art.get("outdoor_nature", 20, 36, 1, 2), 13, 26); m.set(13, 26, "."); m.warp(13, 26, "victoria2", [27, 5, "d"]); m.spawns["in"] = [13, 25, "u"]; m.npc("paladin", 15, 22, "l", "Adentro te esperan cuatro maestros y después el campeón.|Si perdés, volvés a empezar. ¡Guardá la partida antes!")

# ==================== Liga ====================
L0 = Map("liga0", "Liga FreeMon", 13, 10, kind="in", music="templo", bg="interior").room(WALLS["violeta"], (22, 13)).prop("columna", 0, 3).prop("columna", 12, 3).prop("columna", 3, 2).prop("columna", 9, 2).mat(6)
L0.b[2][6] = "."; L0.paste(L0.art.get("set pieces", 21.2, 23.7, 1.6, 1.3), 5.7, 1.7); L0.warp(6, 2, "liga1", [6, 11, "u"]); L0.npc("paladin", 5, 4, "d", "Detrás de esta puerta ya no se vuelve atrás. ¿Estás listo?|Ahora sí. Mucha suerte.")
ELITE = [("liga1", "Sala del Coraje", "guerrero", "elite1", "salmon", (18, 13), "estatua"), ("liga2", "Sala del Veneno", "ninja", "elite2", "hojas", (24, 13), "maceta"),
         ("liga3", "Sala del Viento", "dragonero", "elite3", "agua", (22, 13), "columna"), ("liga4", "Sala del Fuego", "ignea", "elite4", "fuego", (20, 13), "armadura"), ("liga5", "Sala del Campeón", "rival", "campeon", "violeta", (12, 14), "columna")]
for i, (id, nm, sp, sc, wl, fl, pr) in enumerate(ELITE):
    r = Map(id, nm, 13, 13, kind="in", music="templo", bg="interior").room(WALLS[wl], fl); [r.prop(pr, x, y) for x in (1, 11) for y in (3, 6, 9)]; r.prop("alfombra_v" if i % 2 else "alfombra_r", 5, 5)
    r.npc(sp, 6, 5, "d", sc=sc, id=sc); r.b[2][6] = "."; r.paste(r.art.get("set pieces", 21.2, 23.7, 1.6, 1.3), 5.7, 1.7); r.warp(6, 2, f"liga{i + 2}" if i < 4 else "fama", [6, 11, "u"] if i < 4 else [4, 7, "u"]); r.trig_(6, 3, 1, 1, "puerta_liga", no=sc + "_ok"); r.spawns["in"] = [6, 11, "u"]
    r.trig_(0, 6, 13, 1, sc, no=sc + "_ok")
F = Map("fama", "Salón de la Fama", 9, 9, kind="in", music="templo", bg="interior").room(WALLS["negro"], (12, 15)).prop("columna", 0, 3).prop("columna", 8, 3).prop("curadora", 3, 2).npc("profe", 5, 5, "l", sc="fama", id="pf").trig_(0, 6, 9, 1, "fama")

# ==================== Isla del Origen ====================
o = cave("origen", "Cueva del Origen", 24, 26, [(9, 19, 6, 5), (6, 6, 12, 12), (11, 18, 2, 2)], base="gris", style="gris", dark=.25, music="alba", bg="cueva", enc=None)
puerta(o, 11, 23, "ruta7", [29, 10, "d"]); o.npc("#albaluna", 11, 8, "d", sc="yiinaang", no="yiinaang_ok", id="leg4"); o.spawns["in"] = [11, 22, "u"]; [o.prop("columna", x, y) for x in (7, 16) for y in (6, 11)]; [o.prop(p, x, y) for p, x, y in (("cristal", 9, 6), ("cristal2", 14, 6), ("cristal", 9, 15), ("cristal2", 14, 15))]

# ==================== Gimnasios ====================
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


g1 = gym("gim1", "Gimnasio Roble", "ladrillo", (18, 13), BOCHAS, "roca", "capataz", "lider1", gs="piedra")
g1.tr("Minero", "Pepe", "minero", 10, 14, "l", [("grintot", 10), ("rockitten", 10)], "¡Acá se viene a sudar!", "¡Me quedé sin pico!", "Roco usa FreeMon de tierra. El agua los deja hechos barro.", 4).tr("Joven", "Fito", "nene", 1, 7, "r", [("guijin", 11), ("pual", 11)], "¡Te hago puré!", "Puré de mí.", "Un día voy a ser líder.", 4)
g2 = gym("gim2", "Gimnasio Coral", "agua", (12, 14), CORRIENTE, "", "capitan", "lider2", "playero", water=True, sl="agua")
g2.tr("Nadador", "Gastón", "nadador", 7, 10, "l", [("velin", 16), ("nebufin", 16)], "¡Al agua, patos!", "Me hundí.", "Cuidado con el piso mojado.", 2).tr("Marinera", "Azul", "nadador", 9, 10, "r", [("mechin", 17), ("squink", 17)], "¡A estribor!", "¡A pique!", "El capitán tiene un Shrab durísimo.", 3).tr("Nadador", "Lisandro", "nadador", 9, 5, "l", [("brumol", 17), ("dollfin", 17)], "¡Hombre al agua!", "Ese era yo.", "Los eléctricos le hacen cosquillas de más al capitán.", 3)
g3 = gym("gim3", "Gimnasio Voltaje", "rayas", (15, 14), salas("ab", 0, 11), "tambores", "cientifico", "lider3", gs="luz", hx=7, hy=15)
g3.tr("Científica", "Nora", "cientifica", 1, 13, "r", [("zumil", 23), ("chispana", 23)], "¡No toques los cables!", "Te dije que no los tocaras.", "Todo es cuestión de polos opuestos.", 4).tr("Guitarrista", "Ringo", "canchero", 11, 13, "l", [("grillin", 24), ("nimbel", 24)], "¡Uno, dos, tres, va!", "Desafiné.", "El doctor pone música clásica mientras entrena.", 4).tr("Científico", "Tomás", "cientifico", 5, 9, "r", [("voltala", 25)], "¡Alto voltaje!", "Cortocircuito.", "El doctor te espera.", 3)
g4 = gym("gim4", "Gimnasio Jacarandá", "hojas", (10, 24), FLORES, "arbusto", "florista", "lider4", "abuela", gs="planta")
g4.tr("Florista", "Violeta", "florista", 11, 14, "l", [("catedralga", 28), ("catedralga", 28)], "¡No pises las flores!", "Las pisaste.", "El perfume de este lugar da sueño. En serio.", 4).tr("Florista", "Jazmín", "florista", 2, 7, "r", [("floraculo", 29), ("floraculo", 29)], "¡Mis plantas tienen hambre!", "Se quedaron sin postre.", "Flora habla con las plantas y las plantas le contestan.", 4).tr("Florista", "Margarita", "florista", 9, 5, "l", [("cervarrecife", 30), ("cardon", 30)], "Me quiere, no me quiere...", "No me quiere.", "¡Fuego no! Bueno, un poquito.", 3)
g5 = Map("gim5", "Gimnasio Bruma", 19, 18, kind="in", music="gimnasio", bg="noche").room(WALLS["sombra"], (14, 15)); [g5.prop("maceta" if (x + y) % 2 else "maceta", x, y) for x in range(19) for y in range(3, 17) if x in (6, 12) or y in (7, 12)]; g5.mat(9)
PADS = [((7, 13), (1, 13)), ((11, 13), (17, 3)), ((5, 16), (13, 8)), ((17, 11), (1, 3)), ((5, 6), (17, 16)), ((13, 16), (5, 8)), ((1, 11), (11, 8)), ((7, 11), (7, 6)), ((13, 3), (7, 16)), ((11, 11), (11, 16))]
for a, b in PADS:
    for p, q in ((a, b), (b, a)): g5.paste(g5.art.get("indoor_floors", 36, 22), *p); g5.warp(*p, "gim5", [*q, "="])
g5.npc("bruja", 9, 4, "d", sc="lider5", id="lider5").npc("discipulo", 8, 15, "r", sc="consejo_gim5", id="cj")
g5.tr("Médium", "Úrsula", "bruja", 3, 14, "d", [("noctula", 33), ("brumol", 33)], "¡Apareciste de la nada!", "Y yo desaparezco.", "Los cuadros flechados te llevan a otra sala.", 2).tr("Bruja", "Hécate", "bruja", 15, 10, "d", [("cavernal", 34), ("dracune", 34)], "¡Abracadabra!", "Pata de palo.", "Elvira se ríe hasta dormida.", 2).tr("Médium", "Ramiro", "mago", 3, 9, "d", [("abisal", 35), ("noctula", 34)], "Sabía que ibas a venir.", "Eso no lo sabía.", "Estás cerca. O lejos. Depende.", 2)
g6 = gym("gim6", "Gimnasio Forja", "metal", (8, 15), FLECHAS, "roca2", "caballero", "lider6", "minero")
g6.tr("Herrero", "Vulcano", "minero", 2, 15, "r", [("exclawvate", 38), ("boltnu", 38)], "¡Al yunque!", "¡Me martillé el dedo!", "El metal le teme al fuego. Yo también.", 4).tr("Caballera", "Juana", "caballero", 10, 15, "l", [("grimachin", 39), ("grimachin", 39)], "¡Por el honor de Forja!", "¡Con honor!", "Acerina pulió su armadura con lágrimas ajenas.", 4).tr("Paladín", "Rodrigo", "paladin", 9, 5, "l", [("tigrock", 39), ("allagon", 40)], "¡Mi escudo no se rompe!", "Tenía una rajadura.", "Pasá, la dama te espera.", 3)
g7 = Map("gim7", "Gimnasio Nevada", 13, 18, kind="in", music="gimnasio", bg="hielo").room(WALLS["hielo"], (22, 13)).mat(6); g7.ice = (0, 7, 13, 8); g7.npc("helada", 6, 4, "d", sc="lider7", id="lider7").npc("nene", 9, 16, "l", sc="consejo_gim7", id="cj")
g7.tr("Patinadora", "Nina", "helada", 3, 5, "r", [("houndice", 42), ("fribbit", 42)], "¡Cuidado que patina!", "Patiné.", "Pensá en los rebotes.", 2).tr("Esquiador", "Lars", "canchero", 9, 6, "l", [("snowrilla", 43), ("heronquak", 42)], "¡Slalom!", "Me salí de la pista.", "Nieves toma mate frío. Mate. Frío.", 2)
g8 = gym("gim8", "Gimnasio Cenit", "negro", (15, 15), salas("abc", 0, 20), "cristal2", "mago", "lider8", "discipulo", bg="cielo", gs="luz", hx=7, hy=15)
g8.tr("Astrónoma", "Selene", "cientifica", 9, 13, "r", [("monolito", 46), ("miaownolith", 46)], "¡Las estrellas te delatan!", "Estaba nublado.", "Lo cósmico le teme a la sombra.", 4).tr("Mago", "Nebulón", "mago", 1, 9, "r", [("noctalo", 47), ("pyraminx", 47)], "¡Desafiá la gravedad!", "Me caí.", "El maestro ve tres jugadas adelante.", 4).tr("Astrónomo", "Galo", "cientifico", 9, 5, "l", [("angesnow", 48), ("jemuar", 48)], "¡Big bang!", "Pequeño puf.", "Dale, que te espera el infinito.", 3)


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


flechas(g6, g6.rect(0, 7, 13, 7), (6, 16), (6, 6), "roca2", 20, 18, 7)
flechas(h2, h2.rect(12, 6, 7, 5), (17, 5), (15, 11), "tambores", 9, 9, 4, least=2)
ice(g7, 0, 7, 13, 8, (6, 15), (6, 6), 13)
ice(g, 4, 10, 26, 15, (16, 26), (16, 9), 48, "roca2")

# ==================== Conexiones ====================
for a, s, b in (("albor", "n", "ruta1"), ("ruta1", "n", "sauce"), ("sauce", "n", "ruta2"), ("ruta2", "n", "bosque"), ("bosque", "n", "roble"), ("roble", "e", "ruta3"), ("ruta3", "e", "coral"), ("coral", "n", "ruta4"),
                ("voltaje", "w", "ruta5"), ("ruta5", "w", "jacaranda"), ("jacaranda", "n", "ruta6"), ("ruta6", "n", "bruma"), ("bruma", "e", "ruta7"), ("ruta7", "e", "forja"), ("forja", "n", "ruta8"), ("ruta8", "n", "nevada"),
                ("nevada", "w", "ruta9"), ("ruta9", "w", "cenit"), ("cenit", "n", "ruta10")): connect(a, s, b)
