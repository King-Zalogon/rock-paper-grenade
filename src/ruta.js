// Caminos: busca cómo llegar de un lugar a otro cruzando mapas, puertas, escalones y hielo.
import { D } from "./data.js";
import { G } from "./core.js";
import { flag, has } from "./state.js";

export const DIR = { d: [0, 1], l: [-1, 0], r: [1, 0], u: [0, -1] };
const SOLO = new Set(["centro", "tienda"]); // interiores que comparten todas las ciudades
const DOORS = {}; // interior -> celda de afuera
function door(id) { if (!Object.keys(DOORS).length) for (const [k, m] of Object.entries(D.maps)) if (m.k === "out") for (const [x, y, to] of m.wp || []) if (!SOLO.has(to)) DOORS[to] = [k, x, y + 1]; return DOORS[id]; }

/** Celda a la que se llega caminando en d, o null. Cuenta arbustos y rocas que se pueden romper y el agua si hay tabla. */
export function next(w, [id, x, y], d) {
  const [dx, dy] = DIR[d]; let q = w.norm(id, x + dx, y + dy); if (!q) return null; let c = w.cell(...q); if (c === "#" || c === null || (c === "w" && !has("tabla"))) return null;
  const e = w.at(...q); if (e && !(e.n.s === "*arbusto" && has("machete")) && !(e.n.s === "*piedra" && has("pico")) && !e.n.mv) return null;
  if ("v<>".includes(c)) { if ({ v: "d", "<": "l", ">": "r" }[c] !== d) return null; q = w.norm(q[0], q[1] + dx, q[2] + dy); return q && !w.at(...q) && ".gc".includes(w.cell(...q) || "#") ? q : null; }
  while (c === "i") { const z = [q[0], q[1] + dx, q[2] + dy], k = w.cell(...z); if (k === "#" || k === null || w.at(...z)) break; q = z; c = k; } return q;
}
const inside = (t, [, x, y]) => x >= t.x && x < t.x + t.w && y >= t.y && y < t.y + t.h;
/** Camino más corto (lista de direcciones) hasta una celda que cumpla `goal`. o.near: sin cruzar puertas ni alejarse; o.best(celda) devuelve la distancia al destino para conformarse con lo más cercano. */
export function route(w, goal, o = {}) {
  const S = G.S, s = [S.map, S.x, S.y], key = (c) => c[0] + "," + c[1] + "," + c[2], prev = new Map([[key(s), null]]), Q = [s]; let bk = null, bd = o.best ? o.best(s) : 0;
  const path = (k) => { const out = []; while (prev.get(k)) { const [p, d] = prev.get(k); out.push(d); k = p; } return out.reverse(); };
  for (let h = 0; h < Q.length && h < (o.max || 1e6); h++) {
    const c = Q[h], ck = key(c); if (goal(c) && h) return path(ck);
    if (o.best) { const v = o.best(c); if (v < bd) { bd = v; bk = ck; } }
    for (const d of "udlr") {
      let n = next(w, c, d); if (!n) continue; if (o.near && n[0] === S.map && w.cell(...n) === "w" && !S.surf) continue;
      if (goal(n) && !prev.has(key(n))) { prev.set(key(n), [ck, d]); return path(key(n)); }
      const m = D.maps[n[0]], g = (m.wp || []).find((v) => v[0] === n[1] && v[1] === n[2]);
      if (g) { if (o.near || SOLO.has(g[2])) continue; if (g[2] === "@") { n = SOLO.has(n[0]) || n[0] === S.map ? S.door?.slice(0, 3) : door(n[0]); if (!n) continue; } else { const a = g[3] || D.maps[g[2]].sp.in; n = [g[2], a[0], a[1]]; } }
      if ((D.maps[n[0]].tg || []).some((t) => (t.sc === "puerta_liga" || t.sc === "alto_ruta") && inside(t, n) && !flag(t.no))) continue;
      const k = key(n); if (!prev.has(k)) { prev.set(k, [ck, d]); Q.push(n); }
    }
  }
  return bk ? path(bk) : null;
}
/** Destino descrito como "x,y" o como el `sc` (o id) de un personaje. Devuelve {e, goal}. */
export function target(map, what) {
  if (/^\d+,\d+$/.test(what)) { const [x, y] = what.split(",").map(Number); return { x, y, goal: (c) => c[0] === map && c[1] === x && c[2] === y }; }
  if (what === "*") return { goal: (c) => c[0] === map };
  const n = D.maps[map].np.find((n) => (n.sc || "").startsWith(what) || n.id === what); return { e: n, x: n.x, y: n.y, goal: (c) => c[0] === map && Object.values(DIR).some(([dx, dy]) => c[1] + dx === n.x && c[2] + dy === n.y) };
}
