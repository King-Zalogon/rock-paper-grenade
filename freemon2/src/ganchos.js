// Ganchos de FreeMon 2 en el motor: quién está según la historia, niveles según los faros, clima de cada pueblo y cosas que se dibujan por código.
import { JUEGO } from "./juego.js";
import { D, sp } from "./data.js";
import { G, IMG, V, ctx } from "./core.js";
import { icon, rect, round, text } from "./gfx.js";
import { darkness, phase, shadow } from "./fx.js";
import { chance } from "./mon.js";
import { sfx } from "./audio.js";
import { say } from "./ui.js";
import { flag } from "./state.js";
import { CASOS, anotar, luces, pendiente } from "./casos.js";
import { TABLA } from "./cosas-tabla.js";
import { nombreFase } from "./luna.js";

/** Condición de los mapas: términos separados por espacios (y); "a|b" es o; "!x" es no; "luz>=3" o "luz<8" cuentan faros. */
export function cumple(q) {
  return q.split(" ").every((t) => t.split("|").some((a) => { const m = a.match(/^luz(>=|<)(\d)$/); return m ? (m[1] === "<" ? luces() < +m[2] : luces() >= +m[2]) : a[0] === "!" ? !flag(a.slice(1)) : flag(a); }));
}
const BASE = [9, 13, 17, 22, 27, 32, 36, 40, 44]; // nivel de base según cuántos faros hay prendidos
export const nivel = (lv) => Math.max(3, BASE[luces()] + lv);
/** Una especie crece según el nivel con el que aparece; a veces se queda una etapa atrás. */
export function especie(id, lv) { for (;;) { const L = sp(id).evo.filter((e) => e.lv && e.lv <= lv && !e.si); if (!L.length || chance(25)) return id; id = L[lv % L.length].to; } }

/** Gestos propios de algunas criaturas cuando se les habla. */
const MIMOS = {
  rumblet: (N) => `${N} apoya la placa en tu rodilla y empuja. Es un abrazo.`, coglet: (N) => `${N} hace clic, gira el engranaje y anota algo que no vas a entender.`, wispurr: (N) => `La máscara de ${N} se pone contenta. Después se da cuenta y se esconde.`,
  parrocket: (N) => `${N} sale disparado, da la vuelta y vuelve a ver si lo seguís.`, blastoucan: (N) => `${N} apunta al horizonte y dice «pum» bajito.`, nebulo: (N) => `${N} se te enreda en las piernas. Quedaste con las medias húmedas.`, nebulon: (N) => `${N} te tapa del sol con la cola.`, cumulo: (N) => `${N} abre un ala para que te metas abajo.`,
  selenautilus: (N) => `${N} levanta la cabeza hacia el cielo. La espiral de la concha se enciende despacio.`, selenutria: (N) => `${N} te muestra tu reflejo en la cola y se ríe antes que vos.`,
};

/** Vínculo de Selenewt: crece al jugar con él cuando camina al lado, hasta una vez por minuto; de noche, a la luz de la luna, el doble. */
export const VINCULO = 10;
export const condicion = (c, m) => c !== "vinculo" || (m?.vin || 0) >= VINCULO;
export function jugar(m, N) {
  const t = G.S.time, noche = phase() === 0; if (m.vt !== undefined && t - m.vt < 60 && t >= m.vt) return (m.vin || 0) >= VINCULO ? `${N} no se te despega.` : `${N} recupera el aliento. En un ratito quiere jugar otra vez.`;
  m.vt = t; m.vin = Math.min(VINCULO, (m.vin || 0) + (noche ? 2 : 1)); const luz = noche ? `Hay ${nombreFase()}, y le brillan los cráteres.` : "Las manchas se le aclaran un poco.";
  if (m.vin >= VINCULO) { if (m.lv >= 26) m.evoReady = 1; return `${N} ya no mira la luna: te mira a vos.|(${m.lv >= 26 ? "Algo en él está por cambiar." : "Son inseparables. Cuando crezca, se va a notar."})`; }
  return m.vin > 6 ? `${N} te salpica, se esconde y espera que lo encuentres. ${luz}` : m.vin > 3 ? `${N} te empuja la mano con la cabeza para que sigas. ${luz}` : `${N} se acerca despacio, te huele y se queda. ${luz}`;
}

