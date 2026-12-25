// Pantalla de combate: implementa la interfaz que usa el motor de battle.js.
import { D, STATS, effect, sp } from "./data.js";
import { Battle } from "./battle.js";
import { G, H, IMG, W, btn, ctx, drop, flush, frame, held, pressed, push, tween, wait } from "./core.js";
import { box, dark, hpBar, item, mon, rect, round, shade, statusTag, text, textW, trainer, typeTag, white, wrap, xpBar } from "./gfx.js";
import { gender, maxHp, name, stats } from "./mon.js";
import { cry, jingle, music, sfx } from "./audio.js";
import { menu, names } from "./ui.js";
import { bagScreen, forgetScreen, partyScreen } from "./menus.js";

const EX = 156, EY = 20, PX = 22, PY = 50;

class Scene {
  constructor(o) { Object.assign(this, { bg: "pasto", msgL: [""], n: 0, off: 1, e: null, p: null, fx: null, wx: null, shake: 0, tr: 0, mask: 0, balls: null }, o); }
  draw() {
    const i = Math.max(0, D.meta.bg.indexOf(this.bg)), s = Math.round(this.off * 240), sx = this.shake ? (G.t & 2 ? 2 : -2) : 0;
    ctx.drawImage(IMG.fondos, 8, i * 112, 240, 112, 0, 0, 240, 112);
    if (this.wx) { ctx.globalAlpha = 0.16; rect(0, 0, W, 112, { sun: "#ffc020", rain: "#203880", hail: "#d0f0ff" }[this.wx]); ctx.globalAlpha = 1; }
    ctx.drawImage(IMG.islas, 0, i * 57, 96, 57, EX - 16 - s + sx, 52, 96, 57); ctx.drawImage(IMG.islas, 96, i * 57, 96, 57, PX - 20 + s + sx, 84, 96, 57);
    this.side(this.e, EX - s + sx, EY, false); this.side(this.p, PX + s + sx, PY, true);
    if (this.wx && this.wx !== "sun") { ctx.fillStyle = this.wx === "rain" ? "#a8c8ff" : "#ffffff"; for (let k = 0; k < 36; k++) { const t = G.t * (this.wx === "rain" ? 5 : 2) + k * 53; const x = (k * 71 - t * 0.4) % 260, y = t % 112; ctx.fillRect(Math.round(x < 0 ? x + 260 : x), y, this.wx === "rain" ? 1 : 2, this.wx === "rain" ? 6 : 2); } }
    if (this.fx) { const [y, fw, fh, n] = D.meta.anims[this.fx.an], k = Math.min(n - 1, Math.floor(this.fx.t / this.fx.sp)); ctx.drawImage(IMG.anims, k * fw, y, fw, fh, Math.round(this.fx.x - fw / 2), Math.round(this.fx.y - fh / 2), fw, fh); }
    if (this.e?.m && this.e.bar) { const m = this.e.m; dark(4, 8, 104, 27); white(name(m), 9, 9); white(gender(m), 13 + textW(name(m)), 9); white("Nv" + m.lv, 103, 9, 2); if (G.S?.dex.own[m.s]) { ctx.fillStyle = "#f05840"; ctx.fillRect(98, 26, 4, 2); ctx.fillStyle = "#fff"; ctx.fillRect(98, 28, 4, 2); } white("PS", 26, 20); hpBar(42, 24, 52, this.e.hp / maxHp(m)); statusTag(m.st, 6, 23); }
    if (this.p?.m && this.p.bar) { const m = this.p.m; dark(130, 72, 108, 37); white(name(m), 135, 73); white(gender(m), 139 + textW(name(m)), 73); white("Nv" + m.lv, 233, 73, 2); white("PS", 156, 83); hpBar(172, 87, 58, this.p.hp / maxHp(m)); white(`${Math.max(0, Math.ceil(this.p.hp))}/${maxHp(m)}`, 230, 93, 2); statusTag(m.st, 134, 86); xpBar(136, 105, 96, m); }
    if (this.balls) for (const [L, x, d, y] of this.balls) L.forEach((m, k) => { const X = x + k * d; round(X, y, 7, 7, "#202830"); round(X + 1, y + 1, 5, 5, m.hp > 0 ? "#e84838" : "#707880"); });
    this.fly?.(); rect(0, 112, W, 48, "#283848"); box(0, 112, W, 48, "#305878", "#d8b048"); let k = this.n; this.msgL.forEach((l, j) => { white(l.slice(0, Math.max(0, k)), 12, 119 + j * 15); k -= l.length; });
    this.over?.(); if (this.mask) shade(this.mask);
  }
  side(s, x, y, back) {
    if (!s) return;
    if (s.tr) { const dx = Math.round(this.tr * 120) * (back ? -1 : 1); if (back) ctx.drawImage(IMG.backs, G.S.g === "chica" ? 64 : 0, 0, 64, 62, x + dx, y, 64, 62); else trainer(s.tr, x + dx, y); }
    if (s.m && s.show) { const bob = s.bob ? Math.round(Math.sin(G.t / 14) * 1) : 0; const c = Math.max(0, 64 - (s.sink || 0)); if (!(s.blink && G.t % 6 < 3)) mon(s.id, x + (s.dx || 0), y + (s.sink || 0) + bob, { back, sh: s.m.sh, scale: s.sc ?? 1, flash: s.fl || 0, clip: s.sink ? c : 64, alpha: s.al ?? 1 }); }
  }
  // ---------- Mensajes ----------
  async msg(t, quick) {
    if (!t) return; this.msgL = wrap(names(t), 216); this.n = 0; const N = this.msgL.join("").length, sp2 = [1, 2, 5][G.S?.opts?.txt ?? 1]; flush();
    while (this.n < N) { await frame(); this.n += held.a || held.b ? 4 : sp2; } for (let i = 0; i < (quick ? 12 : 44); i++) { await frame(); if (pressed() || ((held.a || held.b) && i > 10)) break; }
  }
  setMsg(t) { this.msgL = wrap(names(t), 104); this.n = 999; }
  me(s) { return s.id ? this.e : this.p; }
  // ---------- Entradas y salidas ----------
  async intro(b) {
    this.b = b; push(this); this.e = { m: null, id: 0 }; this.p = { m: null, tr: 1 }; this.tr = 0; this.msgL = [""];
    const w = b.e.party[0]; if (b.trainer) this.e.tr = b.trainer.sprite; else { Object.assign(this.e, { m: w, id: w.s, hp: w.hp, show: true, bob: 0 }); }
    await tween(40, (t) => { this.off = 1 - t; });
    if (b.trainer) { this.balls = [[b.p.party, 176, 9, 100], [b.e.party, 10, 9, 14]]; await this.msg(`¡${b.trainer.full} te desafía!`); this.balls = null; await tween(18, (t) => { this.tr = t; }); this.e.tr = null; this.tr = 0; }
    else { cry(w.s); if (w.sh) await this.sparkle(EX + 32, EY + 36); await this.msg(b.legend ? `¡${sp(w.s).n} te mira fijo!` : `¡Apareció un ${sp(w.s).n} salvaje!`); }
  }
  async sparkle(x, y) { this.fx = { an: "starfall", x, y, t: 0, sp: 5 }; sfx("sube"); for (let i = 0; i < 26; i++) { this.fx.t++; await frame(); } this.fx = null; }
  async send(s, m) {
    const v = this.me(s), foe = s.id === 1, b = this.b; if (G.S && foe) { G.S.dex.seen[m.s] = 1; }
    if (foe && !b.trainer) { Object.assign(v, { m, id: m.s, hp: m.hp, bar: true, show: true, bob: 1 }); return; }
    await this.msg(foe ? `¡${b.trainer.name} saca a ${name(m)}!` : b.e.m && b.e.m.hp < maxHp(b.e.m) / 3 ? `¡Terminalo, ${name(m)}!` : `¡Adelante, ${name(m)}!`, true);
    if (!foe && v.tr) { await tween(16, (t) => { this.tr = t; }); v.tr = null; this.tr = 0; }
    const x = (foe ? EX : PX) + 32, y = foe ? EY + 52 : PY + 48, x0 = foe ? 240 : -10; sfx("lanzar");
    await tween(16, (t) => { this.fly = () => item(m.ball || "capsula", Math.round(x0 + (x - x0) * t - 12), Math.round(y - 12 - Math.sin(t * Math.PI) * 40)); }); this.fly = null; sfx("abrir");
    this.fx = { an: "smokebomb_puff_128", x, y: y - 16, t: 0, sp: 3 }; Object.assign(v, { m, id: m.s, hp: m.hp, show: true, sc: 0, fl: 1, sink: 0, al: 1, bob: 0, dx: 0 });
    await tween(14, (t) => { v.sc = t; v.fl = 1 - t; if (this.fx) this.fx.t++; }); this.fx = null; v.sc = 1; v.fl = 0; v.bar = true; v.bob = 1; cry(m.s); if (m.sh) await this.sparkle(x, y - 16); await wait(12);
  }
  async recall(s) { const v = this.me(s); await this.msg(`¡${name(s.m)}, volvé!`, true); v.bar = false; await tween(12, (t) => { v.sc = 1 - t; v.fl = t; }); v.show = false; }
  async faint(s) { const v = this.me(s); cry(v.id, true); await wait(14); sfx("caida"); v.bob = 0; await tween(18, (t) => { v.sink = Math.round(t * 64); }); v.show = false; v.bar = false; v.sink = 0; if (s.id === 1 && !this.b.trainer) music("victoria"); }
  // ---------- Golpes ----------
  async anim(s, f, mv) {
    if (G.S?.opts?.fx === 0) return; const self = mv.c === "S" && !mv.e.some((e) => /^(foe|psn|tox|par|slp|brn|frz|cnf|leech)/.test(e)), t = this.me(self ? s : f), u = this.me(s), foe = t === this.e, x = (foe ? EX : PX) + 32, y = (foe ? EY : PY) + 34;
    if (mv.c === "F") { const d = s.id ? -1 : 1; await tween(6, (k) => { u.dx = d * k * 14; }); await tween(4, (k) => { u.dx = d * (1 - k) * 14; }); u.dx = 0; }
    const n = D.meta.anims[mv.an][3], sp2 = n > 11 ? 2 : n > 7 ? 3 : 4; this.fx = { an: mv.an, x, y, t: 0, sp: sp2 }; sfx({ fuego: "romper", agua: "agua", electrico: "evo", hielo: "clic", tierra: "romper" }[mv.t] || (mv.c === "S" ? "evo" : "debil"));
    while (this.fx.t < n * sp2) { this.fx.t++; await frame(); } this.fx = null;
  }
  async hit(s, eff) { const v = this.me(s); sfx(eff > 1 ? "super" : eff < 1 ? "debil" : "golpe"); v.blink = true; if (eff > 1) this.shake = 1; await wait(16); v.blink = false; this.shake = 0; }
  async hp(s, a, b) { const v = this.me(s); if (v.m !== s.m) return; const n = Math.max(8, Math.min(40, Math.ceil(Math.abs(a - b) / maxHp(s.m) * 60))); await tween(n, (t) => { v.hp = a + (b - a) * t; }); v.hp = b; }
  async status() { await wait(4); }
  async boost(s, n) { const v = this.me(s); sfx(n > 0 ? "sube" : "baja"); for (let i = 0; i < 18; i++) { v.fl = i & 4 ? 0.4 : 0; await frame(); } v.fl = 0; }
  async weather(w) { this.wx = w; }
  // ---------- Experiencia ----------
  async xp(m) { if (m !== this.p.m) return; const a = m.showXp ?? this.lastXp?.get(m) ?? m.xp; (this.lastXp ||= new Map()).set(m, m.xp); if (a !== m.xp) { sfx("xp"); await tween(24, (t) => { m.showXp = a + (m.xp - a) * t; }); } delete m.showXp; }
  async level(m) {
    jingle("nivel"); if (m === this.p.m) this.p.hp = m.hp; const s = stats(m), old = this.lv?.get(m) || stats({ ...m, lv: m.lv - 1 }); let show = 1;
    this.over = () => { box(140, 14, 98, 96); STATS.forEach((n, i) => { text(n, 148, 20 + i * 14); text(show ? "+" + (s[i] - old[i]) : s[i], 230, 20 + i * 14, show ? "#3070c0" : "#404048", "#d0d0c8", 2); }); }; await wait(10); await this.key(40); show = 0; await wait(6); await this.key(40); this.over = null;
  }
  async key(n) { flush(); for (let i = 0; i < n * 3; i++) { if (pressed()) return; await frame(); } }
  jingle(n) { jingle(n); }
  async forget(m, k) { await this.msg(`${name(m)} quiere aprender ${D.moves[k].n}, pero ya sabe cuatro ataques.`); return forgetScreen(m, k); }
  // ---------- Decisiones ----------
  async choose(b) {
    if (G.bot) return G.bot.choose(b);
    for (;;) {
      this.setMsg(`¿Qué va a hacer ${name(b.p.m)}?`); const i = await this.grid(["LUCHAR", "BOLSA", "FREEMON", "HUIR"], this.li || 0, 122, 118); if (i < 0) { this.li = 3; continue; } this.li = i;
      if (i === 0) { if (b.p.m.mv.every((v) => v.pp <= 0)) return { t: "move", i: 0 }; const k = await this.moves(b); if (k >= 0) return { t: "move", i: k }; }
      else if (i === 1) { const r = await bagScreen({ battle: b }); if (r) return { t: "item", ...r }; }
      else if (i === 2) { const k = await partyScreen({ mode: "cambio", cur: b.p.m }); if (k >= 0) return { t: "switch", i: k }; }
      else { if (b.trainer) await this.msg("¡No se puede huir de un combate contra otro entrenador!"); else return { t: "run" }; }
    }
  }
  async grid(items, i, x, w, info) {
    this.over = () => { box(x, 112, w, 48); items.forEach((t, k) => { const X = x + 16 + (k & 1) * (w / 2 - 6), Y = 120 + (k >> 1) * 15; text(t, X, Y, t === "—" ? "#a0a0a0" : "#404048"); if (k === i) text("▶", X - 9, Y, "#d04030"); }); info?.(i); };
    flush(); for (;;) { const b = await btn(); if (b === "left" || b === "right") i ^= 1; else if (b === "up" || b === "down") i ^= 2; else if (b === "a") { sfx("ok"); this.over = null; return i; } else if (b === "b") { sfx("no"); this.over = null; return -1; } if (i >= items.length) i = items.length - 1; sfx("mover"); }
  }
  async moves(b) {
    const m = b.p.m, L = m.mv; this.n = 0; if (this.lm?.m !== m) this.lm = { m, i: 0 }; const seen = G.S.dex.seen[b.e.m.s] > 1 || G.S.dex.own[b.e.m.s];
    for (;;) {
      const i = await this.grid([0, 1, 2, 3].map((k) => L[k] ? D.moves[L[k].id].n : "—"), this.lm.i, 0, 170, (k) => {
        box(168, 112, 72, 48); if (!L[k]) return; const mv = D.moves[L[k].id]; text(`PP ${L[k].pp}/${mv.pp}`, 176, 118, L[k].pp ? "#404048" : "#d04030"); typeTag(mv.t, 176, 131, 56);
        if (mv.c !== "S" && seen) { const e = effect(mv.t, sp(b.e.m.s).t); text(e > 1 ? "¡Rinde!" : e === 0 ? "Sin efecto" : e < 1 ? "Rinde poco" : "Normal", 176, 142, e > 1 ? "#208030" : e < 1 ? "#a04030" : "#606068"); }
      });
      if (i < 0) return -1; if (!L[i]) continue; this.lm.i = i; if (L[i].pp <= 0) { await this.msg("¡No le quedan PP a ese ataque!"); continue; } return i;
    }
  }
  async offerSwitch(b, next) { if (G.S.opts.sw === 0) return null; await this.msg(`${b.trainer.name} va a sacar a ${sp(next.s).n}. ¿Querés cambiar de FreeMon?`); if ((await menu(["Sí", "No"], { x: 180, y: 70, i: 1 })) !== 0) return null; const k = await partyScreen({ mode: "cambio", cur: b.p.m }); return k >= 0 ? k : null; }
  async forceSwitch() { return partyScreen({ mode: "forzado" }); }
  // ---------- Captura ----------
  async ball(id, k) {
    const x = EX + 20, y = EY + 34, v = this.e; sfx("lanzar"); const at = (X, Y) => { this.fly = () => item(id, Math.round(X), Math.round(Y)); };
    await tween(24, (t) => at(20 + (x - 20) * t, 90 + (y - 90) * t - Math.sin(t * Math.PI) * 50)); if (k === -1) { sfx("rebote"); await tween(12, (t) => at(x + 40 * t, y + 60 * t)); this.fly = null; return; }
    sfx("abrir"); v.bob = 0; await tween(16, (t) => { v.fl = t; v.sc = 1 - t; }); v.show = false; await tween(14, (t) => at(x, y + 22 * t * t)); sfx("rebote"); await wait(16);
    for (let i = 0; i < Math.min(3, k); i++) { sfx("rebote"); await tween(20, (t) => at(x + Math.sin(t * Math.PI * 2) * 5, y + 22)); await wait(22); }
    if (k < 4) { this.fly = null; sfx("abrir"); v.show = true; await tween(12, (t) => { v.fl = 1 - t; v.sc = t; }); v.fl = 0; v.sc = 1; v.bob = 1; }
    else { sfx("clic"); this.fx = { an: "sparks_white", x: x + 12, y: y + 30, t: 0, sp: 5 }; for (let i = 0; i < 20; i++) { this.fx.t++; await frame(); } this.fx = null; music("victoria"); }
  }
  async ran() { sfx("puerta"); }
  async end(b) {
    if (b.trainer && b.result === "win") { music("victoria"); this.e.show = false; this.e.tr = b.trainer.sprite; this.tr = 1; await tween(18, (t) => { this.tr = 1 - t; }); await this.msg(`¡Le ganaste a ${b.trainer.full}!`); for (const p of (b.trainer.lose || "").split("|")) if (p) await this.say(p); }
    if (b.result === "lose") await this.msg("¡No te quedan FreeMon para pelear!");
  }
  async say(p) { await this.msg(p); await this.key(30); }
  async close() { await tween(14, (t) => { this.mask = t; }); drop(this); }
}

/** Transición de entrada: franjas que tapan la pantalla. */
async function wipe(boss) {
  let k = 0; const l = push({ draw() { if (k < 0.4) { ctx.globalAlpha = Math.abs(Math.sin(k * 24)) * 0.7; rect(0, 0, W, H, "#fff"); ctx.globalAlpha = 1; } else { const t = (k - 0.4) / 0.6; for (let i = 0; i < 10; i++) if (boss) rect(i & 1 ? W - W * t : 0, i * 16, Math.ceil(W * t), 16, "#000"); else rect(i * 24, i & 1 ? H - H * t : 0, 24, Math.ceil(H * t), "#000"); } } });
  await tween(42, (t) => { k = t; }); return l;
}
/** Corre un combate completo en pantalla y devuelve el objeto Battle ya terminado. */
export async function fight(o) {
  music(o.music || "batalla"); const w = await wipe(o.trainer?.boss || o.legend); const ui = new Scene({ bg: o.bg || "pasto" }), b = new Battle({ ...o, ui }); ui.lastXp = new Map(o.party.map((m) => [m, m.xp])); for (const m of o.party) delete m.showXp;
  const pr = b.run(); drop(w); await pr; await ui.close(); return b;
}

