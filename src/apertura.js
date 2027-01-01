// Portada, presentación y primer mensaje de FreeMon.
import { G, V, cover, ctx, drop, push, tween } from "./core.js";
import { backdrop, mon, trainer, white } from "./gfx.js";
import { cry, music, sfx } from "./audio.js";
import { traer } from "./hojas.js";
import { newGame } from "./state.js";
import { input, say } from "./ui.js";
import { big, elegirQuien } from "./titulo.js";

const STARS = ["solumbre", "fogarron", "montejon", "leviadile", "lunaria", "eaglace", "drokoro", "candilza"];
export function portada() {
    cover((w, h) => { const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, "#18245c"); g.addColorStop(0.6, "#e07848"); g.addColorStop(1, "#f8c868"); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h); for (let i = 0; i < 50; i++) { ctx.fillStyle = "#ffffff"; ctx.globalAlpha = 0.35 + 0.3 * Math.sin(G.t * 0.03 + i * 2); ctx.fillRect((i * 71) % w, (i * 29) % (h * 0.4), 1, 1); } ctx.globalAlpha = 1; });
    ctx.fillStyle = "#fff0b0"; ctx.beginPath(); ctx.arc(120, 104, 30, 0, 7); ctx.fill(); ctx.fillStyle = "#5a3a6c"; ctx.beginPath(); ctx.moveTo(-V.ox - 12, 160); for (let x = -Math.ceil(V.ox / 12) * 12; x <= 240 + V.ox + 12; x += 12) ctx.lineTo(x, 112 + Math.sin(x * 0.06) * 8 + Math.sin(x * 0.17) * 5); ctx.lineTo(252 + V.ox, 160); ctx.fill(); ctx.fillStyle = "#2c2044"; ctx.fillRect(-V.ox, 134, V.w, 26);
    const k = Math.floor(G.t / 220) % STARS.length, t = (G.t % 220) / 220, x = t < 0.12 ? 88 + (0.12 - t) * 1200 : t > 0.9 ? 88 - (t - 0.9) * 1600 : 88; mon(STARS[k], x, 72); traer([STARS[(k + 1) % STARS.length]]); { const y = -Math.round(V.oy * 0.45); big("FREEMON", 120, 14 + y, 4, "#ffd838", "#2848a0"); white("La señal del Alba", 120, 64 + y, 1); }
}
export async function intro() {
  traer(["fosquin", "brotopo", "rizal"]); // para que ya estén al elegir
  let sh = "profe", k = 0, m = null, x = 88; const l = push({ draw() { backdrop("#203050", "#1c2a48", true); ctx.fillStyle = "#406088"; ctx.beginPath(); ctx.ellipse(120, 96, 64, 14, 0, 0, 7); ctx.fill(); if (sh) trainer(sh, x, 34, { alpha: k }); if (m) mon(m, 140, 38, { alpha: k }); } });
  const show = async (n, X = 88) => { await tween(14, (t) => { k = 1 - t; }); sh = n; x = X; await tween(18, (t) => { k = t; }); }; music("princesa"); await show("profe");
  await say("¡Hola! ¡Bienvenido al mundo de los FreeMon!|Me llamo Ceibo, y toda la gente me dice la profesora FreeMon."); m = "candilza"; x = 60; cry(m); await say("Esta región, Liria, está llena de criaturas llamadas FreeMon.|Hay quienes las crían, quienes las hacen competir y quienes, como yo, las estudian.|Hace un año, en pleno eclipse, un barco llamado Alba desapareció. Desde entonces, cada noche es un poquito más larga que la anterior."); m = null;
  await say("Pero hablemos de vos."); await show(null); const c = await elegirQuien();
  await show(c); const name = await input("¿Cómo te llamás?", c === "chica" ? "Luna" : "Leo", 10); await say(`¡Así que te llamás ${name}! ¡Qué lindo nombre!`); await show("rival"); await say("Y este es tu vecino. Compiten desde que usaban pañales. Inés, tu hermana mayor, les hacía de jurado."); const rival = await input("¿Cómo se llama tu rival?", name === "Bruno" ? "Dante" : "Bruno", 10); await say(`¡Cierto, ${rival}! ¡Ya me acordé!`); await show(c); await say(`¡${name}! Inés iba en ese barco. Y creo que por fin encontré algo suyo.|Te espero en el laboratorio. ¡Tu historia está por empezar!`); sfx("evo"); await tween(30, (t) => { k = 1 - t; }); drop(l); return newGame(name, rival, c);
}
export const bienvenida = () => say("(Tocá el mapa para caminar, hablar y abrir puertas. También podés usar la palanca, A y B: si la movés poco vas despacio, y a fondo corrés. Las tres rayitas abren el menú.)|(Si te quedás quieto aparece tu objetivo. Tocá «Ir» y vas solo.)|La cama de Inés sigue hecha. La profesora Ceibo te espera en su laboratorio.");
