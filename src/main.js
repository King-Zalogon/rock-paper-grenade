// Arranque: carga, título, presentación y continuación de la partida.
import { G, V, bindInput, btn, cover, ctx, draw, drop, flush, load, push, start, tween, wait } from "./core.js";
import { backdrop, box, char, mon, shade, text, trainer, white } from "./gfx.js";
import { cry, music, setVolume, sfx, unlock } from "./audio.js";
import { D } from "./data.js";
import { World } from "./world.js";
import { Story, credits, useWorld } from "./story.js";
import { clock, importCode, load as loadGame, newGame, save, syncCloud } from "./state.js";
import { input, menu, say, yes } from "./ui.js";
import { codeBox } from "./menus.js";

const STARS = ["solumbre", "fogarron", "montejon", "leviadile", "lunaria", "eaglace", "drokoro", "candilza"];
function big(s, x, y, k, c, e) { // título: la fuente del juego ampliada con borde
  const g = D.meta.font; let w = 0; for (const ch of s) w += g[ch][1] + 1; let X = x - w * k / 2; for (const pass of [e, c]) { X = x - w * k / 2; for (const ch of s) { const [gx, gw] = g[ch]; const im = tint(pass); if (pass === e) for (const [a, b] of [[-2, 0], [2, 0], [0, -2], [0, 2], [-2, -2], [2, 2], [-2, 2], [2, -2], [0, 4], [2, 4], [-2, 4]]) ctx.drawImage(im, gx, 0, gw, 11, X + a, y + b, gw * k, 11 * k); else ctx.drawImage(im, gx, 0, gw, 11, X, y, gw * k, 11 * k); X += (gw + 1) * k; } }
}
const tc = {}; let fontImg; function tint(c) { if (!tc[c]) { const k = document.createElement("canvas"); k.width = fontImg.width; k.height = 11; const x = k.getContext("2d"); x.drawImage(fontImg, 0, 0); x.globalCompositeOperation = "source-in"; x.fillStyle = c; x.fillRect(0, 0, k.width, 11); tc[c] = k; } return tc[c]; }

