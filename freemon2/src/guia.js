// Qué sigue en FreeMon 2. Los pueblos se recorren en cualquier orden: quien juega elige el rumbo y la guía lo acompaña.
import { G } from "./core.js";
import { D } from "./data.js";
import { flag } from "./state.js";
import { target } from "./ruta.js";
import { ask } from "./ui.js";
import { CASOS, IDS, VOCES, cuantas, eligio, luces } from "./casos.js";

const quien = {}; // pista -> [mapa, a quién o a qué ir]
const pista = (p) => { if (!quien[p]) for (const [id, m] of Object.entries(D.maps)) for (const n of m.np || []) if (n.p === p) quien[p] = [id, n.id || n.sc]; return quien[p]; };
const INICIO = [
  ["starter", "oficina", "inicial_", "Hablá con Inés y elegí a tu compañero en la mesa de la Oficina de Voces."], ["k0_ini", "cruce", "pues", "Hay lío en la plaza de Ciudad Cruce. Andá a ver qué pasó con el puesto de frutas."],
  ["k0_p", "cruce", "kr0", "Todos hablan del Kroki, pero nadie le preguntó. Acercate a mirarlo."], ["prologo", "cruce", "pues", "Contale al puestero lo que descubriste."], ["rival1", "cruce", "22,18", "Alguien te espera en el medio de la plaza."],
];
/** Pasos de cada pueblo: [bandera, mapa, destino, texto]. "P" son las pistas. */
const PASOS = {
  1: [["c1_ini", "raigal", "bento", "Andá al oeste, a Raigal. Buscá a Bento, que cuida el faro."], "P", ["c1_fin", "raigal", "bento", "Hablá con Bento sobre lo que encontraste."], ["k1", "tunel1", "ben", "Bento bajó al túnel del noroeste para apuntalar el pueblo. Ayudalo."], ["m1", "faro1", "luz1", "El faro de Raigal está abierto. Prendé la lámpara."]],
  2: [["c2_ini", "candil", "remo", "Andá al este, a Bahía Candil. Remo, el del faro, está cerca del muelle."], "P", ["far2", "gruta2", "fa1", "El cable de las lámparas violetas va a la gruta del norte. Seguilo."], ["c2_fin", "gruta2", "maquina2", "Decidí qué hacer con la máquina de la gruta."], ["k2", "candil", "remo", "Volvé con Remo. Se viene una tormenta."], ["m2", "faro2", "luz2", "El faro de Bahía Candil está abierto. Prendé la lámpara."]],
  3: [["c3_ini", "dinamo", "ohm", "Andá al sur, a Dínamo. La doctora Ohm está en la puerta de la usina."], "P", ["c3_pase", "dinamo", "ohm", "Mostrale a la doctora Ohm lo que encontraste."], ["c3_fin", "usina3", "cruz", "Entrá a la usina y averiguá quién se lleva la luz."], ["k3", "dinamo", "ohmb", "Hablá con la doctora Ohm, al lado de la usina."], ["m3", "faro3", "luz3", "El faro de Dínamo está abierto. Prendé la lámpara."]],
  4: [["c4_ini", "siestal", "lola", "Andá al norte, a Siestal. Casi todos duermen: buscá a alguien despierto."], "P", ["ing1", "siestal", "ing1", "Hacen falta menta y ají. La menta crece al sudeste del pueblo."], ["ing2", "siestal", "ing2", "Falta el ají. Crece al sudoeste del pueblo."], ["c4_pase", "siestal", "lola", "Llevale la menta y el ají a Lola."], ["c4_mel", "siestal", "mel", "Despertá a Melisa, en la puerta del vivero."], ["flo_ok", "vivero", "flo", "Un Floraculo gigante hace crecer todo en el vivero. Llegá hasta él."], ["k4", "siestal", "mel", "Decidí con Melisa qué hacer con el tónico."], ["m4", "faro4", "luz4", "La enredadera soltó la puerta del faro de Siestal. Prendé la lámpara."]],
  5: [["c5_ini", "murmullo", "sil", "Andá a Murmullo, pasando Raigal. Buscá al Hermano Silencio."], ["e1", "torre5b", "esp1", "Subí a la Torre de los Nombres. Leé las placas y hablá con los tres espíritus."], ["e2", "torre5b", "esp2", "Quedan espíritus por escuchar arriba, en la torre."], ["e3", "torre5b", "esp3", "Queda un espíritu por escuchar arriba, en la torre."], ["c5_fin", "torre5b", "sil2", "El Hermano Silencio subió a la torre. Hablá con él."], ["m5", "faro5", "luz5", "El faro de Murmullo está abierto. Prendé la lámpara."]],
  6: [["c6_ini", "tribunal", "juez", "Andá a isla Balanza, cruzando el mar desde Bahía Candil. Hay un juicio en el tribunal."], "P", ["c6_fin", "tribunal", "juez", "Tenés pruebas para defender al Dollfin. Volvé al tribunal."], ["k6", "tribunal", "juez", "El Juez Fiel te debe un duelo de honor: uno contra uno."], ["m6", "faro6", "luz6", "Sacaron el precinto del faro de Balanza. Prendé la lámpara."]],
  7: [["c7_ini", "fragua", "lina", "Andá a Fragua, pasando Dínamo. Buscá a Lina en la puerta de la fábrica."], "P", ["valvula", "fabrica", "fb1", "Las válvulas siguen adentro de la fábrica. Recuperalas."], ["c7_fin", "fragua", "lina", "Volvé con Lina y con los obreros. Hay que decidir qué pasa con la fábrica."], ["k7", "fragua", "lina", "Lina quiere medir tu temple."], ["m7", "faro7", "luz7", "El faro de Fragua está abierto. Prendé la lámpara."]],
  8: [["c8_ini", "ultima", "nah", "Andá a Última Luz, pasando Siestal. Buscá a Nahuel."], "P", ["c8_fin", "gruta8", "leg2", "Entrá a la gruta del pueblo y buscá a Lunaria."], ["k8", "ultima", "nah", "Contale a Nahuel lo que viste en la gruta."], ["m8", "faro8", "luz8", "Se derritió la cadena del faro. Prendé la lámpara."]],
  res: [["res_ini", "cruce", "al1", "Alma te espera frente a la Reserva, en Ciudad Cruce."], ["res_fin", "reserva", "am1", "Encontrá a Alma en el fondo de la Reserva."]],
  cero: [["cero_ini", "cruce", "guardia_cero", "El llavero de Amparo dice «Villa Cero». La entrada está al nordeste de Ciudad Cruce."], "P9", ["dro_visto", "cero", "leg3", "Hay algo enorme junto al cerro. Acercate."], ["cero_fin", "cero", "am9", "Amparo volvió a su pueblo. Hablá con Amparo."]],
  voto: [["fin", "asamblea", "amf", "La Asamblea está por votar la Ley de Separación. Entrá cuando quieras."]],
  alb: [["alb_fin", "origen2", "leg4", "Los ocho faros brillan. En Villa Cero se abrió la puerta de luz."]],
};
const NOMBRE = { res: "La Reserva", cero: "Villa Cero", voto: "La Asamblea", alb: "La puerta de luz" };
const paso = (k) => { for (const p of PASOS[k]) { if (p[0] === "P") { const n = p[1] ? 9 : k, c = CASOS[n]; if (cuantas(n) >= c.hacen) continue; const l = Object.keys(c.pistas).find((x) => !flag(`p${n}${x}`)), [map, what] = pista(n + l); return { f: `c${n}_v`, n: cuantas(n), map, what, t: c.busca, pista: true }; } if (!flag(p[0])) return { f: p[0], map: p[1], what: p[2], t: p[3] }; } return null; };
/** Lugares donde ahora mismo hay algo de la historia para hacer. */
export function rumbos() {
  const n = luces(), L = IDS.filter((k) => !flag("m" + k) && (k < 5 || flag("m" + (k - 4))));
  if (n >= 4 && !flag("res_fin")) L.unshift("res"); if (n >= 5 && flag("res_fin") && !flag("cero_fin")) L.unshift("cero"); if (flag("cero_fin") && !flag("fin")) L.unshift("voto"); if (flag("fin") && n === 8 && !flag("alb_fin")) L.unshift("alb"); return L;
}
const cartel = (k) => NOMBRE[k] || `${CASOS[k].en}: ${CASOS[k].n}`;
async function elegir() { const L = rumbos(), i = await ask("¿Adónde vamos?", [...L.map(cartel), "Después"]); if (i < 0 || i >= L.length) return false; G.S.rumbo = L[i]; return true; }
/** Próximo objetivo o null si no queda nada. Si hay varios lugares posibles y no se eligió ninguno, trae `elegir`. */
export function objective() {
  if (!G.S) return null; const p = INICIO.find(([f]) => !flag(f)); if (p) return { f: p[0], map: p[1], what: p[2], t: p[3] };
  const L = rumbos(); if (!L.length) return null; const k = L.includes(G.S.rumbo) ? G.S.rumbo : L.length === 1 ? L[0] : null; if (k) return paso(k);
  return { f: "rumbo" + luces() + L.length, map: "cruce", what: "22,18", t: luces() ? "Elegí tu próximo rumbo. Tocá «Ir» para ver adónde podés ir." : "Cuatro caminos y ocho faros apagados. Elegí por cuál empezar: tocá «Ir».", elegir };
}
export const objectiveTarget = (o) => target(o.map, o.what);

