// Encargos de Austra: pedidos opcionales de la gente, con premio.
import { itemInfo } from "./data.js";
import { G } from "./core.js";
import { flag, give, take } from "./state.js";
import { jingle, sfx } from "./audio.js";
import { say, yes } from "./ui.js";

/**
 * tipo: "especie" (tener a `que` registrada), "objeto" (entregar n de `que`), "vencer" (debilitar o atrapar n del tipo `que`),
 * "alfa" (vencer o atrapar n alfas), "impulso" (usarlo n veces), "guardia" (resistir n golpes anunciados), "vistas" (n especies vistas).
 */
export const ENCARGOS = {
  mora: { n: "Mora", en: "Ciudad Cruce", t: "Un silbido con alas", pide: "Mora quiere conocer un Flacono. Vive en el Camino de la Costa.", tipo: "especie", que: "flacono", c: 1, premio: { supercapsula: 3, pocion: 3 }, hola: "Mora: ¿Vos sos de la Oficina de Voces? ¿Y hablás con todos?|¿Me traés noticias de un Flacono? Dicen que silba.", fin: "Mora: ¡Silbó! ¡Me silbó a mí! ¿Qué dijo? No importa. Yo entendí.", luego: "Mora: Estoy aprendiendo a silbar. Mi mamá no está contenta." },
  dora: { n: "Dora", en: "Ciudad Cruce", t: "Remedios de abuela", pide: "Dora necesita 2 antídotos. Los venden en la tienda.", tipo: "objeto", que: "antidoto", c: 2, premio: { revivir: 2 }, plata: 600, hola: "Dora: El Vamporm de mi balcón mordió al cartero. El cartero mordió al Vamporm. Están verdes los dos.|¿Me traés dos antídotos?", fin: "Dora: Uno para cada uno. Ahora toman la leche juntos. No pregunto más.", luego: "Dora: El cartero viene más seguido. Me parece que extraña al Vamporm." },
  teo2: { n: "Teo", en: "Ciudad Cruce", t: "Los que brillan existen", pide: "Teo dice que hay FreeMon enormes con el piso dorado. Vencé o atrapá a uno.", tipo: "alfa", c: 1, premio: { supercapsula: 5, caramelo: 1 }, hola: "Teo: ¿Viste los FreeMon alfa? ¡Son gigantes! Mi abuelo dice que antes uno les pedía permiso para pasar.|¿Te animás a cruzarte con uno?", fin: "Teo: ¿Y le pediste permiso? ...Bueno, la próxima.", luego: "Teo: Yo voy a medir dos metros. Ya empecé." },
  simon: { n: "Simón", en: "Raigal", t: "Toc, toc", pide: "Simón quiere dibujar a los que viven abajo. Enfrentá a 4 FreeMon de tierra y contale cómo son.", tipo: "vencer", que: "tierra", c: 4, premio: { p_tierra: 1, superpocion: 2 }, hola: "Simón: Quiero dibujar a los de abajo, pero no salen. ¿Te cruzás con cuatro de tierra y me contás cómo son?", fin: "Simón: ¿Así de grandes las manos? Con razón sostienen todo.", luego: "Simón: Pegué los dibujos en el piso, así los ven ellos." },
  bruma: { n: "Bruma", en: "Murmullo", t: "Sombras de más", pide: "Bruma pide calmar a 5 FreeMon de sombra de la zona.", tipo: "vencer", que: "sombra", c: 5, premio: { caramelo: 2, capsula_noche: 5 }, hola: "Bruma: Sin faro, las sombras se amontonan en mi ventana. No son malas, pero roncan. ¿Calmás a cinco?", fin: "Bruma: Anoche dormí. Una sombra me tapó con la frazada.", luego: "Bruma: Les puse nombre. Todas se llaman Marta." },
  perla: { n: "Perla", en: "Bahía Candil", t: "Lo que se llevó la marea", pide: "Perla perdió la perla de su anillo. Conseguile una.", tipo: "objeto", que: "perla", c: 1, premio: { masvida: 1, superpocion: 3 }, hola: "Perla: Me llamo Perla, tenía una perla y se me cayó la perla. No te rías.|¿Me conseguís otra?", fin: "Perla: ¡Divina! Ahora soy Perla otra vez. Ayer era una señora con un anillo vacío.", luego: "Perla: El mar siempre devuelve. A veces devuelve de más." },
  nelida: { n: "Nélida", en: "Isla Balanza", t: "Las que alumbran abajo", pide: "Nélida quiere volver a ver un Fluoresfin. Nadan en el Paso de las Boyas.", tipo: "especie", que: "fluoresfin", c: 1, premio: { p_trueno: 1, ultracapsula: 3 }, hola: "Nélida: Cuando era chica el mar tenía luces abajo. Eran los Fluoresfin. ¿Me mostrás uno en tu FreeDex?", fin: "Nélida: Ahí está. Igualito. La que cambió soy yo.", luego: "Nélida: Hoy bajé hasta la orilla. Hacía seis años que no bajaba." },
  chispa: { n: "Emi", en: "Dínamo", t: "Energía que se mide", pide: "Emi quiere medir el Impulso. Usalo 5 veces en combate.", tipo: "impulso", c: 5, premio: { carburante: 1, eter: 2 }, hola: "Emi: Mi antena capta cuando un FreeMon da todo. Usá el Impulso cinco veces y te digo a qué suena.", fin: "Emi: ¡Suena a gente cantando en un colectivo! Desafinan todos.", luego: "Emi: Quiero ser ingeniera. O colectivera. O las dos." },
  tuerca: { n: "Tuca", en: "Fragua", t: "Una tuerca con carácter", pide: "Tuca quiere conocer un Boltnu. Hay en la Pampa Larga.", tipo: "especie", que: "boltnu", c: 1, premio: { p_metal: 1, ultracapsula: 5 }, hola: "Tuca: Acá se llevaron a los Boltnu porque explotó el horno. ¡Pero si duermen en la caja de herramientas! ¿Me mostrás uno?", fin: "Tuca: ¡Mirá la rosca que tiene! Este no rompe nada. Este arregla.", luego: "Tuca: Le guardé una caja vacía, por si viene." },
  siesta: { n: "Lucho", en: "Siestal", t: "Aguantar despierto", pide: "Lucho quiere aprender a aguantar. Bloqueá 4 golpes anunciados en guardia.", tipo: "guardia", c: 4, premio: { hierro: 2, caramelo: 2 }, hola: "Lucho: Dormí nueve días. ¡Nueve! Me perdí mi cumpleaños. Quiero aprender a aguantar.|¿Te cubrís de cuatro golpes fuertes y me contás cómo se hace?", fin: "Lucho: ¿Se respira y se planta uno? Voy a probar con la clase de matemática.", luego: "Lucho: Festejamos el cumpleaños de nuevo. Cumplí los mismos." },
  mufla: { n: "Mateo", en: "Última Luz", t: "Bola de nieve con dueño", pide: "La bufanda de Mateo se fue caminando. Era un Nevín: atrapá uno.", tipo: "especie", que: "nevin", c: 1, premio: { p_hielo: 1, calcio: 1 }, hola: "Mateo: Le puse mi bufanda a una bola de nieve. ¡Y se fue! ¿La encontrás?", fin: "Mateo: ¡Era un Nevín! Que se quede la bufanda. Le queda mejor.", luego: "Mateo: Ahora dejo bufandas en la puerta. A la mañana no hay ninguna." },
};
const st = (id) => (G.S.enc ||= {})[id];
/** Cuánto lleva hecho. */
export function progress(id) { const q = ENCARGOS[id], S = G.S; return Math.min(q.c, q.tipo === "especie" ? (S.dex.own[q.que] ? 1 : 0) : q.tipo === "objeto" ? S.bag[q.que] || 0 : q.tipo === "vistas" ? Object.keys(S.dex.seen).length : st(id)?.n || 0); }
export const ready = (id) => st(id)?.s === 1 && progress(id) >= ENCARGOS[id].c;
/** Signo que se ve sobre la cabeza: "!" si hay encargo nuevo, "?" si está para cobrar. */
export function mark(sc) { const id = sc?.startsWith("enc_") ? sc.slice(4) : null; if (!id || !flag("starter")) return null; const s = st(id); return !s ? "!" : s.s === 1 && ready(id) ? "?" : null; }
/** Avisa algo que pasó en un combate y suma en los encargos activos. */
export function count(tipo, que, n = 1) {
  for (const [id, q] of Object.entries(ENCARGOS)) { const s = st(id); if (s?.s !== 1 || q.tipo !== tipo || (q.que && !que?.includes(q.que))) continue; const a = s.n || 0; s.n = Math.min(q.c, a + n); if (a < q.c && s.n >= q.c) G.world?.toast(`Encargo listo: ${q.t}`); }
}
export async function talk(id) {
  const q = ENCARGOS[id], s = st(id); if (!flag("starter")) return say(q.luego); if (s?.s === 2) return say(q.luego);
  if (!s) { await say(q.hola); if (!ready(id) && !await yes(`Encargo: ${q.t}. ¿Lo aceptás?`)) return say(`${q.n}: Bueno, si cambiás de idea estoy acá.`); G.S.enc[id] = { s: 1, n: 0 }; sfx("sube"); if (progress(id) < q.c) return say(`Anotaste el encargo en el Diario.|${q.pide}`); }
  if (!ready(id)) return say(`${q.pide}|Van ${progress(id)} de ${q.c}.`);
  if (q.tipo === "objeto") take(q.que, q.c); G.S.enc[id].s = 2; await say(q.fin); for (const [k, n] of Object.entries(q.premio)) give(k, n); if (q.plata) G.S.money = Math.min(999999, G.S.money + q.plata); jingle("objeto");
  await say(`¡{J} recibió ${[...Object.entries(q.premio).map(([k, n]) => (n > 1 ? n + " × " : "") + itemInfo(k).n), ...(q.plata ? [`$${q.plata}`] : [])].join(", ")}!`);
}
export const total = () => [Object.values(G.S.enc || {}).filter((s) => s.s === 2).length, Object.keys(ENCARGOS).length];
