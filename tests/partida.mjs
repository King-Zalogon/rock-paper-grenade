// Juega la historia completa en un navegador sin pantalla.  Uso: node tests/partida.mjs [inicial] [semilla]
import { createRequire } from "node:module"; import { createServer } from "node:http"; import { readFile } from "node:fs/promises"; import { extname, join } from "node:path"; import { fileURLToPath } from "node:url";
const { chromium } = createRequire(import.meta.url)("playwright"), ROOT = fileURLToPath(new URL("..", import.meta.url)), MIME = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".png": "image/png", ".mp3": "audio/mpeg" };
const srv = createServer(async (q, r) => { try { const p = join(ROOT, decodeURIComponent(q.url.split("?")[0])); r.writeHead(200, { "content-type": MIME[extname(p)] || "text/plain" }); r.end(await readFile(p)); } catch { r.writeHead(404); r.end(); } }).listen(0); await new Promise((r) => srv.once("listening", r));
const starter = process.argv[2] || "fosquin", seed = +(process.argv[3] || 1), b = await chromium.launch(), p = await b.newPage(); let err = 0;
p.on("console", (m) => { const t = m.text(); if (t.startsWith("[bot]") || process.env.LOG || m.type() === "error") console.log(t.slice(0, 700)); }); p.on("pageerror", (e) => { err++; console.log("ERROR", e.stack?.slice(0, 700)); });
if (process.env.LOG) p.on("requestfailed", (r) => console.log("FALLA", r.url())); await p.addInitScript(({ starter, seed }) => {
  let a = seed; Math.random = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  globalThis.PRUEBA = new Promise((listo) => addEventListener("DOMContentLoaded", async () => {
    const [{ G }, { Bot }, { newGame }, { World, Lost }, { R }] = await Promise.all(["src/core.js", "tests/bot.js", "src/state.js", "src/world.js", "src/mon.js"].map((f) => import("/" + f))); void Lost; R.f = Math.random; globalThis.G = G;
    G.boot = () => { const s = newGame("Leo", "Bruno", "chico"); s.opts.txt = 2; G.bot = new Bot({ starter }); G.turbo = 50; G.nodraw = true; return s; };
    const wo = World.prototype.whiteout; World.prototype.whiteout = async function () { G.bot.losses++; const s = G.S; G.bot.note(`perdió en ${s.map} camino a ${G.bot.i} con ${s.party.map((m) => m.s + m.lv).join(" ")}`); await wo.call(this); G.bot.grind = 4; G.bot.gl = undefined; };
    const ba = World.prototype.battle; World.prototype.battle = async function (o) { G.bot.battles++; return ba.call(this, o); }; listo();
  }, { once: true }));
}, { starter, seed });
p.on("response", (r) => r.status() > 399 && console.log(r.status(), r.url())); await p.goto(`http://localhost:${srv.address().port}/index.html`); const t0 = Date.now(), max = +(process.env.MAX || 540) * 1000; let ok = false;
while (Date.now() - t0 < max && !err) { await new Promise((r) => setTimeout(r, 500)); const s = await p.evaluate(() => globalThis.G?.bot && [G.bot.done, G.bot.dead]).catch(() => null); if (s?.[0]) { ok = true; break; } if (s?.[1]) break; }
if (!ok) console.log("NO TERMINÓ", await p.evaluate(() => JSON.stringify({ ...G.bot.summary(), i: G.bot.i, map: G.S.map, x: G.S.x, y: G.S.y, layers: G.layers.length, busy: G.world?.busy })).catch(String)); await b.close(); srv.close(); console.log(ok ? "OK" : "FALLÓ", Math.round((Date.now() - t0) / 1000) + "s"); process.exit(ok ? 0 : 1);
