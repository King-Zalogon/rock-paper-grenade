// Mapa: movimiento, personajes, puertas, encuentros, entrenadores e interacción.
import { D, itemInfo, sp } from "./data.js";
import { G, IMG, V, canFull, canvas, ctx, flush, frame, goFull, held, press, pressed, push, tween, wait, stick } from "./core.js";
import { box, char, icon, mon, rect, round, shade, text, textW, white, wrap } from "./gfx.js";
import { chance, makeMon, name, rnd, weighted, xpFor, levelUp } from "./mon.js";
import { ambient, jingle, music, preload, sfx, space } from "./audio.js";
import { fight } from "./scene.js";
import { Parts, air, clouds, darkness, fireflies, phase, ripple, shadow } from "./fx.js";
import { checkEvolutions, mapScreen, nameMon, startMenu } from "./menus.js";
import { addMon, flag, give, has, healAll, setFlag } from "./state.js";
import { say, yes } from "./ui.js";
import { DIR, SPIN, drift, closed, next, opens, press as step, puzzling, rolls, route } from "./ruta.js";
import { gate, tile } from "./piezas.js";
import { grass, paint, rain, rainy, sea, shafts } from "./paisaje.js";
import { Vida } from "./vida.js";
import { count, mark, talk as errand } from "./encargos.js";
import { objective, objectiveTarget } from "./guia.js";
import { JUEGO } from "./juego.js";

const m0 = { pasto: ["#a8f060", "#58c040"], bosque: ["#80c850", "#388838"], nieve: ["#ffffff", "#c0e0f0"], tierra: ["#e8c878", "#a88848"], menta: ["#b0f8d8", "#48b890"], claro: ["#d0f878", "#78c040"], gris: ["#d0d0d8", "#888898"] };
export { DIR }; const IDX = "dlru", OPP = { d: "u", u: "d", l: "r", r: "l" }, SIDE = { u: "n", d: "s", l: "w", r: "e" }, KEY = { up: "u", down: "d", left: "l", right: "r" };
const MX = 13, MY = 12;
const OFF = [0, 0], CX = () => V.w / 2 - 8 + OFF[0], CY = () => V.h / 2 - 8 + OFF[1]; // dónde queda quien juega en la pantalla: en el centro, salvo adentro, donde la cámara no se sale de la sala
const hold = (pos, size, view) => { const c = pos - view / 2 + 8, max = size - view + 8; return Math.round(c - (max < -8 ? (size - view) / 2 : Math.max(-8, Math.min(max, c)))); };
export class Lost extends Error {}

export class World {
  constructor(story) { this.full = 1; this.pz = { t: [], f: [] }; this.story = story; this.cache = new Map(); this.ents = {}; this.p = { px: 0, py: 0, f: 1, alt: 0, h: 0 }; this.fade = 0; this.banner = null; this.bub = null; this.cam = null; this.busy = 0; this.parts = new Parts(); this.stepT = -99; this.stepK = null; this.vida = new Vida(this); this.plan = null; this.idle = 0; this.note = null; }
  get S() { return G.S; }
  get m() { return D.maps[this.S.map]; }
  get dir() { return IDX[this.S.d]; }
  set dir(v) { this.S.d = IDX.indexOf(v); }

  // ---------- Datos del mapa ----------
  cell(id, x, y) { const m = D.maps[id]; return x >= 0 && y >= 0 && x < m.w && y < m.h ? m.b[y * m.w + x] : null; }
  /** Traduce una posición fuera del mapa a la del mapa vecino. */
  norm(id, x, y) {
    const m = D.maps[id], c = m.co || {}; const s = x < 0 ? "w" : x >= m.w ? "e" : y < 0 ? "n" : y >= m.h ? "s" : null; if (!s) return [id, x, y]; if (!c[s]) return null;
    const [t, o] = c[s], b = D.maps[t]; return s === "n" ? [t, x - o, b.h + y] : s === "s" ? [t, x - o, y - m.h] : s === "w" ? [t, b.w + x, y - o] : [t, x - m.w, y - o];
  }
  list(id) { return this.ents[id] ||= (D.maps[id].np || []).map((n) => ({ n, map: id, x: n.x, y: n.y, d: n.d, px: 0, py: 0, f: 1 })); }
  vis(e) { const n = e.n; return !e.gone && !(n.no && flag(n.no)) && !(n.si && !flag(n.si)) && !(n.s[0] === "*" && n.id && flag(n.id)) && !(n.s === "*barrera" && !closed(e.map, this.puzzle(), n)) && (!JUEGO.ve || JUEGO.ve(n)); }
  /** Quién está en una celda. `fixed` no cuenta barreras ni piedras que se empujan. */
  at(id, x, y, fixed) { return this.list(id).find((e) => e.x === x && e.y === y && !(fixed && (e.n.s === "*barrera" || e.n.s === "*bocha")) && this.vis(e)); }
  /** Estado del acertijo del mapa actual (ver ruta.js). */
  puzzle() { return { t: this.pz.t, f: this.pz.f, b: this.list(this.S.map).filter((e) => e.n.s === "*bocha" && !(e.n.no && flag(e.n.no))).map((e) => `${e.x},${e.y}`) }; }
  /** Vuelve a armar el acertijo desde la entrada. */
  async restart() { if (!await yes("¿Volver a la entrada y armar todo de nuevo?")) return; const [x, y, d] = this.entrada(); await this.teleport(this.S.map, x, y, d); }
  /** Dónde se aparece al entrar al mapa actual. Las cuevas no tienen `sp`: vale el lugar al que lleva la puerta del mapa vecino. */
  entrada() { const id = this.S.map; return this.m.sp?.in || D.maps[this.m.wp[0][2]].wp.find((g) => g[2] === id)[3]; }
  ent(id) { return this.list(this.S.map).find((e) => e.n.id === id); }
  free(id, x, y, d, who) {
    const q = this.norm(id, x, y); if (!q) return false; const c = this.cell(...q); if (c === null || c === "#" || this.at(...q)) return false; if (who && q[0] === this.S.map && q[1] === this.S.x && q[2] === this.S.y) return false;
    if (c === "w") return !who && !!this.S.surf; if (c === "v") return !who && d === "d"; if (c === "<") return !who && d === "l"; if (c === ">") return !who && d === "r"; return true;
  }

