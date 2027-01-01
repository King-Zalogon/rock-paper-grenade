// Pantalla de combate: implementa la interfaz que usa el motor de battle.js.
import { JUEGO } from "./juego.js";
import { ABILITIES, D, STATS, TYPE_IDS, effect, sp } from "./data.js";
import { Battle } from "./battle.js";
import { G, IMG, V, W, btn, cover, ctx, drop, flush, frame, held, press, pressed, push, tween, wait } from "./core.js";
import { box, hpBar, item, mon, rect, round, shade, statusTag, text, textW, trainer, typeTag, white, wrap, xpBar } from "./gfx.js";
import { HUES, Parts, ambientBack, ambientFront, phase, speedLines, typeColor, zone } from "./fx.js";
import { pad, rain, sceneBack, sceneLive } from "./paisaje.js";
import { FILAS, emitters, hasPart, traits } from "./rig.js";
import { traer, viva } from "./hojas.js";
import { VIVOS } from "./vivos.js";
import { gender, maxHp, name, stats } from "./mon.js";
import { cry, jingle, music, sfx, side as pan } from "./audio.js";
import { menu, names } from "./ui.js";
import { bagScreen, forgetScreen, partyScreen } from "./menus.js";

const PI2 = Math.PI, EX = 156, PX = 22, PY = 50; let UP = 0, EY = 6; // en pantallas altas el rival sube UP puntos

const FLOOR_E = 62;
const calm = () => ({ sq: 0, lean: 0, open: 0, flap: 0, lash: 0 });

