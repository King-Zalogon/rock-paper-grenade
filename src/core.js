// Núcleo: imágenes, bucle de cuadros, botones y capas de dibujo.
import { JUEGO } from "./juego.js";
import { D, setData } from "./data.js";

export const W = 240, H = 160;
/**
 * Lo que se ve de verdad. Los menús y los combates se arman en 240x160; el resto de la pantalla lo completan el mapa y los fondos.
 * ox es lo que sobra a cada lado y oy lo que sobra arriba.
 */
export const V = { w: W, h: H, ox: 0, oy: 0 };
export const IMG = {};
export const G = { layers: [], t: 0, turbo: 0, S: null };
export let ctx = null;
let scale = 2; // puntos reales por píxel del juego: el escenario es de 240x160, pero las criaturas tienen el doble de detalle
/** Ajusta la nitidez al tamaño real de la pantalla. */
function fit(cv) {
  const a = (cv.clientWidth || 3) / (cv.clientHeight || 2); V.w = a > 1.5 ? Math.min(480, Math.round(H * a / 2) * 2) : W; V.h = a > 1.5 ? H : Math.min(320, Math.round(W / a / 2) * 2); V.ox = (V.w - W) / 2; V.oy = V.h - H;
  const k = Math.max(2, Math.min(4, Math.round(cv.clientWidth * (globalThis.devicePixelRatio || 1) / V.w))) || 2; if (cv.width !== V.w * k || cv.height !== V.h * k) { cv.width = V.w * k; cv.height = V.h * k; } scale = k;
}
/** Desde dónde dibuja cada capa: el mapa (full) usa toda la pantalla, las pantallas de menú (top) van arriba (las `tall` se estiran solas) y lo demás, abajo. */
export const topY = (l = G.cur) => l.top && !l.tall ? Math.round(V.oy * 0.3) : 0;
export const origin = (l) => l.full ? [0, 0] : [V.ox, l.top ? topY(l) : V.oy];
/** Pinta la pantalla entera, sin importar la capa. f recibe el ancho y el alto. */
export function cover(f) { ctx.save(); ctx.setTransform(scale, 0, 0, scale, 0, 0); if (typeof f === "string") { ctx.fillStyle = f; ctx.fillRect(0, 0, V.w, V.h); } else f(V.w, V.h); ctx.restore(); }
/** La capa que se está dibujando pasa a ser una pantalla completa de menú. */
export function asTop() { const l = G.cur; if (!l || l.top || l.full) return; l.top = 1; ctx.translate(0, topY(l) - V.oy); }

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
export function draw() { ctx.setTransform(scale, 0, 0, scale, 0, 0); ctx.imageSmoothingEnabled = false; ctx.globalAlpha = 1; ctx.fillStyle = "#000"; ctx.fillRect(0, 0, V.w, V.h); for (const l of G.layers) if (!l.hidden) { G.cur = l; const [x, y] = origin(l); ctx.setTransform(scale, 0, 0, scale, x * scale, y * scale); l.draw?.(ctx); } }