async function title() {
  const cloud = syncCloud(); let a = 1, wait4 = false; const l = push({ draw() {
    cover((w, h) => { const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, "#18245c"); g.addColorStop(0.6, "#e07848"); g.addColorStop(1, "#f8c868"); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h); for (let i = 0; i < 50; i++) { ctx.fillStyle = "#ffffff"; ctx.globalAlpha = 0.35 + 0.3 * Math.sin(G.t * 0.03 + i * 2); ctx.fillRect((i * 71) % w, (i * 29) % (h * 0.4), 1, 1); } ctx.globalAlpha = 1; });
    ctx.fillStyle = "#fff0b0"; ctx.beginPath(); ctx.arc(120, 104, 30, 0, 7); ctx.fill(); ctx.fillStyle = "#5a3a6c"; ctx.beginPath(); ctx.moveTo(-V.ox - 12, 160); for (let x = -Math.ceil(V.ox / 12) * 12; x <= 240 + V.ox + 12; x += 12) ctx.lineTo(x, 112 + Math.sin(x * 0.06) * 8 + Math.sin(x * 0.17) * 5); ctx.lineTo(252 + V.ox, 160); ctx.fill(); ctx.fillStyle = "#2c2044"; ctx.fillRect(-V.ox, 134, V.w, 26);
    const k = Math.floor(G.t / 220) % STARS.length, t = (G.t % 220) / 220, x = t < 0.12 ? 88 + (0.12 - t) * 1200 : t > 0.9 ? 88 - (t - 0.9) * 1600 : 88; mon(STARS[k], x, 72); { const y = -Math.round(V.oy * 0.45); big("FREEMON", 120, 14 + y, 4, "#ffd838", "#2848a0"); white("La señal del Alba", 120, 64 + y, 1); } if (wait4) white("Buscando tu partida...", 120, 144, 1); else if (G.t % 60 < 40) white("Tocá para empezar", 120, 144, 1); if (a) shade(a);
  } }); await tween(30, (t) => { a = 1 - t; }); a = 0; flush(); await btn(); unlock(); music("titulo"); sfx("ok"); wait4 = true; await cloud; wait4 = false; await wait(4);
  for (;;) {
    const s = loadGame(), L = s ? ["Continuar", "Nueva partida", "Pegar partida", "Créditos"] : ["Nueva partida", "Pegar partida", "Créditos"]; const i = await menu(L, { x: 60, y: 84, w: 120, force: true, draw: s ? (j) => { if (j === 0) { box(4, 4, 150, 50); text(`${s.name}   ${clock(s.time)}`, 14, 11); text(D.maps[s.map].n, 14, 24, "#3868a8"); text(`Medallas: ${[1, 2, 3, 4, 5, 6, 7, 8].filter((k) => s.flags["m" + k]).length}   Dex: ${Object.keys(s.dex.own).length}`, 14, 37); } } : null }); const c = L[i];
    if (c === "Continuar") { drop(l); return s; } if (c === "Créditos") { G.S = { name: "", rival: "", g: "chico", opts: {} }; await credits(false); G.S = null; music("titulo"); continue; } if (c === "Pegar partida") { const t = await codeBox("Pegá el código de tu partida y tocá Listo.", ""); const n = t && importCode(t); if (n) { drop(l); return n; } if (t) await say("Ese código no sirve."); continue; }
    if (s && !await yes("Ya hay una partida guardada. Si empezás otra y guardás, se pierde. ¿Seguir?")) continue; drop(l); return null;
  }
}
async function intro() {
  let sh = "profe", k = 0, m = null, x = 88; const l = push({ draw() { backdrop("#203050", "#1c2a48", true); ctx.fillStyle = "#406088"; ctx.beginPath(); ctx.ellipse(120, 96, 64, 14, 0, 0, 7); ctx.fill(); if (sh) trainer(sh, x, 34, { alpha: k }); if (m) mon(m, 140, 38, { alpha: k }); } });
  const show = async (n, X = 88) => { await tween(14, (t) => { k = 1 - t; }); sh = n; x = X; await tween(18, (t) => { k = t; }); }; music("princesa"); await show("profe");
  await say("¡Hola! ¡Bienvenido al mundo de los FreeMon!|Me llamo Ceibo, y toda la gente me dice la profesora FreeMon."); m = "candilza"; x = 60; cry(m); await say("Esta región, Liria, está llena de criaturas llamadas FreeMon.|Hay quienes las crían, quienes las hacen competir y quienes, como yo, las estudian.|Hace un año, en pleno eclipse, un barco llamado Alba desapareció. Desde entonces, cada noche es un poquito más larga que la anterior."); m = null;
  await say("Pero hablemos de vos."); await show(null); const c = await (async () => { let i = 0; const p = push({ draw() { white("¿Quién sos?", 120, 10, 1); for (const [j, n] of ["chico", "chica"].entries()) { box(36 + j * 92, 28, 76, 78, j === i ? "#fff0c0" : "#c8d0d8", j === i ? "#f08030" : "#607080"); trainer(n, 42 + j * 92, 34); } char(i ? "chica" : "chico", 112, 112, 0, [0, 1, 2, 1][Math.floor(G.t / 8) % 4]); } }); flush(); for (;;) { const b = await btn(); if (b === "left" || b === "right") { i ^= 1; sfx("mover"); } else if (b === "a") { sfx("ok"); drop(p); return i ? "chica" : "chico"; } } })();
  await show(c); const name = await input("¿Cómo te llamás?", c === "chica" ? "Luna" : "Leo", 10); await say(`¡Así que te llamás ${name}! ¡Qué lindo nombre!`); await show("rival"); await say("Y este es tu vecino. Compiten desde que usaban pañales. Inés, tu hermana mayor, les hacía de jurado."); const rival = await input("¿Cómo se llama tu rival?", name === "Bruno" ? "Dante" : "Bruno", 10); await say(`¡Cierto, ${rival}! ¡Ya me acordé!`); await show(c); await say(`¡${name}! Inés iba en ese barco. Y creo que por fin encontré algo suyo.|Te espero en el laboratorio. ¡Tu historia está por empezar!`); sfx("evo"); await tween(30, (t) => { k = 1 - t; }); drop(l); return newGame(name, rival, c);
}

async function main() {
  const root = document.getElementById("juego"), cv = document.getElementById("screen"), bar = document.getElementById("barra"); bindInput(root); G.onInput = unlock; addEventListener("pointerdown", unlock);
  await load((p) => { bar.style.width = p * 100 + "%"; }); const { IMG } = await import("./core.js"); fontImg = IMG.font; document.getElementById("carga").remove(); start(cv);
  await globalThis.PRUEBA; let s = G.boot?.() ?? await title(); if (!s) { s = await intro(); G.S = s; } G.S = s; setVolume(s.opts.mus, s.opts.sfx); const w = new World(Story); G.world = w; useWorld(w);
  if (!s.time) w.onStart = () => say("(Tocá el mapa para caminar, hablar y abrir puertas. También podés usar la palanca, A y B: si la movés poco vas despacio, y a fondo corrés. Las tres rayitas abren el menú.)|(Si te quedás quieto aparece tu objetivo. Tocá «Ir» y vas solo.)|La cama de Inés sigue hecha. La profesora Ceibo te espera en su laboratorio.");
  addEventListener("visibilitychange", () => { if (document.hidden && !w.busy && G.S?.party.length) save(); }); // al irse, guarda solo
  await w.run();
}
const fail = (e) => { console.error(e); if (e?.stack && !/\/src\//.test(e.stack)) return; // errores ajenos al juego (extensiones, página que lo contiene)
  const p = document.getElementById("error"); p.hidden = false; p.querySelector("pre").textContent = String(e?.stack || e).slice(0, 600); };
addEventListener("error", (e) => fail(e.error || e.message)); addEventListener("unhandledrejection", (e) => fail(e.reason));
main().catch(fail);
globalThis.FreeMon = { G, D, Story, draw };
