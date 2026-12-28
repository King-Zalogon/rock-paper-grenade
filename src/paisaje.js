// Paisaje dibujado por código: agua, pasto alto, luces y sombras del suelo, clima y fondos de los combates.
import { G, V, canvas, ctx } from "./core.js";

const mod = (a, n) => ((a % n) + n) % n;
/** Azar repetible: la misma semilla da siempre el mismo dibujo. */
const seeded = (s) => () => { s = Math.imul(s ^ (s >>> 15), 2246822519) + 0x9e3779b9 | 0; let t = Math.imul(s ^ (s >>> 13), 3266489917); return ((t ^ (t >>> 16)) >>> 0) / 4294967296; };
const hash = (x, y = 0) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

// ---------- Agua del mapa ----------
const N = 12, WAT = 64; let water = null;
/** Doce cuadros de agua de 64x64 que se repiten sin cortes en el espacio y en el tiempo. */
function makeWater() {
  const [cv, c] = canvas(WAT * N, WAT), im = c.createImageData(WAT * N, WAT), T = Math.PI * 2 / WAT, C = [[50, 104, 184], [60, 120, 200], [74, 140, 216], [128, 190, 240], [214, 240, 255]];
  for (let f = 0; f < N; f++) { const t = f / N * Math.PI * 2; for (let y = 0; y < WAT; y++) for (let x = 0; x < WAT; x++) {
    const a = Math.sin(T * (2 * x + y) + t) + Math.sin(T * (x - 3 * y) - t) + 0.8 * Math.sin(T * (3 * x + 4 * y) + Math.sin(T * 2 * y + t) * 1.4), b = Math.abs(Math.sin(T * (2 * x + 5 * y) + 1.3 * Math.sin(T * 3 * x + t) + 0.8 * Math.sin(T * (x - 4 * y) - t)));
    let k = a > 1.1 ? 2 : a > -0.7 ? 1 : 0; if (b < 0.075 && a > -0.2) k = a > 1.35 ? 4 : 3; const i = (y * WAT * N + f * WAT + x) * 4, q = C[k]; im.data[i] = q[0]; im.data[i + 1] = q[1]; im.data[i + 2] = q[2]; im.data[i + 3] = 255;
  } } c.putImageData(im, 0, 0); water = cv;
}
/** Pinta el agua en movimiento debajo de todo el mapa. */
export function sea(cx, cy) { if (!water) makeWater(); const f = (G.t >> 3) % N, x0 = -mod(cx, WAT), y0 = -mod(cy, WAT); for (let y = y0; y < V.h; y += WAT) for (let x = x0; x < V.w; x += WAT) ctx.drawImage(water, f * WAT, 0, WAT, WAT, x, y, WAT, WAT); }

// ---------- Suelo ----------
let spots = null;
/** Manchas grandes, claras y oscuras, para que el pasto no sea un color parejo. */
function makeSpots() {
  const S = 256, [cv, c] = canvas(S, S), im = c.createImageData(S, S), T = Math.PI * 2 / S; for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const v = Math.sin(T * (2 * x + y)) + Math.sin(T * (3 * y - x) + 1.7) + 0.9 * Math.sin(T * (4 * x - 3 * y) + 2 * Math.sin(T * 2 * y)) + 0.6 * Math.sin(T * (7 * x + 5 * y)) + ((x + y & 1) - 0.5) * 0.35, i = (y * S + x) * 4;
    if (v > 1.05) { im.data.set([255, 246, 150, v > 1.75 ? 40 : 22], i); } else if (v < -0.95) { im.data.set([0, 40, 80, v < -1.7 ? 44 : 24], i); }
  } c.putImageData(im, 0, 0); spots = cv;
}
/** Agrega al mapa ya armado manchas de luz, sombra al pie de árboles y paredes, y profundidad en el agua. Devuelve la espuma de la orilla, si hay agua. */
export function paint(m, cv, g, mx, my) {
  if (m.k === "in") return null; if (!spots) makeSpots(); const at = (x, y) => x >= 0 && y >= 0 && x < m.w && y < m.h ? m.b[y * m.w + x] : "#", solid = (x, y) => at(x, y) === "#";
  g.save(); g.globalCompositeOperation = "source-atop"; if (m.base !== "nieve") for (let y = 0; y < cv.height; y += 256) for (let x = 0; x < cv.width; x += 256) g.drawImage(spots, x, y); else { g.globalAlpha = 0.5; for (let y = 0; y < cv.height; y += 256) for (let x = 0; x < cv.width; x += 256) g.drawImage(spots, x, y); g.globalAlpha = 1; }
  if (m.k === "cave") { const mass = (x, y) => { let n = 0; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) n += solid(x + i, y + j); return solid(x, y) && n > 4; }; g.fillStyle = "#0c2038";
  for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) { if (solid(x, y) || at(x, y) === "w") continue; const X = (x + mx) * 16, Y = (y + my) * 16; if (mass(x, y - 1)) for (const [h, a] of [[7, 0.1], [4, 0.1], [2, 0.1]]) { g.globalAlpha = a; g.fillRect(X, Y, 16, h); } if (mass(x - 1, y)) for (const [w, a] of [[5, 0.09], [2, 0.1]]) { g.globalAlpha = a; g.fillRect(X, Y, w, 16); } } }
  g.restore(); if (!m.b.includes("w")) return null;
  // Distancia a la orilla, en celdas, pintada chiquita y estirada: queda turquesa cerca y azul profundo lejos
  const W = m.w + 2, H = m.h + 2, d = new Uint8Array(W * H), wat = (x, y) => x < 0 || y < 0 || x >= m.w || y >= m.h ? at(Math.max(0, Math.min(m.w - 1, x)), Math.max(0, Math.min(m.h - 1, y))) === "w" : at(x, y) === "w"; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) d[y * W + x] = wat(x - 1, y - 1) ? 9 : 0;
  for (let k = 0; k < 5; k++) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (d[y * W + x]) { const n = Math.min(x ? d[y * W + x - 1] : 9, y ? d[(y - 1) * W + x] : 9, x < W - 1 ? d[y * W + x + 1] : 9, y < H - 1 ? d[(y + 1) * W + x] : 9); d[y * W + x] = Math.min(d[y * W + x], n + 1); }
  const [s, c] = canvas(W, H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const k = d[y * W + x]; c.fillStyle = k < 2 ? "rgba(130,240,225,.42)" : k === 2 ? "rgba(90,200,225,.2)" : `rgba(8,26,100,${Math.min(0.34, (k - 2) * 0.1)})`; c.fillRect(x, y, 1, 1); }
  const [f, h] = canvas(cv.width, cv.height), ring = (r, r0, a) => { const [t, q] = canvas(cv.width, cv.height); for (let i = 0; i < 12; i++) q.drawImage(cv, Math.round(Math.cos(i * 0.5236) * r), Math.round(Math.sin(i * 0.5236) * r)); q.globalCompositeOperation = "destination-out"; for (let i = 0; i < 8; i++) q.drawImage(cv, Math.round(Math.cos(i * 0.7854) * r0), Math.round(Math.sin(i * 0.7854) * r0)); q.drawImage(cv, 0, 0); q.globalCompositeOperation = "source-in"; q.fillStyle = "#fff"; q.globalAlpha = a; q.fillRect(0, 0, t.width, t.height); h.drawImage(t, 0, 0); };
  ring(2, 0, 0.75); g.save(); g.globalCompositeOperation = "destination-over"; g.imageSmoothingEnabled = true; g.drawImage(s, (mx - 1) * 16, (my - 1) * 16, W * 16, H * 16); g.restore(); return f;
}

