// Partículas, ambientes de combate y luz según la hora.
import { TYPES } from "./data.js";
import { G, V, canvas, ctx } from "./core.js";
import { rect } from "./gfx.js";

/** Colores de las partículas de cada tipo, del más claro al más oscuro. */
export const HUES = {
  normal: ["#ffffff", "#e8e0c0", "#b0a888"], fuego: ["#fff0a0", "#ffa830", "#f04818"], agua: ["#e0f8ff", "#70c0ff", "#2870d8"], planta: ["#d8ff90", "#68c848", "#2c8838"], electrico: ["#ffffff", "#fff060", "#f0b018"], hielo: ["#ffffff", "#b8f0ff", "#60b8e0"],
  heroico: ["#ffe0c0", "#f08050", "#c03030"], veneno: ["#f0b0ff", "#b858d0", "#703090"], tierra: ["#f0dca0", "#c09850", "#806030"], volador: ["#ffffff", "#d0d8ff", "#98a0e8"], cosmico: ["#ffffff", "#ffb0e0", "#d060c0"], sombra: ["#c8a0ff", "#7050a8", "#302048"], metal: ["#ffffff", "#c8d0d8", "#8890a0"],
};
const R = (a, b) => a + Math.random() * (b - a);

/** Conjunto de partículas. Cada una es un píxel (o cuadradito) con velocidad, peso y vida. */
export class Parts {
  constructor() { this.L = []; }
  add(p) { if (this.L.length < 260) this.L.push({ vx: 0, vy: 0, g: 0, n: 24, s: 1, t: 0, ...p }); }
  update() { for (const p of this.L) { p.t++; p.x += p.vx; p.y += p.vy; p.vy += p.g; if (p.d) { p.vx *= p.d; p.vy *= p.d; } if (p.w) p.x += Math.sin(p.t * 0.2 + p.y) * p.w; } if (this.L.length) this.L = this.L.filter((p) => p.t < p.n); }
  draw(ox = 0, oy = 0) { for (const p of this.L) { const k = p.t / p.n, c = p.c; ctx.fillStyle = typeof c === "string" ? c : c[Math.min(c.length - 1, Math.floor(k * c.length))]; ctx.globalAlpha = p.a ?? (k > 0.75 ? 0.6 : 1); const s = p.gr ? Math.max(1, Math.round(p.s * (1 - k))) : p.s; if (p.v) ctx.fillRect(Math.round(p.x + ox), Math.round(p.y + oy), 1, p.v); else ctx.fillRect(Math.round(p.x + ox), Math.round(p.y + oy), s, s); } ctx.globalAlpha = 1; }
  /** Estallido hacia todos lados. */
  burst(x, y, c, n = 14, v = 2, o = {}) { for (let i = 0; i < n; i++) { const a = i / n * 6.283 + R(-0.2, 0.2), q = v * R(0.5, 1); this.add({ x, y, vx: Math.cos(a) * q, vy: Math.sin(a) * q, c, s: 2, gr: 1, d: 0.93, n: R(14, 26), ...o }); } }
  /** Se juntan en un punto. */
  gather(x, y, c, r = 34) { const a = R(0, 6.283), n = R(12, 20); this.add({ x: x + Math.cos(a) * r, y: y + Math.sin(a) * r, vx: -Math.cos(a) * r / n, vy: -Math.sin(a) * r / n, c, s: 2, n }); }
  dust(x, y, c = ["#f0e8d0", "#c8b898"], n = 8, v = 1.2) { for (let i = 0; i < n; i++) this.add({ x: x + R(-10, 10), y, vx: R(-v, v), vy: R(-0.7, -0.1), c, s: 2, gr: 1, d: 0.94, n: R(14, 26) }); }
  /** Lo que larga un punto del cuerpo según su tipo. */
  emit(x, y, t) {
    const c = HUES[t] || HUES.normal; if (t === "fuego") this.add({ x: x + R(-2, 2), y, vx: R(-0.15, 0.15), vy: R(-0.7, -0.3), c, s: Math.random() < 0.3 ? 2 : 1, gr: 1, n: R(16, 30) }); else if (t === "electrico" || t === "metal") this.add({ x: x + R(-6, 6), y: y + R(-6, 6), c, s: Math.random() < 0.4 ? 2 : 1, n: R(4, 9) });
    else if (t === "agua" || t === "veneno") this.add({ x: x + R(-4, 4), y, vy: R(-0.4, -0.15), w: 0.2, c, s: Math.random() < 0.4 ? 2 : 1, n: R(24, 40), a: 0.8 }); else this.add({ x: x + R(-8, 8), y: y + R(-6, 6), vy: R(-0.25, -0.05), c, s: 1, n: R(16, 34) });
  }
}

