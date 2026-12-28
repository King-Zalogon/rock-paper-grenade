// Núcleo: imágenes, bucle de cuadros, botones y capas de dibujo.
import { D, setData } from "./data.js";

export const W = 240, H = 160;
export const IMG = {};
export const G = { layers: [], t: 0, turbo: 0, S: null };
export let ctx = null;
let scale = 2; // puntos reales por píxel del juego: el escenario es de 240x160, pero las criaturas tienen el doble de detalle
/** Ajusta la nitidez al tamaño real de la pantalla. */
function fit(cv) { const k = Math.max(2, Math.min(4, Math.round(cv.clientWidth * (globalThis.devicePixelRatio || 1) / W))) || 2; if (cv.width !== W * k) { cv.width = W * k; cv.height = H * k; } scale = k; }

// ---------- Cuadros ----------
let waiters = [];
export const frame = () => new Promise((r) => waiters.push(r));
export async function wait(n) { for (let i = 0; i < n; i++) await frame(); }
/** Llama a f(0..1) durante n cuadros. */
export async function tween(n, f) { for (let i = 1; i <= n; i++) { f(i / n); await frame(); } }
function tick() {
  G.t++; for (const l of [...G.layers]) l.update?.();
  const w = waiters; waiters = []; for (const r of w) r();
}
export function draw() { ctx.setTransform(scale, 0, 0, scale, 0, 0); ctx.imageSmoothingEnabled = false; ctx.globalAlpha = 1; ctx.fillStyle = "#000"; ctx.fillRect(0, 0, W, H); for (const l of G.layers) if (!l.hidden) l.draw?.(ctx); }

