// Animación de criaturas. Cada especie es un único dibujo de 128x128; data/rigs.json dice (en una grilla de 64x64) dónde están sus ojos, alas, colas,
// llamas y brazos, y acá se deforma el dibujo cuadro por cuadro para que cada parte se mueva a su manera.
import { D } from "./data.js";
import { G, canvas } from "./core.js";
import { viva } from "./hojas.js";
import { VIVOS } from "./vivos.js";

export const PAD = 12, RES = 2; // margen alrededor del sprite y puntos de dibujo por unidad de la grilla
const Q = 64 * RES, M = PAD * RES, N = Q + M * 2, STEP = 4; // tamaño del dibujo, margen y lienzo en puntos; ticks por cuadro
const TAU = Math.PI * 2, clamp = (v, a, b) => v < a ? a : v > b ? b : v, soft = (v) => { v = clamp(v, 0, 1); return v * v * (3 - 2 * v); };
const hash = (s) => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
const lum = (p) => (p & 255) * 0.3 + (p >> 8 & 255) * 0.59 + (p >> 16 & 255) * 0.11;

/** Cuerpo, golpe y ritmo de una especie. */
export function traits(id) {
  const s = D.byId[id], r = D.rigs[id], w = clamp(Math.log10(Math.max(1, s.w)) / 2.5, 0, 1);
  return { body: r[0], hit: r[1], tempo: clamp(0.7 + s.st[5] / 190, 0.75, 1.35) * (1.12 - w * 0.25), heavy: w, seed: hash(id), type: s.t[0], ghost: s.t.includes("sombra") || r[1] === "tel" };
}
/** Cuadros de las criaturas con dibujos propios (assets/criaturas): cuatro por acción, en este orden; el último es la vista de espaldas. */
export const FILAS = { reposo: 0, ataque: 4, golpe: 8, desmayo: 12, festejo: 16 }, ESPALDA = 20;
/** Puntas de llamas y puntos marcados, para largar partículas. `back`: vista desde atrás; quien no tiene ese dibujo se ve espejada. */
export function emitters(id, back) { const v = viva(id), L = marks(id, back && v ? v.atras : VIVOS[id]?.frente); return back && !v ? L.map(([x, y, k]) => [64 - x, y, k]) : L; }
const marks = (id, P) => (P || D.rigs[id][2]).filter((p) => p[0] === "F" || p[0] === "Z").map((p) => p[0] === "F" ? [p[3], p[4], "fuego"] : [p[1], p[2], D.byId[id].t[0]]);
export const hasPart = (id, k) => D.rigs[id][2].some((p) => p[0] === k);