  // ---------- Dibujo ----------
  /**
   * De qué columna sale el relleno de arriba del mapa, que repite sus dos primeras filas. Si ahí hay un edificio o un adorno suelto
   * (la cúpula de un faro, la punta de un arbolito), se usa el par de columnas tapadas más cercano que no los tenga.
   * Va de a pares porque cada árbol ocupa dos columnas.
   */
  topFill(m) {
    const W = m.w, top = [...Array(W * 2).keys()], n = {}; for (const i of top) if (m.o[i]) n[m.o[i]] = (n[m.o[i]] || 0) + 1;
    const odd = (x) => (m.bl || []).some(([a, b, w]) => b < 2 && x >= a && x < a + w) || (x > 1 && x < W - 2 && [x, x + W].some((i) => n[m.o[i]] === 1)), shut = (x) => x < W && m.b[x] === "#" && m.b[x + W] === "#";
    const bad = (p) => odd(p) || odd(p + 1), good = (p) => p >= 0 && shut(p) && shut(p + 1) && !bad(p);
    return top.slice(0, W).map((x) => { const p = x & ~1; if (!shut(x) || !bad(p)) return x; for (let d = 2; d < W; d += 2) for (const q of [p - d, p + d]) if (good(q)) return q + (x & 1); return x; });
  }
  /** Dibuja el mapa con su relleno alrededor: el marco propio `ma` (tres celdas por lado, ver frame() en tools/mapkit.py) o las dos últimas filas repetidas. */
  image(id) {
    if (this.cache.has(id)) { const v = this.cache.get(id); this.cache.delete(id); this.cache.set(id, v); return v; }
    const m = D.maps[id], w = m.w + MX * 2, h = m.h + MY * 2, [a, g] = canvas(w * 16, h * 16), [b, o] = canvas(w * 16, h * 16), T = (c, t, x, y) => t && c.drawImage(IMG.tiles, t % 64 * 16, (t >> 6) * 16, 16, 16, x * 16, y * 16, 16, 16), e = (v, n) => v < 0 ? ((v % 2) + 2) % 2 : v >= n ? n - 2 + ((v - n) % 2) : v, fill = this.topFill(m);
    for (let y = -MY; y < m.h + MY; y++) for (let x = -MX; x < m.w + MX; x++) { const out = x < 0 || y < 0 || x >= m.w || y >= m.h; if (out && m.k === "in") { g.fillStyle = "#000"; g.fillRect((x + MX) * 16, (y + MY) * 16, 16, 16); continue; } if (out && m.ma) { const c = (v, n) => Math.max(0, Math.min(n + 5, v + 3)); T(g, m.ma[c(y, m.h) * (m.w + 6) + c(x, m.w)], x + MX, y + MY); continue; } const c = e(x, m.w), i = e(y, m.h) * m.w + (y < 0 ? fill[c] : c); T(g, m.g[i], x + MX, y + MY); T(o, y === -1 && m.c ? m.b[c] !== "w" && m.c[c] : m.o[i], x + MX, y + MY); }
    if (m.bl) { g.fillStyle = "#10204038"; for (const [x, y, w, h] of m.bl) { const X = (x + w + MX) * 16, Y = (y + MY) * 16, B = Y + h * 16; g.beginPath(); g.moveTo(X, Y + 22); g.lineTo(X + 11, Y + 33); g.lineTo(X + 11, B + 5); g.lineTo((x + MX) * 16 + 6, B + 5); g.lineTo((x + MX) * 16, B); g.lineTo(X, B); g.fill(); } } // sombra de los edificios
    if (this.cache.size > 9) this.cache.delete(this.cache.keys().next().value); const im = [a, b, paint(m, a, g, MX, MY)]; this.cache.set(id, im); return im;
  }
  /**
   * Qué parte de la pantalla le toca a cada mapa. Del otro lado de un borde con vecino manda el vecino, con su propio relleno:
   * así el del mapa actual no asoma encima, y nada cambia de dibujo al cruzar.
   */
  zones(L, cx, cy) {
    const m = this.m, X = -cx, Y = -cy, W = m.w * 16, H = m.h * 16, side = Object.keys(m.co || {}), top = side.includes("n") ? Y : 0, low = side.includes("s") ? Y + H : V.h, all = new Path2D(); all.rect(0, 0, V.w, V.h);
    const Z = L.slice(1).map(([id, x, y], i) => { const b = D.maps[id], s = side[i], q = [(x - MX) * 16 - cx, (y - MY) * 16 - cy, (x + b.w + MX) * 16 - cx, (y + b.h + MY) * 16 - cy]; if (s === "n") q[3] = Y; else if (s === "s") q[1] = Y + H; else { q[1] = Math.max(q[1], top); q[3] = Math.min(q[3], low); if (s === "w") q[2] = X; else q[0] = X + W; } const x0 = Math.max(0, q[0]), y0 = Math.max(0, q[1]), w = Math.min(V.w, q[2]) - x0, h = Math.min(V.h, q[3]) - y0; if (w <= 0 || h <= 0) return null; const z = new Path2D(); z.rect(x0, y0, w, h); all.rect(x0, y0, w, h); return z; }); return [all, ...Z];
  }
  near() { const m = this.m, L = [[this.S.map, 0, 0]]; for (const [s, [t, o]] of Object.entries(m.co || {})) { const b = D.maps[t]; L.push([t, s === "n" || s === "s" ? o : s === "w" ? -b.w : m.w, s === "w" || s === "e" ? o : s === "n" ? -b.h : m.h]); } return L; }
  draw() {
    if (!this.S) return; const S = this.S, p = this.p, m = this.m, room = m.k === "in"; OFF[0] = room ? hold(S.x * 16 + p.px, m.w * 16, V.w) : 0; OFF[1] = room ? hold(S.y * 16 + p.py, m.h * 16, V.h) : 0; let cx = S.x * 16 + p.px - CX(), cy = S.y * 16 + p.py - CY(); if (this.cam) { cx += this.cam[0]; cy += this.cam[1]; } cx = Math.round(cx); cy = Math.round(cy);
    sea(cx, cy); const L = this.near(), zones = this.zones(L, cx, cy), blit = (k) => { for (const [i, [id, x, y]] of L.entries()) { const im = this.image(id)[k]; if (!im || !zones[i]) continue; ctx.save(); ctx.clip(zones[i], "evenodd"); ctx.drawImage(im, cx + (MX - x) * 16, cy + (MY - y) * 16, V.w, V.h, 0, 0, V.w, V.h); ctx.restore(); } };
    blit(0); ctx.globalAlpha = 0.6 + 0.35 * Math.sin(G.t * 0.045); blit(2); ctx.globalAlpha = 1; this.pieces(cx, cy); this.glints(L, cx, cy); this.meadow(L, cx, cy); const Q = [];
    for (const [id, x, y] of L) for (const e of this.list(id)) if (this.vis(e)) Q.push([(y + e.y) * 16 + e.py, (x + e.x) * 16 + e.px - cx, (y + e.y) * 16 + e.py - cy, e, id]);
    Q.push([S.y * 16 + p.py + 0.5, CX(), CY(), null, S.map]); this.vida.sprites(Q, cx, cy); if (!p.hide) { Q.py = S.y * 16 + p.py; this.vida.mateSprite(Q, CX() - (this.cam?.[0] || 0), CY() - (this.cam?.[1] || 0)); } Q.sort((a, b) => a[0] - b[0]);
    for (const [, x, y, e, id] of Q) {
      if (x < -48 || x > V.w + 32 || y < -48 || y > V.h + 48) continue; if (e?.vida) { e.vida(x, y); continue; } const c = this.cell(id, e ? e.x : S.x, e ? e.y : S.y);
      if (e) { const swim = e.n.s === "nadador"; if (swim) ripple(x + 8, y + 14); else if (/^\w/.test(e.n.s)) this.mirror(id, e.x, e.y, x, y, () => char(e.n.s, 0, -18, IDX.indexOf(e.d), e.f)); if (e.n.s[0] !== "*" && !swim) shadow(x + 8, y + 13, e.n.s[0] === "#" ? 18 : 6); this.sprite(e, x, y); } else { const X = CX() - (this.cam?.[0] || 0), Y = CY() - (this.cam?.[1] || 0); if (p.hide) continue; if (!S.surf) { this.mirror(S.map, S.x, S.y, X, Y, () => char(S.g, 0, -18, S.d, p.f)); shadow(X + 8, Y + 13, p.h ? 5 : 6, p.h ? 0.35 : 0.24); } if (S.surf) { const b = Math.round(Math.sin(G.t / 16)); ctx.fillStyle = "#785030"; ctx.beginPath(); ctx.ellipse(X + 8, Y + 11 + b, 12, 5, 0, 0, 7); ctx.fill(); ctx.fillStyle = "#e8b868"; ctx.beginPath(); ctx.ellipse(X + 8, Y + 9 + b, 12, 5, 0, 0, 7); ctx.fill(); char(S.g, X, Y - 21 + b, S.d, 1); } else char(S.g, X, Y - 18 - p.h, S.d, p.f); }
      if ((!e || e.n.s[0] !== "*") && !p.h) this.wade(L, x + cx, y + cy, cx, cy, !e);
    }
    this.parts.draw(-cx, -cy); blit(1); for (const [id, x, y] of L) { const b = D.maps[id], Y = y * 16 - 16 - cy; if (b.c && b.co?.n && Y > -16 && Y < V.h) ctx.drawImage(this.image(id)[1], MX * 16, (MY - 1) * 16, b.w * 16, 16, x * 16 - cx, Y, b.w * 16, 16); } // las copas de la primera fila asoman sobre el mapa de arriba
    for (const [, x, y, e] of Q) if (e?.n?.dy) ctx.drawImage(IMG.objetos, 0, 0, 16, 16, x, y + e.n.dy, 16, 16);
    for (const [, x, y, e] of Q) { const k = e?.n && (mark(e.n.sc) || JUEGO.marca?.(e.n)); if (k) { const b = Math.round(Math.sin(G.t * 0.08) * 1.5); round(x + 2, y - 31 + b, 12, 13, "#283848"); round(x + 3, y - 30 + b, 10, 11, k === "!" ? "#ffd040" : "#70e080"); text(k, x + 8, y - 30 + b, "#283848", null, 1); } }
    this.trail(cx, cy); if (this.fly) this.fly(cx, cy); if (this.bub) { const [e, k, t] = this.bub, X = e ? (e.x * 16 + e.px - cx) : CX(), Y = (e ? e.y * 16 + e.py - cy : CY()) - 30 - Math.min(6, (G.t - t) * 1.5); box(X - 1, Y - 2, 18, 16); text(k, X + 8, Y, "#d03020", null, 1); }
    const cl = JUEGO.clima(S.map); if (m.nieva && cl?.nieve !== 0) { ctx.fillStyle = "#fff"; const a = V.w + 10, b = V.h + 10; for (let i = 0; i < 70 * (cl?.nieve ?? 1); i++) ctx.fillRect(((i * 73 + G.t * 0.5 - cx) % a + a) % a, ((i * 41 + G.t * 0.9 - cy) % b + b) % b, 2, 2); }
    if (m.tint) { ctx.globalAlpha = 0.2; rect(0, 0, V.w, V.h, "#7080b0"); ctx.globalAlpha = 0.08; ctx.fillStyle = "#fff"; for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.ellipse(((i * 97 + G.t * 0.3) % (V.w + 100)) - 50, 20 + i * V.h / 6, 70, 16, 0, 0, 7); ctx.fill(); } ctx.globalAlpha = 1; }
    if (this.wet) rain(cx, cy); if (!cl?.luz) this.lights(m, L, cx, cy); cl?.pinta?.(cx, cy, this, L); if (this.eclipse) shade(this.eclipse);
    if (this.banner) { const t = G.t - this.banner[1], y = t < 12 ? -22 + t * 2 : t > 110 ? 2 - (t - 110) * 2 : 2; if (t > 124) this.banner = null; else { const w = textW(this.banner[0]) + 24; box(4, y, w, 20); text(this.banner[0], 4 + w / 2, y + 5, "#404048", "#d0d0c8", 1); } }
    this.hud(); if (this.fade) shade(this.fade);
  }
  // ---------- Guía, avisos y toques ----------
  /** Botón de menú, objetivo de la historia (al quedarse quieto) y avisos. */
  hud() {
    const W = V.w, H = V.h;
    if (this.note) { const [s, t0] = this.note, t = G.t - t0, w = textW(s) + 20, y = t < 10 ? -20 + t * 2.4 : t > 170 ? 4 - (t - 170) * 2 : 4; if (t > 182) this.note = null; else { round(W / 2 - w / 2, y, w, 16, "#283848"); round(W / 2 - w / 2 + 1, y + 1, w - 2, 14, "#58a050"); white(s, W / 2, y + 2, 1); } }
    if (this.busy || G.bot) return; ctx.globalAlpha = 0.85; round(W - 24, 4, 20, 17, "#283848"); ctx.globalAlpha = 1; for (let i = 0; i < 3; i++) rect(W - 19, 8 + i * 4, 10, 1.5, "#fff");
    const o = this.S.opts.guia !== 0 && !this.plan?.far && objective(), wide = W > H * 1.3; this.pill = 0;
    this.fullAt = canFull() ? [W - (wide && o ? 83 : 48), 4] : null; if (this.fullAt) { const [x, y] = this.fullAt; ctx.globalAlpha = 0.85; round(x, y, 20, 17, "#283848"); ctx.globalAlpha = 1; for (const [a, b, c, d] of [[5, 4, 5, 4], [15, 4, 10, 4], [5, 13, 5, 9], [15, 13, 10, 9]]) { rect(x + c, y + (b > 8 ? b - 1.5 : b), 5, 1.5, "#fff"); rect(x + (a > 8 ? a - 1.5 : a), y + d, 1.5, 4, "#fff"); } } // pantalla completa
    if (!o) return;
    // El cartel se abre una vez por objetivo, tras 5 segundos de quietud, y se cierra al caminar; después queda solo el botón "Ir"
    if (this.told !== o.f && this.idle > 300) { this.told = o.f; this.openT = G.t; this.openY = 4; this.solo = true; } if (this.solo && !this.idle && G.t - this.openT < 316) this.openT = G.t - 316; if (this.note) this.openY = 26;
    const t = G.t - (this.openT ?? -999), a = Math.min(1, t / 14, (330 - t) / 14); const X = wide ? W - 59 : W - 35, Y = wide ? 4 : H - 21; this.pillAt = [X, Y]; round(X, Y, 31, 17, "#283848"); round(X + 1, Y + 1, 29, 15, "#f0a030"); white("Ir ▶", X + 16, Y + 3, 1); this.pill = 1; // acostado va arriba, porque abajo están los controles
    if (a <= 0) return; const R = (this.fullAt && wide ? this.fullAt[0] : X) - 4, L = wrap(o.t, Math.min(250, wide ? R - 20 : W - 60)), h = 8 + L.length * 12, w = Math.max(...L.map(textW)) + 16; const x = wide ? Math.round(Math.min((W - w) / 2, R - w)) : 4, y = wide ? this.openY : H - h - 4; ctx.globalAlpha = a * 0.9; round(x, y, w, h, "#283848"); round(x + 1, y + 1, w - 2, h - 2, "#3a5478"); ctx.globalAlpha = a; L.forEach((s, i) => white(s, x + 8, y + 4 + i * 12)); ctx.globalAlpha = 1; this.pillBox = [x, y, w, h, G.t];
  }
  toast(s) { this.note = [s, G.t]; sfx("sube"); }
  /** Puntos que marcan el camino: el que se está siguiendo o los primeros pasos hacia el objetivo. */
  trail(cx, cy) {
    if (G.bot || this.busy) return; const p = this.plan; if (p?.to && p.to[0] === this.S.map) { const x = p.to[1] * 16 - cx, y = p.to[2] * 16 - cy, r = 5 + Math.sin(G.t * 0.15) * 1.5; ctx.strokeStyle = "#ffffff"; ctx.globalAlpha = 0.8; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.ellipse(x + 8, y + 9, r + 2, r * 0.7 + 1, 0, 0, 7); ctx.stroke(); ctx.globalAlpha = 1; ctx.lineWidth = 1; }
    if (this.S.opts.guia === 0 || this.idle < 70 || !this.hint) return; let c = [this.S.map, this.S.x, this.S.y]; const n = Math.floor(G.t / 7) % 9; for (const [i, d] of this.hint.slice(0, 7).entries()) { c = next(this, c, d); if (!c || c[0] !== this.S.map) return; ctx.globalAlpha = i === n ? 0.95 : 0.4; ctx.fillStyle = "#fff4a0"; ctx.beginPath(); ctx.arc(c[1] * 16 - cx + 8, c[2] * 16 - cy + 9, i === n ? 2.6 : 1.8, 0, 7); ctx.fill(); } ctx.globalAlpha = 1;
  }
  tap(x, y) {
    if (this.busy) return; if (x > V.w - 26 && y < 26) return void press("start"); const on = (b, m) => b && x > b[0] - m && y > b[1] - m && x < b[0] + b[2] + m && y < b[1] + b[3] + m; if (this.fullAt && on([...this.fullAt, 20, 17], 2)) return void goFull(); if (this.pill && (on([...this.pillAt, 31, 17], 6) || (this.pillBox?.[4] >= G.t - 2 && on(this.pillBox, 0)))) { this.seek(); return; }
    const S = this.S, cx = S.x * 16 + this.p.px - CX(), cy = S.y * 16 + this.p.py - CY(); this.goTo(Math.floor((x + cx) / 16), Math.floor((y + cy) / 16));
  }
  /** El dedo empezó a arrastrar: deja el camino automático y maneja la palanca. */
  grab() { this.plan = null; }
  /** Ir solo hacia el objetivo de la historia. Se corta con cualquier botón, un combate o un personaje. */
  seek() { const o = objective(); if (!o) return; if (o.elegir) return void this.script(o.elegir).then((ok) => ok && this.seek()); if (o.pista && this.asked !== o.f + o.n) { this.asked = o.f + o.n; this.openT = G.t; this.openY = 26; this.solo = false; this.toast("Primero mirá vos. Tocá otra vez y te llevo"); return; } const t = objectiveTarget(o), r = route(this, t.goal); if (!r && puzzling(this.S.map)) { this.toast("Este acertijo lo resolvés vos"); return; } if (!r) { this.toast("No encuentro el camino desde acá"); return; } sfx("ok"); this.plan = { r, goal: t.goal, act: t.e ? { q: [o.map, t.e.x, t.e.y] } : null, far: true, tries: 0 }; }
  /** Camina hasta la celda tocada; si ahí hay alguien o algo, interactúa al llegar. */
  goTo(X, Y, quiet) {
    const S = this.S, M = S.map, raw = X + "," + Y; let q = this.norm(M, X, Y); if (!q) return; let e = this.at(...q); if (!e) { const b = this.norm(M, X, Y + 1), f = b && this.at(...b); if (f && /^[\w#]/.test(f.n.s)) { e = f; q = b; } }
    const mate = this.vida.rel; if (!e && this.vida.mate && X === S.x + mate[0] && Y === S.y + mate[1] && (mate[0] || mate[1])) { this.dir = mate[0] > 0 ? "r" : mate[0] < 0 ? "l" : mate[1] > 0 ? "d" : "u"; return void press("a"); }
    if (X === S.x && (Y === S.y || (Y === S.y - 1 && !e && this.cell(...q) === "#" && !(D.maps[q[0]].sg || []).some((s) => s[0] === q[1] && s[1] === q[2])))) return void press("a");
    const c = this.cell(...q), sign = !e && (D.maps[q[0]].sg || []).some((s) => s[0] === q[1] && s[1] === q[2]), solid = e || sign || c === "#" || (c === "w" && !S.surf), nextTo = (z) => z[0] === q[0] && Math.abs(z[1] - q[1]) + Math.abs(z[2] - q[2]) === 1;
    if (c === "#" && !e && !sign) { const w = (D.maps[q[0]].wp || []).map((w) => [Math.abs(w[0] - q[1]) + Math.abs(w[1] - q[2]) * 0.7, w]).sort((a, b) => a[0] - b[0])[0]; if (w && w[0] < 2.8 && w[1][1] >= q[2]) q = [q[0], w[1][0], w[1][1]]; }
    const touch = e || sign || (c === "w" && !S.surf), here = [M, S.x, S.y]; if (touch && nextTo(here)) { this.face(q); return void press("a"); }
    const goal = touch ? nextTo : (z) => z[0] === q[0] && z[1] === q[1] && z[2] === q[2], r = route(this, goal, { near: true, max: 2600, best: solid || touch ? null : (z) => z[0] === q[0] ? Math.abs(z[1] - q[1]) + Math.abs(z[2] - q[2]) : 999 }) || (solid ? route(this, () => false, { near: true, max: 1500, best: (z) => z[0] === q[0] ? Math.abs(z[1] - q[1]) + Math.abs(z[2] - q[2]) : 999 }) : null);
    if (!r?.length) { if (!quiet) sfx("tope"); return; } this.plan = { r, goal, act: touch ? { q } : null, raw, to: q, tries: 0 };
  }
  face(q) { const S = this.S; for (const d of "udlr") { const z = this.norm(S.map, S.x + DIR[d][0], S.y + DIR[d][1]); if (z && z[0] === q[0] && z[1] === q[1] && z[2] === q[2]) this.dir = d; } }
  /** Un paso del camino elegido con el dedo. */
  async follow() {
    const p = this.plan, S = this.S, here = [S.map, S.x, S.y]; if (p.far && p.maze !== S.map && puzzling(S.map)) { p.maze = S.map; const r = route(this, p.goal); if (!r) { this.plan = null; this.toast("Acá hay un acertijo. ¡Es tuyo!"); return; } p.r = r; } if (p.goal(here) || !p.r.length) { this.plan = null; const a = p.act; if (a && p.goal(here)) { const { q } = a; this.face(q); if (p.far) { const e = this.at(...q); if (!e) return; } await this.interact(); } return; }
    const d = p.r[0], z = next(this, here, d), q = this.norm(S.map, S.x + DIR[d][0], S.y + DIR[d][1]), e = q && this.at(...q); if (!z || (e && !/^\*(arb|pie|boc)/.test(e.n.s))) { if (++p.tries > 4) { this.plan = null; return; } await wait(14); const r = route(this, p.goal, p.far ? {} : { near: true, max: 2600 }); if (r) p.r = r; else this.plan = null; return; }
    this.dir = d; if (e && e.n.s !== "*bocha") { await this.interact(); return; } if (this.cell(...q) === "w" && !S.surf) { if (!has("tabla")) { this.plan = null; return; } S.surf = 1; sfx("agua"); }
    p.r.shift(); const n = this.busyN; await this.move(d, true); if (this.plan !== p) return; if (this.busyN !== n) { this.plan = p.far && [S.map, S.x, S.y].join() !== here.join() && !this.fought ? p : null; if (!this.plan) return; }
    if (!p.far && [S.map, S.x, S.y].join() !== z.join()) this.plan = null; else if (p.far && [S.map, S.x, S.y].join() !== z.join()) { const r = route(this, p.goal); if (r && ++p.tries < 60) p.r = r; else this.plan = null; }
  }
  /** Cintas, botones, placas y flores de los acertijos. */
  pieces(cx, cy) {
    const m = this.m, id = this.S.map; if ((m.piezas ??= !!m.bt || /[1-8]/.test(m.b)) === false) return; const st = this.puzzle(); for (let y = Math.max(0, Math.floor(cy / 16)); y < Math.min(m.h, (cy + V.h) / 16); y++) for (let x = Math.max(0, Math.floor(cx / 16)); x < Math.min(m.w, (cx + V.w) / 16); x++) { const c = this.cell(id, x, y); if (/[1-8s]/.test(c)) tile(c, x * 16 - cx, y * 16 - cy, m.sl); }
    for (const [x, y, k, c] of m.bt || []) tile(k, x * 16 - cx, y * 16 - cy, c, k === "f" ? st.f.includes(`${x},${y}`) : k === "p" ? st.b.includes(`${x},${y}`) : st.t.includes(c));
  }
  /** Pasto alto movido por el viento, en las celdas que se ven. */
  meadow(L, cx, cy) {
    for (const [id, a, b] of L) { const m = D.maps[id]; if (m.gr ??= m.b.includes("g")) for (let y = Math.max(0, Math.floor(cy / 16) - b); y < Math.min(m.h, Math.ceil((cy + V.h) / 16) + 1 - b); y++) for (let x = Math.max(0, Math.floor(cx / 16) - a); x < Math.min(m.w, Math.ceil((cx + V.w) / 16) + 1 - a); x++) if (m.b[y * m.w + x] === "g") grass(m.base, (x + a) * 16 - cx, (y + b) * 16 - cy, x + a, y + b); }
  }
  /** Las matas del frente tapan los pies de quien está parado en (x, y), en píxeles del mapa. */
  wade(L, x, y, cx, cy, me) {
    for (const X of new Set([Math.floor(x / 16), Math.ceil(x / 16)])) for (const Y of new Set([Math.floor(y / 16), Math.ceil(y / 16)])) { const z = L.find(([id, a, b]) => X >= a && Y >= b && X < a + D.maps[id].w && Y < b + D.maps[id].h); if (z && this.cell(z[0], X - z[1], Y - z[2]) === "g") grass(D.maps[z[0]].base, X * 16 - cx, Y * 16 - cy, X, Y, 1, me && G.t - this.stepT < 14 ? 1 + (G.t >> 2 & 1) : 0); }
  }
  /** Reflejo en el agua de quien está parado en la orilla. f lo dibuja derecho en (0, 0). */
  mirror(id, X, Y, x, y, f) { if (this.cell(id, X, Y + 1) !== "w") return; ctx.save(); ctx.beginPath(); ctx.rect(x - 8, y + 17, 32, 22); ctx.clip(); ctx.globalAlpha = 0.3; ctx.translate(x + Math.sin(G.t * 0.07) * 0.8, y + 32); ctx.scale(1, -0.9); f(); ctx.restore(); ctx.globalAlpha = 1; }
  /** Destellos del agua. */
  glints(L, cx, cy) {
    const x0 = Math.floor(cx / 16), y0 = Math.floor(cy / 16); ctx.fillStyle = "#ffffff";
    for (let y = y0; y <= y0 + V.h / 16; y++) for (let x = x0; x <= x0 + V.w / 16; x++) { const h = ((x * 73856093) ^ (y * 19349663)) >>> 0, k = Math.sin(G.t * 0.04 + h % 63); if (h % 3 || k < 0.4) continue; const z = L.find(([id, a, b]) => x >= a && y >= b && x < a + D.maps[id].w && y < b + D.maps[id].h); if (!z || this.cell(z[0], x - z[1], y - z[2]) !== "w") continue; ctx.globalAlpha = (k - 0.4) * 1.1; ctx.fillRect(x * 16 - cx + h % 10, y * 16 - cy + (h >> 5) % 13, 3 + (h >> 9) % 3, 1); }
    ctx.globalAlpha = 1;
  }
  /** Luz de la hora, puertas encendidas de noche, cuevas a oscuras y lo que flota en el aire. */
  lights(m, L, cx, cy) {
    if (m.k === "cave") return darkness(m.base === "nieve" ? "#98a8cc" : "#686884", [[CX() + 8 - (this.cam?.[0] || 0), CY() + 4 - (this.cam?.[1] || 0), 100 + Math.sin(G.t * 0.07) * 2, "#a89c88"], ...(m.li || []).map(([x, y, k]) => [x * 16 + 8 - cx, y * 16 + 6 - cy, 34 + Math.sin(G.t * 0.04 + x * 2) * 4, ["#805890", "#408898", "#588850"][k]]).filter(([x, y]) => x > -40 && y > -40 && x < V.w + 40 && y < V.h + 40)]);
    if (m.k !== "out") return; const h = phase(); if (!m.nieva && !this.wet) { if (h) clouds(cx, cy); if (h && m.base === "bosque" && !m.tint) shafts(cx, cy, h !== 2); if (!m.tint) air(m.base, cx, cy); } if (h === 2) return; if (h !== 0) return darkness(h === 1 ? "#fae0e4" : "#ffd6b0", []);
    const S = []; for (const [id, x, y] of L) for (const w of D.maps[id].wp || []) if (D.maps[w[2]]?.k === "in") { const X = (x + w[0]) * 16 - cx + 8, Y = (y + w[1]) * 16 - cy; S.push([X, Y + 4, 44, "#a88848"], [X, Y - 12, 26, "#604c20"]); } for (const [id, x, y] of L) for (const [a, b] of D.maps[id].fa || []) { const X = (x + a) * 16 - cx + 8, Y = (y + b) * 16 - cy; S.push([X, Y + 42, 40 + Math.sin(G.t * 0.05 + a) * 1.5, "#a08a50"], [X, Y + 17, 20, "#c8b070"]); }
    darkness("#7484c8", [...S, [CX() + 8, CY() + 4, 48, "#383430"]]); if (!m.nieva && !this.wet) fireflies(cx, cy);
  }
  /** Hojas al pisar pasto alto y polvo al correr. */
  steps() {
    const S = this.S, k = `${S.map},${S.x},${S.y}`; if (k === this.stepK) return; const first = !this.stepK || !this.stepK.startsWith(S.map + ","); this.stepK = k; if (first) { this.parts.L.length = 0; return; }
    const c = this.cell(S.map, S.x, S.y), x = S.x * 16 + 8, y = S.y * 16 + 12; if (c !== "g" && !S.surf) sfx(this.m.base === "nieve" && this.m.k === "out" ? "nieve" : this.m.k === "cave" ? "piedra" : ""); if (c === "g") { this.stepT = G.t; sfx("pasto"); for (let i = 0; i < 6; i++) this.parts.add({ x: x + rnd(12) - 6, y, vx: (rnd(100) - 50) / 70, vy: -0.6 - rnd(60) / 80, g: 0.07, c: m0[this.m.base] || m0.pasto, s: 2, gr: 1, n: 22 }); } else if (held.b && !S.surf) this.parts.dust(x, y, ["#ffffff", "#e0d8c0"], 3, 0.5);
  }
  sprite(e, x, y) {
    const s = e.n.s; if (s === "*barrera") return gate(e.n, x, y, D.maps[e.map].gs); if (s === "*bocha") return tile("bocha", x, y); if (JUEGO.dibujar?.(e, x, y)) return;
    if (s === "*item") return void (e.n.dy || ctx.drawImage(IMG.objetos, 0, 0, 16, 16, x, y, 16, 16)); if (s === "*arbusto") return void ctx.drawImage(IMG.objetos, 16, 0, 16, 16, x, y, 16, 16); if (s === "*piedra") return void ctx.drawImage(IMG.objetos, 32, 0, 16, 16, x, y, 16, 16);
    if (s[0] === "#") return void mon(s.slice(1), x - 24, y - 48 + Math.round(Math.sin(G.t / 20) * 2)); if (s[0] === "~") return void icon(s.slice(1), x - 4, y - 8); char(s, x, y - (s === "nadador" ? 12 : 18), IDX.indexOf(e.d), e.f);
  }
  update() {
    if (!this.S) return; this.S.time += 1 / 60; if (G.t % 90 === 0 && !G.bot) { this.wet = rainy(this.S.map, this.m); this.hear(); } if (this.wet && G.t % 1500 === 30) sfx("trueno"); this.parts.update(); this.steps(); if (this.busy) { this.idle = 0; return; } this.vida.update(); if (this.p.px || this.p.py || this.plan) { this.idle = 0; this.hint = null; } else if (++this.idle === 60 && S0(this.S)) { const o = objective(); this.hint = o && !o.pista && !o.elegir ? route(this, objectiveTarget(o).goal) : null; } if (G.t % 600 === 0) { const h = new Date().getHours(); this.night = h >= 20 || h < 6; }
    for (const e of this.list(this.S.map)) if (e.n.mv && !e.mov && this.vis(e) && rnd(140) === 0) { const d = "udlr"[rnd(4)], [dx, dy] = DIR[d], X = e.x + dx, Y = e.y + dy; e.d = d; if (Math.abs(X - e.n.x) <= 2 && Math.abs(Y - e.n.y) <= 2 && ".g".includes(this.cell(e.map, X, Y) || "#") && this.free(e.map, X, Y, d, true) && !(this.m.wp || []).some((w) => w[0] === X && w[1] === Y)) this.walk(e, d); }
  }

  // ---------- Movimiento ----------
  /** Mueve a un personaje una celda. */
  async walk(e, d, n = 16) { const [dx, dy] = DIR[d]; e.d = d; e.mov = true; e.x += dx; e.y += dy; e.alt = !e.alt; for (let i = 1; i <= n; i++) { const r = 16 - Math.round(i * 16 / n); e.px = -dx * r; e.py = -dy * r; e.f = i < n * 0.6 ? (e.alt ? 0 : 2) : 1; await frame(); } e.px = e.py = 0; e.f = 1; e.mov = false; }
  /** Mueve a quien juega. Cambia de mapa si cruza un borde. */
  async stepTo(d, n, o = {}) {
    const S = this.S, p = this.p, [dx, dy] = DIR[d]; const q = this.norm(S.map, S.x + dx * (o.jump ? 2 : 1), S.y + dy * (o.jump ? 2 : 1)); if (!q) return; const len = o.jump ? 32 : 16; if (q[0] !== S.map) { S.map = q[0]; this.entered(true); } S.x = q[1]; S.y = q[2]; S.d = IDX.indexOf(d); p.alt = !p.alt; this.vida.step(d);
    for (let i = 1; i <= n; i++) { const r = len - Math.round(i * len / n); p.px = -dx * r; p.py = -dy * r; p.f = o.slide ? 1 : i < n * 0.6 ? (p.alt ? 0 : 2) : 1; if (o.jump) p.h = Math.round(Math.sin(i / n * Math.PI) * 10); this.vida.k = i / n; await frame(); } p.px = p.py = p.h = 0; p.f = 1;
  }
  /** Música, eco y clima del lugar. Las casas siguen con la música del pueblo. */
  tune() { const S = this.S, m = this.m, out = m.k === "in" && m.mu === "pueblo" && S.door && D.maps[S.door[0]]; music((out || m).mu); space(m.k === "cave" ? 0.5 : /^(liga|fama)/.test(S.map) ? 0.35 : 0.06); this.wet = rainy(S.map, m); this.hear(); if (m.en || m.k === "cave") preload("salvaje"); }
  /** Ambiente: mar si hay agua cerca, pájaros de día, grillos de noche, gotas en las cuevas. */
  hear() {
    const S = this.S, m = this.m, h = phase(), o = {}; if (m.k === "in") { if (this.wet = rainy(S.door?.[0] || "", D.maps[S.door?.[0]] || m)) o.lluvia = 0.3; this.wet = false; return ambient(o); }
    let n = 0; for (let y = -7; y < 8; y++) for (let x = -7; x < 8; x++) if (this.cell(S.map, S.x + x, S.y + y) === "w") n++; if (n > 3) o.mar = Math.min(0.75, n / 90); if (m.k === "cave") return ambient(/volcan/.test(S.map) ? { lava: 0.8 } : m.mu === "umbra" ? { maquinas: 0.6 } : m.base === "nieve" ? { viento: 0.7, goteo: 0.4 } : { ...o, goteo: 1 });
    if (this.wet) o.lluvia = 1; else if (m.nieva) o.viento = 0.8; else if (m.base === "tierra") o.viento = 0.6; else if (h) { o.pajaros = m.base === "bosque" ? 1 : 0.6; if (n > 40) { o.gaviotas = 1; o.pajaros = 0.2; } } else { o.grillos = 0.8; if (m.base === "bosque") o.buhos = 1; } ambient(o);
  }
  entered(quiet) { const S = this.S, m = this.m; if (m.k === "out") { S.visited[S.map] = 1; } if (this.lastName !== m.n) { this.lastName = m.n; if (m.k !== "in") this.banner = [m.n, G.t]; } this.tune(); if (!quiet) { this.ents = {}; this.vida.rel = [0, 0]; this.vida.L = []; this.vida.map = null; this.pz = { t: [], f: [] }; } this.hint = null; }
  /** Cuadros que tarda un paso: con la palanca depende de cuánto se la mueva. */
  pace() { return this.S.surf || held.b || this.S.opts.run || this.plan?.far ? 8 : stick.on ? Math.round(22 - 14 * stick.m) : this.plan ? 11 : 16; }
  /**
   * Próximo paso hacia donde apunta la palanca: siempre arriba, abajo o a un costado.
   * Una vez que se camina en una dirección, hay que pasarse con claridad (unos 55°) para doblar, así el pulgar torcido no saca del camino.
   */
  aim(fresh) {
    const { x, y } = stick, h = x < 0 ? "l" : "r", v = y < 0 ? "u" : "d", X = Math.abs(x), Y = Math.abs(y), K = 1.43;
    if (!fresh && this.dir === h && Y < X * K) return h; if (!fresh && this.dir === v && X < Y * K) return v; return X >= Y ? h : v;
  }
  async move(d, sure) {
    const S = this.S; if (this.dir !== d && sure) this.dir = d; else if (this.dir !== d) { this.dir = d; for (let i = 0; i < 4; i++) await frame(); if (!G.bot && !stick.on && !held[{ u: "up", d: "down", l: "left", r: "right" }[d]]) return; }
    const [dx, dy] = DIR[d], X = S.x + dx, Y = S.y + dy;
    const wild = this.vida.at(X, Y); if (wild) return this.meet(wild, true);
    const ball = this.at(S.map, X, Y); if (ball?.n.s === "*bocha" && rolls(this, S.map, X + dx, Y + dy, this.puzzle())) {
      const P = (this.m.bt || []).filter((q) => q[2] === "p"), n = () => P.filter((q) => opens(S.map, this.puzzle(), q[3])).length, a = n(), from = [S.map, S.x, S.y]; sfx("tope"); this.walk(ball, d, 18); this.parts.dust(X * 16 + 8, Y * 16 + 14, ["#f0e8d0", "#c8b898"], 5, 0.6); await this.stepTo(d, 18); await wait(1); if (P.some((q) => q[0] === ball.x && q[1] === ball.y)) sfx("clic"); if (n() > a) await this.solved(); return this.after(from);
    }
    if (!this.free(S.map, X, Y, d)) { this.p.f = 1; if (G.t - (this.bumpT || 0) > 24) { sfx("tope"); this.bumpT = G.t; } await wait(8); return; }
    const q = this.norm(S.map, X, Y), c = this.cell(...q);
    if ("v<>".includes(c)) { const z = this.norm(S.map, X + dx, Y + dy); if (!z || !this.free(S.map, X + dx, Y + dy, d)) return void await wait(8); sfx("salto"); await this.stepTo(d, 26, { jump: true }); return this.after(); }
    if (S.surf && c !== "w") S.surf = 0; const from = [S.map, S.x, S.y];
    await this.stepTo(d, this.pace());
    for (let k = drift(this.cell(S.map, S.x, S.y), [d, null]), i = 0; k && i < 200; k = drift(this.cell(S.map, S.x, S.y), k), i++) { const [a, b] = DIR[k[0]]; if (this.cell(S.map, S.x + a, S.y + b) === "w" || !this.free(S.map, S.x + a, S.y + b, k[0])) break; if (SPIN[this.cell(S.map, S.x, S.y)]) sfx("lanzar"); await this.stepTo(k[0], 5, { slide: true }); }
    return this.after(from);
  }
  /** Suena y tiembla cuando se abre algo. */
  async solved() { const f = this.m.pf; if (f?.startsWith("p_")) setFlag(f); this.busy++; sfx("evo"); for (let i = 0; i < 18; i++) { this.cam = [i & 2 ? 1 : -1, 0]; await frame(); } this.cam = null; this.busy--; }
  /** Botones y flores bajo los pies. */
  async tread() {
    const id = this.S.map; if (!this.m.bt || !puzzling(id)) return; const st = this.puzzle(), all = opens(id, st, "f"), k = step(id, this.S.x, this.S.y, st); if (!k) return; this.pz = { t: st.t, f: st.f };
    if (k === "x") { sfx("baja"); this.toast("Se cerraron las flores"); } else if (k === "f") { sfx("xp"); this.parts.burst(this.S.x * 16 + 8, this.S.y * 16 + 10, ["#ffd0f0", "#ff80c0", "#fff0a0"], 8, 1.2); } else sfx("clic"); if (k === "b" || (k === "f" && !all && opens(id, st, "f"))) await this.solved();
  }
  /** Todo lo que puede pasar al terminar un paso. */
  async after(from) {
    const S = this.S, m = this.m; S.steps++; await this.tread(); const wild = this.pend || this.vida.at(S.x, S.y); if (wild) return this.meet(wild, false); if (S.care) { S.care.xp++; if (S.care.xp >= xpFor(sp(S.care.s).g, S.care.lv + 1)) levelUp(S.care); }
    const w = (m.wp || []).find((w) => w[0] === S.x && w[1] === S.y); if (w) return this.warp(w, from);
    const t = (m.tg || []).find((t) => S.x >= t.x && S.y >= t.y && S.x < t.x + t.w && S.y < t.y + t.h && !(t.no && flag(t.no)) && !(t.si && !flag(t.si)) && (!JUEGO.ve || JUEGO.ve(t))); if (t && this.story[t.sc]) { await this.script(() => this.story[t.sc](null, t)); return; }
    if (S.party.length && await this.spotted()) return;
    if (S.rep > 0 && --S.rep === 0) { await this.script(() => say("Se terminó el efecto del repelente.")); }
    const c = this.cell(S.map, S.x, S.y), L = c === "w" ? m.en?.w : "gc".includes(c) ? m.en?.g : null; if (c === "g") sfx("pasto"); if (this.calm > 0) this.calm--; else if (L && S.party.length && !G.noEnc && chance(c === "g" ? 11 : c === "c" ? 7 : 5)) await this.wild(L); // tras un combate hay tres pasos de respiro
  }
  async wild(L) {
    const S = this.S, [id, , a, b] = weighted(L), lv = JUEGO.nivel(a + rnd(b - a + 1)), lead = S.party.find((x) => x.hp > 0); if (!lead || (S.rep > 0 && lv < lead.lv)) return;
    await this.script(() => this.battle({ foes: [makeMon(JUEGO.especie(id, lv), lv)] })); this.calm = 3;
  }
  /** Choque con una criatura del mapa. `mine`: fue quien juega el que se acercó. */
  async meet(b, mine) { this.pend = null; const S = this.S; this.vida.drop(b); if (!S.party.some((m) => m.hp > 0) || (S.rep > 0 && !mine)) return; await this.script(() => this.battle({ foes: [b.m], edge: this.vida.edge(b, mine), ai: b.m.alfa ? 2 : 0 })); this.calm = 3; }
  /** ¿Algún entrenador vio a quien juega? */
  async spotted() {
    const S = this.S; for (const e of this.list(S.map)) {
      if (!e.n.tr || flag(e.n.id) || !this.vis(e) || !e.n.see || e.mov) continue; const [dx, dy] = DIR[e.d]; let k = 0;
      for (let i = 1; i <= e.n.see; i++) { const x = e.x + dx * i, y = e.y + dy * i; if (x === S.x && y === S.y) { k = i; break; } const c = this.cell(S.map, x, y); if (c === "#" || c === null || this.at(S.map, x, y)) break; }
      if (!k) continue; await this.script(async () => { music("encuentro"); sfx("alerta"); await this.emote(e); const d0 = e.d; let n = 0; for (; n < k - 1; n++) { const c = this.cell(e.map, e.x + dx, e.y + dy); if ((c === "w") !== (e.n.s === "nadador")) break; await this.walk(e, d0, 10); } this.dir = OPP[e.d]; await this.trainer(e); while (n-- > 0) await this.walk(e, OPP[d0], 10); e.d = d0; }); return true;
    } return false;
  }
  async emote(e, k = "!") { this.bub = [e, k, G.t]; await wait(36); this.bub = null; }

  // ---------- Puertas ----------
  async fadeTo(v, n = 12) { const a = this.fade; await tween(n, (t) => { this.fade = a + (v - a) * t; }); }
  async warp([, , to, at], from) {
    const S = this.S, old = this.m; let d = this.dir; this.busy++; sfx("puerta"); await this.fadeTo(1);
    if (old.k === "out" && from) S.door = [...from, IDX.indexOf(OPP[d])];
    if (to === "@") { const [a, b, c, e] = S.door; Object.assign(S, { map: a, x: b, y: c, d: e ?? 0 }); } else { const q = at || D.maps[to].sp.in; S.map = to; S.x = q[0]; S.y = q[1]; if (q[2] && q[2] !== "=") this.dir = q[2]; }
    S.surf = 0; this.entered(); await wait(4); if (this.plan && !this.plan.far) this.plan = null; await this.fadeTo(0); this.busy--; flush();
  }
  async teleport(map, x, y, d = "d") { await this.fadeTo(1); Object.assign(this.S, { map, x, y, surf: 0 }); this.dir = d; this.entered(); await this.fadeTo(0); }
  canRope() { return this.m.k === "cave" && !this.m.n.startsWith("Umbra") && !!this.S.door; }

  // ---------- Combates ----------
  bg() { return this.S.surf ? "agua" : this.m.bg; }
  /** o: {foes, trainer?, soft?, legend?, ai?, potions?, music?}. Si se pierde (y no es soft) lanza Lost. */
  async battle(o) {
    const S = this.S; S.party.forEach((m) => delete m.evoReady); const b = await fight({ party: o.solo ? [S.party.find((m) => m.hp > 0)] : S.party, bg: this.bg(), wet: this.wet, cave: this.m.k === "cave", share: has("repartir") && !!S.opts.share, ...o }); S.dex.seen[b.e.m.s] = 2; this.fought = true; this.plan = null;
    if (b.result === "win" || b.result === "catch") { for (const m of b.e.party) count("vencer", sp(m.s).t, 1); if (b.e.m.alfa) { count("alfa"); const it = chance(50) ? "caramelo" : "pepita"; give(it); jingle("objeto"); await say(`El alfa cuidaba algo. ¡{J} encontró ${itemInfo(it).n}!`); } } if (b.imps) count("impulso", null, b.imps); if (b.guards) count("guardia", null, b.guards);
    if (b.result === "lose" && !o.soft) throw new Lost(); if (b.result === "lose") healAll();
    if (b.caught) { const m = b.caught, fresh = !S.dex.own[m.s]; if (fresh) { sfx("sube"); await say(`¡Los datos de ${sp(m.s).n} se registraron en la FreeDex!`); } await nameMon(m); const k = addMon(m); if (k > 0) await say(`${name(m)} fue enviado a la caja ${k}.`); else if (k < 0) await say("¡No hay más lugar! Lo dejaste ir."); }
    if (b.trainer && b.result === "win") { const n = Math.floor((b.trainer.pay || 30) * b.e.party[b.e.party.length - 1].lv * (has("medallon") ? 2 : 1)); S.money = Math.min(999999, S.money + n); sfx("dinero"); await say(`Recibiste $${n} por ganar.`); }
    await checkEvolutions(S.party); this.tune(); return b;
  }
  /** Combate contra un personaje entrenador: {c, n, p, l, i} + opciones de jefe. */
  async duel(t, sprite, o = {}) { return this.battle({ foes: t.p.map(([id, n, mv]) => [id, JUEGO.nivel(n), mv]).map(([id, lv, mv]) => makeMon(JUEGO.especie(id, lv), lv, { iv: o.iv ?? 10, sh: 0, na: 0, mv })), trainer: { name: t.n || t.c, full: [t.c, t.n].filter(Boolean).join(" "), sprite, lose: t.l, pay: t.pay, boss: o.boss }, ai: o.ai ?? 1, potions: o.potions || 0, music: o.music || (/Umbra/.test(t.c) ? "umbra_c" : undefined), soft: o.soft, aguanta: o.aguanta, solo: o.solo }); }
  async trainer(e) { const t = e.n.tr; await say(t.i); await this.duel(t, e.n.s, { ai: 1 }); setFlag(e.n.id); }
  async script(f) {
    this.busy++; this.busyN = (this.busyN || 0) + 1; this.fought = false; try { return await f(); } catch (x) { if (!(x instanceof Lost)) throw x; await this.whiteout(); } finally { this.busy--; flush(); }
  }
  async whiteout() {
    const S = this.S; this.fade = 1; music(null); for (const k of ["elite1", "elite2", "elite3", "elite4", "campeon"]) delete S.flags[k + "_ok"]; const l = Math.floor(S.money * 0.1); S.money -= l; jingle("derrota"); await say(`{J} se quedó sin FreeMon en condiciones de pelear...|Perdiste $${l} en el apuro.`); healAll(); S.surf = 0;
    if (S.heal) { Object.assign(S, { map: "centro", x: 6, y: 5, door: S.heal }); this.dir = "u"; } else { const c = JUEGO.casa; Object.assign(S, { map: c.map, x: c.x, y: c.y, door: [...c.door] }); this.dir = c.dir; } this.entered(); await this.fadeTo(0); await say(S.heal ? "Tus FreeMon ya están como nuevos. ¡No te rindas!" : JUEGO.casa.t);
  }

  // ---------- Interacción ----------
  async interact() {
    const S = this.S, [dx, dy] = DIR[this.dir], q = this.norm(S.map, S.x + dx, S.y + dy); if (!q) return; const e = this.at(...q); if (e) return this.script(() => this.talk(e)); const r = this.vida.rel; if (this.vida.mate && r[0] === dx && r[1] === dy) return this.script(async () => { await say(this.vida.talk()); await checkEvolutions(S.party); });
    if (q[0] !== S.map) return; const s = (this.m.sg || []).find((s) => s[0] === q[1] && s[1] === q[2]); if (s) return this.script(() => s[2][0] === "!" ? this.story[s[2].slice(1)](null) : say(s[2]));
    if (this.cell(...q) === "w" && !S.surf && has("tabla")) return this.script(async () => { if (await yes("El agua está tranquila. ¿Usás la tabla?")) { S.surf = 1; sfx("agua"); await this.stepTo(this.dir, 16); } });
  }
  async talk(e) {
    const n = e.n; if (n.s === "*item" && n.it) { setFlag(n.id); give(n.it, n.n || 1); jingle("objeto"); return say(`¡{J} encontró ${n.n > 1 ? n.n + " × " : ""}${itemInfo(n.it).n}!`); }
    if (JUEGO.hablar && await JUEGO.hablar(n, this) !== undefined) return;
    if (n.s === "*arbusto") { if (!has("machete")) return say("Este arbusto parece fácil de cortar."); sfx("romper"); setFlag(n.id); return say("¡Cortaste el arbusto con el machete!"); }
    if (n.s === "*bocha" || n.s === "*barrera") { await say(n.s === "*bocha" ? "Es pesada, pero rueda. Se empuja caminando contra ella." : "Está cerrada. Algo en esta sala la abre."); return this.restart(); } if (n.s === "*piedra") { if (!has("pico")) return say("Esta roca está llena de grietas. Con la herramienta justa se rompería."); sfx("romper"); setFlag(n.id); return say("¡Rompiste la roca con el pico!"); }
    if (/^\w/.test(n.s)) { while (e.mov) await frame(); e.d = OPP[this.dir]; }
    if (n.sc?.startsWith("enc_")) return errand(n.sc.slice(4)); if (n.tr && !flag(n.id)) return this.trainer(e); if (n.sc && this.story[n.sc]) return this.story[n.sc](e); if (n.t) await say(n.t);
  }
  async fish() {
    const S = this.S, [dx, dy] = DIR[this.dir], q = this.norm(S.map, S.x + dx, S.y + dy), L = this.m.en?.f; if (!q || this.cell(...q) !== "w" || S.surf) return say("Acá no se puede pescar. Ponete de frente al agua."); if (!L) return say("No parece haber nada en estas aguas.");
    sfx("agua"); await say("Lanzaste la línea...", { auto: 60 }); if (chance(20)) return say("Nada. Ni una mojarrita."); await this.emote(null); await say("¡Picó algo!"); const [id, , a, b] = weighted(L); const lv = JUEGO.nivel(a + rnd(b - a + 1)); await this.battle({ foes: [makeMon(JUEGO.especie(id, lv), lv)] });
  }
  async action(a) {
    if (a === "rope") { sfx("evo"); const [m, x, y] = this.S.door; await this.teleport(m, x, y); } else if (a === "fish") await this.script(() => this.fish());
    else if (a === "fly") await this.script(async () => { if (this.m.k !== "out") return say("Acá adentro no hay lugar para volar."); const t = await mapScreen(true); if (!t) return; sfx("lanzar"); const S = this.S; this.p.hide = true; let y = 0; this.fly = () => { const X = CX(), Y = CY() - y; mon("eaglace", X - 24, Y - 44); char(S.g, X, Y - 38, 0, 1); }; await tween(40, (k) => { y = k * k * (V.h / 2 + 50); }); await this.fadeTo(1); this.fly = null; this.p.hide = false; const f = D.maps[t].fly; await this.teleport(t, f[0], f[1]); });
  }
  /** Bucle principal de juego. */
  async run() {
    { const S = this.S, c = this.cell(S.map, S.x, S.y), a = this.m.sp?.in; if (a && (c === null || /[#1-8]/.test(c) || this.at(S.map, S.x, S.y))) { S.x = a[0]; S.y = a[1]; } } // el mapa pudo cambiar desde que se guardó la partida
    push(this); this.entered(); await this.fadeTo(0); if (this.onStart) { const f = this.onStart; this.onStart = null; await this.script(f); }
    for (;;) {
      if (this.pend && !this.busy) { await this.meet(this.pend, false); continue; }
      if (G.bot) { await G.bot.step(this); await frame(); continue; }
      if (this.busy) { await frame(); continue; }
      const b = pressed(); if (b) this.plan = null; if (b === "start") { sfx("ok"); this.busy++; const r = await startMenu(); this.busy--; flush(); if (r?.act) await this.action(r.act); continue; }
      if (b === "a") { await this.interact(); continue; }
      if (stick.on) { this.p.f = 1; const fresh = G.t - (this.steerT ?? -9) > 4; await this.move(this.aim(fresh), !fresh || stick.m > 0.5); this.steerT = G.t; continue; }
      const k = ["up", "down", "left", "right"].filter((x) => held[x]).sort((x, y) => held[y] - held[x])[0]; if (k) { this.p.f = 1; await this.move(KEY[k]); continue; }
      if (this.plan) { await this.follow(); continue; }
      await frame();
    }
  }
}
const S0 = (S) => !!S && !G.bot && S.opts.guia !== 0;
