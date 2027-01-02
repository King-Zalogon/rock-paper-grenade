// Escenas y servicios que usan los guiones de todos los juegos: regalos, caminatas, decisiones, Centro, guardería, legendarios y créditos.
import { D, itemInfo, sp } from "./data.js";
import { G, H, W, cover, ctx, drop, flush, btn, push, tween, wait } from "./core.js";
import { backdrop, box, icon, mon, rect, shade, text, trainer, white } from "./gfx.js";
import { evolution, heal, makeMon, maxHp, name, newMove, pick } from "./mon.js";
import { cry, jingle, music, sfx } from "./audio.js";
import { evolveScene, forgetScreen, partyScreen, pcScreen, shop, showMon } from "./menus.js";
import { flag, give, has, healAll, setFlag } from "./state.js";
import { ask, menu, say, yes } from "./ui.js";

export let w; // el mundo
export const S = () => G.S;
export const el = () => S().g === "chica" ? "a" : "o";
export async function gift(id, n = 1, intro) { if (intro) await say(intro); give(id, n); jingle("objeto"); await say(`¡{J} recibió ${n > 1 ? n + " × " : ""}${itemInfo(id).n}!`); }
/** Regalo de una sola vez: si ya lo dio, dice `after` (si no hay `after`, no dice nada). */
export async function once(f, intro, id, n, after) { if (!flag(f)) { await gift(id, n, intro); setFlag(f); } if (after) await say(after); }
export async function go(e, path, n = 14) { for (const d of path) await w.walk(e, d, n); }
export async function me(path, n = 14) { for (const d of path) await w.stepTo(d, n); }
/** Camina hasta quedar pegado a quien juega (primero en vertical o en horizontal). */
export async function approach(e, vertical = true) { const t = S(); for (let k = 0; k < 24; k++) { const dx = t.x - e.x, dy = t.y - e.y; if (Math.abs(dx) + Math.abs(dy) <= 1) break; const v = dy > 0 ? "d" : "u", h = dx > 0 ? "r" : "l"; await w.walk(e, vertical ? (dy ? v : h) : (dx ? h : v), 10); } faceMe(e); }
export function faceMe(e) { const t = S(), dx = t.x - e.x, dy = t.y - e.y; e.d = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "r" : "l") : dy > 0 ? "d" : "u"; w.dir = { u: "d", d: "u", l: "r", r: "l" }[e.d]; }
export async function vanish(...ids) { await w.fadeTo(1); for (const i of ids) { const e = w.ent(i); if (e) e.gone = true; } await wait(6); await w.fadeTo(0); }
export const push1 = async (d) => { await w.stepTo(d, 14); };
/** Especie de una línea a cierto nivel. */
export function grown(id, lv) { let e; while ((e = (sp(id).evo || []).find((x) => x.lv && x.lv <= lv))) id = e.to; return id; }
export const team = (...L) => L.map(([id, lv, mv]) => [grown(id, lv), lv, mv]);
export async function readPage(t, x) { const l = push({ draw() { cover("#1c1830"); paper(t); } }); sfx("sube"); try { await say(x); } finally { drop(l); } }
export function paper(t) { rect(34, 8, 172, 104, "#5a3a28"); rect(37, 10, 166, 100, "#f4e8c8"); rect(119, 10, 2, 100, "#d8c8a0"); ctx.fillStyle = "#e4d4ac"; for (let i = 0; i < 6; i++) { ctx.fillRect(44, 34 + i * 12, 68, 1); ctx.fillRect(128, 34 + i * 12, 68, 1); } text(t, 78, 18, "#8a4a20", null, 1); ctx.strokeStyle = "#c08040"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(162, 62, 24, 0, 7); ctx.stroke(); ctx.globalAlpha = 0.8; ctx.fillStyle = "#f0b040"; ctx.beginPath(); ctx.arc(162, 62, 15, 0, 7); ctx.fill(); ctx.fillStyle = "#4a3a70"; ctx.beginPath(); ctx.arc(162 + Math.sin(G.t * 0.01) * 14, 62, 14, 0, 7); ctx.fill(); ctx.globalAlpha = 1; ctx.lineWidth = 1; }
/** Decisión que la historia recuerda. Guarda 1 o 2. */
export async function choice(f, q, a, b) { const k = await ask(q, [a, b], { force: true }); setFlag(f, k + 1); return k + 1; }
export const useWorld = (x) => { w = x; };