// ---------- Pasto alto ----------
const TALL = { pasto: ["#176636", "#23873c", "#43ad42", "#94dc58"], bosque: ["#0e4c3c", "#176a48", "#2c8c54", "#74c070"], claro: ["#1a7444", "#2a9850", "#54be58", "#b0ec78"], menta: ["#0f5c50", "#1a7c64", "#34a07c", "#8ce0b4"], tierra: ["#6e4c1c", "#94702a", "#bc9840", "#ecd47c"], gris: ["#2c4a44", "#406458", "#5c8470", "#a4c8a8"], arena: ["#5c7024", "#7e9434", "#a8bc50", "#dce890"], nieve: ["#4c7ca8", "#74a4cc", "#a8d0ec", "#ffffff"] };
const TUFT = ["...3....", "..23..3.", "3.22.23.", "32.2.22.", ".32122.3", ".2212223", ".2211221", "12101211", "01101101", ".000000."], sheets = {};
/** Hoja con cuatro cuadros de viento: arriba las matas del fondo, abajo las del frente. */
function tall(base) {
  if (sheets[base]) return sheets[base]; const C = TALL[base] || TALL.pasto, [cv, c] = canvas(16 * 4, 40); for (let f = 0; f < 4; f++) for (const [row, tufts] of [[0, [[-4, 1], [4, 0], [12, 1]]], [20, [[0, 6], [8, 7]]]]) {
    c.save(); c.beginPath(); c.rect(f * 16, row, 16, 20); c.clip(); if (!row) { c.fillStyle = C[0]; c.fillRect(f * 16, 9, 16, 11); c.fillStyle = C[1]; for (let i = 0; i < 9; i++) c.fillRect(f * 16 + i * 7 % 16, 10 + i * 5 % 10, 2, 1); }
    for (const [x, y] of tufts) TUFT.forEach((r, j) => [...r].forEach((k, i) => { if (k === ".") return; const bend = j < 3 ? [0, 1, 1, 0][f] : j < 6 ? [0, 0, 1, 0][f] : 0; c.fillStyle = C[k]; c.fillRect(f * 16 + x + i + bend, row + y + j + (row ? 3 : 0), 1, 1); })); c.restore();
  } return sheets[base] = cv;
}
/** El viento pasa por el pasto como una ola. */
const gust = (x, y) => { const k = Math.sin(G.t * 0.045 - x * 0.55 - y * 0.3) + 0.4 * Math.sin(G.t * 0.02 + x * 0.2); return k > 0.75 ? 2 : k > 0.3 ? 1 : k < -0.9 ? 3 : 0; };
/** Pasto alto de una celda. `part` 0 fondo, 1 frente (tapa los pies), 2 los dos. */
export function grass(base, x, y, X, Y, part = 2, push = 0) { const s = tall(base), f = push || gust(X, Y); if (part !== 1) ctx.drawImage(s, f * 16, 0, 16, 20, x, y - 4, 16, 20); if (part) ctx.drawImage(s, f * 16, 20, 16, 20, x, y - 4, 16, 20); }

