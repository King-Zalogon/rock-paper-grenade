// Piezas de la portada y la presentación que comparten los juegos.
import { G, IMG, btn, ctx, drop, flush, push } from "./core.js";
import { box, char, trainer, white } from "./gfx.js";
import { sfx } from "./audio.js";
import { D } from "./data.js";

export function big(s, x, y, k, c, e) { // la fuente del juego ampliada con borde
  const g = D.meta.font; let w = 0; for (const ch of s) w += g[ch][1] + 1; let X = x - w * k / 2; for (const pass of [e, c]) { X = x - w * k / 2; for (const ch of s) { const [gx, gw] = g[ch]; const im = tint(pass); if (pass === e) for (const [a, b] of [[-2, 0], [2, 0], [0, -2], [0, 2], [-2, -2], [2, 2], [-2, 2], [2, -2], [0, 4], [2, 4], [-2, 4]]) ctx.drawImage(im, gx, 0, gw, 11, X + a, y + b, gw * k, 11 * k); else ctx.drawImage(im, gx, 0, gw, 11, X, y, gw * k, 11 * k); X += (gw + 1) * k; } }
}
const tc = {}; function tint(c) { if (!tc[c]) { const k = document.createElement("canvas"); k.width = IMG.font.width; k.height = 11; const x = k.getContext("2d"); x.drawImage(IMG.font, 0, 0); x.globalCompositeOperation = "source-in"; x.fillStyle = c; x.fillRect(0, 0, k.width, 11); tc[c] = k; } return tc[c]; }

/** Elegir entre chico y chica. */
export async function elegirQuien() { let i = 0; const p = push({ draw() { white("¿Quién sos?", 120, 10, 1); for (const [j, n] of ["chico", "chica"].entries()) { box(36 + j * 92, 28, 76, 78, j === i ? "#fff0c0" : "#c8d0d8", j === i ? "#f08030" : "#607080"); trainer(n, 42 + j * 92, 34); } char(i ? "chica" : "chico", 112, 112, 0, [0, 1, 2, 1][Math.floor(G.t / 8) % 4]); } }); flush(); for (;;) { const b = await btn(); if (b === "left" || b === "right") { i ^= 1; sfx("mover"); } else if (b === "a") { sfx("ok"); drop(p); return i ? "chica" : "chico"; } } }
