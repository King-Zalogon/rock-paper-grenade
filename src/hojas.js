// Hojas de las criaturas con dibujos propios (assets/criaturas): cada una se baja la primera vez que hace falta, no al abrir el juego.
// Mientras llega, o si no llega, se ve su miniatura (assets/minivivas.png, que sí está desde el principio) agrandada y deformada por código.
import { G, IMG, imagen } from "./core.js";
import { VIVOS } from "./vivos.js";

const PAUSA = 8000, pedidas = new Map(); // id -> { p: promesa, no: cuándo falló }
const clave = (id) => `criaturas/${id}`;
function pedir(id) {
  const q = pedidas.get(id); if (q && (!q.no || Date.now() - q.no < PAUSA)) return q.p; // si falló, se vuelve a probar al rato
  const n = { no: 0 }; n.p = imagen(clave(id)).catch(() => { n.no = Date.now(); }); pedidas.set(id, n); return n.p;
}
/** Datos de sus dibujos propios si la hoja ya está; si falta, la pide y no devuelve nada. */
export function viva(id) { const v = VIVOS[id]; if (!v || IMG[clave(id)]) return v; if (!G.nodraw) pedir(id); }
/** Pide las hojas de estas criaturas y espera a que estén, como mucho `ms`: sin conexión el juego sigue con las miniaturas. */
export async function traer(ids, ms = 2500) {
  const L = [...new Set(ids)].filter((id) => VIVOS[id] && !IMG[clave(id)]); if (!L.length || G.nodraw) return;
  await Promise.race([Promise.all(L.map(pedir)), new Promise((r) => setTimeout(r, ms))]);
}