// ---------- Clima ----------
/** ¿Llueve en este mapa? Cambia cada veinte minutos y es igual para todo el mundo. G.rain lo fuerza en las pruebas. */
export function rainy(id, m) { if (G.rain !== undefined) return !!G.rain; if (G.bot || m.k !== "out" || m.nieva || m.base === "tierra") return false; let h = Math.floor(Date.now() / 1200000); for (const c of id) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return hash(h) < (m.tint ? 0.5 : 0.17); }
/** Lluvia: gotas, salpicaduras que quedan quietas en el suelo y algún relámpago. */
export function rain(cx, cy) {
  const W = V.w + 40, H = V.h + 30; ctx.fillStyle = "#1c3060"; ctx.globalAlpha = 0.2; ctx.fillRect(0, 0, V.w, V.h); ctx.fillStyle = "#d4e8ff"; const n = Math.round(V.w * V.h / 900);
  for (let i = 0; i < n; i++) { const s = 6 + i % 3 * 1.6, y = mod(i * 97 + G.t * s - cy, H) - 20, x = mod(i * 61 - G.t * s * 0.28 - cx, W) - 10; ctx.globalAlpha = 0.28 + i % 3 * 0.1; ctx.fillRect(x + 1 | 0, y | 0, 1, 4); ctx.fillRect(x | 0, y + 4 | 0, 1, 4); }
  for (let i = 0; i < n / 2; i++) { const q = G.t + i * 11, k = q % 24, r = Math.floor(q / 24), x = mod(hash(i, r) * 997 - cx, W) - 10 | 0, y = mod(hash(r, i) * 991 - cy, H) - 10 | 0; if (k > 9) continue; ctx.globalAlpha = 0.5 - k * 0.05; const w = 1 + (k >> 1); ctx.fillRect(x - w, y, 1, 1); ctx.fillRect(x + w, y, 1, 1); if (k < 4) ctx.fillRect(x, y - k, 1, 1); else ctx.fillRect(x - w + 1, y + 1, w * 2 - 1, 1); }
  const z = G.t % 1500; if (z < 14) { ctx.globalAlpha = z < 4 || z > 8 ? 0.35 * (1 - z / 16) : 0; ctx.fillStyle = "#eef4ff"; ctx.fillRect(0, 0, V.w, V.h); } ctx.globalAlpha = 1;
}
/** Rayos de sol que entran entre los árboles. */
export function shafts(cx, cy, warm) { ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.fillStyle = warm ? "#ffb060" : "#fff0a0"; for (let i = 0; i < 6; i++) { const x = mod(i * 97 - cx * 0.6, V.w + 160) - 40, w = 12 + i % 3 * 9; ctx.globalAlpha = 0.05 + 0.035 * Math.sin(G.t * 0.013 + i * 1.9); ctx.beginPath(); ctx.moveTo(x, -4); ctx.lineTo(x + w, -4); ctx.lineTo(x + w - V.h * 0.45, V.h); ctx.lineTo(x - V.h * 0.45 - w * 0.5, V.h); ctx.fill(); } ctx.restore(); }

// ---------- Fondos de los combates ----------
const mix = (a, b, k) => { const p = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16)), A = p(a), B = p(b); return "#" + A.map((v, i) => Math.round(v + (B[i] - v) * k).toString(16).padStart(2, "0")).join(""); };
const SCENES = {
  pasto: { sky: ["#4aa0ec", "#bfeaff"], cloud: 6, far: [["#9cc8dc", 26, 34], ["#78b8a0", 17, 24]], trees: ["#2c7848", "#40985a", "#68bc62"], ground: ["#a4dc68", "#6fb848"], tuft: ["#4f9a3c", "#c4f084"], pad: ["#c4ee86", "#8ccc58", "#4c8c3c"] },
  bosque: { sky: ["#1c4a48", "#4c8c64"], trunks: 1, ground: ["#74b45c", "#2f7a48"], tuft: ["#246040", "#a4d874"], pad: ["#9cd070", "#68a854", "#2c6440"] },
  noche: { sky: ["#141238", "#54408c"], stars: 1, moon: 1, trunks: 2, ground: ["#5a5ca0", "#2c2c68"], tuft: ["#24225c", "#8c90d4"], pad: ["#8084c8", "#5c5ca4", "#2c2a60"], fog: "#a8a0e8" },
  cueva: { sky: ["#1c1828", "#4a4058"], rock: ["#30283e", "#463c56", "#64587a"], gems: ["#b078f0", "#68d0e8"], ground: ["#80728c", "#443a54"], pebble: ["#3a3048", "#a094b0"], pad: ["#a394ac", "#7a6c88", "#3e344c"] },
  hielo: { sky: ["#1c4078", "#8cd0f0"], rock: ["#3c78b4", "#64a8d8", "#b0e4fc"], gems: ["#e8fcff", "#a0e8ff"], ground: ["#d4f2ff", "#84bce4"], pebble: ["#78b0dc", "#ffffff"], pad: ["#f0fcff", "#bce4f8", "#6ca4d0"], shine: 1 },
  playa: { sky: ["#38a4f0", "#d0f4ff"], cloud: 7, sea: ["#2c84cc", "#5cd0dc"], isle: 1, ground: ["#fbeaae", "#e8c47c"], pebble: ["#d0a864", "#fffbe0"], pad: ["#fff4c4", "#f0d690", "#c49c5c"] },
  agua: { sky: ["#3c9cec", "#cceeff"], cloud: 6, sea: ["#2470bc", "#4498dc"], isle: 1, ground: ["#4c9ee0", "#2460b0"], waves: ["#9cd8ff", "#1c509c"], pad: ["#8cd4f8", "#5cb0ec", "#2c70bc"] },
  nieve: { sky: ["#78b0e4", "#e4f4ff"], cloud: 4, far: [["#b4cce8", 44, 26, 1], ["#94b4d8", 26, 22, 1]], pines: ["#3c6c84", "#548ca0", "#f4fcff"], ground: ["#ffffff", "#c0daf2"], pebble: ["#a0c0e0", "#ffffff"], pad: ["#ffffff", "#dceaf8", "#90b0d4"] },
  montana: { sky: ["#58a4e4", "#fce4c0"], cloud: 4, far: [["#c4a4a4", 46, 28], ["#a47c70", 30, 20]], cliffs: ["#744c40", "#94644c", "#bc8860"], ground: ["#dcb67c", "#a87848"], pebble: ["#84583c", "#f0d8a4"], pad: ["#ecd09c", "#c89c64", "#7c5438"] },
  desierto: { sky: ["#48a4e4", "#ffe8b8"], sun: 1, far: [["#e8b47c", 18, 60], ["#dca064", 11, 40]], ground: ["#fbdc94", "#d89c54"], pebble: ["#b87c40", "#fff0c0"], pad: ["#ffecb4", "#ecc078", "#b07c44"] },
  cielo: { sky: ["#2c78dc", "#d4f0ff"], cloud: 9, floor: 1, ground: ["#ffffff", "#b4d4f4"], pad: ["#ffffff", "#e0eefc", "#8cb0dc"] },
  interior: { sky: ["#1c2448", "#34407c"], arena: 1, ground: ["#c49c74", "#7c5848"], pad: ["#ecd4a8", "#c09468", "#6c4a40"] },
};
let last = null;
/**
 * Dibuja el paisaje de un combate a la medida de la pantalla. La base queda en y = 112 y el horizonte, `hy`, un poco arriba del rival.
 * Se arma una sola vez por combate; lo que se mueve (nubes, brillo, mar) va aparte en `sceneLive`.
 */