// ---------- Servicios ----------
export const Servicios = {
  async curar() {
    const s = S(); if ((await ask("¡Hola! Bienvenid" + el() + " al Centro FreeMon. ¿Curamos a tu equipo?", ["Sí, por favor", "No, gracias"])) !== 0) return say("¡Que tengas un lindo día!"); await say("Un momentito...", { auto: 10 }); const l = push({ draw() { box(20, 20, 52, 24); s.party.forEach((_, i) => { if (i < k) rect(27 + i * 7, 28, 5, 5, G.t % 16 < 8 && k >= s.party.length ? "#fff" : "#e84838"); }); } }); let k = 0; for (; k < s.party.length; k++) { sfx("clic"); await wait(14); } jingle("curar"); await wait(80); drop(l); healAll(); s.heal = s.door; await say("¡Listo! Tus FreeMon están en perfecto estado. ¡Volvé cuando quieras!");
  },
  async pc() { sfx("pc"); if (!S().party.length) return say("No tenés FreeMon guardados todavía."); await say("Se encendió la computadora.", { auto: 10 }); await pcScreen(); },
  tienda: () => shop(),
  async trade(f, want, get, lv, who) {
    if (flag(f)) return say("¡Estamos felices los dos! ¿Vos también con el tuyo?"); if (!await yes(`¿Tenés un ${sp(want).n}? Te lo cambio por mi ${sp(get).n}.`)) return say("Bueno, si conseguís uno, avisame."); const i = await partyScreen({ mode: "elegir", title: "INTERCAMBIO" }); if (i < 0) return; const m = S().party[i]; if (m.s !== want) return say(`Eso no es un ${sp(want).n}...`);
    S().party[i] = makeMon(get, Math.max(m.lv, lv), { ot: who, iv: 22 }); S().dex.seen[get] = 2; S().dex.own[get] = 1; setFlag(f); jingle("captura"); await showMon(get, () => say(`¡{J} cambió a ${name(m)} por ${sp(get).n}!`)); await say("¡Cuidalo mucho!");
  },
  async tragamonedas() { // ¿Quién es ese FreeMon?
    if (!await yes("¡Bienvenido a «¿Quién es ese FreeMon?»! Cinco siluetas, un premio por acierto. ¿Jugamos?")) return say("¡Te lo perdés!"); let ok = 0;
    for (let i = 0; i < 5; i++) { const L = []; while (L.length < 3) { const s = pick(D.species); if (!L.includes(s)) L.push(s); } const t = pick(L); let dark = true; const l = push({ draw() { backdrop("#e05048", "#d04038"); ctx.fillStyle = "#fff8c0"; for (let k = 0; k < 12; k++) { ctx.beginPath(); ctx.moveTo(70, 66); ctx.arc(70, 66, 130, k * Math.PI / 6 + G.t / 200, k * Math.PI / 6 + G.t / 200 + 0.24); ctx.fill(); } mon(t.id, 38, 34, { dark }); } }); const k = await ask("¿Quién es ese FreeMon?", L.map((s) => s.n), { force: true }); dark = false; cry(t.id); const win = L[k] === t; if (win) ok++; sfx(win ? "ok" : "no"); await say(win ? `¡Correcto! ¡Es ${t.n}!` : `¡Uh! Era ${t.n}.`); drop(l); }
    if (ok) { S().money += ok * 150; sfx("dinero"); await say(`¡${ok} de 5! Ganaste $${ok * 150}.`); } if (ok === 5 && !flag("quiz")) { setFlag("quiz"); await gift("caramelo", 3, "¡Puntaje perfecto! ¡Premio especial!"); }
  },
  async recordador() {
    if (!await yes("Recuerdo todo lo que los FreeMon olvidan. ¿Querés que uno recupere un ataque?")) return say("Nada se pierde del todo."); const i = await partyScreen({ mode: "elegir", title: "RECORDAR" }); if (i < 0) return; const m = S().party[i], L = [...new Set(sp(m.s).ls.filter(([l, k]) => l <= m.lv && !m.mv.some((v) => v.id === k)).map(([, k]) => k))]; if (!L.length) return say(`${name(m)} no olvidó nada.`);
    const k = await menu([...L.map((x) => D.moves[x].n), "Nada"], { rows: 8 }); if (k < 0 || k >= L.length) return; if (m.mv.length < 4) m.mv.push(newMove(L[k])); else { const j = await forgetScreen(m, L[k]); if (j < 0) return; m.mv[j] = newMove(L[k]); } jingle("nivel"); await say(`¡${name(m)} recordó ${D.moves[L[k]].n}!`);
  },
  async guarderia() {
    const c = S().care; if (!c) { if (S().party.length < 2) return say("Cuido FreeMon ajenos. Si alguna vez tenés más de uno, pasá."); if (!await yes("¿Querés que te cuide un FreeMon? Va a crecer mientras caminás.")) return say("Cuando quieras, corazón."); const i = await partyScreen({ mode: "elegir", title: "GUARDERÍA" }); if (i < 0) return; const m = S().party[i]; if (!S().party.some((q) => q !== m && q.hp > 0)) return say("¡No te podés quedar sin nadie que te defienda!"); S().party.splice(i, 1); m.lv0 = m.lv; heal(m); S().care = m; return say(`¡Voy a cuidar muy bien a ${name(m)}!`); }
    const n = c.lv - c.lv0, p = 100 + n * 100; if (!await yes(`¡${name(c)} creció ${n} ${n === 1 ? "nivel" : "niveles"}! ¿Te lo llevás? Son $${p}.`)) return say("Acá está de maravillas."); if (S().party.length >= 6) return say("Ya tenés seis en el equipo. Hacé lugar primero."); if (S().money < p) return say("Uy, no te alcanza. No hay apuro."); S().money -= p; delete c.lv0; c.hp = maxHp(c); S().party.push(c); S().care = null; sfx("dinero"); await say(`¡${name(c)} volvió con vos!`); const to = evolution(c); if (to) await evolveScene(c, to);
  },
};
// ---------- Legendarios, Salón de la Fama y créditos ----------
export async function legend(id, lv, f, intro, need) {
  if (need && !has(need)) return say("Una presencia enorme duerme profundamente."); await say(intro); cry(id); await wait(20); const b = await w.battle({ foes: [makeMon(id, lv, { iv: 26 })], legend: true, music: "lider" }); if (b.result === "catch" || b.result === "win") { setFlag(f); if (b.result === "win") await say(`${sp(id).n} se aleja en silencio. Quizás vuelva cuando ganes la Liga otra vez.`); }
}
export async function hallOfFame(P) {
  let i = 0, k = 0; const l = push({ draw() { cover("#101828"); for (let j = 0; j < 40; j++) { ctx.fillStyle = j % 3 ? "#405080" : "#a0b0e0"; ctx.fillRect((j * 67) % W, (j * 41 + G.t / 4) % H, 1, 1); } const m = P[i]; ctx.fillStyle = "#28406c"; ctx.beginPath(); ctx.ellipse(120, 112, 60, 14, 0, 0, 7); ctx.fill(); mon(m.s, 88 + (1 - k) * 120, 46, { sh: m.sh }); if (i === P.length) return; white("SALÓN DE LA FAMA", 120, 8, 1); white(`${name(m)}   Nv ${m.lv}`, 120, 130, 1); P.forEach((_, j) => rect(96 + j * 9, 146, 5, 5, j <= i ? "#f8d050" : "#405070")); } });
  for (i = 0; i < P.length; i++) { k = 0; if (i === 0) jingle("medalla"); await tween(24, (t) => { k = 1 - (1 - t) ** 3; }); cry(P[i].s); await wait(80); if (i === P.length - 1) break; }
  const f = push({ draw() { cover("#101828"); trainer(G.S.g, 88, 24); white("¡Felicitaciones, " + G.S.name + "!", 120, 100, 1); white("Entraste al Salón de la Fama", 120, 116, 1); P.forEach((m, j) => icon(m, 40 + j * 27, 132)); } }); await wait(60); flush(); await btn(); drop(f); drop(l);
}
/** Créditos que suben. `lista`: renglones; los que empiezan con # son títulos. */
export async function creditos(lista, epilogue) {
  music("titulo"); let y = 0; const N = lista.length * 16 + 110, l = push({ draw() { cover("#0c1424"); for (let j = 0; j < 60; j++) { ctx.fillStyle = "#6070a0"; ctx.fillRect((j * 83) % W, (((j * 47 - y * 0.3) % H) + H) % H, 1, 1); } const a = Math.floor(G.t / 150) % 9 * 27; mon(D.species[(a + 3) % D.species.length].id, 172, 90); lista.forEach((s, i) => { const Y = H + i * 16 - y; if (Y > -14 && Y < H) { if (s[0] === "#") text(s.slice(1), 86, Y, "#f8d870", "#403010", 1); else white(s, 86, Y, 1); } }); shade(Math.max(0, 1 - y / 30)); } });
  flush(); while (y < N) { y += 0.55; await wait(1); if (!epilogue && G.skip?.()) break; } await wait(30); flush(); await btn(); drop(l);
}