// ---------- Hora del día ----------
/** 0 noche, 1 amanecer, 2 día, 3 atardecer. */
export function phase(d = new Date()) { if (G.hour !== undefined) d = { getHours: () => G.hour }; const h = d.getHours(); return h >= 20 || h < 6 ? 0 : h < 8 ? 1 : h < 18 ? 2 : 3; }
/** Tiñe la pantalla con la luz de la hora. */
export function light(p, h) {
  if (p === 2) return; const [X, Y, A, B] = zone(h); ctx.save(); ctx.globalCompositeOperation = "multiply"; const g = ctx.createLinearGradient(0, Y, 0, h), [a, b] = [["#6878c8", "#8c98d8"], ["#ffd8d8", "#ffeed8"], null, ["#ffb890", "#ffd8a8"]][p]; g.addColorStop(0, a); g.addColorStop(1, b); ctx.fillStyle = g; ctx.fillRect(X, Y, A, B); ctx.restore();
}
/** En un combate, todo lo que se ve por encima de la altura h: [x, y, ancho, alto]. */
export const zone = (h = 112) => [-V.ox - 8, -V.oy, V.w + 16, V.oy + h];

// ---------- Ambientes de combate ----------
const mod = (a, n) => ((a % n) + n) % n, OUT = new Set("pasto bosque playa agua nieve montana desierto cielo".split(" "));
const dots = (n, f) => { for (let i = 0; i < n; i++) f(i, i * 73 % 251, i * 41 % 113); };
/** Detalles vivos detrás de las criaturas. */
export function ambientBack(bg) {
  const t = G.t; if (bg === "pasto" || bg === "playa" || bg === "montana" || bg === "cielo") { ctx.fillStyle = "#ffffff"; ctx.globalAlpha = bg === "cielo" ? 0.4 : 0.22; for (let i = 0; i < 4; i++) { const x = mod(i * 83 + t * (0.08 + i * 0.03), 320) - 50, y = 6 + i * 9; ctx.fillRect(x | 0, y, 34 + i * 6, 4); ctx.fillRect((x + 6) | 0, y - 3, 18 + i * 3, 3); ctx.fillRect((x - 5) | 0, y + 4, 44 + i * 6, 2); } }
  if (bg === "bosque" || bg === "interior") { ctx.fillStyle = "#fff8c0"; for (let i = 0; i < 4; i++) { ctx.globalAlpha = 0.09 + Math.sin(t * 0.02 + i * 1.7) * 0.05; const x = 20 + i * 62; ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + 14, 0); ctx.lineTo(x - 14, 112); ctx.lineTo(x - 42, 112); ctx.fill(); } }
  if (bg === "agua" || bg === "playa") { ctx.fillStyle = "#ffffff"; dots(14, (i, x, y) => { const k = Math.sin(t * 0.05 + i * 2.1); if (k > 0) { ctx.globalAlpha = k * 0.7; ctx.fillRect(x, (bg === "agua" ? 46 : 40) + y * (bg === "agua" ? 0.55 : 0.12) | 0, 3 + (i & 3), 1); } }); }
  if (bg === "noche") { ctx.fillStyle = "#ffffff"; dots(16, (i, x, y) => { ctx.globalAlpha = 0.3 + 0.5 * Math.abs(Math.sin(t * 0.03 + i)); ctx.fillRect(x, y * 0.25 | 0, 1, 1); }); }
  ctx.globalAlpha = 1; if (OUT.has(bg)) light(phase(), 112);
}
/** Detalles vivos delante de las criaturas, y la luz. */
export function ambientFront(bg) {
  const t = G.t;
  if (bg === "bosque" || bg === "pasto") dots(bg === "bosque" ? 9 : 5, (i, x, y) => { const X = mod(x - t * (0.25 + (i % 3) * 0.1) + Math.sin(t * 0.03 + i) * 8, 260) - 8, Y = mod(y + t * (0.18 + (i % 4) * 0.05), 122) - 6; ctx.fillStyle = bg === "bosque" ? ["#7cc048", "#c8b040", "#4c9838"][i % 3] : "#fff8d0"; ctx.fillRect(X | 0, Y | 0, bg === "bosque" ? 3 : 1, bg === "bosque" ? 1 + (t + i * 9 >> 4 & 1) : 1); });
  else if (bg === "nieve" || bg === "hielo") { ctx.fillStyle = "#ffffff"; dots(24, (i, x, y) => { ctx.globalAlpha = bg === "hielo" ? Math.max(0, Math.sin(t * 0.06 + i * 1.3)) : 0.9; const X = bg === "hielo" ? x : mod(x + Math.sin(t * 0.02 + i) * 10 - t * 0.2, 250), Y = bg === "hielo" ? y : mod(y + t * (0.3 + (i % 3) * 0.15), 114); ctx.fillRect(X | 0, Y | 0, 1 + (i % 3 === 0), 1 + (i % 3 === 0)); }); }
  else if (bg === "desierto" || bg === "montana") { ctx.fillStyle = bg === "desierto" ? "#ffe8b0" : "#e8dcc8"; ctx.globalAlpha = 0.55; dots(12, (i, x, y) => ctx.fillRect(mod(x + t * (1 + (i % 3) * 0.5), 260) - 10 | 0, 50 + y * 0.55 | 0, 4 + (i & 3), 1)); }
  else if (bg === "cueva") { ctx.fillStyle = "#c8d8e8"; dots(10, (i, x, y) => { ctx.globalAlpha = 0.25 + 0.25 * Math.sin(t * 0.03 + i); ctx.fillRect(x + Math.sin(t * 0.01 + i) * 9 | 0, mod(y - t * 0.06, 112) | 0, 1, 1); }); }
  else if (bg === "noche") dots(9, (i, x, y) => { const k = Math.sin(t * 0.04 + i * 2.3); if (k < 0) return; const X = x + Math.sin(t * 0.013 + i) * 14 | 0, Y = 40 + y * 0.6 + Math.cos(t * 0.017 + i) * 7 | 0; ctx.globalAlpha = k * 0.3; ctx.fillStyle = "#d8ff70"; ctx.fillRect(X - 1, Y - 1, 3, 3); ctx.globalAlpha = k; ctx.fillStyle = "#f8ffc0"; ctx.fillRect(X, Y, 1, 1); });
  ctx.globalAlpha = 1; if (bg === "cueva") vignette(0.45, 112);
}
export function vignette(a, h, x = 120, y = h / 2, r = 50) { const g = ctx.createRadialGradient(x, y, r, x, y, r + 110); g.addColorStop(0, "rgba(8,10,28,0)"); g.addColorStop(1, `rgba(8,10,28,${a})`); ctx.fillStyle = g; ctx.fillRect(...zone(h)); }
/** Fondo que reemplaza al paisaje durante un ataque fuerte: líneas de velocidad con el color del tipo. */
export function speedLines(type, a, dir) {
  const [X, Y, A, B] = zone(); ctx.globalAlpha = a * 0.8; rect(X, Y, A, B, "#101428"); const c = HUES[type]; for (let i = 0; i < 34 + V.oy / 4; i++) { const y = Y + i * 29 % B, l = 24 + i * 17 % 50, x = X + mod(i * 61 + G.t * (5 + i % 5) * dir, A + 80) - 80; ctx.globalAlpha = a * (0.25 + (i % 4) * 0.15); ctx.fillStyle = c[i % 3]; ctx.fillRect(x, y, l, 1 + (i % 5 === 0)); } ctx.globalAlpha = 1;
}
// ---------- Mapa ----------
let dk = null, cl = null;
/** Capa de oscuridad con focos: [x, y, radio, color]. Se multiplica sobre la pantalla. */
export function darkness(base, spots) {
  const W = V.w, H = V.h; if (dk?.[0].width !== W || dk[0].height !== H) dk = canvas(W, H); const [cv, c] = dk; c.globalCompositeOperation = "source-over"; c.fillStyle = base; c.fillRect(0, 0, W, H); c.globalCompositeOperation = "lighter";
  for (const [x, y, r, col] of spots) { if (x < -r || y < -r || x > W + r || y > H + r) continue; const g = c.createRadialGradient(x, y, 2, x, y, r); g.addColorStop(0, col); g.addColorStop(1, "#000"); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); }
  ctx.save(); ctx.globalCompositeOperation = "multiply"; ctx.drawImage(cv, 0, 0); ctx.restore();
}
/** Sombras de nubes que pasan por el suelo. */
export function clouds(cx, cy) {
  if (!cl) { cl = canvas(200, 90); const c = cl[1]; c.fillStyle = "#102040"; for (const [x, y, a, b] of [[70, 50, 56, 24], [120, 42, 50, 28], [95, 30, 40, 22], [150, 58, 38, 18]]) { c.beginPath(); c.ellipse(x, y, a, b, 0, 0, 7); c.fill(); } }
  ctx.globalAlpha = 0.09; for (const [i, v] of [[0, 0.2], [1, 0.27], [2, 0.23]]) ctx.drawImage(cl[0], Math.round(mod(i * 230 + G.t * v - cx, 600) - 200), Math.round(mod(i * 170 - cy, 430) - 90)); ctx.globalAlpha = 1;
}
const AIR = { bosque: ["#7cc048", "#c8b040", "#4c9838"], pasto: ["#ffc8dc", "#ffffff", "#ffe8f0"], claro: ["#ffffff", "#fff8c0", "#d8ffb0"], menta: ["#c8fff0", "#ffffff", "#a0f0d8"], tierra: ["#f0dca8", "#e0c080", "#d8b070"] };
/** Hojas, pétalos o polvo que flotan según la zona. Se mueven con el mapa, no con la pantalla. */
export function air(base, cx, cy, n = 20) {
  const c = AIR[base]; if (!c) return; dots(n, (i, x, y) => { const X = mod(x * 1.9 + Math.sin(G.t * 0.025 + i) * 10 - G.t * (base === "tierra" ? 1.1 : 0.3) * (1 + (i % 3) * 0.3) - cx, V.w + 60) - 30, Y = mod(y * 2.9 + G.t * (base === "tierra" ? 0.1 : 0.2 + (i % 4) * 0.06) - cy, V.h + 40) - 20, f = (G.t >> 4) + i & 1; ctx.globalAlpha = 0.85; ctx.fillStyle = c[i % 3]; ctx.fillRect(X | 0, Y | 0, f ? 2 : 3, f ? 2 : 1); }); ctx.globalAlpha = 1;
}
export function fireflies(cx, cy) { dots(24, (i, x, y) => { const k = Math.sin(G.t * 0.04 + i * 2.3); if (k < 0) return; const X = mod(x * 1.7 + Math.sin(G.t * 0.013 + i) * 14 - cx, V.w + 30) - 15 | 0, Y = mod(y * 2.1 + Math.cos(G.t * 0.017 + i) * 9 - cy, V.h + 30) - 15 | 0; ctx.globalAlpha = k * 0.3; ctx.fillStyle = "#d8ff70"; ctx.fillRect(X - 1, Y - 1, 3, 3); ctx.globalAlpha = k; ctx.fillStyle = "#f8ffc0"; ctx.fillRect(X, Y, 1, 1); }); ctx.globalAlpha = 1; }
/** Sombra ovalada bajo un personaje. */
export function shadow(x, y, r = 6, a = 0.24) { ctx.globalAlpha = a; ctx.fillStyle = "#081018"; ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.42, 0, 0, 7); ctx.fill(); ctx.globalAlpha = 1; }

export const typeColor = (t) => TYPES[t][1];
