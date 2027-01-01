// Dibujo: texto, ventanas, criaturas, personajes, íconos y barras.
import { JUEGO } from "./juego.js";
import { D, ITEMS, STATUS, TYPES, sp } from "./data.js";
import { G, IMG, W, asTop, canvas, cover, ctx } from "./core.js";
import { gender, maxHp, name, xpFor } from "./mon.js";
import { PAD, RES, pose } from "./rig.js";
import { viva } from "./hojas.js";
import { VIVOS } from "./vivos.js";

// ---------- Texto ----------
const tints = {};
function fontIn(color) {
  if (!tints[color]) { const [c, x] = canvas(IMG.font.width, 11); x.drawImage(IMG.font, 0, 0); x.globalCompositeOperation = "source-in"; x.fillStyle = color; x.fillRect(0, 0, c.width, 11); tints[color] = c; }
  return tints[color];
}
const glyph = (ch) => D.meta.font[ch] || D.meta.font[ch === "«" || ch === "»" ? '"' : "?"];
export const textW = (s) => { let w = 0; for (const ch of String(s)) w += glyph(ch)[1] + 1; return w; };
export function text(s, x, y, color = "#404048", shadow = "#d0d0c8", align = 0) {
  s = String(s); x = Math.round(align ? x - textW(s) * (align === 1 ? 0.5 : 1) : x); y = Math.round(y);
  for (const [f, dx, dy] of shadow ? [[fontIn(shadow), 1, 1], [fontIn(color), 0, 0]] : [[fontIn(color), 0, 0]]) { let p = x; for (const ch of s) { const [gx, gw] = glyph(ch); if (ch !== " ") ctx.drawImage(f, gx, 0, gw, 11, p + dx, y + dy, gw, 11); p += gw + 1; } }
}
export const white = (s, x, y, al = 0) => text(s, x, y, "#ffffff", "#484858", al);
export function wrap(s, w) {
  const out = []; for (const par of String(s).split("\n")) { let l = ""; for (const wd of par.split(" ")) { const t = l ? l + " " + wd : wd; if (l && textW(t) > w) { out.push(l); l = wd; } else l = t; } out.push(l); } return out;
}

// ---------- Cajas ----------
export function rect(x, y, w, h, c) { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); }
export function round(x, y, w, h, c) { ctx.fillStyle = c; ctx.fillRect(x + 2, y, w - 4, h); ctx.fillRect(x, y + 2, w, h - 4); ctx.fillRect(x + 1, y + 1, w - 2, h - 2); }
export function box(x, y, w, h, fill = "#fcfcf4", edge = "#3868a8") { round(x, y, w, h, "#283848"); round(x + 1, y + 1, w - 2, h - 2, edge); round(x + 2, y + 2, w - 4, h - 4, "#c8e0f0"); if (fill === "#fcfcf4") { const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, "#ffffff"); g.addColorStop(0.6, "#fafaf4"); g.addColorStop(1, "#dfe8ee"); fill = g; } round(x + 3, y + 3, w - 6, h - 6, fill); }
export function dark(x, y, w, h) { round(x, y, w, h, "#181c28"); round(x + 1, y + 1, w - 2, h - 2, "#606878"); round(x + 2, y + 2, w - 4, h - 4, "#303848"); }
/** Fondo de las pantallas de menú. Con `keep` la capa sigue apoyada abajo (presentación). */
export function backdrop(a = "#5890c8", b = "#4880b8", keep = false) {
  if (!keep) asTop(); cover((w, h) => {
    rect(0, 0, w, h, a); ctx.fillStyle = b; const o = Math.floor(G.t / 4) % 16; for (let y = -16; y < h; y += 16) for (let x = -16; x < w; x += 16) if ((x + y) / 16 & 1) ctx.fillRect(x + o, y + o, 16, 16);
    const g = ctx.createLinearGradient(0, 0, w * 0.4, h); g.addColorStop(0, "rgba(255,255,255,.2)"); g.addColorStop(0.5, "rgba(255,255,255,0)"); g.addColorStop(1, "rgba(0,10,40,.28)"); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  });
}
/** Marco con un escenario del color del tipo, para mostrar una criatura. */
export function stage(x, y, w, h, t) {
  box(x, y, w, h); const c = TYPES[t][1], X = x + 3, Y = y + 3, a = w - 6, b = h - 6; ctx.save(); ctx.beginPath(); ctx.rect(X, Y, a, b); ctx.clip(); ctx.globalAlpha = 0.45; rect(X, Y, a, b, c); ctx.globalAlpha = 0.35; ctx.fillStyle = "#fff"; const cx = x + w / 2, cy = y + h - 18; for (let i = 0; i < 10; i++) { const r = i * 0.628 + G.t * 0.004; ctx.beginPath(); ctx.moveTo(cx, cy - 24); ctx.lineTo(cx + Math.cos(r) * 90, cy - 24 + Math.sin(r) * 90); ctx.lineTo(cx + Math.cos(r + 0.3) * 90, cy - 24 + Math.sin(r + 0.3) * 90); ctx.fill(); }
  ctx.globalAlpha = 0.9; ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.ellipse(cx, cy + 4, w * 0.4, 9, 0, 0, 7); ctx.fill(); ctx.globalAlpha = 0.55; ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(cx, cy + 4, w * 0.36, 7, 0, 0, 7); ctx.fill(); ctx.globalAlpha = 0.25; ctx.fillStyle = "#000"; ctx.beginPath(); ctx.ellipse(cx, cy + 4, 18, 4, 0, 0, 7); ctx.fill(); ctx.restore(); ctx.globalAlpha = 1;
}
/** Caja con el borde del color del tipo; con dos tipos, mitad izquierda el primero y mitad derecha el segundo. */
export function typeBox(x, y, w, h, ts) {
  const [a, b = a] = ts.map((t) => TYPES[t][1]), half = w >> 1; box(x, y, w, h); round(x + 1, y + 1, w - 2, h - 2, a);
  if (b !== a) { ctx.save(); ctx.beginPath(); ctx.rect(x + half, y, w - half, h); ctx.clip(); round(x + 1, y + 1, w - 2, h - 2, b); ctx.restore(); }
  round(x + 4, y + 4, w - 8, h - 8, "#283848"); round(x + 5, y + 5, w - 10, h - 10, "#fafaf4");
}
export function shade(a) { cover((w, h) => { ctx.globalAlpha = a; rect(0, 0, w, h, "#000"); ctx.globalAlpha = 1; }); }