// ---------- Dibujos ----------
const jaula = (x, y) => { rect(x - 2, y - 9, 20, 2, "#404858"); rect(x - 2, y + 13, 20, 3, "#404858"); for (let i = 0; i < 6; i++) { rect(x - 2 + i * 3.6, y - 8, 1.4, 22, "#98a0b0"); } rect(x - 2, y - 9, 20, 1, "#c8d0dc"); };
const llama = (x, y, s = 1, c = ["#f07028", "#ffd050", "#fff4b0"]) => { const w = Math.sin(G.t * 0.2 + x) * 1.2; round(x - 4 * s, y - 7 * s, 8 * s, 8 * s, c[0]); round(x - 3 * s + w * 0.4, y - 10 * s, 5 * s, 9 * s, c[0]); round(x - 2 * s, y - 6 * s, 4 * s, 6 * s, c[1]); rect(x - 1 * s, y - 4 * s, 2 * s, 3 * s, c[2]); };
const halo = (x, y, r, c, a = 0.35) => { ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = a + Math.sin(G.t * 0.07 + x) * 0.05; const g = ctx.createRadialGradient(x, y, 1, x, y, r); g.addColorStop(0, c); g.addColorStop(1, "#000"); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); ctx.restore(); };
const poste = (x, y, c, luz) => { shadow(x + 8, y + 14, 5); rect(x + 7, y - 10, 2, 24, "#404858"); rect(x + 8, y - 10, 1, 24, "#788098"); round(x + 3, y - 18, 10, 10, "#283040"); round(x + 4, y - 17, 8, 8, c); if (luz) { rect(x + 6, y - 15, 3, 3, "#ffffff"); halo(x + 8, y - 13, 30, c, 0.5); } };
const pieza = (k) => (x, y) => { const [a, b, w, h] = TABLA[k]; ctx.drawImage(IMG.cosas, a, b, w, h, Math.round(x + 8 - w / 2), y + 16 - h, w, h); };
const DIBUJO = {
  /** Dormido de verdad: chiquito, acostado y respirando despacio (la imagen la arma criaturas.py). */
  floraculo: (x, y) => {
    const im = IMG.dormido, w = 56, h = w * im.height / im.width * (1 + Math.sin(G.t * 0.035) * 0.035); shadow(x + 9, y + 3, 21);
    ctx.save(); ctx.imageSmoothingEnabled = true; ctx.drawImage(im, x + 8 - w / 2, y + 15 - h, w, h); ctx.restore();
    for (let i = 0; i < 3; i++) { const k = (G.t / 150 + i / 3) % 1; ctx.globalAlpha = Math.sin(k * Math.PI); text(k < 0.5 ? "z" : "Z", x - 14 - k * 8 + Math.sin(k * 7) * 2, y - 12 - k * 20, "#ffffff", "#304058"); } ctx.globalAlpha = 1;
  },
  brote: pieza("brote"), jaula(x, y, n) { shadow(x + 8, y + 14, 9); icon(n.e, x - 4, y - 9); jaula(x, y); if (G.t % 90 < 6) { rect(x + 3 + G.t % 7, y - 4, 1, 4, "#fff8a0"); } },
  violeta: (x, y) => poste(x, y, "#b060ff", true), violeta0: (x, y) => poste(x, y, "#484058", false),
  farolito: (x, y) => { rect(x + 7, y - 2, 2, 16, "#684828"); round(x + 3, y - 10, 10, 10, "#583c20"); round(x + 4, y - 9, 8, 8, "#ffd860"); rect(x + 6, y - 7, 3, 4, "#fffbe0"); halo(x + 8, y - 5, 26, "#c89030"); },
  vela: (x, y) => { round(x + 3, y + 8, 10, 5, "#807060"); round(x + 6, y + 1, 4, 10, "#f4ecd8"); llama(x + 8, y + 1, 0.5); halo(x + 8, y - 1, 28, "#d08830"); },
  brasero0: (x, y) => { shadow(x + 8, y + 13, 9); round(x, y + 3, 16, 10, "#383840"); round(x + 2, y + 2, 12, 5, "#585860"); rect(x + 4, y + 4, 8, 1, "#888"); },
  brasero: (x, y) => { DIBUJO.brasero0(x, y); llama(x + 8, y + 4, 1.4); halo(x + 8, y, 60, "#e07828", 0.45); },
  grieta: (x, y) => { ctx.strokeStyle = "#1c2c20"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x - 4, y + 3); ctx.lineTo(x + 2, y + 7); ctx.lineTo(x + 5, y + 4); ctx.lineTo(x + 10, y + 11); ctx.lineTo(x + 19, y + 9); ctx.stroke(); ctx.lineWidth = 1; ctx.strokeStyle = "#78b088"; ctx.beginPath(); ctx.moveTo(x - 4, y + 5); ctx.lineTo(x + 2, y + 9); ctx.lineTo(x + 5, y + 6); ctx.lineTo(x + 10, y + 13); ctx.lineTo(x + 19, y + 11); ctx.stroke(); },
  pozo: (x, y) => { round(x - 1, y + 2, 18, 12, "#8a6840"); round(x + 1, y + 4, 14, 8, "#281c14"); },
  red: (x, y, n) => { const rota = n.q[0] === "!"; ctx.strokeStyle = "#f0e8d0"; ctx.lineWidth = 1; ctx.beginPath(); for (let i = 0; i <= 6; i++) { ctx.moveTo(x - 4 + i * 4, y - 6); ctx.lineTo(x - 4 + i * 4, y + (rota && i > 1 && i < 5 ? 1 + (i % 2) * 3 : 12)); if (!(rota && i > 2)) { ctx.moveTo(x - 4, y - 6 + i * 3); ctx.lineTo(x + 20, y - 6 + i * 3); } } ctx.stroke(); rect(x - 6, y - 9, 2, 24, "#785030"); rect(x + 20, y - 9, 2, 24, "#785030"); },
  cadena: (x, y) => { for (let i = 0; i < 5; i++) { round(x - 1 + i * 4, y - 10 + (i % 2), 4, 4, "#404858"); round(x + i * 4, y - 9 + (i % 2), 2, 2, "#c0c8d4"); } round(x + 5, y - 7, 7, 8, "#886020"); round(x + 6, y - 6, 5, 6, "#e8b840"); rect(x + 8, y - 4, 1, 3, "#604010"); },
  puesto: (x, y) => { round(x - 8, y - 2, 32, 15, "#7a5030"); round(x - 7, y - 1, 30, 5, "#b88050"); for (let i = 0; i < 8; i++) rect(x - 8 + i * 4, y - 20, 4, 8, i % 2 ? "#ffffff" : "#d84838"); rect(x - 7, y - 12, 2, 12, "#604028"); rect(x + 21, y - 12, 2, 12, "#604028"); for (let i = 0; i < 5; i++) round(x - 4 + i * 5, y - 5, 4, 4, ["#e84838", "#f0a030", "#58b050"][i % 3]); },
  cajonroto: (x, y) => { pieza("cajon")(x, y); for (const [a, b, c] of [[-6, 8, "#e84838"], [14, 11, "#f0a030"], [6, 14, "#e84838"], [18, 4, "#58b050"]]) round(x + a, y + b, 4, 4, c); },
  restos: (x, y) => { for (const [a, b, w, h] of [[-8, 4, 22, 4], [-2, 9, 24, 4], [2, -2, 14, 4]]) { round(x + a, y + b, w, h, "#4c3420"); rect(x + a + 1, y + b + 1, w - 2, 1, "#a07848"); } rect(x + 14, y - 14, 2, 18, "#684828"); },
  tina: (x, y) => { round(x - 8, y, 32, 14, "#385878"); round(x - 6, y + 1, 28, 9, "#58a8e8"); icon("dollfin", x - 4, y - 10 + Math.round(Math.sin(G.t * 0.06))); round(x - 8, y + 8, 32, 7, "#486888"); rect(x - 6, y + 9, 28, 1, "#88b0d0"); },
  velin: (x, y) => { const b = Math.round(Math.sin(G.t * 0.06) * 1.5); icon("velin", x - 4, y - 6 + b); }, dollfin: (x, y) => { const b = Math.round(Math.sin(G.t * 0.06) * 1.5); icon("dollfin", x - 4, y - 6 + b); },
  cartel_huelga: (x, y) => { rect(x + 7, y - 2, 2, 16, "#785030"); round(x - 6, y - 14, 28, 14, "#fff8e8"); rect(x - 4, y - 11, 24, 2, "#c83828"); rect(x - 4, y - 7, 18, 2, "#c83828"); rect(x - 4, y - 3, 22, 1, "#c83828"); },
  humo: (x, y) => { for (let i = 0; i < 9; i++) { const k = (G.t * 0.5 + i * 22) % 198; ctx.globalAlpha = 0.42 * (1 - k / 198); ctx.fillStyle = "#484450"; ctx.beginPath(); ctx.arc(x + 8 + Math.sin(k * 0.04 + i) * 8 + k * 0.2, y - 8 - k * 0.6, 5 + k * 0.09, 0, 7); ctx.fill(); } ctx.globalAlpha = 1; },
  maquina: (x, y) => { shadow(x + 8, y + 14, 12); round(x - 4, y - 10, 24, 24, "#283040"); round(x - 3, y - 9, 22, 22, "#606880"); round(x + 2, y - 6, 12, 10, "#201830"); round(x + 3, y - 5, 10, 8, G.t % 16 < 8 ? "#b060ff" : "#8040d0"); rect(x - 1, y + 7, 18, 2, "#98a0b0"); halo(x + 8, y - 1, 36, "#8040d0", 0.45); },
  lampara: (x, y, n) => { const on = flag("m" + n.f); shadow(x + 8, y + 14, 12); round(x - 4, y + 4, 24, 11, "#584838"); round(x - 2, y + 5, 20, 3, "#a08868"); round(x - 1, y - 20, 18, 25, "#384858"); round(x + 1, y - 18, 14, 21, on ? "#ffe890" : "#586878"); rect(x + 7, y - 18, 2, 21, "#384858"); round(x - 2, y - 24, 20, 5, "#a03828"); if (on) { rect(x + 4, y - 13, 8, 10, "#ffffff"); halo(x + 8, y - 8, 90, "#d8a040", 0.6); } },
  ing_menta: (x, y) => { for (const [a, b] of [[2, 4], [8, 2], [5, 9], [11, 8]]) { round(x + a - 1, y + b - 1, 6, 6, "#1c6038"); round(x + a, y + b, 4, 4, "#60e098"); } }, ing_aji: (x, y) => { round(x + 1, y + 2, 14, 11, "#1c5030"); round(x + 2, y + 3, 12, 9, "#3c9848"); for (const [a, b] of [[3, 5], [8, 8], [11, 4]]) { rect(x + a, y + b, 2, 5, "#e83020"); rect(x + a, y + b - 1, 2, 1, "#58b050"); } },
};
const chispa = (x, y) => { const k = (G.t % 60) / 60, a = Math.sin(k * Math.PI); halo(x + 8, y + 6, 14, "#c0a040", 0.35 * a); ctx.fillStyle = "#fffbd0"; ctx.globalAlpha = 0.5 + 0.5 * a; const r = 2 + a * 4; ctx.fillRect(x + 7.5, y + 6 - r, 1.5, r * 2 + 1); ctx.fillRect(x + 8 - r, y + 6, r * 2 + 1, 1.5); for (let i = 0; i < 3; i++) { const t = (G.t + i * 20) % 60 / 60; ctx.globalAlpha = 1 - t; ctx.fillRect(x + 3 + i * 5, y + 10 - t * 16, 1.5, 1.5); } ctx.globalAlpha = 1; };