// ---------- Preparación: una vez por dibujo ----------
const rigs = new Map();
function lids(px, eyes, half) {
  const out = px.slice(); for (const [x, y, w, h] of eyes.map((e) => e.slice(1).map((v) => v * RES))) {
    const n = new Map(); let ink = 0xff302020 | 0, best = 0, skin = 0; // el párpado toma el color más común alrededor del ojo
    for (let j = y - 4; j < y + h + 4; j++) for (let i = x - 4; i < x + w + 4; i++) { if (i < 0 || j < 0 || i >= Q || j >= Q || (i >= x && i < x + w && j >= y && j < y + h)) continue; const p = px[j * Q + i]; if (p >>> 24 < 200) continue; if (lum(p) < 48) { ink = p; continue; } const k = p >> 5 & 0x070707, v = (n.get(k) || 0) + 1; n.set(k, v); if (v > best) { best = v; skin = p; } }
    if (!best) continue; const cx = x + (w - 1) / 2, cut = half ? h * 0.5 : h;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const k = (y + j) * Q + x + i, dx = (x + i - cx) / (w / 2), round = 1 - dx * dx; if (round <= 0 || !(px[k] >>> 24)) continue; const top = h / 2 - h / 2 * Math.sqrt(round), low = Math.min(cut, h / 2 + h / 2 * Math.sqrt(round)); if (j < top - 0.5 || j > low) continue; out[k] = j > low - 2 ? ink : skin; }
  } return out;
}
/** Un cuadro de una criatura con dibujos propios; se lee la primera vez que hace falta. */
function cell(r, f) {
  if (!r.cells[f]) { const [, g] = canvas(N, N); g.drawImage(r.im, f % 4 * N, Math.floor(f / 4) * N, N, N, 0, 0, N, N); r.cells[f] = new Int32Array(g.getImageData(0, 0, N, N).data.buffer); } return r.cells[f];
}
function rig(id, sh, src, back) {
  const v = VIVOS[id], hoja = !!viva(id), key = id + (sh ? "*" : "") + (v && !hoja ? "~" : back ? "<" : ""); let r = rigs.get(key); if (r) { rigs.delete(key); rigs.set(key, r); return r; }
  const [im, sx, sy] = src(), [, g] = canvas(Q, Q); if (!hoja) g.drawImage(im, sx, sy, Q, Q, 0, 0, Q, Q); const px = new Int32Array(g.getImageData(0, 0, Q, Q).data.buffer), P = v ? back ? v.atras : v.frente : D.rigs[id][2];
  let y0 = Q - 1, y1 = 0, m = 0, mx = 0; for (let i = 0; i < Q * Q; i++) if (px[i] >>> 24) { const y = Math.floor(i / Q); y0 = Math.min(y0, y); y1 = Math.max(y1, y); m++; mx += i % Q; } mx = m ? mx / m : Q / 2; if (v) { y0 = v.y0[back ? 1 : 0]; y1 = Q - 2; }
  const eyes = P.filter((p) => p[0] === "E"), bones = P.filter((p) => !"EZ".includes(p[0])).map(([k, ...v]) => {
    const [ax, ay, bx, by, rad] = v.map((n) => n * RES), len = Math.hypot(bx - ax, by - ay) || 1, ux = (bx - ax) / len, uy = (by - ay) / len, soft1 = 5 * RES; let nx = -uy, ny = ux;
    if (k === "J" ? ny < 0 : ny > 0) { nx = -nx; ny = -ny; } if (Math.abs(ny) < 0.35 && "ABO".includes(k) && nx * (bx - mx) < 0) { nx = -nx; ny = -ny; } // las alas y orejas se abren hacia afuera
    const L = []; for (let y = -M; y < Q + M; y++) for (let x = -M; x < Q + M; x++) { const t = (x - ax) * ux + (y - ay) * uy; if (t <= 0) continue; const d = Math.abs((x - ax) * nx + (y - ay) * ny), w = Math.min(1, t / len) ** 1.3 * (1 - soft((d - rad) / soft1)) * (1 - soft((t - len - rad) / soft1)); if (w > 0.03) L.push((y + M) * N + x + M, w * RES, Math.min(15, Math.floor(t / len * 13))); }
    return { k, len: len / RES, ux, uy, nx, ny, L: Float32Array.from(L) };
  });
  const [cv, c] = canvas(N, N), out = c.createImageData(N, N); r = { px, half: eyes.length ? lids(px, eyes, true) : px, shut: eyes.length ? lids(px, eyes, false) : px, bones, y0, y1, h: Math.max(8, y1 - y0), mx, cv, c, out, buf: new Int32Array(out.data.buffer), dx: new Float32Array(N * N), dy: new Float32Array(N * N), key: "", ...(hoja && { im, back, cells: [] }) };
  rigs.set(key, r); if (rigs.size > 16) rigs.delete(rigs.keys().next().value); return r;
}

// ---------- Movimiento ----------
const GEST = { O: "oreja", C: "cola", H: "mira", A: "ala", J: "boca", B: "brazo" };
/** Gesto suelto de cada tanto: cada especie tiene su lista, su orden y su pausa. */
function gesture(T, tr, r) {
  const per = 190 + tr.seed % 170, t = T + tr.seed % 997, n = Math.floor(t / per), k = (t % per) / 44; if (k >= 1) return [null, 0];
  const L = [...new Set(r.bones.map((b) => GEST[b.k]).filter(Boolean)), { salto: "brinco", goma: "tiembla", roca: "pisa", tiembla: "tiembla", meca: "pisa", flota: "vuelta", vuela: "ala" }[tr.body] || "estira", "estira"]; return [L[(n + tr.seed) % L.length], k];
}
const LUT = new Float32Array(16);
/**
 * Dibuja la pose del instante en un lienzo de N×N y lo devuelve junto con lo que se levantó del piso.
 * a: {sq, lean, open, flap, lash} de la acción en curso y {st, low, still} del estado. Con dibujos propios, `fr` es el cuadro de la acción y `back` la vista de espaldas.
 */