/** Recorrido completo para el jugador automático. `orden`: los pueblos en el orden en que se visitan; `letra`: qué pistas prefiere. */
export function plan(orden = IDS, letra = 0) {
  const de = (k) => PASOS[k].flatMap((p) => { if (p[0] !== "P") return [p]; const n = p[1] ? 9 : k, L = Object.keys(CASOS[n].pistas); return Array.from({ length: CASOS[n].hacen }, (_, i) => { const x = n + L[(i + letra) % L.length]; return ["p" + x, ...pista(x)]; }); });
  const L = [...INICIO]; orden.forEach((k, i) => { L.push(...de(k)); if (i === 3) L.push(...de("res")); if (i === Math.min(orden.length, 8) - 1 || (orden.voto === i + 1)) if (!L.some((p) => p[0] === "fin")) L.push(...de("cero"), ...de("voto")); }); if (orden.length === 8) L.push(...de("alb")); return L;
}

// ---------- Diario ----------
export function cuaderno() {
  const L = [...IDS, 9].filter((k) => flag(`c${k}_ini`) || (k === 9 && flag("cero_ini"))).map((k) => { const c = CASOS[k], e = eligio(k), P = Object.entries(c.pistas).filter(([l]) => flag(`p${k}${l}`)).map(([, [n]]) => n); return [`${c.en}: ${c.n}`, `${c.culpa}${P.length ? " Lo que vimos: " + P.join(" ") : e ? "" : " " + c.busca}${e ? " Al final: " + c.d[e - 1] : ""}`]; });
  if (luces()) L.push(["Lo que dicen los faros", IDS.filter((k) => flag("m" + k)).map((k) => VOCES[k]).join(" ")]); return { tab: "CASOS", vacio: "Todavía no hay casos anotados. La primera página siempre cuesta.", cuenta: `${luces()} de 8 faros`, L };
}
export const elegido = () => [...(G.S.casos || [])].reverse().filter(eligio).map((k) => `${CASOS[k].en}: ${CASOS[k].d[eligio(k) - 1].replace(/\.$/, "")}`);