/** Un dibujo que falla no corta el juego: se avisa una vez en la consola y se sigue con el cuadro siguiente. */
const flaws = new Set(); function flaw(e) { ctx.reset?.(); if (!flaws.has(e.message)) { flaws.add(e.message); console.error(e); } }
export function start(canvas) {
  ctx = canvas.getContext("2d"); fit(canvas); new ResizeObserver(() => fit(canvas)).observe(canvas); let last = performance.now(), acc = 0; const ch = new MessageChannel(); let wake;
  ch.port1.onmessage = () => wake?.(); const macro = () => new Promise((r) => { wake = r; ch.port2.postMessage(0); });
  const loop = async (now) => {
    acc = Math.min(acc + (now - last), 100); last = now;
    if (G.turbo) { const end = performance.now() + 40; while (performance.now() < end && G.turbo) { for (let i = 0; i < G.turbo; i++) { tick(); await macro(); } } acc = 0; }
    else for (const dt = 1000 / 60 / (G.fast || 1); acc >= dt;) { acc -= dt; tick(); for (let i = 0; i < 6; i++) await null; }
    if (!G.nodraw) try { draw(); clear(); } catch (e) { flaw(e); } requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}
/** Con una pelea, un texto o un menú abierto, los controles se vuelven casi transparentes para que se pueda leer (`.leer` en el CSS). */
function clear() { const on = !G.layers.findLast((l) => !l.hidden)?.grab; if (on !== clear.on) { clear.on = on; document.getElementById("juego")?.classList.toggle("leer", on); } }
export const push = (l) => { G.layers.push(l); return l; };
export const drop = (l) => { const i = G.layers.indexOf(l); if (i >= 0) G.layers.splice(i, 1); };

// ---------- Pantalla completa ----------
/** ¿Se puede pasar a pantalla completa y todavía no está? (En iPhone y en páginas que no lo permiten, no.) */
export const canFull = () => !!document.fullscreenEnabled && !document.fullscreenElement;
/** Hay que llamarla mientras se atiende un toque (`pointerup`): el navegador no la acepta en otro momento. */
export const goFull = () => canFull() && document.documentElement.requestFullscreen({ navigationUI: "hide" }).catch(() => {});

// ---------- Botones ----------
/** Palanca: hacia dónde apunta (x, y) y con cuánta fuerza (m, de 0 a 1). */
export const stick = { on: false, x: 0, y: 0, m: 0 };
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
  // Palanca: se mueve libre para cualquier lado y el mapa la lleva a una de las cuatro direcciones (`aim` en src/world.js), con la fuerza como velocidad; los menús, solo la dirección principal.
  const pad = root.querySelector("#pad"), knob = pad.querySelector("b"), halo = root.querySelector("#halo"), thumb = halo.firstElementChild, DIR = ["right", "down", "left", "up"]; let grip = null, main = null;
  const steer = (e) => {
    if (grip?.id !== e.pointerId) return; let x = e.clientX - grip.x, y = e.clientY - grip.y, far = Math.hypot(x, y); const R = grip.R;
    if (grip.map) { if (!grip.on && far < 10) return; if (far > R) { const k = 1 - R / far; grip.x += x * k; grip.y += y * k; x -= x * k; y -= y * k; far = R; } if (!grip.on) { grip.on = true; grip.l.grab(); halo.style.display = "block"; } const r = halo.parentElement.getBoundingClientRect(); halo.style.left = grip.x - r.left + "px"; halo.style.top = grip.y - r.top + "px"; }
    const dead = R * 0.18, m = far <= dead ? 0 : Math.min(1, (far - dead) / (R - dead)); Object.assign(stick, { on: m > 0, x: x / (far || 1), y: y / (far || 1), m }); const k = Math.min(1, R / (far || 1)); (grip.map ? thumb : knob).style.transform = `translate(${x * k}px, ${y * k}px)`;
    if (!grip.map) { const d = m > 0 ? DIR[(Math.round(Math.atan2(y, x) / (Math.PI / 2)) + 4) % 4] : null; if (d !== main) { if (main) up(main); if (d) down(d); main = d; } }
  };
  const letGo = (e) => { if (e && grip?.id !== e.pointerId) return; if (main) up(main); main = grip = null; stick.on = false; stick.m = 0; knob.style.transform = thumb.style.transform = ""; pad.classList.remove("on"); halo.style.display = "none"; };
  pad.addEventListener("pointerdown", (e) => { e.preventDefault(); if (grip) return; const r = pad.getBoundingClientRect(); pad.setPointerCapture(e.pointerId); pad.classList.add("on"); G.onInput?.(); grip = { id: e.pointerId, x: r.left + r.width / 2, y: r.top + r.height / 2, R: r.width * 0.32 }; steer(e); }); pad.addEventListener("pointermove", steer);
  for (const n of ["pointerup", "pointercancel", "lostpointercapture"]) pad.addEventListener(n, letGo); addEventListener("blur", () => letGo()); document.addEventListener("visibilitychange", () => { if (document.hidden) letGo(); });
  // Toques en la pantalla: los atiende la capa de más arriba (`tap(x, y)`); si no sabe qué hacer, valen por A.
  const cv = root.querySelector("#screen"), at = (e) => { const r = cv.getBoundingClientRect(); const l = top(), [x, y] = l ? origin(l) : [0, 0]; return [(e.clientX - r.left) / r.width * V.w - x, (e.clientY - r.top) / r.height * V.h - y]; }, top = () => G.layers.findLast((l) => !l.hidden); let hold = false;
  // En el mapa, tocar camina hasta ahí y arrastrar hace aparecer una palanca bajo el dedo.
  cv.addEventListener("pointerdown", (e) => { e.preventDefault(); cv.setPointerCapture?.(e.pointerId); G.onInput?.(); const l = top(); if (l?.grab) { if (!grip) grip = { id: e.pointerId, map: true, l, x: e.clientX, y: e.clientY, R: 40, tap: at(e) }; return; } if (l?.tap && l.tap(...at(e)) !== false) return; hold = true; down("a"); });
  cv.addEventListener("pointermove", steer);
  for (const n of ["pointerup", "pointercancel", "lostpointercapture"]) cv.addEventListener(n, (e) => { if (grip?.id === e.pointerId) { const g = grip; letGo(e); if (!g.on && n === "pointerup" && top() === g.l) g.l.tap(...g.tap); } if (hold) setTimeout(() => up("a"), 40); hold = false; });
  root.addEventListener("contextmenu", (e) => e.preventDefault());
}

// ---------- Carga ----------
const sello = () => document.documentElement.dataset.v ? "?v=" + document.documentElement.dataset.v : ""; // ver tools/version.py
/** Baja assets/F.png y la deja en IMG[F], ya lista para dibujar. */
export async function imagen(f) {
  const i = new Image(); await new Promise((res, rej) => { i.onload = res; i.onerror = () => rej(new Error(`assets/${f}.png`)); i.src = `assets/${f}.png${sello()}`; });
  await i.decode?.().catch(() => {}); IMG[f] = i;
}
export async function load(progress = () => {}) {
  const J = ["musica", "rigs", "species", "moves", "tms", "maps", "meta"], P = ["tiles", "chars", "monsters", "minis", "minivivas", "trainers", "backs", "anims", "items", "objetos", "font", ...JUEGO.imagenes]; let n = 0; const total = J.length + P.length, ok = (r) => { progress(++n / total); return r; };
  const [js] = await Promise.all([
    Promise.all(J.map(async (f) => { const r = await fetch(`data/${f}.json${sello()}`); if (!r.ok) throw new Error(`data/${f}.json: ${r.status}`); return ok(await r.json()); })),
    Promise.all(P.map((f) => imagen(f).then(ok))),
  ]);
  setData(Object.fromEntries(J.map((k, i) => [k, js[i]])));
}
export function canvas(w, h) { const c = document.createElement("canvas"); c.width = w; c.height = h; const x = c.getContext("2d"); x.imageSmoothingEnabled = false; return [c, x]; }
export const speciesIndex = (id) => D.byId[id].no - 1;
