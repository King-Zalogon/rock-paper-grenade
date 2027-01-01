// Arranque: carga, título, presentación y continuación de la partida.
import { G, bindInput, btn, draw, drop, flush, goFull, load, push, start, tween, wait } from "./core.js";
import { box, shade, text, white } from "./gfx.js";
import { music, setVolume, sfx, unlock } from "./audio.js";
import { D } from "./data.js";
import { traer } from "./hojas.js";
import { World } from "./world.js";
import { useWorld } from "./escena.js";
import { Story, credits } from "./story.js";
import { clock, importCode, load as loadGame, save, syncCloud } from "./state.js";
import { menu, say, yes } from "./ui.js";
import { codeBox } from "./menus.js";
import { JUEGO } from "./juego.js";
import { bienvenida, intro, portada } from "./apertura.js";

async function title() {
  const cloud = syncCloud(); let a = 1, wait4 = false; const l = push({ draw() {
    portada(); if (wait4) white("Buscando tu partida...", 120, 144, 1); else if (G.t % 60 < 40) white("Tocá para empezar", 120, 144, 1); if (a) shade(a);
  } }); await tween(30, (t) => { a = 1 - t; }); a = 0; flush(); await btn(); unlock(); music("titulo"); sfx("ok"); wait4 = true; await cloud; wait4 = false; await wait(4);
  for (;;) {
    const s = loadGame(), L = s ? ["Continuar", "Nueva partida", "Pegar partida", "Créditos"] : ["Nueva partida", "Pegar partida", "Créditos"]; const i = await menu(L, { x: 60, y: 84, w: 120, force: true, draw: s ? (j) => { if (j === 0) { box(4, 4, 150, 50); text(`${s.name}   ${clock(s.time)}`, 14, 11); text(D.maps[s.map].n, 14, 24, "#3868a8"); text(`${JUEGO.luces}: ${[1, 2, 3, 4, 5, 6, 7, 8].filter((k) => s.flags["m" + k]).length}   Dex: ${Object.keys(s.dex.own).length}`, 14, 37); } } : null }); const c = L[i];
    if (c === "Continuar") { drop(l); return s; } if (c === "Créditos") { G.S = { name: "", rival: "", g: "chico", opts: {} }; await credits(false); G.S = null; music("titulo"); continue; } if (c === "Pegar partida") { const t = await codeBox("Pegá el código de tu partida y tocá Listo.", ""); const n = t && importCode(t); if (n) { drop(l); return n; } if (t) await say("Ese código no sirve."); continue; }
    if (s && !await yes("Ya hay una partida guardada. Si empezás otra y guardás, se pierde. ¿Seguir?")) continue; drop(l); return null;
  }
}
async function main() {
  const root = document.getElementById("juego"), cv = document.getElementById("screen"), bar = document.getElementById("barra"); bindInput(root); G.onInput = unlock; addEventListener("pointerdown", unlock);
  addEventListener("pointerup", (e) => { if (e.pointerType === "touch") goFull(); }, { once: true }); // en el celular, el primer toque esconde las barras del navegador
  await load((p) => { bar.style.width = p * 100 + "%"; }); document.getElementById("carga").remove(); start(cv);
  await globalThis.PRUEBA; let s = G.boot?.() ?? await title(); if (!s) { s = await intro(); G.S = s; } G.S = s; setVolume(s.opts.mus, s.opts.sfx); await traer(s.party.map((m) => m.s), 1500); const w = new World(Story); G.world = w; useWorld(w);
  if (!s.time) w.onStart = bienvenida;
  addEventListener("visibilitychange", () => { if (document.hidden && !w.busy && G.S?.party.length) save(); }); // al irse, guarda solo
  await w.run();
}
const fail = (e) => { console.error(e); if (e?.stack && !/\/src\//.test(e.stack)) return; // errores ajenos al juego (extensiones, página que lo contiene)
  const p = document.getElementById("error"); p.hidden = false; p.querySelector("pre").textContent = String(e?.stack || e).slice(0, 600); };
addEventListener("error", (e) => fail(e.error || e.message)); addEventListener("unhandledrejection", (e) => fail(e.reason));
main().catch(fail);
globalThis.FreeMon = { G, D, Story, draw };
