// Datos del juego: tipos, naturalezas, habilidades, objetos y carga de los JSON.
import { JUEGO } from "./juego.js";

export const TYPES = {
  normal: ["Normal", "#9a9a80"], fuego: ["Fuego", "#e8642c"], agua: ["Agua", "#4a86e8"], planta: ["Planta", "#4fae48"], electrico: ["Eléctrico", "#dcb21e"], hielo: ["Hielo", "#63c3cf"],
  heroico: ["Heroico", "#c03c38"], veneno: ["Veneno", "#a04cb0"], tierra: ["Tierra", "#b08a48"], volador: ["Volador", "#8f90e0"], cosmico: ["Cósmico", "#e85a90"], sombra: ["Sombra", "#5e4a72"], metal: ["Metal", "#8a93a6"],
};
for (const [t, o] of Object.entries(JUEGO.tipos)) TYPES[t] = [o.n, o.c]; // tipos propios de este juego
export const TYPE_IDS = Object.keys(TYPES);

// Ataque -> [supereficaz, poco eficaz, sin efecto]
const CHART = {
  normal: ["", "metal tierra", "sombra"], fuego: ["planta hielo metal", "fuego agua tierra", ""], agua: ["fuego tierra", "agua planta", ""],
  planta: ["agua tierra", "fuego planta veneno volador metal", ""], electrico: ["agua volador", "electrico planta", "tierra"], hielo: ["planta tierra volador", "fuego agua hielo metal", ""],
  heroico: ["normal hielo metal sombra", "veneno volador cosmico", ""], veneno: ["planta heroico", "veneno tierra sombra", "metal"], tierra: ["fuego electrico veneno metal", "planta heroico", "volador"],
  volador: ["planta heroico", "electrico metal tierra", ""], cosmico: ["heroico veneno", "cosmico metal", "sombra"], sombra: ["cosmico sombra", "heroico metal", "normal"], metal: ["hielo tierra", "fuego agua electrico metal", ""],
};
for (const [t, o] of Object.entries(JUEGO.tipos)) { CHART[t] = o.pega; o.recibe.forEach((l, i) => l && l.split(" ").forEach((a) => { CHART[a] = CHART[a].map((x, k) => k === i ? `${x} ${t}`.trim() : x); })); }
const EFF = {};
for (const a of TYPE_IDS) {
  EFF[a] = Object.fromEntries(TYPE_IDS.map((t) => [t, 1]));
  CHART[a].forEach((l, i) => l && l.split(" ").forEach((t) => { EFF[a][t] = [2, 0.5, 0][i]; }));
}
export const effect = (atk, types) => types.reduce((m, t) => m * EFF[atk][t], 1);

export const STATS = ["PS", "Ataque", "Defensa", "At. Esp.", "Def. Esp.", "Velocidad"];
export const NATURES = [
  ["Fuerte"], ["Huraña", 1, 2], ["Audaz", 1, 5], ["Firme", 1, 3], ["Pícara", 1, 4], ["Osada", 2, 1], ["Dócil"], ["Plácida", 2, 5], ["Agitada", 2, 3], ["Floja", 2, 4], ["Miedosa", 5, 1], ["Activa", 5, 2], ["Seria"],
  ["Alegre", 5, 3], ["Ingenua", 5, 4], ["Modesta", 3, 1], ["Afable", 3, 2], ["Mansa", 3, 5], ["Tímida"], ["Alocada", 3, 4], ["Serena", 4, 1], ["Amable", 4, 2], ["Grosera", 4, 5], ["Cauta", 4, 3], ["Rara"],
];
export const ABILITIES = {
  mar_llamas: ["Mar Llamas", "Con poca vida, sus ataques de fuego pegan más."], torrente: ["Torrente", "Con poca vida, sus ataques de agua pegan más."], espesura: ["Espesura", "Con poca vida, sus ataques de planta pegan más."],
  estatica: ["Estática", "Puede paralizar a quien lo toca."], cuerpo_gelido: ["Cuerpo Gélido", "Puede congelar a quien lo toca."], agallas: ["Agallas", "Con un problema de estado, su ataque sube."],
  punto_toxico: ["Punto Tóxico", "Puede envenenar a quien lo toca."], robustez: ["Robustez", "Con la vida completa, aguanta cualquier golpe."], vista_lince: ["Vista Lince", "No pierde precisión y pega más críticos."],
  sincronia: ["Sincronía", "Contagia sus problemas de estado al rival."], intimidacion: ["Intimidación", "Al entrar, baja el ataque del rival."], cuerpo_puro: ["Cuerpo Puro", "El rival no puede bajarle las características."], fuga: ["Fuga", "Siempre puede escapar y no lo derriban los retrocesos."], ...JUEGO.habilidades,
};
export const STATUS = { brn: ["QUE", "#e8642c", "se quemó"], psn: ["VEN", "#a04cb0", "se envenenó"], tox: ["TÓX", "#7c2c94", "se envenenó gravemente"], par: ["PAR", "#c8a010", "quedó paralizado"], slp: ["DOR", "#808080", "se durmió"], frz: ["CON", "#50b0c8", "se congeló"] };