// ---------- Lugares ----------
/** Haz del faro prendido, que gira sobre el pueblo. */
function faro([fx, fy], cx, cy) {
  const x = fx * 16 + 8 - cx, y = fy * 16 + 12 - cy; if (x < -200 || y < -200 || x > V.w + 200 || y > V.h + 260) return; ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.translate(x, y); ctx.scale(1, 0.6);
  for (const o of [0, Math.PI]) { const a = G.t * 0.008 + o, g = ctx.createRadialGradient(0, 0, 4, 0, 0, 230); g.addColorStop(0, "#fff0b0"); g.addColorStop(1, "#000"); ctx.fillStyle = g; ctx.globalAlpha = 0.3; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a - 0.13) * 236, Math.sin(a - 0.13) * 236); ctx.lineTo(Math.cos(a + 0.13) * 236, Math.sin(a + 0.13) * 236); ctx.fill(); } ctx.restore(); halo(x, y, 34, "#ffe080", 0.7);
}
const petalos = (n, cx, cy) => { for (let i = 0; i < n; i++) { const x = ((i * 97 + G.t * (0.25 + i % 3 * 0.1) - cx) % (V.w + 20) + V.w + 20) % (V.w + 20) - 10, y = ((i * 61 + G.t * 0.4 - cy) % (V.h + 20) + V.h + 20) % (V.h + 20) - 10; ctx.fillStyle = ["#d090ff", "#f0b0f0", "#a868e0"][i % 3]; ctx.fillRect(x, y, 3, 2); } };
const tinte = (c, a) => { ctx.globalAlpha = a; rect(0, 0, V.w, V.h, c); ctx.globalAlpha = 1; };
function oscuro(base, cx, cy, w) {
  const S = G.S, s = [[S.x * 16 + w.p.px - cx + 8, S.y * 16 + w.p.py - cy + 4, 74, "#908468"]]; for (const e of w.list(S.map)) if (w.vis(e) && (e.n.s[0] === "~" || e.n.k === "jaula" || e.n.k === "farolito" || e.n.s === "*pista")) s.push([e.x * 16 + e.px - cx + 8, e.y * 16 + e.py - cy + 4, 34 + Math.sin(G.t * 0.1 + e.x) * 4, "#a89840"]); darkness(base, s);
}
function clima(id) {
  const f = D.maps[id].faro, luz = f && flag("m" + f[2]), beam = (cx, cy) => { if (luz) faro(f, cx, cy); };
  if (id === "dinamo" && !flag("m3")) return { luz: true, pinta: (cx, cy, w) => oscuro(!flag("c3_fin") ? "#5a64a4" : flag("c3_1") ? "#7480b4" : "#c0c4dc", cx, cy, w) };
  if (id === "siestal") return { pinta: (cx, cy) => { petalos(!flag("c4_fin") ? 60 : flag("c4_1") ? 0 : 26, cx, cy); if (!flag("c4_fin")) tinte("#c090f0", 0.1); beam(cx, cy); } };
  if (id === "ultima") return { nieve: flag("c8_1") || flag("m8") ? 0 : flag("c8_fin") ? 0.5 : 1.6, pinta: beam };
  if (id === "candil" && !flag("m2")) return { luz: true, pinta: (cx, cy, w) => { const S = G.S, s = [[S.x * 16 + w.p.px - cx + 8, S.y * 16 + w.p.py - cy + 4, 90, "#807868"]]; if (!flag("c2_1")) for (const e of w.list(id)) if (e.n.k === "violeta") s.push([e.x * 16 - cx + 8, e.y * 16 - cy, 74, "#9058c0"]); darkness("#7078b0", s); } };
  if (id === "fragua") return { pinta: (cx, cy) => { if (!flag("c7_2")) tinte("#806050", 0.13); beam(cx, cy); } };
  if (id === "cero") return { pinta: () => tinte("#504030", flag("cero_fin") ? 0.08 : 0.24) };
  return f ? { pinta: beam } : null;
}

Object.assign(JUEGO, {
  nivel, especie, clima, condicion, mimo: (m, N) => m.s === "selenewt" ? jugar(m, N) : chance(50) ? MIMOS[m.s]?.(N) : null, ve: (n) => (!n.q || cumple(n.q)) && !(n.s === "*pista" && !pendiente(n.p)),
  dibujar(e, x, y) { const n = e.n; if (n.s === "*pista") { chispa(x, y); return true; } if (n.s !== "*cosa") return false; DIBUJO[n.k]?.(x, y, n); return true; },
  marca: (n) => n.p && n.s !== "*pista" && pendiente(n.p) ? "?" : null,
  /** Pistas y cosas sin guion. Devuelve algo distinto de undefined si ya se ocupó. */
  async hablar(n, w) {
    if (n.p && pendiente(n.p)) { const k = +n.p[0], [nota, t] = CASOS[k].pistas[n.p[1]]; await say(t); if (n.s === "*pista") sfx("sube"); anotar(n.p); w.toast(`Pista: ${nota}`); return true; }
    if (n.s === "*cosa" && !n.sc) { if (n.t) await say(n.t); else if (n.k === "jaula") await say("Está enjaulado. Te mira. No hace ningún ruido."); return true; }
  },
});