export function start(canvas) {
  ctx = canvas.getContext("2d"); fit(canvas); addEventListener("resize", () => fit(canvas)); let last = performance.now(), acc = 0; const ch = new MessageChannel(); let wake;
  ch.port1.onmessage = () => wake?.(); const macro = () => new Promise((r) => { wake = r; ch.port2.postMessage(0); });
  const loop = async (now) => {
    acc = Math.min(acc + (now - last), 100); last = now;
    if (G.turbo) { const end = performance.now() + 40; while (performance.now() < end && G.turbo) { for (let i = 0; i < G.turbo; i++) { tick(); await macro(); } } acc = 0; }
    else for (const dt = 1000 / 60 / (G.fast || 1); acc >= dt;) { acc -= dt; tick(); for (let i = 0; i < 6; i++) await null; }
    if (!G.nodraw) draw(); requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}
export const push = (l) => { G.layers.push(l); return l; };
export const drop = (l) => { const i = G.layers.indexOf(l); if (i >= 0) G.layers.splice(i, 1); };

// ---------- Botones ----------
export const held = {}; const queue = []; const rep = {};
const KEYS = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right", w: "up", s: "down", a: "left", d: "right", z: "a", x: "b", Enter: "start", " ": "a", Escape: "b", Backspace: "b", Shift: "b", k: "a", j: "b", m: "start" };
export function down(b) { if (!held[b]) { held[b] = G.t || 1; queue.push(b); if (queue.length > 6) queue.shift(); } G.onInput?.(); }
export function up(b) { held[b] = 0; }
/** Espera el próximo botón. En los menús, mantener una dirección la repite. */
export async function btn() {
  if (G.bot) { await frame(); return G.bot.btn?.() || "a"; } // modo automático de las pruebas
  for (;;) {
    if (queue.length) { const b = queue.shift(); rep.b = b; rep.t = G.t + 18; return b; }
    if (rep.b && held[rep.b] && ["up", "down", "left", "right"].includes(rep.b) && G.t >= rep.t) { rep.t = G.t + 5; return rep.b; }
    await frame();
  }
}
/** Simula un botón: así responden las pantallas cuando se las toca. */
export const press = (b) => { queue.push(b); };
export const pressed = () => queue.shift() || null;
export const flush = () => { queue.length = 0; rep.b = null; };

export function bindInput(root) {
  const key = (e) => { if (e.target.closest?.("input,textarea")) return null; return KEYS[e.key] || KEYS[e.key.toLowerCase()]; };
  addEventListener("keydown", (e) => { const b = key(e); if (b && !e.ctrlKey && !e.metaKey) { e.preventDefault(); if (!e.repeat) down(b); } });
  addEventListener("keyup", (e) => { const b = key(e); if (b) up(b); });
  addEventListener("blur", () => { for (const k in held) held[k] = 0; });
  for (const el of root.querySelectorAll("[data-b]")) {
    const b = el.dataset.b; const on = (e) => { e.preventDefault(); el.setPointerCapture?.(e.pointerId); el.classList.add("on"); down(b); }, off = () => { el.classList.remove("on"); up(b); };
    el.addEventListener("pointerdown", on); for (const n of ["pointerup", "pointercancel", "lostpointercapture"]) el.addEventListener(n, off);
  }
  const pad = root.querySelector("#pad"); let cur = null; const DIR = ["right", "down", "left", "up"];
  const move = (e) => {
    const r = pad.getBoundingClientRect(), x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2; let d = null;
    if (Math.hypot(x, y) > r.width * 0.1) d = DIR[(Math.round(Math.atan2(y, x) / (Math.PI / 2)) + 4) % 4];
    if (d !== cur) { if (cur) up(cur); cur = d; if (d) down(d); pad.dataset.d = d || ""; }
  };
  const end = () => { if (cur) up(cur); cur = null; pad.dataset.d = ""; };
  pad.addEventListener("pointerdown", (e) => { e.preventDefault(); pad.setPointerCapture(e.pointerId); move(e); }); pad.addEventListener("pointermove", (e) => { if (e.buttons || e.pointerType === "touch") move(e); });
  for (const n of ["pointerup", "pointercancel", "lostpointercapture"]) pad.addEventListener(n, end);
  // Toques en la pantalla: los atiende la capa de más arriba (`tap(x, y)`); si no sabe qué hacer, valen por A.
  const cv = root.querySelector("#screen"), at = (e) => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H]; }, top = () => G.layers.findLast((l) => !l.hidden); let drag = null, hold = false;
  cv.addEventListener("pointerdown", (e) => { e.preventDefault(); cv.setPointerCapture?.(e.pointerId); G.onInput?.(); const l = top(); if (l?.tap && l.tap(...at(e)) !== false) { drag = l.drag ? l : null; return; } hold = true; down("a"); });
  cv.addEventListener("pointermove", (e) => { if (drag && drag === top()) drag.drag(...at(e)); });
  for (const n of ["pointerup", "pointercancel"]) cv.addEventListener(n, () => { drag = null; if (hold) setTimeout(() => up("a"), 40); hold = false; });
  root.addEventListener("contextmenu", (e) => e.preventDefault());
}

// ---------- Carga ----------
export async function load(progress = () => {}) {
  const J = ["rigs", "species", "moves", "tms", "maps", "meta"], P = ["tiles", "fx", "chars", "monsters", "minis", "gente", "trainers", "backs", "fondos", "islas", "anims", "items", "objetos", "font"]; let n = 0; const total = J.length + P.length, ok = (v) => { progress(++n / total); return v; };
  const [js] = await Promise.all([
    Promise.all(J.map(async (f) => { const r = await fetch(`data/${f}.json`); if (!r.ok) throw new Error(`data/${f}.json: ${r.status}`); return ok(await r.json()); })),
    Promise.all(P.map((f) => new Promise((res, rej) => { const i = new Image(); i.onload = () => { IMG[f] = i; ok(); res(); }; i.onerror = () => rej(new Error(`assets/${f}.png`)); i.src = `assets/${f}.png`; }))),
  ]);
  setData(Object.fromEntries(J.map((k, i) => [k, js[i]])));
}
export function canvas(w, h) { const c = document.createElement("canvas"); c.width = w; c.height = h; const x = c.getContext("2d"); x.imageSmoothingEnabled = false; return [c, x]; }
export const speciesIndex = (id) => D.byId[id].no - 1;
