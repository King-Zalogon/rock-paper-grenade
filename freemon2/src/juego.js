// FreeMon 2: lo que el motor necesita saber de este juego. Los ganchos que usan la partida se completan en ganchos.js.
export const JUEGO = {
  id: "freemon2", clave: "freemon2.partida", // aparte de la de FreeMon: los dos juegos pueden vivir en el mismo sitio
  luces: "Faros", carnet: "CREDENCIAL DE LA OFICINA", region: "Región de Austra",
  inicio: { map: "oficina", x: 1, y: 7, d: 2, door: ["cruce", 11, 14] },
  casa: { map: "oficina", x: 5, y: 5, dir: "u", door: ["cruce", 11, 14, 0], t: "Inés: Te trajo un vecino en carretilla. Ya curé a tu equipo. Sentate un minuto. Un minuto, dije." },
  TOWNS: { cruce: [118, 84], raigal: [72, 78], murmullo: [34, 64], candil: [164, 92], balanza: [206, 100], dinamo: [112, 114], fragua: [134, 132], siestal: [118, 54], ultima: [104, 20] },
  ROADS: [["cruce", "raigal"], ["raigal", "murmullo"], ["cruce", "candil"], ["candil", "balanza"], ["cruce", "dinamo"], ["dinamo", "fragua"], ["cruce", "siestal"], ["siestal", "ultima"]],
  POS: { monte: [96, 82], turbera: [53, 72], costa: [141, 88], mar: [186, 98], pampa: [115, 100], canadon: [122, 124], vega: [118, 70], helado: [111, 37], cero: [134, 72], origen2: [134, 72], crater: [130, 122] },
  terreno: {
    barco: "candil", tierra: [[90, 60, 0.9], [60, 92, 0.8], [140, 70, 0.9], [150, 118, 0.8], [90, 104, 0.8], [130, 34, 0.7], [90, 30, 0.7], [204, 102, 0.8]], volcan: [142, 108],
    bioma: (x, y) => { if (y < 38) return 3; if (x < 88 && y > 44) return 1; if (y > 104) return 2; if (Math.hypot(x - 118, y - 56) < 16) return 4; return 0; },
  },
  imagenes: ["cosas", "andar", "dormido"],
  andar: { hoja: "andar", ids: ["rumblet", "coglet", "wispurr"], flotan: ["wispurr"] }, // caminan en cuatro direcciones; los arma criaturas.py en este orden
  caras: { Bento: "bombero", Remo: "pescador", Ohm: "cientifica", Melisa: "florista", Silencio: "monje", "Juez Fiel": "mago", Fiscal: "empresario", Nahuel: "discipulo", Amparo: "modelo", Alma: "moza", Cruz: "soldado", Mecha: "umbra", "Fósforo": "umbra", Lola: "nena", Evaristo: "coleccionista", Inspector: "soldado", Eusebio: "capitan", Obrero: "minero", Mora: "nena", Dora: "abuela", "Simón": "nene", Chola: "abuela", Cata: "nena", Perla: "modelo", "Nélida": "abuela", Tuca: "nene", Lucho: "nene", Emi: "nena", Teo: "nene" },
  objetos: { caracola: { n: "Caracola de Marea", k: "util", p: 2100, d: "Suena a mar profundo. A cierta criatura lunar le interesa desde el nivel 26.", u: { evo: 1 }, icono: "perla" } },
  cambios: { plenewt: "selenautilus", novinewt: "selenutria" }, // nombres de la primera versión de la línea de Selenewt
  // Tres tipos nuevos. pega y recibe: [supereficaz, poco eficaz, sin efecto], al atacar y al defenderse de los tipos comunes.
  // La ronda: la bestia desarma a la máquina, la máquina no le teme al espíritu y el espíritu asusta a la bestia.
  tipos: {
    bestia: { n: "Bestia", c: "#a8602c", luz: ["#fff0d0", "#e89048", "#8c4820"], suena: "heroico", genio: "brava", apuro: "terquedad", pega: ["maquina planta normal", "espiritu metal tierra", ""], recibe: ["fuego heroico", "planta normal", ""] },
    maquina: { n: "Máquina", c: "#4c8c94", luz: ["#ffffff", "#60f0f8", "#c08030"], suena: "metal", apuro: "sobremarcha", pega: ["espiritu hielo tierra", "bestia agua electrico", ""], recibe: ["agua electrico tierra", "normal volador veneno cosmico", ""] },
    espiritu: { n: "Espíritu", c: "#6a58d8", luz: ["#e0ffff", "#60c8ff", "#5038b8"], suena: "sombra", genio: "huye", apuro: "llama_queda", pega: ["bestia heroico veneno", "maquina metal normal", ""], recibe: ["sombra cosmico", "normal veneno heroico", ""] },
  },
  habilidades: {
    terquedad: ["Terquedad", "Con poca vida, sus ataques de bestia pegan más."], sobremarcha: ["Sobremarcha", "Con poca vida, sus ataques de máquina pegan más."], llama_queda: ["Llama Queda", "Con poca vida, sus ataques de espíritu pegan más."],
    cuerpo_vapor: ["Cuerpo Vapor", "Los golpes físicos lo atraviesan y le hacen menos."], luz_lunar: ["Luz Lunar", "Junta luz de luna y se cura un poco cada turno."],
    concha_marea: ["Concha de Marea", "Con la mitad de la vida se encierra y recibe menos daño."], espejismo: ["Espejismo", "Sus reflejos confunden: a veces no le aciertan."],
  },
  condicion: () => true, nivel: (lv) => lv, especie: (id) => id, clima: () => null, dibujar: null, hablar: null, ve: null, marca: null,
};
