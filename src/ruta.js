// Caminos: busca cómo llegar de un lugar a otro cruzando mapas, puertas, escalones y hielo.
import { D } from "./data.js";
import { G } from "./core.js";
import { flag, has } from "./state.js";

export const DIR = { d: [0, 1], l: [-1, 0], r: [1, 0], u: [0, -1] };
const SOLO = new Set(["centro", "tienda"]); // interiores que comparten todas las ciudades
const DOORS = {}; // interior -> celda de afuera
function door(id) { if (!Object.keys(DOORS).length) for (const [k, m] of Object.entries(D.maps)) if (m.k === "out") for (const [x, y, to] of m.wp || []) if (!SOLO.has(to)) DOORS[to] = [k, x, y + 1]; return DOORS[id]; }

export const DIAG = { ul: [-1, -1], ur: [1, -1], dl: [-1, 1], dr: [1, 1] };
export const DIR8 = { ...DIR, ...DIAG };
const EIGHT = Object.keys(DIR8), CROSS = Object.keys(DIR), WALK = ".gcs";
/** ¿Se puede ir en diagonal? La esquina y las dos celdas de al lado tienen que estar libres. `walk(celda)` dice si una celda sirve. */
export function diagonal(w, [id, x, y], d, walk) {
  const [dx, dy] = DIAG[d], q = w.norm(id, x + dx, y + dy), a = w.norm(id, x + dx, y), b = w.norm(id, x, y + dy); return q && a && b && walk(q) && walk(a) && walk(b) ? q : null;
}

// ---------- Acertijos: barreras, botones, placas, flores y piedras que se empujan ----------
export const BELT = { 1: "u", 2: "d", 3: "l", 4: "r" }, SPIN = { 5: "u", 6: "d", 7: "l", 8: "r" };
/** ¿Queda un acertijo sin resolver en este mapa? */
export const puzzling = (id) => !!D.maps[id].bt && !(D.maps[id].pf && flag(D.maps[id].pf));
/** Estado de un acertijo: {t: colores cambiados con botones, b: posiciones "x,y" de las piedras, f: flores abiertas "x,y"}. */
export function opens(id, st, col) {
  const B = D.maps[id].bt || []; if (col === "f") return B.every(([x, y, k]) => k !== "f" || st.f.includes(`${x},${y}`));
  const P = B.filter(([, , k, c]) => k === "p" && c === col); return P.length ? P.every(([x, y]) => st.b.includes(`${x},${y}`)) : st.t.includes(col);
}
export const closed = (id, st, n) => opens(id, st, n.col) === !!n.inv;
const pack = (st) => [...st.t].sort().join("") + "|" + [...st.b].sort().join(";") + "|" + [...st.f].sort().join(";");
/** Qué hace una celda especial al pisarla. Cambia `st` y devuelve qué pasó. */
export function press(id, x, y, st) {
  const p = (D.maps[id].bt || []).find((q) => q[0] === x && q[1] === y); if (!p || p[2] === "p") return null;
  if (p[2] === "b") { st.t = st.t.includes(p[3]) ? st.t.filter((c) => c !== p[3]) : [...st.t, p[3]]; return "b"; }
  const k = `${x},${y}`; if (opens(id, st, "f")) return null; if (st.f.includes(k)) { st.f = []; return "x"; } st.f = [...st.f, k]; return "f";
}
/** ¿Hasta dónde rueda una piedra empujada a (x, y)? Solo a piso libre, no a los pasillos con encuentros. */
export const rolls = (w, id, x, y, st) => { const m = D.maps[id]; return ".s".includes(w.cell(id, x, y) || "#") && !w.at(id, x, y, true) && !st.b.includes(`${x},${y}`) && !(m.wp || []).some((g) => g[0] === x && g[1] === y) && !(m.bt || []).some((q) => q[0] === x && q[1] === y && q[2] !== "p") && !(m.np || []).some((n) => n.s === "*barrera" && n.x === x && n.y === y && closed(id, st, n)); };
/** ¿Hacia dónde sigue resbalando quien está parado en la celda c? `keep` es el envión que trae: [dirección, "i" | "g"]. */
export const drift = (c, keep) => BELT[c] ? [BELT[c], null] : SPIN[c] ? [SPIN[c], "g"] : c === "i" && keep ? [keep[0], "i"] : keep?.[1] === "g" && c !== "s" ? keep : null;

