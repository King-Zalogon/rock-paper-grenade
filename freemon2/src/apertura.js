// Portada, presentación y primer mensaje de FreeMon 2.
import { G, V, cover, ctx, drop, push, tween } from "./core.js";
import { backdrop, mon, trainer, white } from "./gfx.js";
import { cry, music, sfx } from "./audio.js";
import { traer } from "./hojas.js";
import { newGame } from "./state.js";
import { input, say } from "./ui.js";
import { big, elegirQuien } from "./titulo.js";

const STARS = ["rumblet", "coglet", "wispurr", "selenewt", "cumulo", "blastoucan", "lunaria", "velin", "drokoro", "grintot"];
/** Faro lejano con su haz, en (x, y) de la base. */
function faro(x, y, h, i) {
  ctx.save(); ctx.globalCompositeOperation = "lighter"; const a = Math.sin(G.t * 0.012 + i * 1.7) * 1.1 - Math.PI / 2, top = y - h, g = ctx.createRadialGradient(x, top, 1, x, top, 110); g.addColorStop(0, "#ffe8a0"); g.addColorStop(1, "#000"); ctx.fillStyle = g; ctx.globalAlpha = 0.5; ctx.beginPath(); ctx.moveTo(x, top); ctx.lineTo(x + Math.cos(a - 0.1) * 130, top + Math.sin(a - 0.1) * 130); ctx.lineTo(x + Math.cos(a + 0.1) * 130, top + Math.sin(a + 0.1) * 130); ctx.fill(); ctx.restore();
  ctx.fillStyle = "#101c3c"; ctx.beginPath(); ctx.moveTo(x - 4, y + 4); ctx.lineTo(x - 2, top); ctx.lineTo(x + 2, top); ctx.lineTo(x + 4, y + 4); ctx.fill(); ctx.fillStyle = "#fff4c0"; ctx.fillRect(x - 2, top - 3, 4, 4);
}
export function portada() {
  cover((w, h) => { const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, "#081430"); g.addColorStop(0.55, "#1c4470"); g.addColorStop(1, "#48a0a0"); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h); for (let i = 0; i < 70; i++) { ctx.fillStyle = "#ffffff"; ctx.globalAlpha = 0.35 + 0.3 * Math.sin(G.t * 0.03 + i * 2); ctx.fillRect((i * 71) % w, (i * 29) % (h * 0.5), 1, 1); } ctx.globalAlpha = 1; });
  const hill = (c, b, a, f) => { ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(-V.ox - 12, 162 + V.oy); for (let x = -Math.ceil(V.ox / 12) * 12 - 12; x <= 252 + V.ox; x += 6) ctx.lineTo(x, b + Math.sin(x * f) * a + Math.sin(x * f * 2.7) * a * 0.4); ctx.lineTo(260 + V.ox, 162 + V.oy); ctx.fill(); };
  hill("#1a3a5c", 108, 8, 0.03); for (const [i, [x, y, h]] of [[14, 112, 20], [52, 106, 16], [186, 104, 16], [228, 111, 22]].entries()) faro(x, y, h, i); hill("#122a48", 122, 6, 0.045); hill("#0c1c34", 136, 3, 0.06);
  const k = Math.floor(G.t / 220) % STARS.length, t = (G.t % 220) / 220, x = t < 0.12 ? 88 + (0.12 - t) * 1200 : t > 0.9 ? 88 - (t - 0.9) * 1600 : 88; mon(STARS[k], x, 72); traer([STARS[(k + 1) % STARS.length]]); const y = -Math.round(V.oy * 0.45); big("FREEMON 2", 120, 14 + y, 4, "#fff0a0", "#186878"); white("Las ocho voces", 120, 64 + y, 1);
}
export async function intro() {
  traer(["rumblet", "coglet", "wispurr"]); // para que ya estén al elegir
  let sh = "ines", k = 0, m = null, x = 88; const l = push({ draw() { backdrop("#183048", "#14283c", true); ctx.fillStyle = "#386878"; ctx.beginPath(); ctx.ellipse(120, 96, 64, 14, 0, 0, 7); ctx.fill(); if (sh) trainer(sh, x, 34, { alpha: k }); if (m) mon(m, 140, 38, { alpha: k }); } });
  const show = async (n, X = 88) => { await tween(14, (t) => { k = 1 - t; }); sh = n; x = X; await tween(18, (t) => { k = t; }); }; music("princesa"); await show("ines");
  await say("Hola. Me llamo Inés. Hace ocho años me perdí en un eclipse y alguien me encontró porque se tomó el trabajo de escuchar.|Desde entonces me dedico a eso."); m = "nebulo"; x = 60; cry(m); await say("Estás en Austra, al sur de Liria. Acá la gente y los FreeMon se entendían. No es una forma de decir: se entendían.|Había ocho faros. Mientras estaban prendidos, cada cual comprendía un poco al otro. Le decían el Acuerdo.|Los faros se apagaron, uno por uno. Y cuando la gente no entiende algo, busca a quién echarle la culpa."); m = null;
  await say("Por eso abrí una oficina. Y necesito a alguien que haga preguntas. ¿Quién sos?"); await show(null); const c = await elegirQuien();
  await show(c); const name = await input("¿Cómo te llamás?", c === "chica" ? "Jazmín" : "Tomás", 10); await say(`${name}. Lo anoto en la puerta. Bueno, en el papelito de la puerta.`); await show("rival"); await say("Hoy también empieza otra persona. No con nosotros: con La Valla, los que quieren separar a la gente de los FreeMon. Compartieron el micro de venida."); const rival = await input("¿Cómo se llamaba?", name === "Franco" ? "Dante" : "Franco", 10); await say(`${rival}, eso. No pongas esa cara. Quizás algún día también nos escuche.`); await show(c); await say(`Empezamos hoy, ${name}. Acá no se ganan medallas. Se resuelven casos.`); sfx("evo"); await tween(30, (t) => { k = 1 - t; }); drop(l); return newGame(name, rival, c);
}
export const bienvenida = () => say("(Tocá el mapa para caminar, hablar y abrir puertas. También podés usar la palanca, A y B: si la movés poco vas despacio, y a fondo corrés. Las tres rayitas abren el menú.)|(Si te quedás quieto aparece tu objetivo. Tocá «Ir» y vas solo.)|Es tu primer día en la Oficina de Voces. Inés está detrás de una montaña de papeles.");