export function pose(id, sh, src, a = {}, back = false) {
  const r = rig(id, sh, src, back), tr = r.tr ||= traits(id), still = a.still || a.st === "frz", F = still ? 0 : Math.floor(G.t / STEP), sq0 = Math.round((a.sq || 0) * 50) / 50, lean0 = Math.round(a.lean || 0), open0 = Math.round((a.open || 0) * 8) / 8, flap = Math.round((a.flap || 0) * 4) / 4, lash = Math.round((a.lash || 0) * 4) / 4;
  const act = r.cells && !back && a.fr >= 0 ? a.fr : -1; const key = `${F}|${act}|${sq0}|${lean0}|${open0}|${flap}|${lash}|${a.st || ""}|${a.low ? 1 : 0}`; if (key === r.key) return r; r.key = key;
  const slow = a.st === "slp" ? 0.45 : a.st === "par" ? 0.6 : a.low ? 1.3 : 1, T = F * STEP * tr.tempo * slow, [ges, gk] = still || a.st === "slp" ? [null, 0] : gesture(F * STEP, tr, r), bell = Math.sin(gk * Math.PI), amp = 1 - tr.heavy * 0.35, { seed } = tr, body = (!back && VIVOS[id]?.cuerpo) || tr.body;
  let sq = act < 0 ? sq0 : sq0 * 0.4, lean = act < 0 ? lean0 : lean0 * 0.5, lift = 0, jx = 0, wave = 0, wp = 0; const s1 = Math.sin(T * 0.062 + seed);
  if (!still && act < 0) {
    if (body === "resp") sq += s1 * 0.028 * amp; else if (body === "salto") { const b = Math.abs(Math.sin(T * 0.055)); lift += Math.round(b * 2.4); sq += (b < 0.25 ? -0.05 : 0.02); }
    else if (body === "flota") { lift += Math.round((1.5 + Math.sin(T * 0.045 + seed) * 2.2)); sq += Math.sin(T * 0.045 + 1) * 0.015; } else if (body === "vuela") { lift += Math.round((2 + Math.sin(T * 0.11 + seed) * 2.4)); lean += Math.sin(T * 0.03) * 1.2; }
    else if (body === "onda") { wave = 1.7; wp = T * 0.07; sq += s1 * 0.015; } else if (body === "goma") sq += s1 * 0.07; else if (body === "vaiven") lean += Math.sin(T * 0.045 + seed) * 2.6;
    else if (body === "tiembla") { jx = (F * 7 + seed) % 23 < 3 ? (F & 1 ? 1 : -1) : 0; sq += Math.sin(T * 0.12) * 0.02; } else if (body === "roca") sq += Math.sin(T * 0.035 + seed) * 0.022; else if (body === "meca") { const m = Math.floor(T / 26) % 4; sq += [0, -0.04, 0, 0.03][m]; lean += [0, 1, 0, -1][m]; }
    if (ges === "brinco") { lift += Math.round(Math.abs(Math.sin(gk * TAU)) * 5); sq += Math.sin(gk * TAU * 2) * 0.05; } else if (ges === "estira") sq += bell * 0.09; else if (ges === "pisa") { sq -= Math.max(0, Math.sin(gk * TAU * 1.5)) * 0.07; } else if (ges === "tiembla") lean += Math.sin(gk * TAU * 4) * 2 * (1 - gk); else if (ges === "vuelta") { lean += Math.sin(gk * TAU) * 5; lift += Math.round(bell * 3); }
    if (a.low) sq -= 0.05; if (a.st === "slp") sq = sq0 - 0.05 + s1 * 0.04; if (a.st === "par" && F % 19 < 2) jx = F & 1 ? 1 : -1;
  }
  const { dx, dy } = r; dx.fill(0); dy.fill(0); let i = -1;
  for (const b of r.bones) {
    i++; const { k, len } = b; if (act >= 0 || (r.cells && !back && a.st === "slp") || (still && !(k === "J" && open0))) continue; let f, ax = 0, q = 1;
    if (k === "A") { const fly = body === "vuela", big = ges === "ala" ? bell : 0; q = clamp(len * 0.3, 2.5, 8) * Math.max(fly ? 1 : 0.28, flap, big); const w = fly || flap || big ? 0.34 : 0.07; f = (u) => Math.sin(T * w - u * 0.7); }
    else if (k === "C") { q = clamp(len * 0.15, 1.4, 4.5) * (1 + (ges === "cola" ? bell * 1.3 : 0) + lash * 1.5); const w = ges === "cola" || lash ? 0.26 : 0.06 + (seed % 5) * 0.012; f = (u) => Math.sin(T * w - u * 1.7 + i); }
    else if (k === "T") { q = clamp(len * 0.14, 1.4, 4.5) * (1 + lash * 1.5); f = (u) => Math.sin(T * (lash ? 0.24 : 0.055) - u * 2.8 + i * 2.1); }
    else if (k === "O") { const tw = ges === "oreja" ? Math.sin(gk * TAU * 2) * (1 - gk) * 3.6 : 0; f = (u) => Math.sin(T * 0.05 - u + i) * 0.8 + tw * (i & 1 ? 1 : 0.6); }
    else if (k === "B") { q = clamp(len * 0.1, 1, 2.2) * (1 + (ges === "brazo" ? bell * 1.6 : 0) + lash * 2); f = () => Math.sin(T * (lash ? 0.3 : ges === "brazo" ? 0.22 : 0.055) + i * Math.PI); }
    else if (k === "H") { const l = ges === "mira" ? bell * 2.4 : 0; f = (u) => Math.sin(T * 0.042 + i * 2.4 - u * 0.5) * 1.3 + l; } else if (k === "P") f = (u) => Math.sin(T * 0.05 - u * 1.9 + i * 0.9) * 1.9 * (1 + flap);
    else if (k === "J") { const o = Math.max(open0, ges === "boca" ? bell * 0.6 : 0); q = clamp(len * 0.34, 2, 6) * o; f = () => 1; } else { ax = 2.2; f = (u) => (Math.sin(T * 0.33 - u * 5 + i) + Math.sin(T * 0.57 - u * 8)) * 1.1; }
    for (let j = 0; j < 16; j++) LUT[j] = f(j / 13) * q; const st = ax ? Math.sin(T * 0.41 + i) * ax + ax * 0.4 : 0, { L, nx, ny, ux, uy } = b;
    for (let j = 0; j < L.length; j += 3) { const p = L[j], w = L[j + 1], v = LUT[L[j + 2]] * w; dx[p] += nx * v + ux * st * w; dy[p] += ny * v + uy * st * w; }
  }
  const bt = F * STEP + seed % 389, bp = 150 + seed % 130, bk = bt % bp, wink = a.st === "slp" ? 2 : still ? 0 : bk < 4 || (bk >= 8 && bk < 12) ? 1 : bk >= 4 && bk < 8 ? 2 : bk > 16 && bk < 24 && seed % 3 === 0 ? 2 : 0, shut = wink === 2 || (a.low && F % 40 < 14);
  // Con dibujos propios: respira cuadro a cuadro, pestañea con el tercero y dormida usa el último del desmayo.
  const f = !r.cells ? -1 : back ? ESPALDA : act >= 0 ? act : a.st === "slp" ? FILAS.desmayo + 3 : shut ? 2 : still ? 0 : [0, 1, 0, 3][Math.floor(T / 18) % 4], px = f >= 0 ? cell(r, f) : shut ? r.shut : wink ? r.half : r.px, B = f >= 0 ? M : 0, S = f >= 0 ? N : Q;
  const { buf, y1, mx } = r, foot = y1 + 1, iy = 1 / (1 + sq), ixx = 1 / Math.max(0.3, 1 - sq * 0.65), hh = foot - r.y0;
  for (let Y = 0, o = 0; Y < N; Y++) {
    const yb = foot - (foot - (Y - M) - 0.5) * iy - 0.5, up = clamp((foot - yb) / hh, 0, 1.3), off = (lean * up * up + jx + (wave ? Math.sin(yb / RES * 0.17 - wp) * wave * Math.min(1, up * 1.6) : 0)) * RES, qy = Math.round(yb) + M; if (qy < 0 || qy >= N) { for (let X = 0; X < N; X++) buf[o++] = 0; continue; }
    for (let X = 0; X < N; X++, o++) {
      const xb = mx + (X - M - mx - off) * ixx, qx = Math.round(xb) + M; if (qx < 0 || qx >= N) { buf[o] = 0; continue; }
      const p = qy * N + qx, u = Math.round(xb - dx[p]) + B, v = Math.round(yb - dy[p]) + B; buf[o] = u < 0 || v < 0 || u >= S || v >= S ? 0 : px[v * S + u];
    }
  }
  r.c.putImageData(r.out, 0, 0); r.lift = lift; return r;
}