/** Fondo de la opción marcada: un poco más grande que las demás, con un borde dorado grueso que late. */
const elegida = (x, y, w, h, c) => { round(x - 2, y - 2, w + 4, h + 4, "#141828"); round(x - 1, y - 1, w + 2, h + 2, G.t % 40 < 20 ? "#ffd020" : "#fff6b8"); round(x + 1, y + 1, w - 2, h - 2, c); };
/** El mismo color, a media luz. */
const apagado = (c) => "#" + [1, 3, 5].map((i, k) => Math.round(parseInt(c.slice(i, i + 2), 16) * 0.5 + [30, 36, 56][k] * 0.5).toString(16).padStart(2, "0")).join("");
class Scene {
  constructor(o) { Object.assign(this, { bg: "pasto", msgL: [""], n: 0, off: 1, e: null, p: null, fx: null, wx: null, shake: 0, tr: 0, mask: 0, balls: null, parts: new Parts(), lines: null, flash: 0, ring: null, stop: 0 }, o); }
  update() { this.parts.update(); if (this.p?.show && this.p.m?.hp > 0 && this.p.m.hp < maxHp(this.p.m) * 0.2 && G.t % 70 === 0 && !G.bot) sfx("latido"); if (this.shake > 0) this.shake = Math.max(0, this.shake - 0.22); if (this.flash > 0) this.flash = Math.max(0, this.flash - 0.09); if (this.ring && ++this.ring.t > this.ring.n) this.ring = null; for (const v of [this.e, this.p]) if (v?.m && v.show) this.aura(v); }
  /** Partículas que una criatura larga sola: llamas, chispas y estados. */
  aura(v) {
    const back = v === this.p, x = (back ? PX : EX) + (v.dx || 0), y = (back ? PY : EY) + (v.dy || 0) - (v.up || 0); if (v.sc < 1 || (v.al ?? 1) < 0.6) return;
    if (v.m.st !== "frz") for (const [i, [ex, ey, k]] of (v.act ? [] : emitters(v.id, back)).entries()) if ((G.t + i * 5) % (k === "fuego" ? 7 : 13) === 0) this.parts.emit(x + ex, y + ey, k);
    if (v.m.sh && G.t % 34 === 0) this.parts.add({ x: x + 10 + Math.random() * 44, y: y + 8 + Math.random() * 44, c: ["#ffffff", "#fff080"], s: 2, n: 14 });
    const st = v.m.hp > 0 && v.m.st, X = x + 14 + Math.random() * 36, Y = y + 20 + Math.random() * 30; if (!st || G.t % 16) return;
    if (st === "psn" || st === "tox") this.parts.emit(X, Y, "veneno"); else if (st === "brn") this.parts.emit(X, Y, "fuego"); else if (st === "par") { this.parts.emit(X, Y, "electrico"); this.parts.emit(X, Y, "electrico"); } else if (st === "frz") this.parts.add({ x: X, y: Y, c: "#ffffff", s: 1, n: 12 });
  }
  draw() {
    UP = Math.round(V.oy * 0.42); EY = 6 - UP; const [zx, zy, zw, zh] = zone(), s = Math.round(this.off * 240), q = Math.ceil(this.shake), sx = q ? Math.round((Math.random() * 2 - 1) * q) : 0, sy = q ? Math.round((Math.random() * 2 - 1) * q * 0.6) : 0;
    const hy = 46 - UP; ctx.save(); ctx.translate(sx, sy); sceneBack(this.bg, zx, zy - 4, zw, zh + 8, hy); sceneLive(this.bg, zx, zy, zw, hy, phase() === 0); const pads = () => { pad(this.bg, EX + 32 - s, EY + FLOOR_E, 46, 11); pad(this.bg, PX + 32 + s, 112, 62, 13); }; pads(); ambientBack(this.bg);
    if (this.wx) { ctx.globalAlpha = 0.16; rect(zx, zy, zw, zh, { sun: "#ffc020", rain: "#203880", hail: "#d0f0ff" }[this.wx]); ctx.globalAlpha = 1; } if (this.lines) speedLines(...this.lines);
    if (this.lines) pads();
    this.shadow(this.e, EX - s, EY + FLOOR_E, 21); const eFront = this.e?.front; if (!eFront) this.side(this.e, EX - s, EY, false); this.side(this.p, PX + s, PY, true); if (eFront) this.side(this.e, EX, EY, false);
    if (this.wx && this.wx !== "sun") { ctx.fillStyle = this.wx === "rain" ? "#a8c8ff" : "#ffffff"; for (let k = 0; k < 36; k++) { const t = G.t * (this.wx === "rain" ? 5 : 2) + k * 53; const x = (k * 71 - t * 0.4) % zw, y = zy + t % zh; ctx.fillRect(Math.round(zx + (x < 0 ? x + zw : x)), y, this.wx === "rain" ? 1 : 2, this.wx === "rain" ? 6 : 2); } }
    ambientFront(this.bg); if (this.wet) { ctx.save(); ctx.beginPath(); ctx.rect(zx, zy, zw, zh); ctx.clip(); ctx.translate(-V.ox, -V.oy); rain(0, 0); ctx.restore(); } this.parts.draw();
    if (this.ring) { const { x, y, t, n, c, r } = this.ring; ctx.globalAlpha = 1 - t / n; ctx.strokeStyle = c; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(x, y, 4 + r * t / n, (4 + r * t / n) * 0.7, 0, 0, 7); ctx.stroke(); ctx.globalAlpha = 1; }
    if (this.fx) { const [y, fw, fh, n] = D.meta.anims[this.fx.an], k = Math.min(n - 1, Math.floor(this.fx.t / this.fx.sp)); ctx.drawImage(IMG.anims, k * fw, y, fw, fh, Math.round(this.fx.x - fw / 2), Math.round(this.fx.y - fh / 2), fw, fh); }
    if (this.flash) { ctx.globalAlpha = Math.min(0.75, this.flash); rect(zx, zy, zw, zh, "#fff"); ctx.globalAlpha = 1; } ctx.restore();
    this.plate(this.e, false); this.plate(this.p, true); this.pips();
    if (this.balls) for (const [L, x, d, y] of this.balls) { rect(x - 6, y + 9, 74, 1, "#181c28"); L.forEach((m, k) => { const X = x + k * d; round(X, y, 7, 7, "#202830"); round(X + 1, y + 1, 5, 5, m.hp > 0 ? "#e84838" : "#707880"); rect(X + 1, y + 3, 5, 1, "#202830"); rect(X + 3, y + 3, 1, 1, "#fff"); }); }
    this.fly?.(); rect(-V.ox, 112, V.w, 48, "#283848"); box(0, 112, W, 48, "#305878", "#d8b048"); let k = this.n; this.msgL.forEach((l, j) => { white(l.slice(0, Math.max(0, k)), 12, 119 + j * 15); k -= l.length; });
    this.over?.(); if (this.mask) shade(this.mask);
  }
  /** Cartel con nombre, nivel y vida. Entra deslizándose desde su lado. */
  plate(v, mine) {
    if (!v) return; const to = v.m && v.bar ? 1 : 0; v.pl = (v.pl ?? 0) + (to - (v.pl ?? 0)) * 0.22; if (Math.abs(to - v.pl) < 0.02) v.pl = to; if (v.pl < 0.02 || !v.m) return;
    const m = v.m, T = sp(m.s).t, w = mine ? 112 : 108, o = Math.round((1 - v.pl) * 124), x = mine ? 126 + o : 4 - o, y = mine ? 71 : 6 - UP, h = mine ? 38 : 28, low = v.hp / maxHp(m) <= 0.2 && v.hp > 0, jig = low && G.t % 50 < 4 ? 1 : 0;
    ctx.globalAlpha = 0.3; round(x + 2, y + 3, w, h, "#000"); ctx.globalAlpha = 1; round(x, y + jig, w, h, "#283040"); const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, "#fffdf0"); g.addColorStop(1, "#dcd8c0"); round(x + 1, y + 1 + jig, w - 2, h - 2, g); T.forEach((t, k) => rect(x + 1 + (mine ? w - 5 : 0), y + 3 + jig + Math.round(k * (h - 6) / T.length), 3, Math.round((h - 6) / T.length), typeColor(t)));
    const L = x + (mine ? 6 : 8), Q = x + w - (mine ? 8 : 5), Y = y + jig, gn = gender(m), nm = name(m); text(nm, L, Y + 3); text(gn, L + 3 + textW(nm), Y + 3, gn === "♀" ? "#d84878" : "#3878d0", null); text((L + textW(nm + gn) + 6 + textW("Nv" + m.lv) > Q ? "" : "Nv") + m.lv, Q, Y + 3, "#404048", "#d0d0c8", 2);
    const bx = L + 25, bw = Q - bx - 2; round(bx - 14, Y + 16, bw + 17, 8, "#384050"); round(bx - 14, Y + 15, 14, 10, "#384050"); text("PS", bx - 12, Y + 14, "#f8b030", null); hpBar(bx + 1, Y + 18, bw, v.hp / maxHp(m)); if (!mine && this.fc?.[1] && v.hp > 0) { const M = maxHp(m), a = Math.max(0, v.hp - this.fc[1]) / M, b = Math.max(0, v.hp - this.fc[0]) / M, q = v.hp / M; ctx.globalAlpha = 0.45 + 0.35 * Math.sin(G.t * 0.14); rect(bx + 1 + Math.round(bw * a), Y + 18, Math.max(1, Math.round(bw * (q - a))), 4, "#ffffff"); ctx.globalAlpha = 1; rect(bx + 1 + Math.round(bw * b), Y + 17, 1, 6, "#ffffff"); } if (m.st) statusTag(m.st, L - 1, mine ? Y + 25 : Y + 15);
    if (!mine && !m.st && G.S?.dex.own[m.s]) { round(L, Y + 16, 7, 7, "#283040"); round(L + 1, Y + 17, 5, 5, "#f8f8f8"); rect(L + 2, Y + 17, 3, 2, "#e84838"); rect(L + 1, Y + 19, 5, 1, "#283040"); } if (mine) { text(`${Math.max(0, Math.ceil(v.hp))}/${maxHp(m)}`, Q - 1, Y + 24, "#404048", "#d0d0c8", 2); rect(x + 6, Y + 35, w - 14, 2, "#a8a890"); xpBar(x + 6, Y + 35, w - 14, m); }
  }
  /** Tres estrellas de Impulso sobre el cartel propio. */
  pips() {
    const v = this.p; if (!v?.m || !v.pl || v.pl < 0.9) return; const n = this.b?.imp || 0, full = n >= 3; round(190, 59, 44, 12, "#283040"); for (let k = 0; k < 3; k++) { const on = k < n, z = on && this.pop > 0 ? Math.sin(this.pop / 20 * PI2) * 2 : 0; text("★", 195 + k * 13, 60 - z, on ? full && G.t % 30 < 15 ? "#ffffff" : "#ffb020" : "#586070", null); } if (this.pop > 0) this.pop--;
  }
  async impulse(n, used) { if (used) { sfx("evo"); const [x, y] = this.at(this.p); this.flash = 0.4; this.parts.burst(x, y, ["#ffffff", "#ffe060", "#ff9020"], 26, 3); this.ring = { x, y, t: 0, n: 20, c: "#ffd040", r: 46 }; await wait(14); } else { sfx("xp"); this.pop = 20; await wait(4); } }
  async guard(s) { const v = this.me(s), [x, y] = this.at(v); sfx("clic"); v.a = calm(); v.tint = "#80b8ff"; this.ring = { x, y, t: 0, n: 26, c: "#a0d0ff", r: 38 }; await tween(18, (t) => { v.tk = Math.sin(t * PI2) * 0.6; v.a.sq = -0.12 * Math.sin(t * PI2); }); v.tint = null; v.a = calm(); }
  async warn(s) { const v = this.me(s), [x, y] = this.at(v); sfx("alerta"); this.ring = { x, y, t: 0, n: 30, c: "#ff5030", r: 50 }; for (let i = 0; i < 26; i++) { this.parts.gather(x, y, ["#ff5030", "#ffb040"]); v.dx = i & 2 ? 1 : -1; await frame(); } v.dx = 0; }
  shadow(s, x, y, r) { if (!s?.m || !s.show || (s.sc ?? 1) < 0.4 || s.sink > 30) return; const up = Math.max(0, (s.up || 0) - (s.dy || 0)); ctx.globalAlpha = 0.28 * (s.al ?? 1); ctx.fillStyle = "#081018"; ctx.beginPath(); ctx.ellipse(Math.round(x + 32 + (s.dx || 0)), y + Math.max(0, s.gy || 0), Math.max(8, r - up * 0.22), Math.max(2, 5 - up * 0.05), 0, 0, 7); ctx.fill(); ctx.globalAlpha = 1; }
  /** Empieza una acción de las que tienen dibujos propios; `paso` son los ticks de cada cuadro. Sin nombre, vuelve al reposo. */
  actuar(v, act = null, paso = 8) { v.act = viva(v.id) ? act : null; v.t0 = G.t; v.paso = paso; v.dio = false; }
  /** Cuadro que toca. El ataque sigue al movimiento: se agazapa, salta, golpea al llegar y se recompone al volver. */
  cuadro(v) {
    if (!v.act) return -1; const f = FILAS[v.act], k = Math.floor((G.t - v.t0) / v.paso); if (v.act === "festejo") return f + k % 4; if (v.act !== "ataque") return f + Math.min(3, k);
    const lejos = Math.abs(v.dx || 0); if (lejos > 60 || v.a?.open === 1) { v.dio = true; return f + (lejos > 60 ? VIVOS[v.id].cerca ?? 2 : 2); } return f + (v.dio ? 3 : lejos > 14 ? 1 : 0);
  }
  side(s, x, y, back) {
    if (!s) return;
    if (s.tr) { const dx = Math.round(this.tr * 120) * (back ? -1 : 1); if (back) { const f = this.tr > 0 ? Math.min(1, Math.floor(this.tr * 4)) : 0; ctx.drawImage(IMG.backs, G.S.g === "chica" ? 64 : 0, f * 64, 64, 62, x + dx, y, 64, 62); } else trainer(s.tr, x + dx, y); }
    if (!s.m || !s.show || (s.blink && G.t % 6 < 3)) return; const sink = s.sink || 0, a = s.a ||= calm(); a.st = s.m.hp > 0 ? s.m.st : null; a.low = s.bar && s.hp > 0 && s.hp / maxHp(s.m) <= 0.25; a.still = s.freeze; const vuelta = back && s.act === "festejo"; a.fr = !back || vuelta ? this.cuadro(s) : -1; // al festejar se da vuelta
    const hot = !back && this.b?.e.v?.power && !s.tint; const o = { back: back && !vuelta, flip: vuelta, sh: s.m.sh, scale: s.sc ?? 1, flash: s.fl || 0, tint: hot ? "#ff3818" : s.tint, tk: hot ? 0.22 + 0.18 * Math.sin(G.t * 0.2) : s.tk, clip: sink ? Math.max(0, 64 - sink) : undefined, alpha: s.al ?? 1, rot: s.rot || 0, pivot: s.pivot, dark: s.dark, a }, X = x + (s.dx || 0), Y = y + (s.dy || 0) + sink;
    if (s.trail) { s.ghosts = [[X, Y], ...(s.ghosts || [])].slice(0, 7); for (const k of [6, 4, 2]) if (s.ghosts[k]) mon(s.id, s.ghosts[k][0], s.ghosts[k][1], { ...o, alpha: 0.14 + (6 - k) * 0.05, tint: s.trail, tk: 0.7 }); } else s.ghosts = null;
    s.up = mon(s.id, X, Y, o);
  }
  // ---------- Mensajes ----------
  async msg(t, quick) {
    if (!t) return; this.msgL = wrap(names(t), 216); this.n = 0; const N = this.msgL.join("").length, sp2 = [1, 2, 5][G.S?.opts?.txt ?? 1]; flush();
    while (this.n < N) { await frame(); this.n += held.a || held.b ? 4 : sp2; } for (let i = 0; i < (quick ? 12 : 44); i++) { await frame(); if (pressed() || ((held.a || held.b) && i > 10)) break; }
  }
  setMsg(t) { this.msgL = wrap(names(t), 104); this.n = 999; }
  me(s) { return s.id ? this.e : this.p; }
  // ---------- Entradas y salidas ----------
  at(v) { const mine = v === this.p; return [(mine ? PX : EX) + 32, (mine ? PY : EY) + 36]; }
  async intro(b) {
    this.b = b; push(this); this.e = { m: null, id: 0 }; this.p = { m: null, tr: 1 }; this.tr = 0; this.msgL = [""];
    const w = b.e.party[0]; if (b.trainer) this.e.tr = b.trainer.sprite; else { Object.assign(this.e, { m: w, id: w.s, hp: w.hp, show: true, dark: true, a: calm() }); }
    await tween(40, (t) => { this.off = (1 - t) ** 1.6; }); this.off = 0;
    if (b.trainer) { this.balls = [[b.p.party, 176, 9, 100], [b.e.party, 10, 9, 14 - UP]]; await this.msg(`¡${b.trainer.full} te desafía!`); this.balls = null; await tween(18, (t) => { this.tr = t; }); this.e.tr = null; this.tr = 0; }
    else { await wait(6); this.e.dark = false; await tween(10, (t) => { this.e.fl = 1 - t; }); this.e.fl = 0; if (b.legend) { this.lines = [sp(w.s).t[0], 0, -1]; await tween(16, (t) => { this.lines[1] = t; }); } await this.roar(this.e); if (w.sh) await this.sparkle(EX + 32, EY + 36); if (this.lines) { await tween(16, (t) => { this.lines[1] = 1 - t; }); this.lines = null; } await this.msg(b.legend ? `¡${sp(w.s).n} te mira fijo!` : w.alfa ? `¡Un ${sp(w.s).n} alfa! ¡Es enorme!` : w.vg ? `¡Apareció un ${sp(w.s).n} con mucho vigor!` : `¡Apareció un ${sp(w.s).n} salvaje!`); }
  }
  async sparkle(x, y) { this.fx = { an: "starfall", x, y, t: 0, sp: 5 }; sfx("sube"); for (let i = 0; i < 26; i++) { this.fx.t++; await frame(); } this.fx = null; }
  /** Grito: cada cuerpo se presenta a su manera. */
  async roar(v) {
    const tr = traits(v.id), a = v.a ||= calm(), S = Math.sin, [x, y] = this.at(v); cry(v.id); const T = HUES[tr.type]; if (v === this.e) this.actuar(v, "festejo", 9);
    if (tr.ghost) for (let i = 0; i < 26; i++) { v.al = i % 5 < 2 ? 0.35 : 1; a.lean = S(i * 0.5) * 5; await frame(); } else if (tr.body === "vuela") await tween(30, (t) => { v.dy = -Math.round(S(t * Math.PI) * 16); a.flap = 1.5 * S(t * Math.PI); });
    else if (tr.body === "salto") await tween(28, (t) => { const k = Math.abs(S(t * Math.PI * 2)); v.dy = -Math.round(k * 10); a.sq = k < 0.3 ? -0.14 : 0.08; }); else if (tr.body === "flota") await tween(32, (t) => { v.dy = -Math.round(S(t * Math.PI) * 8); a.lean = S(t * Math.PI * 4) * 6; });
    else if (tr.body === "goma") await tween(34, (t) => { a.sq = S(t * Math.PI * 6) * 0.26 * (1 - t); }); else if (tr.body === "roca") { for (let j = 0; j < 2; j++) { await tween(7, (t) => { a.sq = t * 0.1; v.dy = -Math.round(t * 5); }); v.dy = 0; a.sq = -0.12; this.shake = 2.5; sfx("golpe"); this.parts.dust(x, y + 24); await wait(6); } }
    else if (tr.body === "tiembla") for (let i = 0; i < 26; i++) { v.dx = i & 2 ? 2 : -2; await frame(); } else if (tr.body === "meca") for (const [q, l] of [[-0.12, 4], [0.08, -4], [-0.08, 2], [0, 0]]) { a.sq = q; a.lean = l; await wait(6); }
    else if (tr.body === "onda" || tr.body === "vaiven") await tween(34, (t) => { a.lean = S(t * Math.PI * 4) * 9 * (1 - t * 0.6); a.sq = S(t * Math.PI) * 0.1; }); else await tween(32, (t) => { const k = S(t * Math.PI); a.sq = k * 0.14; a.lean = -k * 5; a.open = k; a.flap = k; });
    if (v.id && hasPart(v.id, "F")) this.parts.burst(x, y - 14, T, 10, 1.4); Object.assign(v, { dx: 0, dy: 0, al: 1, act: null }); Object.assign(a, calm());
  }
  /** Cómo llega al campo al salir de su cápsula. */
  async land(v) {
    const tr = traits(v.id), a = v.a = calm(), mine = v === this.p, [x, y] = this.at(v); Object.assign(v, { show: true, sc: 1, fl: 1, al: 1, sink: 0, dx: 0, dy: 0, rot: 0 }); const white = (t) => { v.fl = Math.max(0, 1 - t * 1.6); };
    if (tr.body === "vuela") await tween(30, (t) => { v.dy = -Math.round((1 - t) ** 2 * 70); v.dx = Math.round(Math.sin(t * 5) * 14 * (1 - t)); a.flap = 1.6; white(t); }); else if (tr.ghost || tr.body === "flota") { for (let i = 0; i <= 30; i++) { v.al = i < 24 && i % 4 < 2 ? 0.15 : i / 30; v.dy = -Math.round((1 - i / 30) * 18); white(i / 30); await frame(); } }
    else if (tr.body === "roca") { sfx("lanzar"); await tween(14, (t) => { v.dy = -Math.round((1 - t * t) * 84); white(t); }); this.shake = 5; sfx("romper"); this.parts.dust(x, y + 24, undefined, 18, 2.4); a.sq = -0.25; await tween(14, (t) => { a.sq = -0.25 * (1 - t); }); }
    else if (tr.body === "onda") { this.parts.dust(x, y + 24, HUES[tr.type], 12); await tween(26, (t) => { v.sink = Math.round((1 - t) * 60); a.lean = Math.sin(t * 9) * 8 * (1 - t); white(t); }); v.sink = 0; } else if (tr.body === "goma") { await tween(12, (t) => { v.sc = 0.2 + t * 0.8; white(t); }); await tween(24, (t) => { a.sq = Math.sin(t * Math.PI * 5) * 0.3 * (1 - t); }); }
    else { const h = tr.body === "salto" ? 34 : 20; await tween(16, (t) => { v.sc = Math.min(1, 0.3 + t); v.dy = -Math.round(Math.sin(t * Math.PI) * h); a.sq = 0.1; white(t); }); v.dy = 0; a.sq = -0.2; this.parts.dust(x, y + 24); sfx("tope"); await tween(12, (t) => { a.sq = -0.2 * Math.cos(t * 6) * (1 - t); }); }
    Object.assign(v, { sc: 1, fl: 0, al: 1, dx: 0, dy: 0, sink: 0, a: calm() }); if (mine || this.b?.trainer) await this.roar(v);
  }
  async send(s, m) {
    const v = this.me(s), foe = s.id === 1, b = this.b; if (G.S && foe) { G.S.dex.seen[m.s] = 1; }
    if (foe && !b.trainer) { Object.assign(v, { m, id: m.s, hp: m.hp, bar: true, show: true }); return; }
    await this.msg(foe ? `¡${b.trainer.name} saca a ${name(m)}!` : b.e.m && b.e.m.hp < maxHp(b.e.m) / 3 ? `¡Terminalo, ${name(m)}!` : `¡Adelante, ${name(m)}!`, true);
    if (!foe && v.tr) { await tween(20, (t) => { this.tr = t; }); v.tr = null; this.tr = 0; }
    const x = (foe ? EX : PX) + 32, y = foe ? EY + 52 : PY + 48, x0 = foe ? 240 : -10; sfx("lanzar");
    await tween(16, (t) => { const X = Math.round(x0 + (x - x0) * t - 12), Y = Math.round(y - 12 - Math.sin(t * Math.PI) * 40); this.fly = () => item(m.ball || "capsula", X, Y); this.parts.add({ x: X + 12, y: Y + 12, c: "#ffffff", n: 10 }); }); this.fly = null; sfx("abrir");
    const T = HUES[sp(m.s).t[0]]; this.flash = 0.6; this.parts.burst(x, y - 14, T, 22, 3); this.ring = { x, y: y - 14, t: 0, n: 18, c: T[0], r: 44 }; Object.assign(v, { m, id: m.s, hp: m.hp, dark: false, tint: null }); await this.land(v); v.bar = true; if (m.sh) await this.sparkle(x, y - 16); await wait(12);
  }
  async recall(s) { const v = this.me(s), [x, y] = this.at(v); await this.msg(`¡${name(s.m)}, volvé!`, true); v.bar = false; sfx("abrir"); await tween(14, (t) => { v.sc = 1 - t; v.tint = "#ff5040"; v.tk = Math.min(1, t * 2); this.parts.gather(x, y + 12, ["#ffffff", "#ff8070"]); }); Object.assign(v, { show: false, tint: null, sc: 1 }); await wait(8); }
  /** Cada cuerpo cae distinto. */
  async faint(s) {
    const v = this.me(s), tr = traits(v.id), a = v.a = calm(), d = s.id ? 1 : -1, [x, y] = this.at(v); cry(v.id, true); v.freeze = false; const cae = viva(v.id) && v === this.e; if (cae) this.actuar(v, "desmayo", 13); for (let i = 0; i < 14; i++) { v.dx = i & 2 ? 1 : -1; await frame(); } v.dx = 0; sfx("caida");
    if (cae) { await wait(46); await tween(20, (t) => { v.al = 1 - t; }); } // tiene dibujos propios: se acurruca y se apaga
    else if (tr.ghost) await tween(34, (t) => { v.al = (1 - t) * (G.t % 6 < 3 ? 1 : 0.6); v.dy = -Math.round(t * 18); a.lean = Math.sin(t * 14) * 8; if (G.t % 2) this.parts.emit(x + (Math.random() - 0.5) * 36, y + (Math.random() - 0.5) * 36, "sombra"); });
    else if (tr.body === "goma" || tr.type === "agua") await tween(30, (t) => { a.sq = -0.75 * t; v.sink = Math.round(Math.max(0, t - 0.7) / 0.3 * 64); if (t > 0.3 && G.t % 3 === 0) this.parts.dust(x, y + 26, HUES[tr.type], 2); }); else if (tr.body === "vuela" || tr.body === "flota") await tween(32, (t) => { v.dx = Math.round(Math.sin(t * 9) * 9); v.rot = d * t * 0.5; v.sink = Math.round(t * t * 66); });
    else if (tr.body === "roca" || tr.body === "meca") { await tween(16, (t) => { v.pivot = 60; v.rot = d * t * t * 0.6; }); this.shake = 5; sfx("romper"); this.parts.dust(x, y + 24, undefined, 18, 2.2); await tween(12, (t) => { v.sink = Math.round(t * 66); }); }
    else { await tween(10, (t) => { a.sq = -0.22 * t; a.lean = d * 6 * t; }); await tween(18, (t) => { a.lean = d * (6 + t * 10); v.sink = Math.round(t * t * 66); }); this.parts.dust(x, y + 24, undefined, 6); }
    Object.assign(v, { show: false, bar: false, sink: 0, dx: 0, dy: 0, rot: 0, pivot: undefined, al: 1, act: null, a: calm() }); if (s.id === 1 && !this.b.trainer) music("victoria");
  }
  // ---------- Golpes ----------
  async anim(s, f, mv) {
    if (G.S?.opts?.fx === 0) return; const self = mv.c === "S" && !mv.e.some((e) => /^(foe|psn|tox|par|slp|brn|frz|cnf|leech)/.test(e)), t = this.me(self ? s : f), u = this.me(s), foe = t === this.e, x = (foe ? EX : PX) + 32, y = (foe ? EY : PY) + 34, big = mv.c !== "S" && mv.p >= 85;
    if (big) { this.lines = [mv.t, 0, s.id ? -1 : 1]; tween(10, (k) => { if (this.lines) this.lines[1] = k; }); } u.front = true;
    const n = D.meta.anims[mv.an][3], sp2 = n > 11 ? 2 : n > 7 ? 3 : 4, go = async () => { this.fx = { an: mv.an, x, y, t: 0, sp: sp2 }; pan(x > 120 ? 0.4 : -0.4); sfx(mv.c === "S" ? "evo" : "t_" + (JUEGO.tipos[mv.t]?.suena ?? mv.t)); pan(0); while (this.fx.t < n * sp2) { this.fx.t++; await frame(); } this.fx = null; };
    if (mv.c !== "S" && u.id) this.actuar(u, "ataque");
    if (!u.m || !u.show) await go(); else if (mv.c === "F") await this.strike(u, s.id ? -1 : 1, mv, go); else if (mv.c === "E") await this.cast(u, s.id ? -1 : 1, mv, [x, y], go); else await this.trick(u, mv, self, [x, y], go);
    u.front = false; u.trail = null; u.act = null; Object.assign(u, { dx: 0, dy: 0, rot: 0, al: 1, tint: null }); u.a = calm(); if (this.lines) { const L = this.lines; tween(8, (k) => { L[1] = 1 - k; }).then(() => { if (this.lines === L) this.lines = null; }); }
  }
  /** Golpe físico: ocho maneras de llegar hasta el rival, según la criatura. */
  async strike(u, d, mv, go) {
    const { hit, heavy, tempo } = traits(u.id), a = u.a = calm(), tx = d * 92, ty = -d * (34 + UP), q = (n) => Math.max(3, Math.round(n / tempo * (1 + heavy * 0.25))), S = Math.sin, PI = Math.PI, c = HUES[mv.t], to = (k, h = 0) => { u.dx = Math.round(tx * k); u.dy = Math.round(ty * k - h); }, [x, y] = this.at(u);
    const impact = () => { this.parts.burst(x + tx * 1.2, y + ty * 1.2, c, 12, 2.4); }, home = async (n = 12, h = 0) => { u.trail = null; await tween(q(n), (k) => { to((1 - k) * 0.9, S(k * PI) * h); a.sq = a.lean = 0; }); };
    if (hit === "emb") { await tween(q(12), (k) => { u.dx = -d * Math.round(k * 12); a.lean = -d * 5 * k; a.sq = -0.1 * k; if (G.t % 4 === 0) this.parts.dust(x - d * 14, y + 24, undefined, 2); }); u.trail = c[1]; sfx("lanzar"); await tween(q(7), (k) => { to(k * k); a.lean = d * 8; a.sq = 0.06; }); impact(); a.sq = -0.16; await go(); await home(); }
    else if (hit === "sal") { await tween(q(10), (k) => { a.sq = -0.26 * k; }); sfx("salto"); await tween(q(16), (k) => { to(k, S(k * PI) * 40); a.sq = 0.16 * (1 - k); a.flap = 1; }); a.sq = -0.2; impact(); this.shake = 2; await go(); await home(16, 26); }
    else if (hit === "mor") { await tween(q(9), (k) => { to(k * 0.75); a.lean = d * 4 * k; a.open = k; }); u.trail = c[1]; await tween(5, (k) => { to(0.75 + k * 0.3); a.lean = d * 10; }); a.open = 0; impact(); sfx("golpe"); const g = go(); for (let j = 0; j < 2; j++) { await tween(5, (k) => { a.open = S(k * PI); u.dx = Math.round(tx * 1.05 - d * S(k * PI) * 7); }); } a.lean = d * 6; await g; await home(); }
    else if (hit === "gir") { await tween(q(12), (k) => { a.sq = -0.15; u.rot = -d * k * 0.7; }); u.trail = c[1]; sfx("lanzar"); await tween(q(16), (k) => { to(k, S(k * PI) * 10); u.rot = d * k * PI * 4; a.sq = -0.08; }); impact(); this.shake = 2; const g = go(); await tween(12, (k) => { u.rot = d * (1 - k) * PI * 2; u.dy = Math.round(ty - S(k * PI) * 16); }); u.rot = 0; await g; await home(); }
    else if (hit === "pic") { sfx("salto"); await tween(q(16), (k) => { u.dy = -Math.round(S(k * PI / 2) * (this.p === u ? 58 : 34)); u.dx = -d * Math.round(k * 16); a.flap = 2; }); await wait(4); u.trail = c[1]; sfx("lanzar"); const x0 = u.dx, y0 = u.dy; await tween(q(8), (k) => { u.dx = Math.round(x0 + (tx - x0) * k); u.dy = Math.round(y0 + (ty - y0) * k * k); u.rot = d * 0.35; a.sq = 0.1; }); impact(); u.rot = 0; await go(); await home(16, 24); }
    else if (hit === "apl") { for (let j = 1; j < 3; j++) { await tween(q(8), (k) => { to((j - 1 + k) * 0.3, S(k * PI) * 5); a.lean = (j & 1 ? 3 : -3); }); this.shake = 1.5; sfx("tope"); this.parts.dust(x + u.dx, y + 24 + u.dy, undefined, 4); } await tween(q(12), (k) => { to(0.6 + k * 0.3, S(k * PI / 2) * 30); a.sq = 0.14 * k; }); await tween(5, (k) => { to(0.9 + k * 0.1, 30 * (1 - k * k)); }); a.sq = -0.28; this.shake = 6; sfx("romper"); this.parts.dust(x + tx, y + ty + 24, undefined, 18, 2.6); impact(); await go(); await home(16); }
    else if (hit === "lat") { await tween(q(8), (k) => { to(k * 0.55); }); await tween(q(9), (k) => { a.lean = -d * 11 * k; a.lash = k; }); sfx("lanzar"); await tween(4, (k) => { a.lean = d * (-11 + 26 * k); a.lash = 2; to(0.55 + k * 0.2); }); impact(); const g = go(); await tween(12, (k) => { a.lean = d * 15 * Math.cos(k * 9) * (1 - k); }); a.lash = 0; await g; await home(); }
    else if (hit === "taj") { await tween(q(10), (k) => { a.sq = -0.12 * k; a.lean = -d * 4 * k; }); u.trail = c[0]; sfx("lanzar"); await tween(5, (k) => { to(k * 1.25); a.lean = d * 9; }); this.slash(x + tx, y + ty, d, c); impact(); await go(); u.trail = c[0]; await tween(6, (k) => { to(1.25 * (1 - k)); a.lean = -d * 6; }); }
    else { await tween(12, (k) => { u.al = G.t % 4 < 2 ? 1 - k : 0.2; a.lean = S(k * 16) * 6; if (G.t % 2) this.parts.emit(x + (Math.random() - 0.5) * 30, y, "sombra"); }); u.al = 0; await wait(10); to(0.82, 8); sfx("evo"); await tween(6, (k) => { u.al = k; u.tint = c[1]; u.tk = 1 - k; }); await tween(4, (k) => { a.lean = d * 12 * k; a.sq = 0.1; a.open = 1; }); impact(); await go(); await tween(8, (k) => { u.al = 1 - k; }); to(0); a.lean = 0; await tween(8, (k) => { u.al = k; }); }
  }
  slash(x, y, d, c) { for (let i = -16; i <= 16; i++) this.parts.add({ x: x + i * d, y: y - i, vx: d * 0.6, vy: -0.6, c, s: Math.abs(i) < 8 ? 3 : 2, gr: 1, n: 12 + (16 - Math.abs(i)) / 2 }); }
  /** Ataque especial: junta energía, la suelta y la energía viaja hasta el rival. */
  async cast(u, d, mv, [tx, ty], go) {
    const tr = traits(u.id), a = u.a = calm(), c = HUES[mv.t], [x, y] = this.at(u), S = Math.sin, up = tr.body === "vuela" || tr.body === "flota" || tr.ghost ? 14 : 0, mx = x + d * 16, my = y - 8 - up; u.tint = c[1]; sfx("xp");
    await tween(22, (k) => { u.tk = k * 0.55 * (G.t % 6 < 3 ? 1 : 0.6); a.sq = up ? 0.04 : -0.14 * k; a.lean = -d * 5 * k; a.lash = k; u.dy = -Math.round(up * k); a.flap = up ? 1.4 : 0.6; if (tr.body === "tiembla" || tr.body === "roca" || tr.body === "meca") u.dx = G.t & 2 ? 1 : -1; if (tr.hit === "gir" || tr.body === "vaiven") a.lean = S(k * 14) * 7; for (let i = 0; i < 2; i++) this.parts.gather(mx, my, c); });
    this.ring = { x: mx, y: my, t: 0, n: 14, c: c[0], r: 26 }; this.flash = mv.p >= 85 ? 0.5 : 0.2; a.open = 1; a.sq = 0.12; a.lean = d * 7; const tail = (async () => { await tween(20, (k) => { u.dx = -d * Math.round(S(k * PI2) * 5); u.tk = 0.4 * (1 - k); a.sq = 0.12 * (1 - k); a.lean = d * 7 * (1 - k); a.open = k < 0.6 ? 1 : 0; }); })();
    for (let i = 0; i < 16; i++) { for (let j = 0; j < 4; j++) { const n = 13 + Math.random() * 4, ox = (Math.random() - 0.5) * 6, oy = (Math.random() - 0.5) * 6; this.parts.add({ x: mx + ox, y: my + oy, vx: (tx - mx) / n, vy: (ty - my) / n, w: mv.t === "electrico" ? 2 : mv.t === "agua" || mv.t === "sombra" ? 0.8 : 0, c, s: (mv.p >= 85 ? 4 : 3) - (j & 1), n, a: 0.95 }); } await frame(); } this.parts.burst(tx, ty, c, 14, 2); await Promise.all([go(), tail]);
  }
  /** Movimiento de estado: una mueca propia y, si va al rival, algo que lo alcanza. */
  async trick(u, mv, self, [tx, ty], go) {
    const tr = traits(u.id), a = u.a = calm(), c = HUES[mv.t], [x, y] = this.at(u), S = Math.sin, PI = Math.PI, g = go(); if (self) this.ring = { x, y, t: 0, n: 24, c: c[1], r: 40 };
    await tween(32, (k) => {
      const e = S(k * PI); if (tr.body === "salto" || tr.hit === "sal") { u.dy = -Math.round(Math.abs(S(k * PI * 3)) * 9); a.sq = S(k * PI * 6) * 0.08; } else if (tr.hit === "gir") { u.rot = k * PI * 2; u.dy = -Math.round(e * 14); } else if (tr.body === "vuela" || tr.hit === "pic") { u.dy = -Math.round(e * 16); a.flap = e * 2; } else if (tr.ghost) { u.al = 0.5 + 0.5 * Math.abs(Math.cos(k * PI * 4)); a.lean = S(k * PI * 4) * 6; }
      else if (tr.body === "goma" || tr.body === "roca") a.sq = S(k * PI * 4) * 0.16; else if (tr.body === "onda" || tr.hit === "lat") { a.lean = S(k * PI * 4) * 10; a.lash = e; } else { a.sq = e * 0.14; a.lean = S(k * PI * 2) * 5; a.open = e; }
      if (G.t % 3 === 0) { if (self) this.parts.add({ x: x + (Math.random() - 0.5) * 44, y: y + 22, vy: -1.1, c, s: 2, gr: 1, n: 30 }); else this.parts.add({ x, y, vx: (tx - x) / 24, vy: (ty - y) / 24, w: 1, c, s: 2, n: 24 }); }
    }); u.rot = 0; await g;
  }
  async hit(s, eff) {
    const v = this.me(s), tr = traits(v.id), a = v.a = calm(), d = s.id ? 1 : -1, k0 = (eff > 1 ? 13 : eff < 1 ? 4 : 8) * (1.2 - tr.heavy * 0.6), [x, y] = this.at(v); this.actuar(v, "golpe", 7); sfx(eff > 1 ? "super" : eff < 1 ? "debil" : "golpe"); this.shake = eff > 1 ? 6 : eff < 1 ? 1 : 3; if (eff > 1) this.flash = 0.55; v.fl = 0.9; v.dx = d * Math.round(k0 * 0.6); a.lean = d * k0 * 0.7; this.parts.burst(x, y, eff > 1 ? ["#ffffff", "#fff080", "#f89030"] : ["#ffffff", "#e0e0d0"], eff > 1 ? 22 : 10, eff > 1 ? 3.2 : 2); this.ring = { x, y, t: 0, n: 12, c: "#ffffff", r: eff > 1 ? 40 : 24 };
    await wait(3); await tween(18, (t) => { v.fl = Math.max(0, 0.9 - t * 3); v.dx = d * Math.round(k0 * (1 - t) ** 2); a.lean = d * k0 * Math.cos(t * 9) * (1 - t); a.sq = tr.body === "goma" ? Math.sin(t * 16) * 0.22 * (1 - t) : -0.1 * (1 - t); v.blink = t > 0.3 && t < 0.9; }); Object.assign(v, { blink: false, fl: 0, dx: 0, act: null, a: calm() });
  }
  async hp(s, a, b) { const v = this.me(s); if (v.m !== s.m) return; const n = Math.max(8, Math.min(40, Math.ceil(Math.abs(a - b) / maxHp(s.m) * 60))); if (b > a && a > 0) { const [x, y] = this.at(v); for (let i = 0; i < 12; i++) this.parts.add({ x: x + (Math.random() - 0.5) * 44, y: y + 22 - i, vy: -0.8 - Math.random() * 0.6, c: ["#ffffff", "#a0ffa0", "#40d060"], s: 2, gr: 1, n: 34 }); } await tween(n, (t) => { v.hp = a + (b - a) * t; }); v.hp = b; }
  async status(s) {
    const v = this.me(s), st = s?.m?.st, k = { psn: "veneno", tox: "veneno", brn: "fuego", par: "electrico", frz: "hielo", slp: "cosmico" }[st]; if (!k || !v?.show || G.S?.opts?.fx === 0) return wait(4); const [x, y] = this.at(v); v.tint = HUES[k][1];
    if (st === "frz") { sfx("clic"); this.parts.burst(x, y, HUES.hielo, 20, 2.4); } await tween(26, (t) => { v.tk = Math.sin(t * Math.PI) * 0.6; if (st === "par") v.dx = G.t & 2 ? 2 : -2; if (G.t % 2) this.parts.emit(x + (Math.random() - 0.5) * 40, y + (Math.random() - 0.3) * 36, k); }); v.tint = null; v.dx = 0;
  }
  async boost(s, n) {
    const v = this.me(s), [x, y] = this.at(v), up = n > 0, c = up ? ["#fff0a0", "#ff9040", "#e04830"] : ["#c0e0ff", "#5890f0", "#3050b0"]; sfx(up ? "sube" : "baja"); v.a ||= calm(); v.tint = c[1];
    await tween(28, (t) => { v.tk = Math.sin(t * Math.PI) * 0.5; v.a.sq = Math.sin(t * Math.PI) * (up ? 0.1 : -0.12); for (let i = 0; i < 2; i++) this.parts.add({ x: x + (Math.random() - 0.5) * 48, y: up ? y + 26 : y - 26, vy: up ? -2 : 2, c, v: 5, n: 24, a: 0.8 }); }); v.tint = null; v.a = calm();
  }
  async weather(w) { this.wx = w; }
  // ---------- Experiencia ----------
  async xp(m) { if (m !== this.p.m) return; const a = m.showXp ?? this.lastXp?.get(m) ?? m.xp; (this.lastXp ||= new Map()).set(m, m.xp); if (a !== m.xp) { sfx("xp"); await tween(24, (t) => { m.showXp = a + (m.xp - a) * t; }); } delete m.showXp; }
  async level(m) {
    jingle("nivel"); if (m === this.p.m) { this.p.hp = m.hp; if (this.p.show) this.actuar(this.p, "festejo", 9); } const s = stats(m), old = this.lv?.get(m) || stats({ ...m, lv: m.lv - 1 }); let show = 1;
    this.over = () => { box(140, 14, 98, 96); STATS.forEach((n, i) => { text(n, 148, 20 + i * 14); text(show ? "+" + (s[i] - old[i]) : s[i], 230, 20 + i * 14, show ? "#3070c0" : "#404048", "#d0d0c8", 2); }); }; await wait(10); await this.key(40); show = 0; await wait(6); await this.key(40); this.over = null; this.p.act = null;
  }
  async key(n) { flush(); for (let i = 0; i < n * 3; i++) { if (pressed()) return; await frame(); } }
  jingle(n) { jingle(n); }
  async forget(m, k) { await this.msg(`${name(m)} quiere aprender ${D.moves[k].n}, pero ya sabe cuatro ataques.`); return forgetScreen(m, k); }
  // ---------- Decisiones ----------
  tap(x, y) { return this.onTap ? this.onTap(x, y) : false; }
  async choose(b) {
    if (G.bot) return G.bot.choose(b);
    const L = ["LUCHAR", "GUARDIA", "BOLSA", "FREEMON", "ANALIZAR", "HUIR"], C = ["#e84838", "#5878d8", "#e0a020", "#48b050", "#9060c0", "#808890"];
    for (;;) {
      this.setMsg(b.e.v.power ? `¡${name(b.e.m)} va a pegar muy fuerte! ¿Qué hacés?` : `¿Qué va a hacer ${name(b.p.m)}?`); const i = await this.commands(L, C, this.li || 0); if (i < 0) { this.li = 5; continue; } this.li = i;
      if (i === 0) { if (b.p.m.mv.every((v) => v.pp <= 0)) return { t: "move", i: 0 }; const k = await this.moves(b); if (k >= 0) return { t: "move", i: k, imp: this.useImp }; }
      else if (i === 1) { this.li = 0; return { t: "guard" }; }
      else if (i === 2) { const r = await bagScreen({ battle: b }); if (r) return { t: "item", ...r }; }
      else if (i === 3 && b.solo) await this.msg("¡Es uno contra uno! No se puede cambiar.");
      else if (i === 3) { const k = await partyScreen({ mode: "cambio", cur: b.p.m }); if (k >= 0) return { t: "switch", i: k }; }
      else if (i === 4) await this.analyze(b);
      else { if (b.trainer) await this.msg("¡No se puede huir de un combate contra otro entrenador!"); else return { t: "run" }; }
    }
  }
  /** Los seis comandos del turno. */
  async commands(L, C, i) {
    const X = 116, w = 61, h = 14, at = (k) => [X + 2 + (k & 1) * w, 115 + (k >> 1) * h]; this.over = () => { box(X - 3, 112, W - X + 3, 48); L.forEach((t, k) => { if (k === i) return; const [x, y] = at(k); round(x, y, w - 2, h - 1, apagado(C[k])); text(t, x + (w - 2) / 2, y + 1, "#d4d8e4", "#20263c", 1); });
      const [x, y] = at(i); elegida(x, y, w - 2, h - 1, C[i]); ctx.globalAlpha = 0.25; rect(x + 1, y + 1, w - 4, 4, "#fff"); ctx.globalAlpha = 1; white(L[i], x + (w - 2) / 2, y + 1, 1); }; // las demás se apagan y la elegida queda a todo color
    this.onTap = (x, y) => { if (x < X || y < 113) return; const k = (x >= X + 1 + w ? 1 : 0) + Math.min(2, Math.floor((y - 114) / h)) * 2; i = k; press("a"); }; const out = (r) => { this.over = this.onTap = null; return r; };
    flush(); for (;;) { const b = await btn(); if (b === "left" || b === "right") i ^= 1; else if (b === "up") i = (i + 4) % 6; else if (b === "down") i = (i + 2) % 6; else if (b === "a") { sfx("ok"); return out(i); } else if (b === "b") { sfx("no"); return out(-1); } sfx("mover"); }
  }
  /** Elegir ataque: tipo, PP, eficacia y cuánta vida sacaría (parpadea en la barra del rival). START o tocar las estrellas usa el Impulso. */
  async moves(b) {
    const m = b.p.m, L = m.mv; this.n = 0; if (this.lm?.m !== m) this.lm = { m, i: 0 }; let i = Math.min(this.lm.i, L.length - 1); this.useImp = false; const H1 = 22, foe = b.e.m, M = maxHp(foe);
    const info = () => { const v = L[i], mv = D.moves[v.id], e = effect(mv.t, sp(foe.s).t); this.fc = b.forecast(b.p, v.id, this.useImp); return { v, mv, e }; };
    this.over = () => {
      const { v, mv, e } = info(); box(0, 112, W, 48); L.forEach((q, k) => { const z = D.moves[q.id], x = 4 + (k & 1) * 78, y = 115 + (k >> 1) * (H1 - 1), on = k === i, c = typeColor(z.t); if (on) elegida(x, y, 76, H1 - 2, c); else { round(x, y, 76, H1 - 2, c); round(x + 1, y + 1, 74, H1 - 4, "#d3d1c6"); } rect(x + 1, y + 3, 4, H1 - 8, c); const nw = textW(z.n), sq = Math.min(1, 66 / nw); ctx.save(); ctx.translate(x + 7, y + 4); ctx.scale(sq, 1); if (on) white(z.n, 0, 0); else text(z.n, 0, 0, q.pp ? "#404048" : "#b0a0a0"); ctx.restore(); });
      typeTag(mv.t, 164, 117, 44); text(`×${v.pp}`, 234, 116, v.pp ? "#404048" : "#d04030", "#d0d0c8", 2); const r = this.fc;
      text(mv.c === "S" ? "Efecto" : e === 0 ? "No afecta" : e > 1 ? "¡Supereficaz!" : e < 1 ? "Poco eficaz" : `Poder ${mv.p || "-"}`, 164, 128, e > 1 && mv.c !== "S" ? "#208030" : e < 1 && mv.c !== "S" ? "#a04030" : "#606068");
      const full = b.imp >= 3; round(163, 141, 72, 15, this.useImp ? "#f08020" : full ? "#fff0b0" : "#e0ddd0"); const t = r && r[1] ? r[0] >= foe.hp ? "¡KO!" : `${Math.min(99, Math.round(r[0] / M * 100))}-${Math.min(100, Math.round(r[1] / M * 100))}%` : "-";
      text(full ? this.useImp ? "¡IMPULSO!" : "★ Impulso" : `Daño ${t}`, 199, 143, this.useImp ? "#ffffff" : full ? "#c06000" : "#404048", null, 1); if (full && r) this.tip(`Daño ${t}`, 6, 37 - UP);
    };
    const flip = () => { if (b.imp >= 3) { this.useImp = !this.useImp; sfx(this.useImp ? "sube" : "baja"); } else sfx("tope"); };
    this.onTap = (x, y) => { if (y < 112) return void press("b"); if (x > 160) return void press(y > 138 ? "start" : "b"); const k = (x > 80 ? 1 : 0) + (y > 135 ? 2 : 0); if (!L[k]) return; if (k === i) press("a"); else { i = k; sfx("mover"); } }; const out = (r) => { this.over = this.onTap = this.fc = null; return r; };
    flush(); for (;;) {
      const q = await btn(), o = i; if (q === "left" || q === "right") i ^= 1; else if (q === "up" || q === "down") i ^= 2; else if (q === "start") { flip(); continue; } else if (q === "b") { sfx("no"); return out(-1); } else if (q === "a") { if (L[i].pp <= 0) { sfx("tope"); continue; } sfx("ok"); this.lm.i = i; return out(i); } if (!L[i]) i = o; sfx("mover");
    }
  }
  tip(t, x, y) { const w = textW(t) + 8; round(x, y, w, 12, "#283040"); white(t, x + 4, y + 1); }
  /** Ficha rápida del rival: tipos, qué le duele, qué no y cómo viene. */
  async analyze(b) {
    const m = b.e.m, T = sp(m.s).t, by = (f) => TYPE_IDS.filter((t) => f(effect(t, T))), W1 = by((e) => e > 1), R1 = by((e) => e < 1), st = ["", "At", "De", "AE", "DE", "Ve"], ch = b.e.sg.slice(1, 6).map((v, k) => v ? `${st[k + 1]} ${v > 0 ? "+" : ""}${v}` : "").filter(Boolean).join("  "), dot = (L, y) => { const n = L.length > 8 ? 5 : 4, a = 216 / n; L.slice(0, n * 2).forEach((t, k) => typeTag(t, 12 + (k % n) * a, y + Math.floor(k / n) * 12, a - 2)); };
    this.over = () => { box(4, 4, W - 8, 152); text(sp(m.s).n, 12, 10); T.forEach((t, k) => typeTag(t, 130 + k * 50, 11, 48)); text("Le hace mucho daño:", 12, 26, "#208030"); dot(W1, 40); text("Resiste:", 12, 67, "#a04030"); dot(R1, 81); text(`Habilidad: ${G.S.dex.own[m.s] ? ABILITIES[sp(m.s).ab][0] : "???"}`, 12, 110); text(ch ? `Cambios: ${ch}` : `Velocidad: ${b.stat(b.e, 5) > b.stat(b.p, 5) ? "más que la tuya" : "menos que la tuya"}`, 12, 124); if (!b.trainer) text(`Captura con cápsula común: ${b.noCatch ? 0 : Math.max(1, Math.round(b.odds("capsula") * 100))}%`, 12, 138, "#3868a8"); };
    this.onTap = () => false; flush(); await btn(); this.over = this.onTap = null; sfx("no");
  }
  async offerSwitch(b, next) { if (G.S.opts.sw === 0) return null; await this.msg(`${b.trainer.name} va a sacar a ${sp(next.s).n}. ¿Querés cambiar de FreeMon?`); if ((await menu(["Sí", "No"], { x: 180, y: 70, i: 1 })) !== 0) return null; const k = await partyScreen({ mode: "cambio", cur: b.p.m }); return k >= 0 ? k : null; }
  async forceSwitch() { return partyScreen({ mode: "forzado" }); }
  // ---------- Captura ----------
  async ball(id, k) {
    const x = EX + 20, y = EY + 34, v = this.e; sfx("lanzar"); const at = (X, Y) => { this.fly = () => item(id, Math.round(X), Math.round(Y)); };
    await tween(24, (t) => at(20 + (x - 20) * t, 90 + (y - 90) * t - Math.sin(t * Math.PI) * 50)); if (k === -1) { sfx("rebote"); await tween(12, (t) => at(x + 40 * t, y + 60 * t)); this.fly = null; return; }
    sfx("abrir"); this.flash = 0.4; await tween(16, (t) => { v.tint = "#ff6050"; v.tk = t; v.sc = 1 - t; v.dy = -Math.round(t * 20); this.parts.gather(x + 12, y + 12, ["#ffffff", "#ff9080"]); }); v.tint = null; v.dy = 0; v.show = false; await tween(14, (t) => at(x, y + 8 * t * t)); sfx("rebote"); await wait(16);
    for (let i = 0; i < Math.min(3, k); i++) { sfx("rebote"); await tween(20, (t) => at(x + Math.sin(t * Math.PI * 2) * 5, y + 8)); await wait(22); }
    if (k < 4) { this.fly = null; sfx("abrir"); this.parts.burst(x + 12, y + 18, ["#ffffff", "#ffb0a0"], 18, 2.6); v.show = true; await this.land(v); }
    else { sfx("clic"); this.fx = { an: "sparks_white", x: x + 12, y: y + 18, t: 0, sp: 5 }; for (let i = 0; i < 20; i++) { this.fx.t++; await frame(); } this.fx = null; music("victoria"); }
  }
  async ran() { sfx("puerta"); }
  async end(b) {
    if (b.trainer && b.result === "win") { music(b.trainer.boss ? "gloria" : "victoria"); this.e.show = false; this.e.tr = b.trainer.sprite; this.tr = 1; if (this.p.show) this.actuar(this.p, "festejo", 9); await tween(18, (t) => { this.tr = 1 - t; }); await this.msg(b.held ? `¡Aguantaste ${b.aguanta} turnos!` : `¡Le ganaste a ${b.trainer.full}!`); for (const p of (b.trainer.lose || "").split("|")) if (p) await this.say(p); }
    if (b.result === "lose") await this.msg("¡No te quedan FreeMon para pelear!");
  }
  async say(p) { await this.msg(p); await this.key(30); }
  async close() { await tween(14, (t) => { this.mask = t; }); drop(this); }
}