/**
 * Celda a la que se llega caminando en d, o null. Cuenta arbustos y rocas que se pueden romper y el agua si hay tabla.
 * `st` es el estado del acertijo de ese mapa; "libre" lo ignora (para planear de lejos) y sin él se usa lo que hay a la vista. Con estado, la celda devuelta trae el nuevo en su cuarto lugar.
 */
export function next(w, [id, x, y], d, st) {
  const ign = st === "libre", S = st && !ign ? { ...st } : null, hit = (q) => { const e = w.at(q[0], q[1], q[2], ign || !!S); if (e) return e; if (!S || q[0] !== id) return null; if (S.b.includes(`${q[1]},${q[2]}`)) return { n: { s: "*bocha" } }; return (D.maps[id].np || []).some((n) => n.s === "*barrera" && n.x === q[1] && n.y === q[2] && closed(id, S, n)) ? { n: { s: "*barrera" } } : null; };
  const end = (q) => { if (!S || q[0] !== id) return q.slice(0, 3); press(id, q[1], q[2], S); return [q[0], q[1], q[2], S]; };
  if (d.length === 2) { const q = diagonal(w, [id, x, y], d, (z) => WALK.includes(w.cell(...z) || "#") && !hit(z)); return q && end(q); }
  const [dx, dy] = DIR[d]; let q = w.norm(id, x + dx, y + dy); if (!q) return null; let c = w.cell(...q); if (c === "#" || c === null || (c === "w" && !has("tabla"))) return null;
  const e = hit(q); if (e?.n.s === "*bocha") { const live = S || w.puzzle(); if (q[0] !== id || !rolls(w, id, q[1] + dx, q[2] + dy, live)) return null; if (S) S.b = [...S.b.filter((k) => k !== `${q[1]},${q[2]}`), `${q[1] + dx},${q[2] + dy}`]; }
  else if (e && !(e.n.s === "*arbusto" && has("machete")) && !(e.n.s === "*piedra" && has("pico")) && !e.n.mv) return null;
  if ("v<>".includes(c)) { if ({ v: "d", "<": "l", ">": "r" }[c] !== d) return null; q = w.norm(q[0], q[1] + dx, q[2] + dy); return q && !w.at(...q) && ".gc".includes(w.cell(...q) || "#") ? q : null; }
  for (let k = drift(c, [d, null]), i = 0; k; k = drift(c, k)) { const [a, b] = DIR[k[0]], z = [q[0], q[1] + a, q[2] + b], n = w.cell(...z); if (n === "#" || n === null || n === "w" || hit(z)) break; if (++i > 200) return null; q = z; c = n; }
  return end(q);
}
const inside = (t, [, x, y]) => x >= t.x && x < t.x + t.w && y >= t.y && y < t.y + t.h;
/** Camino más corto (lista de direcciones) hasta una celda que cumpla `goal`. o.near: sin cruzar puertas ni alejarse; o.best(celda) devuelve la distancia al destino para conformarse con lo más cercano. o.solve: resuelve el acertijo del mapa actual. */
export function route(w, goal, o = {}) {
  const S = G.S, s = [S.map, S.x, S.y], here = puzzling(S.map); if (o.solve && here) s[3] = w.puzzle(); const key = (c) => c[0] + "," + c[1] + "," + c[2] + (c[3] ? pack(c[3]) : ""), prev = new Map([[key(s), null]]), Q = [s]; let bk = null, bd = o.best ? o.best(s) : 0;
  const path = (k) => { const out = []; while (prev.get(k)) { const [p, d] = prev.get(k); out.push(d); k = p; } return out.reverse(); };
  for (let h = 0; h < Q.length && h < (o.max || 1e6); h++) {
    const c = Q[h], ck = key(c); if (goal(c) && h) return path(ck);
    if (o.best) { const v = o.best(c); if (v < bd) { bd = v; bk = ck; } }
    for (const d of c[3] ? CROSS : EIGHT) {
      let n = next(w, c, d, c[3] || (c[0] === S.map ? undefined : "libre")); if (!n) continue; if (c[3]?.f.length && n[3] && !n[3].f.length) continue; if (o.near && here && (D.maps[S.map].bt || []).some((q) => q[2] !== "p" && q[0] === n[1] && q[1] === n[2]) && !goal(n)) continue; if (o.near && here && DIR[d] && w.at(c[0], c[1] + DIR[d][0], c[2] + DIR[d][1])?.n.s === "*bocha") continue; if (o.near && n[0] === S.map && w.cell(...n) === "w" && !S.surf) continue;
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
