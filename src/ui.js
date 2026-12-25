// Diálogos y menús. Todas las funciones esperan (await) la respuesta de quien juega.
import { G, H, W, btn, drop, flush, frame, held, press, push } from "./core.js";
import { box, face, portrait, round, text, textW, white, wrap } from "./gfx.js";
import { sfx } from "./audio.js";

export const names = (s) => s.replaceAll("{J}", G.S?.name || "").replaceAll("{R}", G.S?.rival || "");
let last = null;

/** Parte el texto en páginas de dos renglones. "Nombre: ..." muestra quién habla, con su retrato, hasta que hable otra persona. */
function pages(s, w) { let who = null; return names(s).split("|").flatMap((p) => { const q = p.match(/^([\p{L} .]{2,18}): /u); if (q) { who = q[1]; p = p.slice(q[0].length); } else if (p[0] === "¡" && p.includes(G.S?.name + " recibió")) who = null; const L = wrap(p, w), out = []; for (let i = 0; i < L.length; i += 2) out.push(Object.assign(L.slice(i, i + 2), { who })); return out; }); }
/** Caja de texto de abajo. o.keep la deja en pantalla; o.auto avanza sola. */
export async function say(s, o = {}) {
  const P = pages(s, W - 32); if (last) { drop(last); last = null; }
  const st = { L: P[0], n: 0, more: false, draw() { const who = st.L.who; if (who) { const k = !G.noFace && face(who); if (k) portrait(k, H - 44); } box(2, H - 44, W - 4, 42); if (who) { const z = textW(who) + 14; round(8, H - 54, z, 13, "#283848"); round(9, H - 53, z - 2, 11, "#3868a8"); white(who, 15, H - 53); } let k = st.n; st.L.forEach((l, i) => { text(l.slice(0, Math.max(0, k)), 14, H - 36 + i * 15); k -= l.length; }); if (st.more && G.t % 40 < 24) text("▼", W - 17, H - 17, "#d04030"); } };
  push(st); flush(); const sp = [1, 2, 6][G.S?.opts?.txt ?? 1];
  for (let i = 0; i < P.length; i++) {
    st.L = P[i]; st.n = 0; st.more = false; const N = P[i].join("").length; let t = 0;
    while (st.n < N) { await frame(); t++; st.n += held.a || held.b ? 4 : sp === 1 ? t & 1 : sp - 1; }
    if (o.keep && i === P.length - 1) { last = st; return st; }
    if (o.auto) { for (let k = 0; k < o.auto; k++) await frame(); continue; }
    st.more = true; for (;;) { const b = await btn(); if (b === "a" || b === "b") { sfx("mover"); break; } }
  }
  drop(st); return null;
}
export const closeSay = () => { if (last) { drop(last); last = null; } };

/** Lista de opciones. Devuelve el índice o -1 si se cancela. */
export async function menu(items, o = {}) {
  if (G.bot) return G.bot.menu(items, o);
  const w = o.w || Math.max(...items.map((i) => textW(i))) + 28, rows = o.rows || Math.min(items.length, 9), h = rows * 14 + 12, x = o.x ?? W - w - 4, y = o.y ?? (o.above ? H - 46 - h : 4);
  let i = Math.min(o.i || 0, items.length - 1), top = Math.max(0, i - rows + 1);
  const l = push({ draw() { box(x, y, w, h); for (let k = 0; k < rows && top + k < items.length; k++) { text(items[top + k], x + 18, y + 6 + k * 14); if (top + k === i) text("▶", x + 8, y + 6 + k * 14, "#d04030"); } if (top > 0) text("▲", x + w - 13, y + 3, "#d04030"); if (top + rows < items.length) text("▼", x + w - 13, y + h - 13, "#d04030"); o.draw?.(i); },
    tap(X, Y) { // con detalles a la vista (tienda), el primer toque muestra y el segundo elige
      if (X < x || Y < y || X > x + w || Y > y + h) return void (o.start && press("b")); const k = Math.max(0, Math.min(rows - 1, Math.floor((Y - y - 6) / 14))), j = top + k;
      if (X > x + w - 24 && k === 0 && top > 0) return void press("up"); if (X > x + w - 24 && k === rows - 1 && top + rows < items.length) return void press("down");
      if (j >= items.length) return; const again = j === i; i = j; o.onMove?.(i); if (again || !o.draw) press("a"); else sfx("mover");
    } });
  flush(); o.onMove?.(i);
  for (;;) {
    const b = await btn();
    if (b === "up" || b === "down") { i = (i + (b === "up" ? items.length - 1 : 1)) % items.length; if (i < top) top = i; if (i >= top + rows) top = i - rows + 1; sfx("mover"); o.onMove?.(i); }
    else if (b === "a") { sfx("ok"); drop(l); return i; } else if ((b === "b" || (b === "start" && o.start)) && !o.force) { sfx("no"); drop(l); return -1; }
  }
}
export async function ask(q, opts = ["Sí", "No"], o = {}) { await say(q, { keep: true }); const r = await menu(opts, { above: true, ...o }); closeSay(); return r; }
export const yes = async (q) => (await ask(q)) === 0;

/** Elige una cantidad entre 1 y max. Devuelve 0 si se cancela. */
export async function amount(max, label) {
  if (G.bot) return Math.min(max, 5);
  let n = 1; const l = push({ draw() { const s = label(n), w = Math.max(84, textW(s) + 24); box(W - w - 4, H - 84, w, 36); text(`× ${n}`, W - w + 8, H - 78); text(s, W - 14, H - 65, "#404048", "#d0d0c8", 2); }, tap(X, Y) { press(Y < H - 84 ? "up" : Y > H - 48 ? "down" : X > W - 30 ? "right" : X < W - 100 ? "b" : "a"); } }); flush();
  for (;;) { const b = await btn(); if (b === "up") n = n >= max ? 1 : n + 1; else if (b === "down") n = n <= 1 ? max : n - 1; else if (b === "right") n = Math.min(max, n + 10); else if (b === "left") n = Math.max(1, n - 10); else if (b === "a") { drop(l); return n; } else if (b === "b") { drop(l); return 0; } sfx("mover"); }
}
/** Pide un texto con el teclado del dispositivo. */
export function input(title, def = "", max = 10) {
  if (G.bot) return Promise.resolve(def);
  return new Promise((res) => {
    const f = document.getElementById("nombre"), i = f.querySelector("input"); f.querySelector("label").textContent = title; i.maxLength = max; i.value = def; f.hidden = false; setTimeout(() => { i.focus(); i.select(); }, 50);
    f.onsubmit = (e) => { e.preventDefault(); f.hidden = true; i.blur(); flush(); res(i.value.trim() || def); };
  });
}
