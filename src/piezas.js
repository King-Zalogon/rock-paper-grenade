// Dibujos de los acertijos: cintas, flechas, botones, placas, flores, piedras y barreras.
import { G, ctx } from "./core.js";
import { rect, round } from "./gfx.js";
import { shadow } from "./fx.js";

const TONE = { a: ["#ffb0a0", "#e84838", "#902018"], b: ["#a8d8ff", "#3888e8", "#184890"], c: ["#fff0a0", "#f0b820", "#906010"], f: ["#ffd0f0", "#f070b0", "#903870"] };
const TURN = { u: 0, r: 1, d: 2, l: 3 };
/** Dibuja algo pensado hacia arriba, girado hacia d, dentro de una celda. */
function turned(d, x, y, f) { ctx.save(); ctx.translate(x + 8, y + 8); ctx.rotate(TURN[d] * Math.PI / 2); ctx.translate(-8, -8); f(); ctx.restore(); }
const chevron = (y, c) => { for (let i = 0; i < 4; i++) { rect(7 - i, y + i, 2, 2, c); rect(7 + i, y + i, 2, 2, c); } };

/** Pieza del piso. `a` es el estilo del mapa ("agua", "metal") o el color de la pieza; `on` dice si está activada. */
export function tile(k, x, y, a, on) {
  if (k >= "1" && k <= "4") {
    const water = a === "agua"; turned("udlr"[k - 1], x, y, () => { ctx.beginPath(); ctx.rect(0, 0, 16, 16); ctx.clip(); if (water) { rect(0, 0, 16, 16, "#3a78d0"); rect(0, 0, 1, 16, "#8cc4ff"); rect(15, 0, 1, 16, "#8cc4ff"); } else { rect(0, 0, 16, 16, "#404858"); rect(0, 0, 2, 16, "#788098"); rect(14, 0, 2, 16, "#788098"); } const o = Math.floor(G.t / 3) % 8; for (let i = -1; i < 3; i++) chevron(i * 8 + 8 - o, water ? "#d0ecff" : "#f0b020"); }); return;
  }
  if (k >= "5" && k <= "8") { round(x + 1, y + 1, 14, 14, "#283040"); round(x + 2, y + 2, 12, 12, "#d8dce8"); turned("udlr"[k - 5], x, y, () => { chevron(4, "#e06030"); rect(7, 6, 2, 6, "#e06030"); }); return; }
  if (k === "s") { round(x + 1, y + 1, 14, 14, "#283040"); round(x + 2, y + 2, 12, 12, "#58b070"); round(x + 5, y + 5, 6, 6, "#d0ffd8"); return; }
  if (k === "b") { const [l, m, d] = TONE[a]; round(x + 1, y + 2, 14, 13, "#283040"); round(x + 2, y + 3, 12, 11, "#a0a8b8"); const z = on ? 1 : 0; round(x + 4, y + 5 + z, 8, 8 - z, d); round(x + 4, y + 4 + z * 2, 8, 6, m); rect(x + 6, y + 5 + z * 2, 3, 1, l); return; }
  if (k === "p") { const [l, m, d] = TONE[a]; round(x, y, 16, 16, d); round(x + 1, y + 1, 14, 14, on ? l : m); round(x + 3, y + 3, 10, 10, d); round(x + 4, y + 4, 8, 8, on ? "#ffffff" : "#584848"); return; }
  if (k === "f") { rect(x, y, 16, 16, on ? "#3c9048" : "#2c7840"); if (!on) { round(x + 5, y + 6, 6, 7, "#58b058"); rect(x + 7, y + 4, 2, 4, "#f0a0c8"); return; } const w = Math.sin(G.t * 0.05 + x) > 0 ? 1 : 0; for (const [a2, b] of [[5, 2], [5, 9], [2, 5], [9, 5]]) round(x + a2, y + b - w, 6, 5, "#f070b0"); for (const [a2, b] of [[3, 3], [9, 3], [3, 8], [9, 8]]) round(x + a2, y + b - w, 4, 4, "#ffa8d8"); round(x + 6, y + 6 - w, 4, 4, "#ffe060"); return; }
  if (k === "bocha") { shadow(x + 8, y + 13, 8); ctx.fillStyle = "#4a4038"; ctx.beginPath(); ctx.arc(x + 8, y + 6, 8.5, 0, 7); ctx.fill(); ctx.fillStyle = "#a08c78"; ctx.beginPath(); ctx.arc(x + 8, y + 6, 7.5, 0, 7); ctx.fill(); ctx.fillStyle = "#c8b8a0"; ctx.beginPath(); ctx.arc(x + 6, y + 3.5, 4, 0, 7); ctx.fill(); rect(x + 9, y + 7, 4, 1, "#6c5c50"); rect(x + 11, y + 5, 1, 3, "#6c5c50"); rect(x + 5, y + 10, 3, 1, "#6c5c50"); }
}
/** Barrera cerrada. El estilo depende del mapa: "luz", "planta" o "piedra". */
export function gate(n, x, y, style = "luz") {
  const [l, m, d] = TONE[n.col];
  if (style === "planta") { for (const [a, b] of [[0, 2], [8, 2], [4, -4], [0, -4], [9, -5]]) { round(x + a - 1, y + b - 1, 9, 9, "#1c5030"); round(x + a, y + b, 7, 7, "#3c9848"); } for (const [a, b] of [[3, 0], [10, 4], [8, -3]]) { rect(x + a, y + b, 3, 3, m); rect(x + a + 1, y + b + 1, 1, 1, "#fff0a0"); } return; }
  if (style === "piedra") { round(x, y - 10, 16, 26, "#383038"); round(x + 1, y - 9, 14, 24, "#807470"); rect(x + 2, y - 8, 12, 2, "#b0a498"); round(x + 5, y - 3, 6, 6, d); round(x + 6, y - 2, 4, 4, m); rect(x + 3, y + 8, 10, 1, "#5c5250"); return; }
  round(x, y - 8, 4, 24, "#283040"); round(x + 12, y - 8, 4, 24, "#283040"); rect(x + 1, y - 7, 2, 22, "#98a0b0"); rect(x + 13, y - 7, 2, 22, "#98a0b0"); for (let i = 0; i < 4; i++) { const w = Math.sin(G.t * 0.25 + i * 1.7) > 0 ? 0 : 1; ctx.globalAlpha = 0.35; rect(x + 3, y - 6 + i * 5, 10, 4, m); ctx.globalAlpha = 1; rect(x + 3, y - 5 + i * 5 + w, 10, 2, i & 1 ? l : m); }
}