/** Transición de entrada: franjas que tapan la pantalla. */
async function wipe(boss) {
  let k = 0; const l = push({ draw() { cover((W, H) => { if (k < 0.4) { ctx.globalAlpha = Math.abs(Math.sin(k * 24)) * 0.7; rect(0, 0, W, H, "#fff"); ctx.globalAlpha = 1; return; } const t = (k - 0.4) / 0.6; if (boss) for (let i = 0; i < H / 16; i++) rect(i & 1 ? W - W * t : 0, i * 16, Math.ceil(W * t), 16, "#000"); else for (let i = 0; i < W / 24; i++) rect(i * 24, i & 1 ? H - H * t : 0, 24, Math.ceil(H * t), "#000"); }); } });
  await tween(42, (t) => { k = t; }); return l;
}
/** Corre un combate completo en pantalla y devuelve el objeto Battle ya terminado. */
export async function fight(o) {
  music(o.music || (o.trainer ? "batalla" : "salvaje")); const hojas = traer([...o.party, ...o.foes].map((m) => m.s), 2500), w = await wipe(o.trainer?.boss || o.legend); await hojas; const ui = new Scene({ bg: o.bg || "pasto", wet: o.wet }), b = new Battle({ ...o, ui }); ui.lastXp = new Map(o.party.map((m) => [m, m.xp])); for (const m of o.party) delete m.showXp;
  G.fast = G.S?.opts?.vel ? 1.8 : 1; try { const pr = b.run(); drop(w); await pr; await ui.close(); } finally { G.fast = 1; } return b;
}