export function typeTag(t, x, y, w = 45) { round(x, y, w, 10, TYPES[t][1]); white(TYPES[t][0], x + w / 2, y - 1, 1); }
export function statusTag(st, x, y) { if (!st) return; round(x, y, 20, 9, STATUS[st][1]); white(STATUS[st][0], x + 10, y - 1, 1); }
export const hpColor = (r) => r > 0.5 ? "#48c050" : r > 0.2 ? "#e8b820" : "#e04830";
export function hpBar(x, y, w, r) { round(x - 1, y - 1, w + 2, 6, "#404848"); rect(x, y, w, 4, "#606860"); if (r > 0) rect(x, y, Math.max(1, Math.round(w * r)), 4, hpColor(r)); if (r > 0) { ctx.globalAlpha = 0.35; rect(x, y, Math.max(1, Math.round(w * r)), 1, "#fff"); ctx.globalAlpha = 1; } }
export function xpBar(x, y, w, m) { const g = sp(m.s).g, a = xpFor(g, m.lv), b = xpFor(g, m.lv + 1), r = m.lv >= 100 ? 0 : Math.max(0, Math.min(1, ((m.showXp ?? m.xp) - a) / (b - a))); rect(x, y, w, 2, "#707880"); rect(x, y, Math.round(w * r), 2, "#40a8f0"); }

// ---------- Criaturas ----------
const shiny = new Map();
/** Hoja de una criatura con dibujos propios: 20 cuadros de combate, la espalda, la miniatura y la caminata (tools/build_vivos.py). Solo si ya llegó: ver src/hojas.js. */
function sheet(id, sh) {
  const im = IMG[`criaturas/${id}`]; if (!sh) return im; if (!shiny.has(id)) shiny.set(id, recolor(im, 0, 0, im.width, im.height, D.byId[id].no - 1)); return shiny.get(id);
}
function monSrc(id, sh) {
  if (viva(id)) return [sheet(id, sh), 0, 0];
  if (VIVOS[id]) { const [c, g] = canvas(128, 128), [im, sx, sy] = miniSrc(id, sh), z = VIVOS[id].z; g.imageSmoothingEnabled = true; g.imageSmoothingQuality = "high"; g.drawImage(im, sx, sy, 56, 56, 64 - 28 * z, 127 - 55 * z, 56 * z, 56 * z); return [c, 0, 0]; }
  const n = D.byId[id].no - 1, x = n % 16 * 128, y = Math.floor(n / 16) * 128; if (!sh) return [IMG.monsters, x, y];
  if (!shiny.has(id)) {
    shiny.set(id, recolor(IMG.monsters, x, y, 128, 128, n));
  }
  return [shiny.get(id), 0, 0];
}
/** Copia un pedazo de una hoja con los colores de la variante brillante de la criatura n. */
function recolor(img, x, y, w, h, n) {
  const [c, g] = canvas(w, h); g.drawImage(img, x, y, w, h, 0, 0, w, h); const im = g.getImageData(0, 0, w, h), a = im.data, r = (70 + (n * 47) % 200) * Math.PI / 180, C = Math.cos(r), S = Math.sin(r);
  for (let i = 0; i < a.length; i += 4) { const [p, q, s] = [a[i], a[i + 1], a[i + 2]]; if (Math.max(p, q, s) - Math.min(p, q, s) < 24) continue; a[i] = p * (0.213 + C * 0.787 - S * 0.213) + q * (0.715 - C * 0.715 - S * 0.715) + s * (0.072 - C * 0.072 + S * 0.928); a[i + 1] = p * (0.213 - C * 0.213 + S * 0.143) + q * (0.715 + C * 0.285 + S * 0.14) + s * (0.072 - C * 0.072 - S * 0.283); a[i + 2] = p * (0.213 - C * 0.213 - S * 0.787) + q * (0.715 - C * 0.715 + S * 0.715) + s * (0.072 + C * 0.928 + S * 0.072); }
  g.putImageData(im, 0, 0); return c;
}
let sil = null; const NN = 64 + PAD * 2, NP = NN * RES;
/**
 * Dibuja una criatura animada, mirando a la izquierda. o: {flip, sh, flash, tint, alpha, scale, dark, clip, rot, a}
 * a es la pose de la acción en curso (ver rig.js). Con `back` se la ve de espaldas, mirando a la derecha, si tiene ese dibujo; si no, espejada.
 * Devuelve cuántos píxeles está en el aire.
 */