// k: bolsillo (bola, cura, util, disco, clave)  p: precio  u: efecto
const I = (n, k, p, d, u = {}) => ({ n, k, p, d, u });
export const ITEMS = {
  capsula: I("Cápsula", "bola", 200, "Sirve para atrapar FreeMon salvajes.", { ball: 1 }), supercapsula: I("Supercápsula", "bola", 600, "Atrapa mejor que una cápsula común.", { ball: 1.5 }),
  ultracapsula: I("Ultracápsula", "bola", 1200, "Una cápsula de altísimo rendimiento.", { ball: 2 }), capsula_maestra: I("Cápsula Maestra", "bola", 0, "Atrapa a cualquier FreeMon salvaje sin fallar.", { ball: 999 }),
  capsula_red: I("Cápsula Red", "bola", 1000, "Ideal para FreeMon de agua o volador.", { ball: 1, types: ["agua", "volador"], x: 3 }), capsula_noche: I("Cápsula Noche", "bola", 1000, "Rinde mucho más dentro de cuevas y torres.", { ball: 1, cave: 3 }),
  pocion: I("Poción", "cura", 300, "Recupera 20 PS.", { hp: 20 }), superpocion: I("Superpoción", "cura", 700, "Recupera 60 PS.", { hp: 60 }), hiperpocion: I("Hiperpoción", "cura", 1200, "Recupera 150 PS.", { hp: 150 }), pocion_max: I("Poción Máxima", "cura", 2500, "Recupera todos los PS.", { hp: 9999 }),
  antidoto: I("Antídoto", "cura", 100, "Cura el veneno.", { st: ["psn", "tox"] }), quemadura: I("Antiquemar", "cura", 200, "Cura las quemaduras.", { st: ["brn"] }), antiparalisis: I("Antiparálisis", "cura", 200, "Cura la parálisis.", { st: ["par"] }),
  despertar: I("Despertador", "cura", 200, "Despierta a un FreeMon dormido.", { st: ["slp"] }), descongelar: I("Antihielo", "cura", 200, "Descongela a un FreeMon.", { st: ["frz"] }), curatotal: I("Cura Total", "cura", 600, "Cura cualquier problema de estado.", { st: ["psn", "tox", "brn", "par", "slp", "frz"] }),
  revivir: I("Revivir", "cura", 1500, "Reanima a un FreeMon debilitado con la mitad de los PS.", { rev: 0.5 }), revivir_max: I("Revivir Máximo", "cura", 4000, "Reanima a un FreeMon debilitado con todos los PS.", { rev: 1 }),
  eter: I("Éter", "cura", 1200, "Recupera 10 PP de cada ataque.", { pp: 10 }), elixir: I("Elixir", "cura", 3000, "Recupera todos los PP.", { pp: 99 }),
  repelente: I("Repelente", "util", 350, "Aleja a los FreeMon salvajes más débiles durante 150 pasos.", { rep: 150 }), superrepelente: I("Superrepelente", "util", 600, "Aleja a los FreeMon salvajes más débiles durante 300 pasos.", { rep: 300 }),
  cuerda: I("Cuerda Huida", "util", 550, "Te saca de una cueva al instante.", { rope: 1 }), caramelo: I("Caramelo Raro", "util", 0, "Sube un nivel a un FreeMon.", { lv: 1 }),
  masvida: I("Más Vida", "util", 5000, "Mejora los PS de un FreeMon.", { ev: 0 }), proteina: I("Proteína", "util", 5000, "Mejora el Ataque de un FreeMon.", { ev: 1 }), hierro: I("Hierro", "util", 5000, "Mejora la Defensa de un FreeMon.", { ev: 2 }),
  calcio: I("Calcio", "util", 5000, "Mejora el Ataque Especial de un FreeMon.", { ev: 3 }), zinc: I("Zinc", "util", 5000, "Mejora la Defensa Especial de un FreeMon.", { ev: 4 }), carburante: I("Carburante", "util", 5000, "Mejora la Velocidad de un FreeMon.", { ev: 5 }),
  p_fuego: I("Piedra Fuego", "util", 2100, "Hace evolucionar a ciertas especies.", { evo: 1 }), p_agua: I("Piedra Agua", "util", 2100, "Hace evolucionar a ciertas especies.", { evo: 1 }), p_hoja: I("Piedra Hoja", "util", 2100, "Hace evolucionar a ciertas especies.", { evo: 1 }),
  p_trueno: I("Piedra Trueno", "util", 2100, "Hace evolucionar a ciertas especies.", { evo: 1 }), p_hielo: I("Piedra Hielo", "util", 2100, "Hace evolucionar a ciertas especies.", { evo: 1 }), p_metal: I("Piedra Metal", "util", 2100, "Hace evolucionar a ciertas especies.", { evo: 1 }), p_tierra: I("Piedra Tierra", "util", 2100, "Hace evolucionar a ciertas especies.", { evo: 1 }),
  perla: I("Perla", "util", 3000, "Brilla mucho. Se vende bien.", { sell: 1 }), pepita: I("Pepita", "util", 10000, "Oro puro. Se vende carísima.", { sell: 1 }), fosil: I("Fósil Antiguo", "clave", 0, "Una criatura de hace millones de años. En algún instituto sabrán qué hacer."),
  dex: I("FreeDex", "clave", 0, "Registra a todos los FreeMon que ves y atrapás."), mapa: I("Mapa", "clave", 0, "El mapa de toda la región.", { map: 1 }), machete: I("Machete", "clave", 0, "Corta los arbustos que tapan el camino. Se usa solo al hablarle al arbusto."),
  pico: I("Pico", "clave", 0, "Rompe las rocas agrietadas. Se usa solo al hablarle a la roca."), tabla: I("Tabla", "clave", 0, "Para navegar sobre el agua. Se usa solo al hablarle al agua."), cana: I("Caña", "clave", 0, "Para pescar mirando al agua.", { rod: 1 }),
  silbato: I("Silbato Alado", "clave", 0, "Llama a un FreeMon volador que te lleva a cualquier ciudad visitada.", { fly: 1 }), pase: I("Pase de la Liga", "clave", 0, "Prueba que tenés las ocho medallas."), repartir: I("Repartidor", "clave", 0, "Todo el equipo recibe parte de la experiencia.", { share: 1 }),
  reliquia_sol: I("Reliquia del Sol", "clave", 0, "Está tibia. Algo en el Monte Brasa la reconoce."), reliquia_luna: I("Reliquia de la Luna", "clave", 0, "Está fría. Algo en la Gruta Escarcha la reconoce."), medallon: I("Medallón", "clave", 0, "Duplica el dinero que ganás en los combates."), carta: I("Carta", "clave", 0, "Una carta de la profesora Ceibo."),
};
Object.assign(ITEMS, JUEGO.objetos); // objetos propios de este juego
export const itemInfo = (id) => id.startsWith("tm:") ? { n: "Disco " + D.moves[id.slice(3)].n, k: "disco", p: 3000, d: "Enseña " + D.moves[id.slice(3)].n + ". No se gasta.", u: { tm: id.slice(3) } } : ITEMS[id];
export const POCKETS = [["cura", "Cura"], ["bola", "Cápsulas"], ["util", "Objetos"], ["disco", "Discos"], ["clave", "Clave"]];

export const D = { species: [], byId: {}, moves: {}, tms: [], maps: {}, meta: {} };
export function setData(d) { Object.assign(D, d); D.byId = Object.fromEntries(D.species.map((s) => [s.id, s])); }
export const sp = (id) => D.byId[id];
