// Vida en el mapa: criaturas salvajes a la vista y la compañera que camina detrás de quien juega.
import { sp } from "./data.js";
import { G, ctx } from "./core.js";
import { floats, mini, rect, text, walker, walks } from "./gfx.js";
import { traer } from "./hojas.js";
import { chance, makeMon, name, pick, rnd, weighted } from "./mon.js";
import { cry, sfx } from "./audio.js";
import { shadow } from "./fx.js";
import { badges, flag } from "./state.js";
import { JUEGO } from "./juego.js";
import { DIR } from "./ruta.js";
import { grass } from "./paisaje.js";

const OPP = { d: "u", u: "d", l: "r", r: "l" }, MAX = 6;
// Carácter según el cuerpo o el tipo: tranquila, huidiza o brava
const BOLD = new Set(["fuego", "heroico", "sombra", "metal"]), SHY = new Set(["planta", "cosmico", "normal", "hielo"]);

export class Vida {
  constructor(w) { this.w = w; this.L = []; this.map = null; this.t = 0; this.rel = [0, 0]; this.k = 1; this.face = "d"; this.n = 0; this.went = -99; }
  at(x, y) { return this.map === G.S.map ? this.L.find((b) => b.x === x && b.y === y) : null; }
  ok(x, y, b) { const S = G.S, c = this.w.cell(S.map, x, y); return (c === "g" || c === "c") && !this.w.at(S.map, x, y) && !this.L.some((o) => o !== b && o.x === x && o.y === y) && !(this.w.m.wp || []).some((q) => Math.abs(q[0] - x) + Math.abs(q[1] - y) < 2) && !(this.w.m.tg || []).some((t) => x >= t.x && y >= t.y && x < t.x + t.w && y < t.y + t.h && !flag(t.no) && (!JUEGO.ve || JUEGO.ve(t))); }
  reset() { this.L = []; this.map = G.S.map; this.t = 0; this.rel = [0, 0]; for (let i = 0; i < 40 && this.L.length < MAX - 1; i++) this.spawn(4); }
  spawn(min = 6) {
    const S = G.S, L = this.w.m.en?.g; if (!L || !S.party.length || G.noEnc) return; const x = S.x + rnd(25) - 12, y = S.y + rnd(23) - 11, far = Math.abs(x - S.x) + Math.abs(y - S.y); if (far < min || !this.ok(x, y)) return;
    const [id, , a, b] = weighted(L), alfa = badgesOk() && chance(3), lv = JUEGO.nivel(a + rnd(b - a + 1)) + (alfa ? 4 : 0), lead = S.party.find((m) => m.hp > 0); if (S.rep > 0 && lead && lv < lead.lv) return;
    const m = makeMon(JUEGO.especie(id, lv), lv, alfa ? { iv: 26 + rnd(6), vigor: 1 } : { vigor: 1 }); if (alfa) m.alfa = 1; const t = sp(id).t[0]; const gen = JUEGO.tipos[t]?.genio; const mood = alfa ? "brava" : (BOLD.has(t) || gen === "brava") && chance(60) ? "brava" : (SHY.has(t) || gen === "huye") && chance(45) ? "huye" : "calma";
    traer([m.s]); this.L.push({ m, x, y, x0: x, y0: y, px: 0, py: 0, d: pick(["d", "u", "l", "r"]), t: 0, n: 0, w: rnd(90), mood, alert: 0, born: G.t });
  }
  update() {
    const S = G.S, w = this.w; if (w.m.en?.g && !S.surf && S.party.length) { if (this.map !== S.map) this.reset(); if (++this.t % 100 === 0 && this.L.length < MAX) this.spawn(); } else if (this.map !== S.map) { this.L = []; this.map = S.map; }
    for (const b of [...this.L]) {
      const dx = S.x - b.x, dy = S.y - b.y, far = Math.abs(dx) + Math.abs(dy); if (far > 17) { this.L.splice(this.L.indexOf(b), 1); continue; }
      if (b.t) { b.t--; const k = b.t / b.n; b.px = -DIR[b.d][0] * 16 * k; b.py = -DIR[b.d][1] * 16 * k; continue; }
      if (b.x === S.x && b.y === S.y && !w.p.px && !w.p.py) { w.pend ||= b; return; }
      if (b.w-- > 0) continue; const toward = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "r" : "l") : dy > 0 ? "d" : "u", sees = far < 5 && DIR[b.d][0] * dx + DIR[b.d][1] * dy >= 0; let d;
      if (S.rep > 0) { d = far < 5 ? OPP[toward] : pick(["d", "u", "l", "r"]); b.w = 20; }
      else if (b.mood === "brava" && (sees || (b.alert && far < 7))) { if (!b.alert) { b.alert = G.t; b.d = toward; b.w = 26; sfx("alerta"); cry(b.m.s); continue; } d = toward; b.w = 6; }
      else if (b.mood === "huye" && sees) { if (!b.alert) { b.alert = G.t; b.w = 14; b.d = toward; continue; } d = OPP[toward]; b.w = 2; }
      else { b.alert = 0; d = pick(["d", "u", "l", "r"]); b.w = 40 + rnd(110); }
      const go = (q) => { const X = b.x + DIR[q][0], Y = b.y + DIR[q][1]; if (X === S.x && Y === S.y ? b.mood !== "brava" || S.rep > 0 : !this.ok(X, Y, b)) return false; b.d = q; b.x = X; b.y = Y; b.n = b.t = b.alert ? 15 : 26; b.px = -DIR[q][0] * 16; b.py = -DIR[q][1] * 16; return true; };
      if (!go(d)) { b.d = d; if (b.alert) { const alt = "lr".includes(d) ? (dy > 0 ? "d" : "u") : dx > 0 ? "r" : "l"; go(b.mood === "huye" ? OPP[alt] : alt); } }
    }
  }
  /** ¿Quién sorprende a quién? 1: quien juega llegó sin ser visto. -1: la criatura atacó por la espalda. */
  edge(b, mine) { if (mine) return !b.alert && b.d !== OPP[this.w.dir] ? 1 : 0; return b.alert && b.d === this.w.dir ? -1 : 0; }
  drop(b) { const i = this.L.indexOf(b); if (i >= 0) this.L.splice(i, 1); }
  /** Agrega a la cola de dibujo del mapa. */
  sprites(Q, cx, cy) {
    if (this.map !== G.S.map) return; for (const b of this.L) Q.push([b.y * 16 + b.py, b.x * 16 + b.px - cx, b.y * 16 + b.py - cy, { vida: (x, y) => {
      const s = b.m.alfa ? 40 : 28, hop = b.t ? Math.abs(Math.sin(b.t / b.n * Math.PI * 2)) * 3 : Math.sin((G.t + b.w) * 0.09) > 0.6 ? 1 : 0; if (b.m.alfa) { ctx.globalAlpha = 0.3 + 0.15 * Math.sin(G.t * 0.1); ctx.fillStyle = "#ffc030"; ctx.beginPath(); ctx.ellipse(x + 8, y + 12, 15, 7, 0, 0, 7); ctx.fill(); ctx.globalAlpha = 1; }
      shadow(x + 8, y + 13, s / 4); if (walks(b.m.s)) stroll(b.m, x + 8, y + 15, b.d, b.t ? ((b.x + b.y) & 1) + 1 - b.t / b.n : -1, s * 8 / 7); else mini(b.m.s, b.m.sh, x + 8 - s / 2, y + 15 - s - hop, s, b.d === "r" || (b.d !== "l" && b.x % 2 === 0)); if (this.w.cell(G.S.map, b.x, b.y) === "g" && !b.t) grass(this.w.m.base, x, y, b.x, b.y, 1);
      if (b.m.sh && G.t % 40 < 20) rect(x + 2 + G.t % 13, y - 6 + (G.t * 7) % 14, 2, 2, "#fff8a0"); if (b.alert && G.t - b.alert < 60) { const Y = y - s + 8; text(b.mood === "huye" ? "..." : "!", x + 8, Y, b.mood === "huye" ? "#ffffff" : "#ff4020", "#202020", 1); }
    } }]);
  }
  // ---------- Compañera ----------
  /** La primera criatura sana del equipo sale de su cápsula y camina atrás. */
  get mate() { const S = G.S; return S.surf || S.opts.sola ? null : S.party.find((m) => m.hp > 0); }
  /** Llamar al empezar un paso en d. */
  step(d) { this.old = this.rel; this.rel = [-DIR[d][0], -DIR[d][1]]; this.k = 0; this.n++; this.d0 = d; const [a, b] = this.old; this.face = a === 0 && b === 0 ? d : Math.abs(a) > Math.abs(b) ? (a < 0 ? "r" : "l") : b < 0 ? "d" : "u"; }
  /** Posición en píxeles respecto de donde se ve a quien juega: va de la celda en que estaba a la que él acaba de dejar, sin saltos. */
  pos() { const k = this.k, r = this.rel, o = this.old || [0, 0]; return [16 * (r[0] * k + o[0] * (1 - k)), 16 * (r[1] * k + o[1] * (1 - k))]; }
  mateSprite(Q, X, Y) {
    const m = this.mate; if (!m || (!this.rel[0] && !this.rel[1])) return; const [a, b] = this.pos(), x = X + a, y = Y + b; Q.push([Q.py + b - 0.5, x, y, { vida: () => { if (this.k < 1) this.went = G.t; if (walks(m.s)) { shadow(x + 8, y + 13, 7); return stroll(m, x + 8, y + 15, this.face, G.t - this.went < 5 ? this.n + this.k : -1); } const mv = this.k < 1, hop = mv ? Math.abs(Math.sin(this.k * Math.PI * 2)) * 3 : Math.sin(G.t * 0.07) > 0.75 ? 1 : 0; shadow(x + 8, y + 13, 7); mini(m.s, m.sh, x - 6, y - 13 - hop, 28, this.face === "r" || (this.face !== "l" && this.rel[0] > 0)); } }]);
  }
  talk() {
    const [a, b] = this.rel; this.face = a > 0 ? "l" : a < 0 ? "r" : b > 0 ? "u" : "d"; // se da vuelta para mirarte
    const m = this.mate, N = name(m), t = sp(m.s).t[0]; cry(m.s);
    const propio = JUEGO.mimo?.(m, N); if (propio) return propio;
    return pick([`${N} te mira y mueve todo el cuerpo de contento.`, `${N} está atento a cada ruido.`, `${N} se apoya en tu pierna.`, m.st ? `${N} no se siente bien...` : `${N} tiene ganas de pelear.`, { fuego: `${N} te calienta las manos.`, agua: `${N} te salpica y se ríe.`, planta: `${N} huele a lluvia recién caída.`, hielo: `${N} te congela los cordones.`, electrico: `${N} te da una chispita sin querer.`, sombra: `${N} se escondió adentro de tu sombra.`, tierra: `${N} te regaló una piedrita.`, volador: `${N} mira el cielo.` }[t] || `${N} da una vuelta alrededor tuyo.`]);
  }
}
/** Dibuja a una criatura que camina de verdad: dos cuadros por celda, o sea un paso completo cada dos. `ph` es cuántas celdas lleva andadas; negativo, quieta. */
function stroll(m, x, y, d, ph, w = 32) {
  const air = floats(m.s), f = ph >= 0 ? 1 + Math.floor(ph * 2) % 4 : air ? 1 + Math.floor(G.t / 16) % 4 : 0; // las que flotan nunca se quedan duras
  walker(m.s, m.sh, x, y - (air ? 2 + Math.sin(G.t * 0.07) * 1.5 : 0), d, f, w);
}
const badgesOk = () => badges() > 0;