export function mon(id, x, y, o = {}) {
  const back = !!(o.back && viva(id)); if (o.back) o = { ...o, flip: !back };
  const r = pose(id, !!o.sh, () => monSrc(id, o.sh), o.a ? (o.flip ? { ...o.a, lean: -(o.a.lean || 0) } : o.a) : o.dark ? { still: 1 } : undefined, back), frz = o.a?.st === "frz"; let im = r.cv;
  if (o.flash || o.dark || o.tint || frz) { sil ||= canvas(NP, NP); const g = sil[1]; g.globalAlpha = 1; g.globalCompositeOperation = "copy"; g.drawImage(im, 0, 0); g.globalCompositeOperation = "source-atop"; const fill = (c, a) => { g.fillStyle = c; g.globalAlpha = a; g.fillRect(0, 0, NP, NP); }; if (frz) fill("#a0e0ff", 0.5); if (o.tint) fill(o.tint, o.tk ?? 0.5); if (o.dark || o.flash) fill(o.dark ? "#182030" : "#fff", o.dark ? 1 : Math.min(1, o.flash)); g.globalAlpha = 1; im = sil[0]; }
  const s = o.scale ?? 1, w = NN * s, h = Math.min(NN, (o.clip ?? 64 + PAD) + PAD + r.lift); if (h <= 0 || s <= 0) return r.lift;
  ctx.save(); ctx.imageSmoothingEnabled = true; ctx.globalAlpha = o.alpha ?? 1; const py = o.rot ? o.pivot ?? 34 : 64; ctx.translate(x + 32, y + py - r.lift); if (o.rot) ctx.rotate(o.rot); if (o.flip) ctx.scale(-1, 1); ctx.drawImage(im, 0, 0, NP, h * RES, -w / 2, -(py + PAD) * s, w, h * s); ctx.restore(); return r.lift;
}
const minis = new Map(), ORDEN = Object.keys(VIVOS);
/** Dónde está la miniatura de una criatura: [imagen, x, y], de 56x56. */
function miniSrc(id, sh) {
  const v = ORDEN.indexOf(id), n = v < 0 ? D.byId[id].no - 1 : v, im = v < 0 ? IMG.minis : IMG.minivivas, x = n % 16 * 56, y = Math.floor(n / 16) * 56; if (!sh) return [im, x, y];
  if (!minis.has(id)) {
    let c; if (v >= 0) c = recolor(im, x, y, 56, 56, D.byId[id].no - 1); else { let g; [c, g] = canvas(56, 56); const [b, bx, by] = monSrc(id, 1); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = "high"; g.drawImage(b, bx, by, 128, 128, 0, 0, 56, 56); }
    minis.set(id, c);
  }
  return [minis.get(id), 0, 0];
}
/** Versión chica de una criatura, para menús y para el mapa. w es el ancho en pantalla. */
export function mini(id, sh, x, y, w = 28, flip = false) {
  const [im, sx, sy] = miniSrc(id, sh);
  ctx.save(); ctx.imageSmoothingEnabled = true; ctx.translate(x + w / 2, y); if (flip) ctx.scale(-1, 1); ctx.drawImage(im, sx, sy, 56, 56, -w / 2, 0, w, w); ctx.restore();
}
const pasos = new Map(), FILA = { d: 0, u: 1, l: 2, r: 3 };
/** ¿Tiene dibujos de caminata en cuatro direcciones? */
export const walks = (id) => !!viva(id) || !!JUEGO.andar?.ids.includes(id);
export const floats = (id) => !!VIVOS[id]?.flota || !!JUEGO.andar?.flotan.includes(id);
/** Criatura que camina por el mapa, apoyada en (x, y) por el medio. d: hacia dónde va; f: 0 quieta, 1 a 4 el paso; w: ancho de la celda en pantalla. */
export function walker(id, sh, x, y, d, f, w = 32) {
  const A = JUEGO.andar, i = A?.ids.indexOf(id); let im, top; if (viva(id)) { im = sheet(id, sh); top = 1056; } else { im = IMG[A.hoja]; top = i * 256; }
  if (sh && !VIVOS[id]) { if (!pasos.has(id)) pasos.set(id, recolor(im, 0, top, 320, 256, D.byId[id].no - 1)); im = pasos.get(id); top = 0; }
  ctx.save(); ctx.imageSmoothingEnabled = true; ctx.drawImage(im, f * 64, top + FILA[d] * 64, 64, 64, x - w / 2, y - w, w, w); ctx.restore();
}
export function icon(m, x, y, still) { mini(m.s || m, m.sh, x, y - (!still && G.t % 32 > 15 ? 1 : 0), 24); }
/** Personaje en el mapa (16x32): d es hacia dónde mira y f el cuadro del paso. */
const ALIAS = { vera: "admin", rosa: "enfermera" }, who = (k) => Math.max(0, D.meta.chars.indexOf(ALIAS[k] || k));
export function char(k, x, y, d = 0, f = 1, o = {}) { const i = who(k); ctx.drawImage(IMG.chars, i % 16 * 48 + f * 16, Math.floor(i / 16) * 128 + d * 32, 16, o.h ?? 32, Math.round(x), Math.round(y), 16, o.h ?? 32); }
/** Personaje de cuerpo entero (64x64), para los combates y los diálogos. */
export function trainer(k, x, y, o = {}) { const i = who(k); ctx.globalAlpha = o.alpha ?? 1; ctx.drawImage(IMG.trainers, i % 16 * 64, Math.floor(i / 16) * 64, 64, 64, Math.round(x), Math.round(y), 64, 64); ctx.globalAlpha = 1; }
export function item(id, x, y, z = 24) { const i = D.meta.items.indexOf(id.startsWith("tm:") ? "disco" : ITEMS[id] ? ITEMS[id].icono || id : "capsula"); ctx.drawImage(IMG.items, i % 16 * 24, Math.floor(i / 16) * 24, 24, 24, x, y, z, z); }

