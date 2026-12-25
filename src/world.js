// Mapa: movimiento, personajes, puertas, encuentros, entrenadores e interacción.
import { D, itemInfo, sp } from "./data.js";
import { G, H, IMG, W, canvas, ctx, flush, frame, held, pressed, push, tween, wait } from "./core.js";
import { box, char, icon, mon, rect, shade, text, textW } from "./gfx.js";
import { chance, makeMon, name, rnd, weighted, xpFor, levelUp } from "./mon.js";
import { jingle, music, sfx } from "./audio.js";
import { fight } from "./scene.js";
import { Parts, air, clouds, darkness, fireflies, phase, shadow } from "./fx.js";
import { checkEvolutions, mapScreen, nameMon, startMenu } from "./menus.js";
import { addMon, flag, give, has, healAll, setFlag } from "./state.js";
import { say, yes } from "./ui.js";

const m0 = { pasto: ["#a8f060", "#58c040"], bosque: ["#80c850", "#388838"], nieve: ["#ffffff", "#c0e0f0"], tierra: ["#e8c878", "#a88848"], menta: ["#b0f8d8", "#48b890"], claro: ["#d0f878", "#78c040"], gris: ["#d0d0d8", "#888898"] };
export const DIR = { d: [0, 1], l: [-1, 0], r: [1, 0], u: [0, -1] }; const IDX = "dlru", OPP = { d: "u", u: "d", l: "r", r: "l" }, SIDE = { u: "n", d: "s", l: "w", r: "e" }, KEY = { up: "u", down: "d", left: "l", right: "r" };
const FXG = { pasto: 3, arena: 3, tierra: 3, bosque: 4, gris: 4, menta: 4, claro: 5, nieve: 6 }, MX = 9, MY = 7;
export class Lost extends Error {}

export class World {
  constructor(story) { this.story = story; this.cache = new Map(); this.ents = {}; this.p = { px: 0, py: 0, f: 1, alt: 0, h: 0 }; this.fade = 0; this.banner = null; this.bub = null; this.cam = null; this.busy = 0; this.parts = new Parts(); this.stepT = -99; this.stepK = null; }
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
  vis(e) { const n = e.n; return !e.gone && !(n.no && flag(n.no)) && !(n.si && !flag(n.si)) && !(n.s[0] === "*" && n.id && flag(n.id)); }
  at(id, x, y) { return this.list(id).find((e) => e.x === x && e.y === y && this.vis(e)); }
  ent(id) { return this.list(this.S.map).find((e) => e.n.id === id); }
  free(id, x, y, d, who) {
    const q = this.norm(id, x, y); if (!q) return false; const c = this.cell(...q); if (c === null || c === "#" || this.at(...q)) return false; if (who && q[0] === this.S.map && q[1] === this.S.x && q[2] === this.S.y) return false;
    if (c === "w") return !who && !!this.S.surf; if (c === "v") return !who && d === "d"; if (c === "<") return !who && d === "l"; if (c === ">") return !who && d === "r"; return true;
  }