export function sceneBack(bg, x, y, w, h, hy) {
  const k = [bg, w, h, hy].join(); if (last?.k !== k) last = { k, cv: build(SCENES[bg] || SCENES.pasto, w, h, hy - y, bg) }; ctx.drawImage(last.cv, x, y);
}
function build(S, w, h, hz, bg) {
  const [cv, c] = canvas(w, h), r = seeded(bg.length * 7919 + bg.charCodeAt(0) * 31 + w), px = (x, y, a, b, q) => { c.fillStyle = q; c.fillRect(Math.round(x), Math.round(y), Math.round(a), Math.round(b)); };
  /** Degradé en franjas con trama entre una y otra, como en los juegos de consola. */
  const bands = (y0, y1, a, b, n) => { const t = (y1 - y0) / n; for (let i = 0; i < n; i++) { const q = mix(a, b, i / (n - 1)), Y = Math.round(y0 + i * t), Z = Math.round(y0 + (i + 1) * t); px(0, Y, w, Z - Y, q); if (i) { c.fillStyle = q; for (let x = 0; x < w; x += 2) { c.fillRect(x, Y - 1, 1, 1); if (t > 5) c.fillRect(x + (x >> 1 & 1), Y - 3, 1, 1); } } } };
  bands(0, hz, S.sky[0], S.sky[1], Math.max(6, Math.round(hz / 7)));
  if (S.stars) for (let i = 0; i < w / 4; i++) px(r() * w, r() * hz * 0.8, 1, 1, r() < 0.3 ? "#ffffff" : "#a8a8e8");
  const disc = (x, y, R, q) => { for (let j = -R; j <= R; j++) { const a = Math.round(Math.sqrt(R * R - j * j)); px(x - a, y + j, a * 2, 1, q); } };
  if (S.moon) { c.globalAlpha = 0.12; disc(w * 0.3, hz * 0.36, 24, "#e8e0ff"); c.globalAlpha = 0.2; disc(w * 0.3, hz * 0.36, 17, "#e8e0ff"); c.globalAlpha = 1; disc(w * 0.3, hz * 0.36, 11, "#f8f4e0"); disc(w * 0.3 - 3, hz * 0.36 - 2, 2, "#d8d0c8"); disc(w * 0.3 + 4, hz * 0.36 + 3, 1, "#d8d0c8"); }
  if (S.sun) { c.globalAlpha = 0.25; disc(w * 0.28, hz * 0.34, 19, "#fff8d0"); c.globalAlpha = 1; disc(w * 0.28, hz * 0.34, 12, "#fffbe8"); }
  /** Sierra: contorno irregular, cara iluminada a la izquierda y, si nieva, la cima blanca. */
  const ridge = (q, amp, len, snow) => { const P = [], n = Math.ceil(w / len) + 2; for (let i = 0; i <= n; i++) P.push([i * len - len / 2 + (r() - 0.5) * len * 0.5, i & 1 ? amp * (0.75 + r() * 0.35) : amp * (0.25 + r() * 0.3)]); const lit = mix(q, "#ffffff", 0.16), dim = mix(q, "#203060", 0.14); let i = 0; for (let x = 0; x < w; x++) { while (P[i + 1][0] < x) i++; const [a, b] = [P[i], P[i + 1]], k = (x - a[0]) / (b[0] - a[0]), up = b[1] > a[1], H = Math.round(a[1] + (b[1] - a[1]) * k + Math.sin(x * 0.9) * 0.8 + Math.sin(x * 0.37) * 1.4), top = hz - H; px(x, top, 1, H + 2, up ? lit : dim); if (snow) { const s = H - amp * 0.52 + Math.sin(x * 1.3) * 3; if (s > 0) px(x, top, 1, s, up ? "#ffffff" : "#d4e4f8"); } else if (hash(x, amp) < 0.3) px(x, top + 3 + hash(x) * H * 0.7, 1, 2 + hash(x, 3) * 4, up ? q : lit); } };
  const tallK = Math.min(1.7, Math.max(1, hz / 60)); for (const [q, a, l, s] of S.far || []) ridge(q, a * tallK, l * (tallK * 0.5 + 0.5), s);
  /** Copa redonda con tres tonos. */
  const crown = (x, y, R, C) => { disc(x, y, R, C[0]); disc(x - R * 0.18, y - R * 0.2, Math.round(R * 0.74), C[1]); disc(x - R * 0.34, y - R * 0.4, Math.round(R * 0.38), C[2]); for (let i = 0; i < R; i++) px(x + (r() - 0.6) * R * 1.3, y + (r() - 0.5) * R * 1.2, 2, 1, C[r() * 3 | 0]); };
  if (S.trees) { for (let x = -6; x < w + 10; x += 9 + r() * 6) crown(x, hz - 5 - r() * 5, 8 + r() * 4 | 0, S.trees.map((q) => mix(q, "#90c8c0", 0.3))); for (let x = -8; x < w + 14; x += 13 + r() * 9) crown(x, hz - 1 - r() * 3, 8 + r() * 5 | 0, S.trees); px(0, hz + 4, w, h, S.trees[0]); }
  const pine = (x, y, H, C) => { for (let j = 0; j < H; j++) { const t = j / H, a = Math.round((1 + (j % 7) * 0.7 + t * H * 0.22)); px(x - a, y - H + j, a * 2, 1, j % 7 < 2 ? C[2] : j % 7 > 5 ? C[0] : C[1]); px(x, y - H + j, a, 1, j % 7 < 2 ? mix(C[2], C[1], 0.3) : C[0]); } px(x - 1, y, 3, 4, "#503c38"); };
  if (S.pines) for (let x = 2; x < w; x += 12 + r() * 16) pine(x | 0, hz + 2 + r() * 3 | 0, 18 + r() * 16 | 0, S.pines);
  if (S.cliffs) for (let x = -10; x < w; x += 24 + r() * 26) { const a = 14 + r() * 20 | 0, H = 14 + r() * 26 | 0, C = S.cliffs; for (let i = 0; i < a; i++) { const q = i < a * 0.35 ? C[2] : i < a * 0.72 ? C[1] : C[0], t = hz - H + Math.abs(i - a / 2) * 0.5 + hash(i, x) * 3; px(x + i, t, 1, hz - t + 5, q); if (hash(i, H) < 0.35) px(x + i, t + 5 + hash(i) * H * 0.6, 1, 4, C[hash(i, 9) * 3 | 0]); } }
  if (S.sea) { const y0 = hz - 18; bands(y0, hz + 6, S.sea[0], S.sea[1], 5); px(0, y0, w, 1, mix(S.sea[1], "#ffffff", 0.5)); for (let i = 0; i < w / 6; i++) { const y = y0 + 2 + r() * 20; px(r() * w, y, 3 + (y - y0) * 0.4, 1, mix(S.sea[1], "#ffffff", 0.35)); } if (S.isle) { const X = w * 0.16 | 0; for (let i = 0; i < 46; i++) { const H = Math.sin(i / 46 * Math.PI) * (9 + 4 * Math.sin(i * 0.5)); px(X + i, y0 - H + 1, 1, H + 1, i < 20 ? "#74b890" : "#549c80"); } px(X - 3, y0 + 1, 52, 1, "#f4e4b0"); } }
  if (S.trunks) { // bosque cerrado: tres hileras de troncos, cada vez más cerca
    const deep = S.sky[0], T = S.trunks > 1 ? ["#3c3470", "#2c2658", "#1c183c"] : ["#3f7458", "#2c5644", "#5c4634"]; for (let l = 0; l < 3; l++) { const q = T[l]; for (let x = r() * 20 - 10; x < w; x += [13, 24, 58][l] + r() * [10, 22, 50][l]) { const a = [4, 7, 13][l] + r() * [2, 4, 6][l] | 0, b = hz + [1, 5, 12][l], z = l === 2 && x > w * 0.18 && x < w * 0.95 ? 0 : 1; if (!z) continue; px(x, 0, a, b, q); px(x, 0, Math.max(1, a * 0.3), b, mix(q, "#e8ffc0", 0.22)); px(x + a * 0.75, 0, a * 0.25, b, mix(q, deep, 0.45)); px(x - 2, b - 2, a + 4, 3, q); for (let i = 0; i < b / 9; i++) px(x + 1 + r() * (a - 2), r() * b, 1, 3, mix(q, deep, 0.5)); } }
    const L = S.trunks > 1 ? ["#241f50", "#34306c", "#4c4890"] : ["#1c5440", "#2c7450", "#549c5c"]; for (let x = -8; x < w + 12; x += 13) { crown(x + r() * 6, 2 + r() * hz * 0.2, 13 + r() * 6 | 0, L); } for (let x = -6; x < w + 10; x += 11 + r() * 8) crown(x, hz + 1, 6 + r() * 4 | 0, L);
  }
  if (S.rock) { // cueva: paredes en capas, estalactitas y cristales
    const C = S.rock; for (let l = 0; l < 2; l++) for (let x = 0; x < w; x++) { const H = 10 + l * 9 + Math.sin(x * 0.07 + l * 2) * 8 + Math.sin(x * 0.19) * 4 + hash(x >> 2, l) * 5, q = C[1 - l]; px(x, hz - H, 1, H + 4, q); if (hash(x, l) < 0.16) px(x, hz - H, 1, 3 + hash(x, 5) * 8, C[2 - l]); }
    for (let x = 0; x < w; x += 7 + r() * 12) { const H = 10 + r() * hz * 0.42, a = 3 + r() * 5; for (let j = 0; j < H; j++) { const b = a * (1 - j / H); px(x - b, j, b * 2 + 1, 1, C[0]); px(x - b, j, Math.max(1, b * 0.6), 1, C[1]); } } for (let y = 0; y < 5; y++) for (let x = 0; x < w; x += 6) px(x, 0, 7, 4 + hash(x, y) * 7, C[0]);
    for (let i = 0; i < 6; i++) { const x = 12 + r() * (w - 24), y = hz + 2, q = S.gems[i & 1]; c.globalAlpha = 0.14; disc(x, y - 6, 13, q); c.globalAlpha = 1; for (const [dx, H] of [[-4, 6], [0, 11], [4, 7]]) for (let j = 0; j < H; j++) { const b = j < 3 ? j * 0.7 : 2; px(x + dx - b, y - H + j, b * 2 + 1, 1, q); px(x + dx - b, y - H + j, 1, 1, "#ffffff"); px(x + dx + b, y - H + j, 1, 1, mix(q, "#301860", 0.4)); } }
  }
  if (S.arena) { // gimnasio: tribuna con gente, focos y piso de tablas
    const H = Math.min(46, hz - 8); for (let j = 0; j < 4; j++) { const y = hz - H + j * H / 4; px(0, y, w, H / 4, mix("#2c3468", "#4c5898", j / 4)); px(0, y, w, 1, "#6878b8"); for (let x = (j & 1) * 5; x < w; x += 10) { const q = ["#e87860", "#f0c050", "#68b8e0", "#a880d8", "#70c078", "#e8e8f0"][hash(x, j) * 6 | 0], z = mix(q, "#28305c", 0.45); disc(x + 4, y + H / 4 - 5, 2, mix(["#f0c8a0", "#b88058", "#e0a878"][hash(j, x) * 3 | 0], "#28305c", 0.35)); px(x + 1, y + H / 4 - 3, 7, 3, z); } } px(0, hz - 3, w, 6, "#e8e4f0"); px(0, hz + 1, w, 2, "#a0a0c0"); for (let x = 0; x < w; x += 24) px(x, hz - 3, 10, 4, "#d85050");
    for (let i = 0; i < 4; i++) { const x = w * (i + 0.5) / 4 | 0; px(x - 7, 3, 14, 5, "#f8f4d0"); px(x - 8, 2, 16, 1, "#8890b8"); c.globalAlpha = 0.06; c.fillStyle = "#fff8d0"; c.beginPath(); c.moveTo(x - 7, 8); c.lineTo(x + 7, 8); c.lineTo(x + 40, hz + 30); c.lineTo(x - 40, hz + 30); c.fill(); c.globalAlpha = 1; }
  }
  const y0 = hz + (S.trees ? 5 : 2); if (S.floor) { for (let i = 0; i < w / 6; i++) { const y = y0 + 4 + r() * 6, R = 6 + r() * 9 | 0; disc(r() * w, y, R, mix(S.ground[1], "#ffffff", 0.3 + r() * 0.4)); } } bands(y0, h, S.ground[0], S.ground[1], 7);
  // Manchones claros y oscuros, más anchos cuanto más cerca
  for (let i = 0; i < w / 9; i++) { const k = i / (w / 9), y = y0 + 4 + k * (h - y0 - 6), R = 12 + k * 34, X = r() * w, q = i & 1 ? mix(S.ground[0], "#ffffff", 0.18) : S.ground[1]; if (S.arena || S.floor) break; c.globalAlpha = i & 1 ? 0.3 : 0.38; for (let j = -2; j < 3; j++) px(X - R * (1 - j * j * 0.16) + j * 3, y + j * (1 + k), R * 2 * (1 - j * j * 0.16), 1 + k, q); } c.globalAlpha = 1;
  const n = w * (h - y0) / 260; for (let i = 0; i < n; i++) { const k = (i / n) ** 0.8, y = y0 + 3 + k * (h - y0 - 4), x = r() * w, z = 0.5 + k;
    if (S.tuft) { const a = 2 + z * 1.6 | 0; for (let j = -1; j < 2; j++) px(x + j * z * 1.4, y - a + Math.abs(j), 1, a, S.tuft[0]); px(x, y - a, 1, 1, S.tuft[1]); if (hash(i) < 0.05) { px(x - 1, y - a - 2, 3, 3, ["#fff8f0", "#ffd0dc", "#fff0a0"][i % 3]); px(x, y - a - 1, 1, 1, "#f0a040"); } }
    else if (S.pebble) { px(x, y, 2 + z * 1.5, 1 + z * 0.6, S.pebble[0]); px(x, y - 1, 1 + z * 1.2, 1, S.pebble[1]); } else if (S.waves) { px(x, y, 5 + z * 7, 1, S.waves[0]); px(x + 3, y + 1, 5 + z * 6, 1, S.waves[1]); } else if (S.floor) { if (i % 3 === 0) { const R = 8 + z * 14; px(x - R, y, R * 2, 2 + z, "#ffffff"); px(x - R * 0.6, y - 2, R * 1.1, 2, "#ffffff"); px(x - R * 0.8, y + 2 + z, R * 1.7, 1, "#a4c4e8"); } } }
  if (S.arena) { for (let i = -9; i <= 9; i++) { c.strokeStyle = "#8a6450"; c.globalAlpha = 0.5; c.beginPath(); c.moveTo(w / 2 + i * 12, y0); c.lineTo(w / 2 + i * 42, h); c.stroke(); } c.globalAlpha = 0.9; c.strokeStyle = "#fff4dc"; c.lineWidth = 2; c.beginPath(); c.ellipse(w / 2, (y0 + h) / 2 + 2, w * 0.2, (h - y0) * 0.2, 0, 0, 7); c.moveTo(0, (y0 + h) / 2 + 2); c.lineTo(w, (y0 + h) / 2 + 2); c.stroke(); c.globalAlpha = 1; }
  if (S.fog) for (let i = 0; i < 5; i++) { c.globalAlpha = 0.07; px(0, hz - 6 + i * 4, w, 12, S.fog); } c.globalAlpha = 1; return cv;
}
const pads = {};
/** Plataforma redonda donde se para cada criatura. */
export function pad(bg, x, y, rx, ry) {
  const k = [bg, rx, ry].join(); if (!pads[k]) { const [a, b, d] = (SCENES[bg] || SCENES.pasto).pad, S = SCENES[bg] || SCENES.pasto, w = rx * 2 + 8, h = ry * 2 + 10, [cv, c] = canvas(w, h), row = (oy, R, Q, q) => { c.fillStyle = q; for (let j = -Q; j <= Q; j++) { const l = Math.round(R * Math.sqrt(1 - j * j / (Q * Q + 0.01)) + (hash(j + 50, Q) - 0.5) * 2); c.fillRect(w / 2 - l, ry + 2 + j + oy, l * 2, 1); } };
    c.globalAlpha = 0.2; row(5, rx + 2, ry + 1, "#081030"); c.globalAlpha = 1; row(3, rx, ry, d); row(1, rx, ry, mix(d, b, 0.5)); row(0, rx, ry, b); row(-0, rx - 4, ry - 2, a); c.fillStyle = b; for (let i = 0; i < rx; i++) { const t = hash(i, 7) * 6.283, z = Math.sqrt(hash(i, 8)) * 0.86; c.fillRect(Math.round(w / 2 + Math.cos(t) * rx * z), Math.round(ry + 2 + Math.sin(t) * ry * z), 3, 1); }
    if (S.tuft) for (let i = 0; i < 22; i++) { const t = i / 22 * 6.283, X = Math.round(w / 2 + Math.cos(t) * (rx - 1)), Y = Math.round(ry + 2 + Math.sin(t) * ry); c.fillStyle = S.tuft[0]; c.fillRect(X, Y - 2, 1, 4); c.fillRect(X + 2, Y - 1, 1, 3); c.fillStyle = a; c.fillRect(X + 1, Y - 3, 1, 4); } pads[k] = cv; }
  ctx.drawImage(pads[k], Math.round(x - rx - 4), Math.round(y - ry - 2));
}
/** Lo que se mueve en el paisaje: nubes, estrellas y reflejos. */
export function sceneLive(bg, x, y, w, hy, night) {
  const S = SCENES[bg] || SCENES.pasto, t = G.t; ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, hy - y); ctx.clip();
  if (S.cloud) for (let i = 0; i < S.cloud; i++) { const big = 0.6 + hash(i, 4) * 0.8, X = x + mod(hash(i) * (w + 120) + t * (0.03 + big * 0.05), w + 120) - 60 | 0, Y = y + 8 + hash(i, 2) * (hy - y) * 0.55 | 0; for (const [q, o] of [["#c8dcf0", 2], ["#ffffff", 0]]) { ctx.globalAlpha = 0.85; ctx.fillStyle = q; for (const [a, b, c, d] of [[0, 4, 40, 5], [6, 1, 26, 4], [12, -3, 15, 5], [22, -1, 12, 4], [-6, 6, 50, 3]]) ctx.fillRect(X + a * big | 0, Y + b * big + o | 0, c * big | 0, Math.max(1, d * big | 0)); } }
  if (night && (S.cloud || S.sun)) { ctx.fillStyle = "#ffffff"; for (let i = 0; i < 34; i++) { ctx.globalAlpha = 0.35 + 0.5 * Math.abs(Math.sin(t * 0.03 + i * 1.7)); ctx.fillRect(x + hash(i, 11) * w | 0, y + hash(i, 12) * (hy - y) * 0.6 | 0, 1, 1); } } ctx.restore();
  if (S.sea || S.shine) { ctx.fillStyle = "#ffffff"; for (let i = 0; i < 16; i++) { const k = Math.sin(t * 0.05 + i * 2.1); if (k < 0.1) continue; ctx.globalAlpha = k * 0.8; const Y = S.shine || S.waves ? hy + 6 + hash(i, 6) * (108 - hy) : hy - 15 + hash(i, 6) * 18; ctx.fillRect(x + hash(i, 5) * w | 0, Y | 0, S.shine ? 1 : 3 + (i & 3), 1); if (S.shine) ctx.fillRect((x + hash(i, 5) * w | 0) - 1, (Y | 0), 3, 1); } } ctx.globalAlpha = 1;
}