/** Retratos: quién habla según el nombre con que empieza la frase. */
const CARA = { Vera: "vera", "Inés": "ines", Tilo: "tilo", Nilo: "nilo", "Ámbar": "ambar", Elio: "elio", Lina: "lina", Rosa: "rosa", "Profesora Ceibo": "profe", Nox: "jefe", Recluta: "umbra", Beto: "umbra", "Mamá": "mama", Roco: "capataz", Marino: "capitan", Voltio: "cientifico", Flora: "florista", Elvira: "bruja", Acerina: "caballero", Nieves: "helada", Astor: "mago", "Titán": "guerrero", "Ponzoña": "ninja", "Céfiro": "dragonero", "Ígnea": "ignea", Alma: "nena", Mili: "nena", "Doña Chola": "abuela", Tito: "nene", Coqui: "modelo", Luz: "nena", Benja: "nene", "Hécuba": "bruja", Pipo: "nene", Guada: "nena", "Rómulo": "coleccionista" };
export const face = (n) => n === G.S?.rival ? "rival" : JUEGO.caras?.[n] ?? CARA[n];
export function portrait(k, y) { trainer(k, W - 76, y - 62); }

/** Tarjeta de una criatura del equipo. */
export function partyRow(m, x, y, w, sel, note) {
  round(x, y, w, 24, sel ? "#f87838" : "#305878"); round(x + 1, y + 1, w - 2, 22, m.hp <= 0 ? (sel ? "#c06058" : "#985050") : sel ? "#58b8e8" : "#4890c8");
  icon(m, x + 1, y - 1, !sel); let nm = name(m); while (textW(nm) > w - 58) nm = nm.slice(0, -2) + "…"; white(nm, x + 27, y + 1); white(`Nv${m.lv}`, x + w - 5, y + 1, 2);
  if (note) { white(note, x + w - 6, y + 11, 2); return; }
  const M = maxHp(m), s = m.st && m.hp > 0 ? 22 : 0; if (s) statusTag(m.st, x + 27, y + 12); hpBar(x + 28 + s, y + 15, 42 - s, m.hp / M); white(`${m.hp}/${M}`, x + w - 5, y + 11, 2);
}