  // ---------- Dibujo ----------
  image(id) {
    if (this.cache.has(id)) { const v = this.cache.get(id); this.cache.delete(id); this.cache.set(id, v); return v; }
    const m = D.maps[id], w = m.w + MX * 2, h = m.h + MY * 2, [a, g] = canvas(w * 16, h * 16), [b, o] = canvas(w * 16, h * 16), T = (c, t, x, y) => t && c.drawImage(IMG.tiles, t % 64 * 16, (t >> 6) * 16, 16, 16, x * 16, y * 16, 16, 16), e = (v, n) => v < 0 ? ((v % 2) + 2) % 2 : v >= n ? n - 2 + ((v - n) % 2) : v;
    for (let y = -MY; y < m.h + MY; y++) for (let x = -MX; x < m.w + MX; x++) { const out = x < 0 || y < 0 || x >= m.w || y >= m.h; if (out && m.k === "in") { g.fillStyle = "#000"; g.fillRect((x + MX) * 16, (y + MY) * 16, 16, 16); continue; } const i = e(y, m.h) * m.w + e(x, m.w); T(g, m.g[i], x + MX, y + MY); T(o, m.o[i], x + MX, y + MY); }
    if (this.cache.size > 9) this.cache.delete(this.cache.keys().next().value); this.cache.set(id, [a, b]); return [a, b];
  }
  near() { const m = this.m, L = [[this.S.map, 0, 0]]; for (const [s, [t, o]] of Object.entries(m.co || {})) { const b = D.maps[t]; L.push([t, s === "n" || s === "s" ? o : s === "w" ? -b.w : m.w, s === "w" || s === "e" ? o : s === "n" ? -b.h : m.h]); } return L; }
  draw() {
    if (!this.S) return; const S = this.S, p = this.p, m = this.m; let cx = S.x * 16 + p.px - 112, cy = S.y * 16 + p.py - 72; if (this.cam) { cx += this.cam[0]; cy += this.cam[1]; } cx = Math.round(cx); cy = Math.round(cy);
    const wf = [0, 1, 2, 1][Math.floor(G.t / 16) % 4], ox = ((cx % 16) + 16) % 16, oy = ((cy % 16) + 16) % 16; for (let y = -oy; y < H; y += 16) for (let x = -ox; x < W; x += 16) ctx.drawImage(IMG.fx, wf * 16, 0, 16, 16, x, y, 16, 16);
    const L = this.near(), blit = (k) => { for (const [i, [id, x, y]] of L.entries()) { const im = this.image(id)[k], b = D.maps[id]; if (!i) { ctx.drawImage(im, cx + MX * 16, cy + MY * 16, W, H, 0, 0, W, H); continue; } const X = x * 16 - cx, Y = y * 16 - cy; if (X > W || Y > H || X + b.w * 16 < 0 || Y + b.h * 16 < 0) continue; if (k === 0) { ctx.save(); ctx.beginPath(); ctx.rect(X, Y, b.w * 16, b.h * 16); ctx.clip(); for (let yy = -oy; yy < H; yy += 16) for (let xx = -ox; xx < W; xx += 16) ctx.drawImage(IMG.fx, wf * 16, 0, 16, 16, xx, yy, 16, 16); ctx.restore(); } ctx.drawImage(im, MX * 16, MY * 16, b.w * 16, b.h * 16, X, Y, b.w * 16, b.h * 16); } };
    blit(0); this.glints(L, cx, cy); const Q = [];
    for (const [id, x, y] of L) for (const e of this.list(id)) if (this.vis(e)) Q.push([(y + e.y) * 16 + e.py, (x + e.x) * 16 + e.px - cx, (y + e.y) * 16 + e.py - cy, e, id]);
    Q.push([S.y * 16 + p.py + 0.5, 112, 72, null, S.map]); Q.sort((a, b) => a[0] - b[0]);
    for (const [, x, y, e, id] of Q) {
      if (x < -48 || x > W + 32 || y < -48 || y > H + 48) continue; const c = this.cell(id, e ? e.x : S.x, e ? e.y : S.y);
      if (e) { if (e.n.s[0] !== "*") shadow(x + 8, y + 13, e.n.s[0] === "#" ? 18 : 6); this.sprite(e, x, y); } else { const X = 112 - (this.cam?.[0] || 0), Y = 72 - (this.cam?.[1] || 0); if (p.hide) continue; if (!S.surf) shadow(X + 8, Y + 13, p.h ? 5 : 6, p.h ? 0.35 : 0.24); if (S.surf) { const b = Math.round(Math.sin(G.t / 16)); ctx.fillStyle = "#785030"; ctx.beginPath(); ctx.ellipse(X + 8, Y + 11 + b, 12, 5, 0, 0, 7); ctx.fill(); ctx.fillStyle = "#e8b868"; ctx.beginPath(); ctx.ellipse(X + 8, Y + 9 + b, 12, 5, 0, 0, 7); ctx.fill(); char(S.g, X, Y - 21 + b, S.d, 1); } else char(S.g, X, Y - 18 - p.h, S.d, p.f); }
      if (c === "g" && !(e ? e.px || e.py : p.px || p.py || p.h) && (!e || e.n.s[0] !== "*")) ctx.drawImage(IMG.fx, FXG[D.maps[id].base] * 16, 0, 16, 16, x + (!e && G.t - this.stepT < 14 ? G.t >> 2 & 1 : 0), y, 16, 16);
    }
    this.parts.draw(-cx, -cy); blit(1); for (const [, x, y, e] of Q) if (e?.n.dy) ctx.drawImage(IMG.objetos, 0, 0, 16, 16, x, y + e.n.dy, 16, 16);
    if (this.fly) this.fly(cx, cy); if (this.bub) { const [e, k, t] = this.bub, X = e ? (e.x * 16 + e.px - cx) : 112, Y = (e ? e.y * 16 + e.py - cy : 72) - 30 - Math.min(6, (G.t - t) * 1.5); box(X - 1, Y - 2, 18, 16); text(k, X + 8, Y, "#d03020", null, 1); }
    if (m.nieva) { ctx.fillStyle = "#fff"; for (let i = 0; i < 40; i++) ctx.fillRect(((i * 73 + G.t * 0.5 - cx) % 250 + 250) % 250, ((i * 41 + G.t * 0.9 - cy) % 170 + 170) % 170, 2, 2); }
    if (m.tint) { ctx.globalAlpha = 0.2; rect(0, 0, W, H, "#7080b0"); ctx.globalAlpha = 0.08; ctx.fillStyle = "#fff"; for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.ellipse(((i * 97 + G.t * 0.3) % 340) - 50, 20 + i * 26, 70, 16, 0, 0, 7); ctx.fill(); } ctx.globalAlpha = 1; }
    this.lights(m, L, cx, cy); if (this.eclipse) shade(this.eclipse);
    if (this.banner) { const t = G.t - this.banner[1], y = t < 12 ? -22 + t * 2 : t > 110 ? 2 - (t - 110) * 2 : 2; if (t > 124) this.banner = null; else { const w = textW(this.banner[0]) + 24; box(4, y, w, 20); text(this.banner[0], 4 + w / 2, y + 5, "#404048", "#d0d0c8", 1); } }
    if (this.fade) shade(this.fade);
  }
  /** Destellos del agua. */
  glints(L, cx, cy) {
    const x0 = Math.floor(cx / 16), y0 = Math.floor(cy / 16); ctx.fillStyle = "#ffffff";
    for (let y = y0; y <= y0 + 10; y++) for (let x = x0; x <= x0 + 15; x++) { const h = ((x * 73856093) ^ (y * 19349663)) >>> 0, k = Math.sin(G.t * 0.04 + h % 63); if (h % 3 || k < 0.4) continue; const z = L.find(([id, a, b]) => x >= a && y >= b && x < a + D.maps[id].w && y < b + D.maps[id].h); if (!z || this.cell(z[0], x - z[1], y - z[2]) !== "w") continue; ctx.globalAlpha = (k - 0.4) * 1.1; ctx.fillRect(x * 16 - cx + h % 10, y * 16 - cy + (h >> 5) % 13, 3 + (h >> 9) % 3, 1); }
    ctx.globalAlpha = 1;
  }
  /** Luz de la hora, puertas encendidas de noche, cuevas a oscuras y lo que flota en el aire. */
  lights(m, L, cx, cy) {
    if (m.k === "cave") return darkness(m.base === "nieve" ? "#98a8cc" : "#686884", [[120 - (this.cam?.[0] || 0), 76 - (this.cam?.[1] || 0), 92 + Math.sin(G.t * 0.07) * 2, "#a89c88"]]);
    if (m.k !== "out") return; const h = phase(); if (!m.nieva) { if (h) clouds(cx, cy); if (!m.tint) air(m.base, cx, cy); } if (h === 2) return; if (h !== 0) return darkness(h === 1 ? "#fae0e4" : "#ffd6b0", []);
    const S = []; for (const [id, x, y] of L) for (const w of D.maps[id].wp || []) if (D.maps[w[2]]?.k === "in") { const X = (x + w[0]) * 16 - cx + 8, Y = (y + w[1]) * 16 - cy; S.push([X, Y + 4, 44, "#a88848"], [X, Y - 12, 26, "#604c20"]); }
    darkness("#7484c8", [...S, [120, 76, 48, "#383430"]]); if (!m.nieva) fireflies(cx, cy);
  }
  /** Hojas al pisar pasto alto y polvo al correr. */
  steps() {
    const S = this.S, k = `${S.map},${S.x},${S.y}`; if (k === this.stepK) return; const first = !this.stepK || !this.stepK.startsWith(S.map + ","); this.stepK = k; if (first) { this.parts.L.length = 0; return; }
    const c = this.cell(S.map, S.x, S.y), x = S.x * 16 + 8, y = S.y * 16 + 12; if (c === "g") { this.stepT = G.t; for (let i = 0; i < 6; i++) this.parts.add({ x: x + rnd(12) - 6, y, vx: (rnd(100) - 50) / 70, vy: -0.6 - rnd(60) / 80, g: 0.07, c: m0[this.m.base] || m0.pasto, s: 2, gr: 1, n: 22 }); } else if (held.b && !S.surf) this.parts.dust(x, y, ["#ffffff", "#e0d8c0"], 3, 0.5);
  }
  sprite(e, x, y) {
    const s = e.n.s;
    if (s === "*item") return void (e.n.dy || ctx.drawImage(IMG.objetos, 0, 0, 16, 16, x, y, 16, 16)); if (s === "*arbusto") return void ctx.drawImage(IMG.objetos, 16, 0, 16, 16, x, y, 16, 16); if (s === "*piedra") return void ctx.drawImage(IMG.objetos, 32, 0, 16, 16, x, y, 16, 16);
    if (s[0] === "#") return void mon(s.slice(1), x - 24, y - 48 + Math.round(Math.sin(G.t / 20) * 2)); if (s[0] === "~") return void icon(s.slice(1), x - 4, y - 8); char(s, x, y - 18, IDX.indexOf(e.d), e.f);
  }
  update() {
    if (!this.S) return; this.S.time += 1 / 60; this.parts.update(); this.steps(); if (this.busy) return; if (G.t % 600 === 0) { const h = new Date().getHours(); this.night = h >= 20 || h < 6; }
    for (const e of this.list(this.S.map)) if (e.n.mv && !e.mov && this.vis(e) && rnd(140) === 0) { const d = "udlr"[rnd(4)], [dx, dy] = DIR[d], X = e.x + dx, Y = e.y + dy; e.d = d; if (Math.abs(X - e.n.x) <= 2 && Math.abs(Y - e.n.y) <= 2 && ".g".includes(this.cell(e.map, X, Y) || "#") && this.free(e.map, X, Y, d, true) && !(this.m.wp || []).some((w) => w[0] === X && w[1] === Y)) this.walk(e, d); }
  }

  // ---------- Movimiento ----------
  /** Mueve a un personaje una celda. */
  async walk(e, d, n = 16) { const [dx, dy] = DIR[d]; e.d = d; e.mov = true; e.x += dx; e.y += dy; e.alt = !e.alt; for (let i = 1; i <= n; i++) { const r = 16 - Math.round(i * 16 / n); e.px = -dx * r; e.py = -dy * r; e.f = i < n * 0.6 ? (e.alt ? 0 : 2) : 1; await frame(); } e.px = e.py = 0; e.f = 1; e.mov = false; }
  /** Mueve a quien juega. Cambia de mapa si cruza un borde. */
  async stepTo(d, n, o = {}) {
    const S = this.S, p = this.p, [dx, dy] = DIR[d]; const q = this.norm(S.map, S.x + dx * (o.jump ? 2 : 1), S.y + dy * (o.jump ? 2 : 1)); if (!q) return; const len = o.jump ? 32 : 16; if (q[0] !== S.map) { S.map = q[0]; this.entered(true); } S.x = q[1]; S.y = q[2]; S.d = IDX.indexOf(d); p.alt = !p.alt;
    for (let i = 1; i <= n; i++) { const r = len - Math.round(i * len / n); p.px = -dx * r; p.py = -dy * r; p.f = o.slide ? 1 : i < n * 0.6 ? (p.alt ? 0 : 2) : 1; if (o.jump) p.h = Math.round(Math.sin(i / n * Math.PI) * 10); await frame(); } p.px = p.py = p.h = 0; p.f = 1;
  }
  entered(quiet) { const S = this.S, m = this.m; if (m.k === "out") { S.visited[S.map] = 1; } if (this.lastName !== m.n) { this.lastName = m.n; if (m.k !== "in") this.banner = [m.n, G.t]; } music(m.mu); if (!quiet) this.ents = {}; }
  async move(d) {
    const S = this.S; if (this.dir !== d) { this.dir = d; for (let i = 0; i < 4; i++) await frame(); if (!G.bot && !held[{ u: "up", d: "down", l: "left", r: "right" }[d]]) return; }
    const [dx, dy] = DIR[d], X = S.x + dx, Y = S.y + dy;
    if (!this.free(S.map, X, Y, d)) { this.p.f = 1; if (G.t - (this.bumpT || 0) > 24) { sfx("tope"); this.bumpT = G.t; } await wait(8); return; }
    const q = this.norm(S.map, X, Y), c = this.cell(...q);
    if ("v<>".includes(c)) { const z = this.norm(S.map, X + dx, Y + dy); if (!z || !this.free(S.map, X + dx, Y + dy, d)) return void await wait(8); sfx("salto"); await this.stepTo(d, 26, { jump: true }); return this.after(); }
    if (S.surf && c !== "w") S.surf = 0; const from = [S.map, S.x, S.y];
    await this.stepTo(d, S.surf ? 8 : held.b || S.opts.run ? 8 : 16);
    while (this.cell(S.map, S.x, S.y) === "i" && this.free(S.map, S.x + dx, S.y + dy, d)) await this.stepTo(d, 5, { slide: true });
    return this.after(from);
  }
  /** Todo lo que puede pasar al terminar un paso. */
  async after(from) {
    const S = this.S, m = this.m; S.steps++; if (S.care) { S.care.xp++; if (S.care.xp >= xpFor(sp(S.care.s).g, S.care.lv + 1)) levelUp(S.care); }
    const w = (m.wp || []).find((w) => w[0] === S.x && w[1] === S.y); if (w) return this.warp(w, from);
    const t = (m.tg || []).find((t) => S.x >= t.x && S.y >= t.y && S.x < t.x + t.w && S.y < t.y + t.h && !(t.no && flag(t.no)) && !(t.si && !flag(t.si))); if (t && this.story[t.sc]) { await this.script(() => this.story[t.sc](null, t)); return; }
    if (S.party.length && await this.spotted()) return;
    if (S.rep > 0 && --S.rep === 0) { await this.script(() => say("Se terminó el efecto del repelente.")); }
    const c = this.cell(S.map, S.x, S.y), L = c === "w" ? m.en?.w : "gc".includes(c) ? m.en?.g : null; if (c === "g") sfx("pasto"); if (L && S.party.length && !G.noEnc && chance(c === "g" ? 11 : c === "c" ? 7 : 5)) await this.wild(L);
  }
  async wild(L) {
    const S = this.S, [id, , a, b] = weighted(L), lv = a + rnd(b - a + 1), lead = S.party.find((x) => x.hp > 0); if (!lead || (S.rep > 0 && lv < lead.lv)) return;
    await this.script(() => this.battle({ foes: [makeMon(id, lv)] }));
  }
  /** ¿Algún entrenador vio a quien juega? */
  async spotted() {
    const S = this.S; for (const e of this.list(S.map)) {
      if (!e.n.tr || flag(e.n.id) || !this.vis(e) || !e.n.see || e.mov) continue; const [dx, dy] = DIR[e.d]; let k = 0;
      for (let i = 1; i <= e.n.see; i++) { const x = e.x + dx * i, y = e.y + dy * i; if (x === S.x && y === S.y) { k = i; break; } const c = this.cell(S.map, x, y); if (c === "#" || c === null || this.at(S.map, x, y)) break; }
      if (!k) continue; await this.script(async () => { music(null); sfx("alerta"); await this.emote(e); const d0 = e.d; let n = 0; for (; n < k - 1; n++) { const c = this.cell(e.map, e.x + dx, e.y + dy); if (c === "w" && e.n.s !== "nadador") break; await this.walk(e, d0, 10); } this.dir = OPP[e.d]; await this.trainer(e); while (n-- > 0) await this.walk(e, OPP[d0], 10); e.d = d0; }); return true;
    } return false;
  }
  async emote(e, k = "!") { this.bub = [e, k, G.t]; await wait(36); this.bub = null; }

  // ---------- Puertas ----------
  async fadeTo(v, n = 12) { const a = this.fade; await tween(n, (t) => { this.fade = a + (v - a) * t; }); }
  async warp([, , to, at], from) {
    const S = this.S, old = this.m; let d = this.dir; this.busy++; sfx("puerta"); await this.fadeTo(1);
    if (old.k === "out" && from) S.door = [...from, IDX.indexOf(OPP[d])];
    if (to === "@") { const [a, b, c, e] = S.door; Object.assign(S, { map: a, x: b, y: c, d: e ?? 0 }); } else { const q = at || D.maps[to].sp.in; S.map = to; S.x = q[0]; S.y = q[1]; if (q[2] && q[2] !== "=") this.dir = q[2]; }
    S.surf = 0; this.entered(); await wait(4); await this.fadeTo(0); this.busy--; flush();
  }
  async teleport(map, x, y, d = "d") { await this.fadeTo(1); Object.assign(this.S, { map, x, y, surf: 0 }); this.dir = d; this.entered(); await this.fadeTo(0); }
  canRope() { return this.m.k === "cave" && !this.m.n.startsWith("Umbra") && !!this.S.door; }

  // ---------- Combates ----------
  bg() { return this.S.surf ? "agua" : this.m.bg; }
  /** o: {foes, trainer?, soft?, legend?, ai?, potions?, music?}. Si se pierde (y no es soft) lanza Lost. */
  async battle(o) {
    const S = this.S; S.party.forEach((m) => delete m.evoReady); const b = await fight({ party: S.party, bg: this.bg(), cave: this.m.k === "cave", share: has("repartir") && !!S.opts.share, ...o }); S.dex.seen[b.e.m.s] = 2;
    if (b.result === "lose" && !o.soft) throw new Lost(); if (b.result === "lose") healAll();
    if (b.caught) { const m = b.caught, fresh = !S.dex.own[m.s]; if (fresh) { sfx("sube"); await say(`¡Los datos de ${sp(m.s).n} se registraron en la FreeDex!`); } await nameMon(m); const k = addMon(m); if (k > 0) await say(`${name(m)} fue enviado a la caja ${k}.`); else if (k < 0) await say("¡No hay más lugar! Lo dejaste ir."); }
    if (b.trainer && b.result === "win") { const n = Math.floor((b.trainer.pay || 30) * b.e.party[b.e.party.length - 1].lv * (has("medallon") ? 2 : 1)); S.money = Math.min(999999, S.money + n); sfx("dinero"); await say(`Recibiste $${n} por ganar.`); }
    await checkEvolutions(S.party); music(this.m.mu); return b;
  }
  /** Combate contra un personaje entrenador: {c, n, p, l, i} + opciones de jefe. */
  async duel(t, sprite, o = {}) { return this.battle({ foes: t.p.map(([id, lv, mv]) => makeMon(id, lv, { iv: o.iv ?? 10, sh: 0, na: 0, mv })), trainer: { name: t.n || t.c, full: [t.c, t.n].filter(Boolean).join(" "), sprite, lose: t.l, pay: t.pay, boss: o.boss }, ai: o.ai ?? 1, potions: o.potions || 0, music: o.music, soft: o.soft }); }
  async trainer(e) { const t = e.n.tr; await say(t.i); await this.duel(t, e.n.s, { ai: 1 }); setFlag(e.n.id); }
  async script(f) {
    this.busy++; try { return await f(); } catch (x) { if (!(x instanceof Lost)) throw x; await this.whiteout(); } finally { this.busy--; flush(); }
  }
  async whiteout() {
    const S = this.S; this.fade = 1; music(null); for (const k of ["elite1", "elite2", "elite3", "elite4", "campeon"]) delete S.flags[k + "_ok"]; const l = Math.floor(S.money * 0.1); S.money -= l; jingle("derrota"); await say(`{J} se quedó sin FreeMon en condiciones de pelear...|Perdiste $${l} en el apuro.`); healAll(); S.surf = 0;
    if (S.heal) { Object.assign(S, { map: "centro", x: 6, y: 5, door: S.heal }); this.dir = "u"; } else { Object.assign(S, { map: "casa_j", x: 6, y: 4, door: ["albor", 6, 9, 0] }); this.dir = "r"; } this.entered(); await this.fadeTo(0); await say(S.heal ? "Tus FreeMon ya están como nuevos. ¡No te rindas!" : "¡Ay, corazón! Descansá un ratito. Tus FreeMon ya están bien.");
  }

  // ---------- Interacción ----------
  async interact() {
    const S = this.S, [dx, dy] = DIR[this.dir], q = this.norm(S.map, S.x + dx, S.y + dy); if (!q) return; const e = this.at(...q); if (e) return this.script(() => this.talk(e));
    if (q[0] !== S.map) return; const s = (this.m.sg || []).find((s) => s[0] === q[1] && s[1] === q[2]); if (s) return this.script(() => s[2][0] === "!" ? this.story[s[2].slice(1)](null) : say(s[2]));
    if (this.cell(...q) === "w" && !S.surf && has("tabla")) return this.script(async () => { if (await yes("El agua está tranquila. ¿Usás la tabla?")) { S.surf = 1; sfx("agua"); await this.stepTo(this.dir, 16); } });
  }
  async talk(e) {
    const n = e.n; if (n.s === "*item" && n.it) { setFlag(n.id); give(n.it, n.n || 1); jingle("objeto"); return say(`¡{J} encontró ${n.n > 1 ? n.n + " × " : ""}${itemInfo(n.it).n}!`); }
    if (n.s === "*arbusto") { if (!has("machete")) return say("Este arbusto parece fácil de cortar."); sfx("romper"); setFlag(n.id); return say("¡Cortaste el arbusto con el machete!"); }
    if (n.s === "*piedra") { if (!has("pico")) return say("Esta roca está llena de grietas. Con la herramienta justa se rompería."); sfx("romper"); setFlag(n.id); return say("¡Rompiste la roca con el pico!"); }
    if (/^\w/.test(n.s)) { while (e.mov) await frame(); e.d = OPP[this.dir]; }
    if (n.tr && !flag(n.id)) return this.trainer(e); if (n.sc && this.story[n.sc]) return this.story[n.sc](e); if (n.t) await say(n.t);
  }
  async fish() {
    const S = this.S, [dx, dy] = DIR[this.dir], q = this.norm(S.map, S.x + dx, S.y + dy), L = this.m.en?.f; if (!q || this.cell(...q) !== "w" || S.surf) return say("Acá no se puede pescar. Ponete de frente al agua."); if (!L) return say("No parece haber nada en estas aguas.");
    sfx("agua"); await say("Lanzaste la línea...", { auto: 60 }); if (chance(20)) return say("Nada. Ni una mojarrita."); await this.emote(null); await say("¡Picó algo!"); const [id, , a, b] = weighted(L); await this.battle({ foes: [makeMon(id, a + rnd(b - a + 1))] });
  }
  async action(a) {
    if (a === "rope") { sfx("evo"); const [m, x, y] = this.S.door; await this.teleport(m, x, y); } else if (a === "fish") await this.script(() => this.fish());
    else if (a === "fly") await this.script(async () => { if (this.m.k !== "out") return say("Acá adentro no hay lugar para volar."); const t = await mapScreen(true); if (!t) return; sfx("lanzar"); const S = this.S; this.p.hide = true; let y = 0; this.fly = () => { const X = 112, Y = 72 - y; mon("eaglace", X - 24, Y - 44); char(S.g, X, Y - 38, 0, 1); }; await tween(40, (k) => { y = k * k * 130; }); await this.fadeTo(1); this.fly = null; this.p.hide = false; const f = D.maps[t].fly; await this.teleport(t, f[0], f[1]); });
  }
  /** Bucle principal de juego. */
  async run() {
    push(this); this.entered(); await this.fadeTo(0); if (this.onStart) { const f = this.onStart; this.onStart = null; await this.script(f); }
    for (;;) {
      if (G.bot) { await G.bot.step(this); await frame(); continue; }
      if (this.busy) { await frame(); continue; }
      const b = pressed(); if (b === "start") { sfx("ok"); this.busy++; const r = await startMenu(); this.busy--; flush(); if (r?.act) await this.action(r.act); continue; }
      if (b === "a") { await this.interact(); continue; }
      const k = ["up", "down", "left", "right"].filter((x) => held[x]).sort((x, y) => held[y] - held[x])[0]; if (k) { this.p.f = 1; await this.move(KEY[k]); continue; }
      await frame();
    }
  }
}