// ---------- Mapa de la región ----------
let region = null; const RX = 80, RY = 100;
/** Ruido suave entre 0 y 1. */
const noise = (x, y) => { const X = Math.floor(x), Y = Math.floor(y), s = (t) => t * t * (3 - 2 * t), u = s(x - X), v = s(y - Y), a = hash(X, Y), b = hash(X + 1, Y), c = hash(X, Y + 1), d = hash(X + 1, Y + 1); return a + (b - a) * u + (c - a + (a - b - c + d) * u) * v; };
/** Isla vista desde arriba: costa irregular, sierras, bosques, nieve y el volcán. */
function makeRegion(towns, roads) {
  const W = 240 + RX * 2, H = 160 + RY * 2, [cv, c] = canvas(W, H), im = c.createImageData(W, H), P = [], put = (i, q) => { im.data[i * 4] = q >> 16; im.data[i * 4 + 1] = q >> 8 & 255; im.data[i * 4 + 2] = q & 255; im.data[i * 4 + 3] = 255; };
  for (const [a, b] of roads) { const [x, y] = towns[a], [u, v] = towns[b]; for (let i = 0; i <= 4; i++) P.push([x + (u - x) * i / 4, y + (v - y) * i / 4, a === "bruma" ? 0 : 1]); }
  P.push([84, 104, 0.9], [30, 90, 0.8], [180, 44, 1], [168, 40, 1], [30, 60, 0.7]); const land = new Float32Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const mx = x - RX, my = y - RY; let v = 0; for (const [a, b, k] of P) if (k) { const d = (mx - a) ** 2 + (my - b) ** 2; v = Math.max(v, k * Math.exp(-d / 620)); } land[y * W + x] = v + (noise(x / 13, y / 13) - 0.5) * 0.34 + (noise(x / 5, y / 5) - 0.5) * 0.14 - 0.42; }
  const biome = (x, y) => { x += (noise(x / 8 + 40, y / 8 + 40) - 0.5) * 14; y += (noise(x / 8 + 90, y / 8 + 90) - 0.5) * 10; if (x > 132 && x < 184 && y < 23) return 3; if (x > 134 && x < 172 && y < 46) return 2; if (Math.hypot(x - 60, y - 88) < 13 || Math.hypot(x - 66, y - 26) < 18) return 1; if (x > 180) return 4; return 0; };
  const C = [[0x7cc85c, 0x6cb850, 0x94d86c], [0x4c9c54, 0x3c8848, 0x64b060], [0xc4a070, 0xb08c5c, 0xd8b884], [0xeef6ff, 0xd4e4f4, 0xffffff], [0x84cc94, 0x70b880, 0x9cdca8]];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x, v = land[i], n = land[Math.max(0, i - W - 1)]; if (v > 0) { if (v < 0.045) put(i, 0xf4e2a4); else { const q = C[biome(x - RX, y - RY)], k = noise(x / 3, y / 3); put(i, v - n < -0.012 ? q[1] : k > 0.72 ? q[2] : k < 0.26 ? q[1] : q[0]); } } else { const up = y > 2 && land[i - W * 2] > 0; put(i, up ? 0x2c68ac : v > -0.07 ? 0x84d4ec : v > -0.17 ? 0x58b0e0 : v > -0.28 ? 0x4494d0 : (x + y * 3) % 23 === 0 && (y & 3) === 0 ? 0x4490cc : 0x3880c0); } }
  c.putImageData(im, 0, 0); const px = (x, y, w, h, q) => { c.fillStyle = q; c.fillRect(x + RX, y + RY, w, h); }, near = (x, y, r) => Object.values(towns).some(([a, b]) => Math.hypot(a - x, b - y) < r);
  c.lineCap = "round"; for (const [q, w] of [["#8c6c3c", 5], ["#f0dca0", 3]]) for (const [a, b] of roads) { const [x, y] = towns[a], [u, v] = towns[b]; if (a === "bruma") { if (w === 3) for (let i = 1; i < 16; i++) px(Math.round(x + (u - x) * i / 16), Math.round(y + (v - y) * i / 16), 2, 1, "#ffffff"); continue; } c.strokeStyle = q; c.lineWidth = w; c.beginPath(); c.moveTo(x + RX, y + RY); c.lineTo(u + RX, v + RY); c.stroke(); }
  const S = []; for (let y = -10; y < 150; y += 5) for (let x = 4 + (y / 5 & 1) * 3; x < 236; x += 7) { const X = x + (hash(x, y) * 4 | 0), Y = y + (hash(y, x) * 3 | 0), v = land[(Y + RY) * W + X + RX]; if (v < 0.09 || near(X, Y, 9)) continue; const b = biome(X, Y), d = c.getImageData(X + RX, Y + RY, 1, 1).data; if (d[0] === 0xf0 && d[1] === 0xdc) continue; const h = hash(X + 7, Y); if (b === 1 ? h < 0.85 : b === 3 ? h < 0.5 : b === 2 ? h < 0.4 : h < 0.2) S.push([X, Y, b, h]); }
  for (const [x, y, b, h] of S) if (b === 2 || b === 3 && h < 0.2 || b === 4 && h < 0.09) { const n = 6 + (h * 20 & 3); for (let j = 0; j < n; j++) { px(x - j, y - n + j, j, 1, j < 2 || b === 3 && j < 4 ? "#ffffff" : "#b89078"); px(x, y - n + j, j + 1, 1, j < 2 ? "#dce8f4" : b === 3 && j < 3 ? "#c4d8ec" : "#806050"); } } else { const q = b === 3 ? ["#e4f0fc", "#5c98a0", "#38707c"] : ["#6cbc5c", "#2f8044", "#1e6038"]; px(x - 1, y - 5, 2, 1, q[0]); px(x - 2, y - 4, 4, 1, q[1]); px(x - 1, y - 3, 3, 1, q[0]); px(x - 3, y - 2, 6, 1, q[1]); px(x - 2, y - 1, 5, 1, q[2]); px(x, y, 1, 1, "#604028"); }
  for (let j = 0; j < 12; j++) { px(138 - 3 - j, 28 + j, j + 3, 1, "#a06450"); px(138, 28 + j, j + 4, 1, "#6c3c38"); } px(135, 28, 7, 2, "#ff9038"); px(137, 30, 2, 4, "#ffc850"); px(139, 34, 1, 3, "#ff9038"); region = cv;
}
/** Dibuja la región en todo el fondo; (ox, oy) es la esquina del menú de 240x160 en la pantalla. */
export function regionMap(ox, oy, towns, roads) {
  if (!region) makeRegion(towns, roads); ctx.fillStyle = "#3880c0"; ctx.fillRect(0, 0, V.w, V.h); ctx.drawImage(region, Math.round(ox - RX), Math.round(oy - RY)); ctx.fillStyle = "#ffffff";
  for (let i = 0; i < 26; i++) { const x = mod(i * 67 + G.t * 0.05, V.w) | 0, y = i * 53 % V.h, k = Math.sin(G.t * 0.03 + i * 1.7); if (k > 0.3 && region) { const d = 3 + (i & 3); ctx.globalAlpha = 0.35 * k; if (mapSea(x - ox + RX, y - oy + RY) && mapSea(x - ox + RX + d, y - oy + RY)) ctx.fillRect(x, y, d, 1); } }
  for (let i = 0; i < 4; i++) { const k = (G.t * 0.4 + i * 14) % 56; ctx.globalAlpha = 0.5 * (1 - k / 56); ctx.beginPath(); ctx.arc(ox + 139 + k * 0.25, oy + 27 - k * 0.3, 1.5 + k * 0.07, 0, 7); ctx.fill(); } ctx.globalAlpha = 1;
}
let seaPx = null;
function mapSea(x, y) { x |= 0; y |= 0; if (x < 0 || y < 0 || x >= region.width || y >= region.height) return true; seaPx ??= region.getContext("2d").getImageData(0, 0, region.width, region.height).data; const i = (y * region.width + x) * 4; return seaPx[i] < 0x60 && seaPx[i + 2] > 0xb8; }
