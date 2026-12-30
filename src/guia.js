// La historia paso a paso: qué sigue, dónde es y las páginas de la Bitácora de Inés.
import { G } from "./core.js";
import { flag, picked } from "./state.js";
import { target } from "./ruta.js";

// [bandera que se enciende al cumplirlo, mapa, destino ("x,y", personaje o "*"), objetivo que se muestra]
export const PLAN = [
  ["starter", "lab", "inicial_", "Elegí a tu primer FreeMon en el laboratorio de Ceibo."], ["rival1", "lab", "6,9", "Salí del laboratorio."],
  ["repartir", "sauce2", "regalo_repartir", "Pasá por Villa Sauce: en una casa regalan un Repartidor."], ["bosque_ok", "bosque", "10,5", "Buscá a Tilo en el Bosque Susurro. Conocía a Inés."],
  ["m1", "gim1", "lider1", "Ganale a Roco: su medalla ilumina la Bitácora."], ["machete", "roble2", "machete", "El hachero de Ciudad Roble tiene algo para vos."], ["rival2", "ruta3", "13,14", "Seguí hacia el mar por la Ruta 3."],
  ["m2", "gim2", "lider2", "Desafiá al capitán Marino en Puerto Coral."], ["cana", "coral", "cana", "Un pescador de Puerto Coral regala su caña."], ["tunel_ok", "tunel", "26,5", "Cruzá el Túnel Eco. Umbra busca algo ahí adentro."],
  ["usina_ok", "usina", "vera2", "Ciudad Voltaje está a oscuras. Entrá a la usina."], ["m3", "gim3", "lider3", "Hay luz otra vez: desafiá al Dr. Voltio."], ["m4", "gim4", "lider4", "Ganale a Flora en Villa Jacarandá."], ["tabla", "jaca1", "tabla", "El surfista de Jacarandá te debe una tabla."],
  ["rival3", "torre2", "6,14", "Subí a la Torre del Recuerdo, en Pueblo Bruma."], ["torre_ok", "torre3", "10,9", "Ayudá a Elvira en la cima de la torre."], ["m5", "gim5", "lider5", "Desafiá a Elvira en su gimnasio."],
  ["hq_ok", "hq3", "10,9", "Cruzá el mar y entrá a Umbra Energía, en Ciudad Forja."], ["m6", "gim6", "lider6", "Ganale a Acerina, líder de Forja."], ["mingdyn_ok", "volcan", "mingdyn", "Llevá la Reliquia del Sol al Monte Brasa y despertá a Solumbre."],
  ["m7", "gim7", "lider7", "Desafiá a Nieves en Villa Nevada."], ["lunight_ok", "gruta", "lunight", "Llevá la Reliquia de la Luna a la Gruta Escarcha y despertá a Lunaria."], ["vera3", "templo", "vera3", "El cielo se apaga. Subí al Templo del Eclipse."],
  ["templo_ok", "templo", "14,5", "Frená a Nox antes de que rompa la puerta."], ["m8", "gim8", "lider8", "Ganá la última medalla con el maestro Astor."], ["rival4", "ruta10", "rival4", "Andá hacia la Calle Victoria por la Ruta 10."], ["drokoro_ok", "victoria2", "drokoro", "Algo ruge en la Calle Victoria. Si te animás, miralo de cerca."],
  ["@meseta", "meseta", "13,20", "Subí a la Meseta de la Liga."], ["elite1_ok", "liga1", "elite1", "Entrá a la Liga y ganale a Titán."], ["elite2_ok", "liga2", "elite2", "Ganale a Ponzoña."], ["elite3_ok", "liga3", "elite3", "Ganale a Céfiro."], ["elite4_ok", "liga4", "elite4", "Ganale a Ígnea."],
  ["campeon_ok", "liga5", "campeon", "¡El último combate de la Liga!"], ["campeon", "fama", "4,6", "Entrá al Salón de la Fama."], ["yiinaang_ok", "origen", "yiinaang", "Inés te espera en la Cueva del Origen, en la isla de la Ruta 7."],
];
export const done = (f) => f[0] === "@" ? !!G.S.visited[f.slice(1)] : flag(f);
/** Próximo objetivo de la historia: {f, map, what, t} o null si ya se terminó. */
export function objective() {
  const S = G.S; if (!S) return null; if (flag("campeon") && (flag("yiinaang_ok") || flag("fin"))) return null; const liga = /^(elite\d|campeon_ok|campeon)$/;
  const L = flag("campeon") ? [PLAN.at(-1)] : PLAN; const p = L.find(([f]) => !done(f) && !(f === "drokoro_ok") && !(liga.test(f) && f !== "elite1_ok" && f !== "campeon" && !flag("elite1_ok"))); return p && { f: p[0], map: p[1], what: p[2], t: p[3] };
}
export const objectiveTarget = (o) => target(o.map, o.what);

// Cada medalla ilumina una página en blanco
export const PAGES = [
  ["La Bitácora de Inés", "{J}: si encontraste esto, está en blanco, ya sé. Es tinta de faro: solo se lee con la luz justa. ¿Te acordás de nuestro juego de las linternas? Bueno. Jugá."],
  ["Día 1", "Zarpamos en el Alba a dibujar el borde del eclipse. La capitana Vera dice que el mar no tiene bordes. Le aposté una cena."],
  ["Día 9", "El faro de la isla nos guía. Tres destellos cortos y uno largo: quiere decir «volvé a casa». Lo inventamos nosotros en la ventana, ¿te acordás?"],
  ["Día 14", "En Voltaje subió un pasajero: el señor Nox, con su hija Alma. Ella les habla a los FreeMon como si fueran vecinos. Él no la pierde de vista ni un segundo."],
  ["Día 20", "Ya entendí el mapa. Solumbre abre el día y Lunaria lo cierra. Cuando se cruzan, entre los dos queda una puerta. Dura lo que dura un eclipse."],
  ["Día 23", "Empezó. El cielo es violeta y no hay viento. Alma vio algo del otro lado y corrió. Fui a buscarla. El faro... ¿por qué apagaron el faro?"],
  ["Sin día", "Estamos bien, las dos. Acá siempre es el mismo minuto. Alma tiene frío y pregunta por su papá. Escribo porque el cuaderno sigue teniendo dos lados."],
  ["Sin día", "Alguien está leyendo, lo noto en el papel. Si sos vos, {J}: que no fuercen la puerta. Si la rompen, por el agujero entra la noche entera."],
  ["Sin día", "No se abre a los golpes. Se abre con los dos guardianes despiertos, una cueva muy vieja y alguien que nos llame por el nombre. Ganate el permiso de entrar. Te espero, {J}."],
];
/** Páginas ya legibles. */
export const pages = () => !flag("dex") ? 0 : 1 + [1, 2, 3, 4, 5, 6, 7, 8].filter((k) => flag("m" + k)).length;
/** La segunda hoja del Diario: nombre, qué dice vacía, cuánto falta y las páginas [título, texto]. */
export const cuaderno = () => ({ tab: "BITÁCORA", vacio: "Todavía no tenés la Bitácora.", cuenta: `${pages()} de 9`, L: PAGES.slice(0, pages()) });
/** Frases que resumen las decisiones tomadas, para el Diario. */
export const elegido = () => [flag("d_beto") && (picked("d_beto") === 1 ? "Dejaste ir a Beto" : "Beto devolvió todo"), flag("d_torre") && (picked("d_torre") === 1 ? "Calmaste a los espíritus" : "Corriste tras Vera"), flag("d_nox") && (picked("d_nox") === 1 ? "Entendiste a Nox" : "Le dijiste que no a Nox")].filter(Boolean);
