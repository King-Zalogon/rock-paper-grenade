// Pantallas: equipo, mochila, FreeDex, computadora, tienda, mapa, carnet, opciones y guardado.
import { ABILITIES, D, NATURES, POCKETS, STATS, TYPES, itemInfo, sp } from "./data.js";
import { G, H, V, W, asTop, topY, btn, cover, ctx, drop, flush, frame, press, push, tween, wait } from "./core.js";
import { backdrop, box, char, hpBar, icon, item, mon, partyRow, rect, round, shade, stage, statusTag, text, trainer, typeTag, white, wrap, xpBar } from "./gfx.js";
import { applyItem, learn } from "./battle.js";
import { evolution, evolve, gender, levelUp, maxHp, movesAt, name, stats, xpFor } from "./mon.js";
import { cry, jingle, music, resumeMusic, setVolume, sfx, Audio2 } from "./audio.js";
import { amount, ask, input, menu, names, say, yes } from "./ui.js";
import { ENCARGOS, progress, ready, total } from "./encargos.js";
import { PAGES, objective, pages } from "./guia.js";
import { BOX, BOXES, GYMS, badges, clock, exportCode, flag, give, has, importCode, picked, pocket, save, take } from "./state.js";

/** Encabezado de pantalla. Tocarlo vale por B. */
const head = (t, r) => { ctx.save(); ctx.translate(0, -topY()); rect(-V.ox, 0, V.w, 16, "#283848"); rect(-V.ox, 16, V.w, 1, "#d8b048"); round(3, 2, 14, 12, "#50688c"); ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.moveTo(6, 8); ctx.lineTo(12, 4); ctx.lineTo(12, 12); ctx.fill(); white(t, 22, 3); if (r) white(r, W - 6, 3, 2); ctx.restore(); };
export const uiMini = { msg: (t) => say(t), jingle, forget: (m, k) => forgetScreen(m, k) };

// ---------- Equipo ----------
/** Modos: menu, cambio (combate), forzado, elegir (devuelve índice), usar (con objeto). */
export async function partyScreen(o = {}) {
  if (G.bot) return G.bot.party(o);
  const P = G.S.party; let i = 0, from = -1; const note = (m) => o.note ? o.note(m) : null;
  const gap = () => V.oy > 100 ? 48 : 30 + Math.floor(V.oy / 6); // en pantallas altas cada fila muestra también los tipos
  const l = push({ tall: 1, draw() {
    const g = gap(), E = (g - 30) * 3; backdrop(); head(o.title || "EQUIPO", o.mode === "forzado" ? "Elegí quién sigue" : from >= 0 ? "¿Con quién?" : "B: volver");
    P.forEach((m, k) => { const x = 4 + (k & 1) * 118, y = 22 + (k >> 1) * g; partyRow(m, x, y, 114, k === i, note(m)); if (g > 44) { round(x, y + 25, 114, g - 29, k === i ? "#ffe8d0" : "#e4eef4"); sp(m.s).t.forEach((t, j) => typeTag(t, x + 5 + j * 53, y + 29, 50)); } }); if (from >= 0) { ctx.strokeStyle = "#ffe060"; ctx.strokeRect(4.5 + (from & 1) * 118, 22.5 + (from >> 1) * g, 113, 23); }
    const m = P[i]; if (m) { const y = 114 + E, big = V.h - topY() - y - 6 > 92; box(4, y, W - 8, big ? 96 : 42); if (big) m.mv.forEach((v, k) => { const mv = D.moves[v.id], yy = y + 39 + k * 13; typeTag(mv.t, 12, yy + 1, 44); text(mv.n, 62, yy); text(`${v.pp}/${mv.pp}`, 226, yy, undefined, undefined, 2); }); sp(m.s).t.forEach((t, k) => typeTag(t, 12 + k * 46, 121 + E)); text(ABILITIES[sp(m.s).ab][0], 226, 120 + E, "#404048", "#d0d0c8", 2); text(STATS.slice(1).map((n, k) => ["At", "De", "AE", "DE", "Ve"][k] + " " + stats(m)[k + 1]).join("  "), 12, 137 + E); }
  }, tap(x, y) { if (y < 18) return void press("b"); const g = gap(), k = (x > 120 ? 1 : 0) + Math.floor((y - 20) / g) * 2; if (y < 22 + g * 3 && P[k]) { i = k; press("a"); } } });
  const out = (r) => { drop(l); return r; }; flush();
  for (;;) {
    const b = await btn();
    if (b === "left" || b === "right") { if (P[i ^ 1]) i ^= 1; sfx("mover"); } else if (b === "up") { i = i >= 2 ? i - 2 : i; sfx("mover"); } else if (b === "down") { i = P[i + 2] ? i + 2 : P[i + 1] && i % 2 === 0 && i + 2 >= P.length && (i + 2) >> 1 <= (P.length - 1) >> 1 ? P.length - 1 : i; sfx("mover"); }
    else if (b === "b") { if (from >= 0) { from = -1; continue; } if (o.mode === "forzado") { sfx("tope"); continue; } sfx("no"); return out(-1); }
    else if (b === "a") {
      const m = P[i]; if (!m) continue; sfx("ok");
      if (o.mode === "elegir") return out(i);
      if (o.mode === "usar") { await o.use(m, i); if (!has(o.item)) return out(i); continue; }
      if (o.mode === "cambio" || o.mode === "forzado") {
        const k = await menu(["Cambiar", "Datos"], { x: 160, y: 60 }); if (k === 1) { await summary(P, i); continue; } if (k !== 0) continue;
        if (m.hp <= 0) { await say(`${name(m)} no puede pelear.`); continue; } if (m === o.cur) { await say(`¡${name(m)} ya está peleando!`); continue; } return out(i);
      }
      if (from >= 0) { [P[from], P[i]] = [P[i], P[from]]; from = -1; continue; }
      const k = await menu(["Datos", "Mover", "Usar objeto", "Apodo"], { x: 146, y: 40 });
      if (k === 0) i = await summary(P, i); else if (k === 1) from = i; else if (k === 2) { const id = await bagScreen({ pick: ["cura", "util", "disco"] }); if (id) await useOn(id, m); } else if (k === 3) { m.nick = await input(`Apodo de ${sp(m.s).n}`, name(m), 11); if (m.nick === sp(m.s).n) m.nick = ""; }
    }
  }
}
export async function summary(L, i) {
  let pg = 0; const l = push({ draw() {
    const m = L[i], s = sp(m.s), st = stats(m); backdrop("#78a8c8", "#6898b8"); head(["DATOS", "CARACTERÍSTICAS", "ATAQUES"][pg], `▶ ${pg + 1}/3`); stage(4, 20, 84, 92, s.t[0]); mon(m.s, 14, 36, { sh: m.sh }); text(name(m), 12, 23); if (m.sh) text("★", 78, 23, "#e0a020", "#d0d0c8", 2); if (m.vg) text("Vigor +5%", 12, 99, "#207040");
    box(4, 112, 84, 44); text(`Nv ${m.lv}`, 12, 117); text(gender(m), 48, 117); statusTag(m.hp <= 0 ? null : m.st, 60, 118); item(m.ball || "capsula", 60, 126); text(`N.° ${String(s.no).padStart(3, "0")}`, 12, 131);
    box(90, 20, 146, 136);
    if (pg === 0) { s.t.forEach((t, k) => typeTag(t, 98 + k * 46, 27)); text("Especie: " + s.n, 98, 41); text("Dueño: " + (m.ot || G.S.name), 98, 54); text("Naturaleza: " + NATURES[m.na][0], 98, 67); text("Exp.: " + m.xp, 98, 80); const nx = m.lv >= 100 ? 0 : xpFor(s.g, m.lv + 1) - m.xp; text("Para subir: " + nx, 98, 93); xpBar(98, 106, 130, m); wrap(s.d, 130).slice(0, 4).forEach((t, k) => text(t, 98, 108 + k * 11)); }
    if (pg === 1) { text("PS", 98, 27); text(`${m.hp}/${st[0]}`, 228, 27, "#404048", "#d0d0c8", 2); hpBar(140, 40, 88, m.hp / st[0]); const [, u, d] = NATURES[m.na]; for (let k = 1; k < 6; k++) { text(STATS[k], 98, 36 + k * 13, k === u ? "#c04030" : k === d ? "#3060b0" : "#404048"); text(st[k], 228, 36 + k * 13, "#404048", "#d0d0c8", 2); } text(ABILITIES[s.ab][0], 98, 116, "#3070a0"); wrap(ABILITIES[s.ab][1], 130).slice(0, 2).forEach((t, k) => text(t, 98, 128 + k * 12)); }
    if (pg === 2) m.mv.forEach((v, k) => { const mv = D.moves[v.id], y = 25 + k * 32; typeTag(mv.t, 98, y + 1); text(mv.n, 144, y); text(mv.c === "S" ? "Estado" : `${mv.c === "F" ? "Físico" : "Especial"} ${mv.p}`, 98, y + 14, "#707078"); text(`PP ${v.pp}/${mv.pp}`, 228, y + 14, "#404048", "#d0d0c8", 2); });
  }, tap(x, y) { press(y < 18 ? "b" : x > 90 ? "right" : y < 66 ? "up" : "down"); } }); flush(); cry(L[i].s);
  for (;;) { const b = await btn(); if (b === "right") pg = (pg + 1) % 3; else if (b === "left") pg = (pg + 2) % 3; else if (b === "up") { i = (i + L.length - 1) % L.length; cry(L[i].s); } else if (b === "down") { i = (i + 1) % L.length; cry(L[i].s); } else { if (b === "a" && pg < 2) { pg++; continue; } drop(l); sfx("no"); return i; } sfx("mover"); }
}
/** Elige qué ataque olvidar. Devuelve el índice o -1. */
export async function forgetScreen(m, k) {
  if (G.bot) return G.bot.forget(m, k);
  let i = 0; const L = [...m.mv.map((v) => v.id), k]; const l = push({ draw() { backdrop("#c89878", "#b88868"); head("¿Qué ataque olvida?", "B: no aprender"); icon(m, 4, 18, true); white(name(m), 32, 24); L.forEach((id, j) => { const y = 40 + j * 15, mv = D.moves[id]; round(4, y, 148, 14, j === i ? "#f87838" : "#305878"); typeTag(mv.t, 7, y + 2); white((j === 4 ? "NUEVO " : "") + mv.n, 53, y + 2); }); moveInfo(L[i], 118); }, tap(x, y) { if (y < 18) return void press("b"); const j = Math.floor((y - 40) / 15); if (j < 0 || j > 4) return; if (j === i) press("a"); else { i = j; sfx("mover"); } } }); flush();
  for (;;) { const b = await btn(); if (b === "up") i = (i + 4) % 5; else if (b === "down") i = (i + 1) % 5; else if (b === "b" || (b === "a" && i === 4)) { sfx("no"); if (await yes(`¿Seguro que ${name(m)} no aprende ${D.moves[k].n}?`)) { drop(l); return -1; } flush(); continue; } else if (b === "a") { sfx("ok"); drop(l); return i; } sfx("mover"); }
}
const FXT = { brn: "Puede quemar.", par: "Puede paralizar.", psn: "Puede envenenar.", tox: "Envenena cada vez más.", slp: "Duerme al rival.", frz: "Puede congelar.", cnf: "Puede confundir.", flinch: "Puede hacer retroceder.", drain: "Recupera vida.", recoil: "También lastima a quien lo usa.", multi: "Golpea de 2 a 5 veces.", hits: "Golpea dos veces.", crit: "Da muchos críticos.", prio: "Ataca primero.", heal: "Recupera vida.", charge: "Tarda un turno en cargarse.", recharge: "Después necesita descansar.", protect: "Evita cualquier ataque.", leech: "Le roba vida cada turno.", rest: "Duerme y recupera todo.", boom: "Quien lo usa se debilita.", weather: "Cambia el clima.", foe: "Baja: ", self: "Cambia lo propio: " };
const SN = { atk: "Ataque", def: "Defensa", spa: "At. Esp.", spd: "Def. Esp.", spe: "Velocidad", acc: "Precisión", eva: "Evasión" };
export function moveText(id) { const mv = D.moves[id]; return [...new Set(mv.e.map((e) => { const [k, a] = e.split(":"); if (k === "foe" || k === "self") { const [, s, g] = a.match(/([a-z]+)([+-])/); return `${g === "+" ? "Sube" : "Baja"} ${SN[s]}${k === "foe" ? " del rival" : ""}.`; } return FXT[k] || ""; }))].join(" ") || "Un ataque directo."; }
function moveInfo(id, y) { const mv = D.moves[id]; box(0, y, W, H - y); text(`${mv.c === "S" ? "Estado" : mv.c === "F" ? "Físico" : "Especial"}   Poder ${mv.p || "—"}   Precisión ${mv.a || "—"}   PP ${mv.pp}`.replaceAll("—", "-"), 9, y + 6); wrap(moveText(id), W - 20).slice(0, 2).forEach((t, k) => text(t, 9, y + 18 + k * 11, "#606068")); }

// ---------- Uso de objetos ----------
export async function evolveScene(m, to) {
  const a = m.s, N = name(m); let k = 0, show = a; const back = Audio2.current(); music("templo"); const l = push({ draw() { backdrop("#304860", "#284058"); const r = 40 + Math.sin(G.t / 10) * 8; ctx.fillStyle = "#c0e8ff"; for (let i = 0; i < 12; i++) { const q = i * 0.5236 + G.t * 0.012; ctx.globalAlpha = 0.1 + k * 0.25; ctx.beginPath(); ctx.moveTo(120, 78); ctx.lineTo(120 + Math.cos(q) * 170, 78 + Math.sin(q) * 170); ctx.lineTo(120 + Math.cos(q + 0.24) * 170, 78 + Math.sin(q + 0.24) * 170); ctx.fill(); } ctx.globalAlpha = 1; ctx.fillStyle = "#90c0e0"; ctx.beginPath(); ctx.ellipse(120, 78, r + 20, r, 0, 0, 7); ctx.fill(); for (let i = 0; i < 24; i++) { const t = (G.t * 1.2 + i * 37) % 110; ctx.fillStyle = i & 1 ? "#ffffff" : "#fff080"; ctx.fillRect(60 + i * 53 % 120, 130 - t, 2, 2); } mon(show, 88, 40, { sh: m.sh, flash: k }); } });
  await say(`¡Eh! ¡${N} está evolucionando!`, { auto: 40 }); cry(a); await tween(40, (t) => { k = t; }); let stop = false; flush();
  for (let i = 0; i < 24 && !stop; i++) { show = i & 1 ? to : a; if (i % 4 === 0) sfx("evo"); for (let j = 0; j < Math.max(2, 12 - i / 2); j++) { await frame(); if (G.cancelEvo?.()) stop = true; } }
  if (stop) { show = a; k = 0; await say(`¿Eh? ${N} dejó de evolucionar.`); drop(l); music(back); return false; }
  show = to; await tween(30, (t) => { k = 1 - t; }); cry(to); jingle("medalla"); evolve(m, to); G.S.dex.seen[to] = 2; G.S.dex.own[to] = 1; await say(`¡Felicitaciones! ¡${N} evolucionó en ${sp(to).n}!`);
  for (const q of movesAt(m)) await learn(uiMini, m, q); drop(l); music(back); return true;
}
/** Revisa evoluciones pendientes por nivel en todo el equipo. */
export async function checkEvolutions(party) { for (const m of party) if (m.evoReady) { delete m.evoReady; if (m.hp <= 0) continue; const to = evolution(m); if (to) await evolveScene(m, to); } }

export async function useOn(id, m) {
  const it = itemInfo(id), u = it.u, N = name(m);
  if (u.tm) {
    if (!sp(m.s).tm.includes(u.tm)) return say(`${N} no puede aprender ${D.moves[u.tm].n}.`); if (m.mv.some((v) => v.id === u.tm)) return say(`${N} ya sabe ${D.moves[u.tm].n}.`); return learn(uiMini, m, u.tm);
  }
  if (u.evo) { const to = evolution(m, id); if (!to) return say("No tendría ningún efecto."); take(id); return evolveScene(m, to); }
  if (u.lv) { if (m.lv >= 100) return say("No tendría ningún efecto."); take(id); m.xp = xpFor(sp(m.s).g, m.lv + 1); levelUp(m); jingle("nivel"); await say(`¡${N} subió al nivel ${m.lv}!`); for (const q of movesAt(m)) await learn(uiMini, m, q); const to = evolution(m); if (to) await evolveScene(m, to); return; }
  if (u.ev !== undefined) { const t = m.ev.reduce((a, b) => a + b, 0); if (m.ev[u.ev] >= 100 || t >= 510) return say("No tendría ningún efecto."); const a = maxHp(m); m.ev[u.ev] = Math.min(100, m.ev[u.ev] + 20); if (m.hp > 0) m.hp += maxHp(m) - a; take(id); sfx("sube"); return say(`¡${STATS[u.ev]} de ${N} mejoró!`); }
  const r = it.k === "cura" ? applyItem(id, m) : null; if (!r) return say("No tendría ningún efecto."); take(id); sfx("sube"); await say(r);
}

// ---------- Diario ----------
/** Tres hojas: qué sigue en la historia, la Bitácora de Inés y los encargos. */
export async function diaryScreen() {
  let tab = 0, i = 0; const T = ["HISTORIA", "BITÁCORA", "ENCARGOS"], o = objective(), P = pages(), Q = Object.entries(ENCARGOS).filter(([id]) => G.S.enc?.[id]).sort((a, b) => G.S.enc[a[0]].s - G.S.enc[b[0]].s), n = () => [1, Math.max(1, P), Math.max(1, Q.length)][tab]; i = 0;
  const l = push({ draw() {
    backdrop("#8a6a50", "#7e6048"); head("DIARIO", tab === 1 ? `${P} de 9` : tab === 2 ? `${total()[0]} de ${total()[1]}` : ""); T.forEach((t, k) => { round(4 + k * 78, 19, 76, 13, k === tab ? "#f0a030" : "#5a4030"); white(t, 42 + k * 78, 21, 1); });
    if (tab === 0) { box(4, 35, W - 8, 121); text("Lo que sigue", 14, 43, "#a05020"); wrap(o ? o.t : "La historia terminó, pero la aventura no: completá la FreeDex, los encargos y la Liga.", 210).forEach((s, k) => text(s, 14, 57 + k * 13)); if (o) text(`Dónde: ${names(D.maps[o.map].n)}`, 14, 98, "#3868a8"); text("Lo que elegiste", 14, 114, "#a05020"); const c = [flag("d_beto") && (picked("d_beto") === 1 ? "Dejaste ir a Beto" : "Beto devolvió todo"), flag("d_torre") && (picked("d_torre") === 1 ? "Calmaste a los espíritus" : "Corriste tras Vera"), flag("d_nox") && (picked("d_nox") === 1 ? "Entendiste a Nox" : "Le dijiste que no a Nox")].filter(Boolean); wrap(c.length ? c.join(". ") + "." : "Todavía nada importante. Ya va a llegar.", 210).slice(0, 2).forEach((s, k) => text(s, 14, 127 + k * 12, "#606068")); }
    if (tab === 1) { rect(8, 35, 224, 121, "#5a3a28"); rect(11, 37, 218, 117, "#f4e8c8"); if (!P) text("Todavía no tenés la Bitácora.", 22, 48, "#806040", null); else { const [t, x] = PAGES[i]; text(t, 22, 43, "#8a4a20", null); wrap(names(x), 198).forEach((s, k) => text(s, 22, 58 + k * 13, "#4a3830", null)); if (P > 1) text(`${i + 1}/${P} ▶`, 222, 141, "#8a4a20", null, 2); } }
    if (tab === 2) { box(4, 35, W - 8, 74); const top = Math.max(0, Math.min(i - 2, Q.length - 5)); if (!Q.length) wrap("Todavía no aceptaste encargos. Buscá a la gente que tiene un signo amarillo sobre la cabeza.", 206).forEach((s, k) => text(s, 14, 43 + k * 13, "#606068")); Q.slice(top, top + 5).forEach(([id, q], k) => { const d = G.S.enc[id].s === 2, y = 41 + k * 13; if (top + k === i) round(8, y - 1, W - 16, 13, "#f8e0a0"); text(q.t, 14, y, d ? "#90a090" : "#404048"); text(d ? "Listo" : ready(id) ? "¡Cobrar!" : `${progress(id)}/${q.c}`, 226, y, d ? "#58a050" : ready(id) ? "#d06010" : "#3868a8", null, 2); }); box(4, 111, W - 8, 46); const q = Q[i]?.[1]; if (q) { text(`${q.n}, ${q.en}`, 14, 117, "#3868a8"); wrap(q.pide, 208).slice(0, 2).forEach((s, k) => text(s, 14, 130 + k * 12)); } }
  }, tap(x, y) { if (y < 18) return void press("b"); if (y < 34) { tab = Math.max(0, Math.min(2, Math.floor((x - 4) / 78))); i = 0; sfx("mover"); return; } if (tab === 1) return void press(x > 110 ? "down" : "up"); if (tab === 2 && y < 109) { const top = Math.max(0, Math.min(i - 2, Q.length - 5)), k = top + Math.floor((y - 40) / 13); if (Q[k]) { i = k; sfx("mover"); } } } }); flush();
  for (;;) { const b = await btn(); if (b === "left" || b === "right") { tab = (tab + (b === "left" ? 2 : 1)) % 3; i = 0; } else if (b === "up") i = (i + n() - 1) % n(); else if (b === "down" || (b === "a" && tab === 1)) i = (i + 1) % n(); else if (b === "a") continue; else { drop(l); sfx("no"); return; } sfx("mover"); }
}

// ---------- Mochila ----------
const mem = { p: 0, i: [0, 0, 0, 0, 0] };
/** o.battle: devuelve {id, target}. o.pick: devuelve el id elegido. o.sell: vende. */
export async function bagScreen(o = {}) {
  const PK = POCKETS.map((p, k) => [...p, k]).filter(([k]) => o.battle ? k === "cura" || k === "bola" : o.pick ? o.pick.includes(k) : o.sell ? k !== "clave" && k !== "disco" : true); let p = Math.max(0, PK.findIndex((x) => x[2] === mem.p)); const rows = () => 7 + Math.floor(V.oy / 11.5);
  const list = () => pocket(PK[p][0]), cur = () => { const L = list(), k = PK[p][2]; mem.i[k] = Math.max(0, Math.min(mem.i[k], L.length - 1)); return mem.i[k]; };
  const l = push({ tall: 1, draw() {
    const R = rows(), E = Math.round((R - 7) * 11.5); backdrop("#d8a058", "#c89048"); head("MOCHILA", o.sell ? `$${G.S.money}` : null); const w = Math.floor((W - 4) / PK.length); PK.forEach(([, n], k) => { round(2 + k * w, 19, w - 2, 13, k === p ? "#f87838" : "#805838"); white(n, 2 + k * w + (w - 2) / 2, 21, 1); });
    box(2, 34, W - 4, 90 + E); const L = list(), i = cur(), top = Math.max(0, Math.min(i - 3, L.length - R)); if (!L.length) text("No hay nada acá.", 14, 42, "#909098"); for (let k = 0; k < R && top + k < L.length; k++) { const id = L[top + k], y = 40 + k * 11.5; text(itemInfo(id).n, 18, y); if (!["clave", "disco"].includes(itemInfo(id).k)) text("× " + G.S.bag[id], 226, y, "#404048", "#d0d0c8", 2); else if (id.startsWith("tm:")) text(TYPES[D.moves[id.slice(3)].t][0], 226, y, TYPES[D.moves[id.slice(3)].t][1], null, 2); if (top + k === i) text("▶", 9, y, "#d04030"); }
    if (top > 0) text("▲", 230, 36, "#d04030", null, 2); if (top + R < L.length) text("▼", 230, 112 + E, "#d04030", null, 2);
    box(2, 124 + E, W - 4, 35); if (L[i]) { item(L[i], 8, 129 + E); const id = L[i], d = id.startsWith("tm:") ? `${D.moves[id.slice(3)].c === "S" ? "Estado" : "Poder " + D.moves[id.slice(3)].p}. ${moveText(id.slice(3))}` : itemInfo(id).d; wrap(o.battle && itemInfo(id).u.ball ? (o.battle.trainer ? "No se puede usar acá." : `Chance de atraparlo ahora: ${o.battle.noCatch ? 0 : Math.max(1, Math.round(o.battle.odds(id) * 100))}%.`) : d, 192).slice(0, 2).forEach((t, k) => text(t, 36, 129 + E + k * 12)); }
  }, tap(x, y) {
    if (y < 18) return void press("b"); if (y < 34) { const k = Math.floor((x - 2) / Math.floor((W - 4) / PK.length)); if (PK[k]) { p = k; mem.p = PK[k][2]; sfx("mover"); } return; }
    const R = rows(), E = Math.round((R - 7) * 11.5), L = list(), i = cur(), top = Math.max(0, Math.min(i - 3, L.length - R)); if (y > 122 + E) return void press("a"); if (x > 220 && y < 50 && top > 0) return void press("up"); if (x > 220 && y > 108 + E && top + R < L.length) return void press("down"); const j = top + Math.floor((y - 39) / 11.5); if (!L[j] || y < 39) return; if (j === i) press("a"); else { mem.i[PK[p][2]] = j; sfx("mover"); }
  } }); const out = (r) => { drop(l); return r; }; flush();
  for (;;) {
    const b = await btn(), L = list(), k = PK[p][2]; mem.p = k;
    if (b === "left" || b === "right") { p = (p + (b === "left" ? PK.length - 1 : 1)) % PK.length; mem.p = PK[p][2]; sfx("mover"); } else if (b === "up") { mem.i[k] = L.length ? (cur() + L.length - 1) % L.length : 0; sfx("mover"); } else if (b === "down") { mem.i[k] = L.length ? (cur() + 1) % L.length : 0; sfx("mover"); }
    else if (b === "b" || b === "start") { sfx("no"); return out(null); }
    else if (b === "a" && L.length) {
      const id = L[cur()], it = itemInfo(id); sfx("ok");
      if (o.battle) {
        if (it.u.ball) { if (o.battle.trainer) { await say("¡No se roban FreeMon ajenos!"); continue; } take(id); return out({ id }); }
        const t = await partyScreen({ mode: "elegir", title: it.n }); if (t < 0) continue; const m = G.S.party[t], c = JSON.parse(JSON.stringify(m)); if (!applyItem(id, c)) { await say("No tendría ningún efecto."); continue; } take(id); return out({ id, target: t });
      }
      if (o.pick) return out(id);
      if (o.sell) { const pr = Math.floor(it.p / 2); if (!pr) { await say("Eso no te lo puedo comprar."); continue; } const n = await amount(G.S.bag[id], (n) => `$${n * pr}`); if (!n) continue; take(id, n); G.S.money = Math.min(999999, G.S.money + n * pr); sfx("dinero"); await say(`Vendiste ${n} × ${it.n} por $${n * pr}.`); continue; }
      const r = await fieldUse(id); if (r) return out(r);
    }
  }
}
async function fieldUse(id) {
  const it = itemInfo(id), u = it.u;
  if (u.ball) { await say("Guardalas para cuando encuentres un FreeMon salvaje."); return; }
  if (u.rep) { if (G.S.rep > 0) { await say("Todavía dura el efecto del repelente anterior."); return; } take(id); G.S.rep = u.rep; sfx("evo"); await say(`Usaste ${it.n}. Los FreeMon débiles no se van a acercar.`); return; }
  if (u.rope) { if (!G.world.canRope()) { await say("Acá no sirve."); return; } take(id); return { act: "rope" }; }
  if (u.fly) return { act: "fly" }; if (u.rod) return { act: "fish" }; if (u.map) { await mapScreen(); return; }
  if (u.share) { G.S.opts.share ^= 1; await say(`Repartidor ${G.S.opts.share ? "encendido: todo el equipo gana experiencia." : "apagado: solo ganan experiencia quienes pelean."}`); return; }
  if (u.sell) { await say(it.d + " Vendela en una tienda."); return; } if (id === "dex") { await dexScreen(); return; } if (it.k === "clave") { await say(it.d); return; }
  if (!G.S.party.length) { await say("Todavía no tenés FreeMon."); return; }
  await partyScreen({ mode: "usar", item: id, title: it.n, note: u.tm ? (m) => m.mv.some((v) => v.id === u.tm) ? "Ya lo sabe" : sp(m.s).tm.includes(u.tm) ? "¡Puede!" : "No puede" : u.evo ? (m) => evolution(m, id) ? "¡Sirve!" : "No sirve" : null, use: (m) => useOn(id, m) });
}

// ---------- FreeDex ----------
export async function dexScreen() {
  const S = G.S, N = D.species.length; let i = 0; const own = Object.keys(S.dex.own).length, seen = Object.keys(S.dex.seen).length; const rows = () => 9 + Math.floor(V.oy / 14);
  const l = push({ tall: 1, draw() { const R = rows(), E = (R - 9) * 14; backdrop("#c04838", "#b04030"); head("FREEDEX", `Vistos ${seen}   Atrapados ${own}`); box(2, 20, 140, 136 + E); const top = Math.max(0, Math.min(i - 4, N - R)); for (let k = 0; k < R; k++) { const s = D.species[top + k], y = 26 + k * 14; if (top + k === i) round(6, y - 2, 132, 14, "#f8d878"); text(String(s.no).padStart(3, "0"), 12, y); text(S.dex.seen[s.id] ? s.n : "- - - - -", 38, y); if (S.dex.own[s.id]) item("capsula", 121, y - 2, 14); } box(144, 20, 94, 90); const s = D.species[i]; if (S.dex.seen[s.id]) { mon(s.id, 159, 30, { dark: false }); } else text("?", 188, 58, "#a0a0a0"); box(144, 112, 94, 44); if (S.dex.own[s.id]) { s.t.forEach((t, k) => typeTag(t, 150, 119 + k * 12, 60)); text("A: ver ficha", 150, 142, "#707078"); } else text(S.dex.seen[s.id] ? "Sin atrapar" : "Desconocido", 152, 128, "#707078"); }, tap(x, y) { if (y < 18) return void press("b"); if (x > 142) return void press("a"); const R = rows(), top = Math.max(0, Math.min(i - 4, N - R)), j = top + Math.floor((y - 24) / 14); if (y < 24 || j >= N) return; if (y < 36 && top > 0) return void press("left"); if (y > R * 14 + 10 && top + R < N) return void press("right"); if (j === i) press("a"); else { i = j; sfx("mover"); } } });
  flush(); for (;;) { const b = await btn(); if (b === "up") i = (i + N - 1) % N; else if (b === "down") i = (i + 1) % N; else if (b === "left") i = Math.max(0, i - rows()); else if (b === "right") i = Math.min(N - 1, i + rows()); else if (b === "a") { if (S.dex.seen[D.species[i].id]) await dexEntry(D.species[i].id); } else { sfx("no"); drop(l); return; } sfx("mover"); }
}
const PLACES = new Map();
function places(id) { if (!PLACES.size) for (const m of Object.values(D.maps)) for (const L of Object.values(m.en || {})) for (const [s] of L) { if (!PLACES.has(s)) PLACES.set(s, new Set()); PLACES.get(s).add(m.n); } return [...(PLACES.get(id) || [])]; }
export async function dexEntry(id) {
  const s = sp(id), own = G.S.dex.own[id], w = places(id); cry(id);
  const l = push({ draw() { backdrop("#c04838", "#b04030"); head(`N.° ${String(s.no).padStart(3, "0")}  ${s.n}`); if (own) stage(4, 20, 80, 80, s.t[0]); else box(4, 20, 80, 80); mon(id, 12, 24); box(86, 20, 150, 80); if (own) { s.t.forEach((t, k) => typeTag(t, 94 + k * 46, 27)); text(`Altura: ${(s.h / 100).toFixed(1)} m`, 94, 42); text(`Peso: ${s.w} kg`, 94, 54); } else text("Atrapalo para saber más.", 94, 28); text("Dónde vive:", 94, 68, "#707078"); const L = w.length ? w.slice(0, 2).join(", ") + (w.length > 2 ? "..." : "") : "No se sabe"; text(wrap(L, 136)[0], 94, 80); box(4, 102, 232, 54); if (own) wrap(s.d, 214).slice(0, 3).forEach((t, k) => text(t, 13, 110 + k * 14)); } });
  flush(); for (;;) { const b = await btn(); if (b === "a" || b === "b") { drop(l); sfx("no"); return; } }
}

// ---------- Computadora (cajas) ----------
export async function pcScreen() {
  const S = G.S; let c = S.box || 0, i = 0, side = 0, hand = null; // side 0 = caja, 1 = equipo
  const col = 6, cur = () => side ? S.party[i] : S.boxes[c][i];
  const l = push({ draw() {
    backdrop("#58a878", "#4c9a6c"); head(hand ? `Moviendo a ${name(hand.m)}` : "COMPUTADORA", side ? "EQUIPO" : `Caja ${c + 1}/${BOXES}`); box(80, 20, 158, 114); for (let k = 0; k < BOX; k++) { const x = 85 + (k % col) * 25, y = 24 + Math.floor(k / col) * 21, m = S.boxes[c][k]; if (!side && k === i) round(x - 1, y + 1, 25, 21, "#f8b050"); if (m) icon(m, x, y - 1, side || k !== i); }
    box(2, 20, 76, 72); for (let k = 0; k < 6; k++) { const x = 9 + (k % 2) * 32, y = 24 + Math.floor(k / 2) * 21, m = S.party[k]; if (side && k === i) round(x - 1, y + 1, 26, 21, "#f8b050"); if (m) icon(m, x, y - 1, !side || k !== i); }
    const m = hand?.m || cur(); box(2, 94, 76, 62); if (m) { mon(m.s, 8, 92, { sh: m.sh, clip: 60 }); } box(80, 136, 158, 21); if (m) { text(`${name(m)} ${gender(m)} Nv${m.lv}`, 88, 141); if (m.sh) text("★", 230, 141, "#e0a020", "#d0d0c8", 2); } else text("Tocá acá: caja siguiente", 88, 141, "#909098"); if (hand) icon(hand.m, side ? 12 + (i % 2) * 32 : 88 + (i % col) * 25, (side ? 18 + Math.floor(i / 2) * 21 : 18 + Math.floor(i / col) * 21), false);
  }, tap(x, y) {
    if (y < 18) return void press("b"); let s, k; if (x < 78 && y < 92) { s = 1; k = Math.floor((x - 8) / 32) + Math.floor((y - 24) / 21) * 2; } else if (x > 80 && y < 134) { s = 0; k = Math.max(0, Math.min(col - 1, Math.floor((x - 85) / 25))) + Math.floor((y - 24) / 21) * col; } else return void (x > 160 && y > 134 ? press("R") : press("a")); if (k < 0 || k >= (s ? 6 : BOX)) return; if (s === side && k === i) press("a"); else { side = s; i = k; sfx("mover"); }
  } }); flush();
  const place = () => { const L = side ? S.party : S.boxes[c]; if (L[i]) { const o = L[i]; L[i] = hand.m; hand = { m: o }; } else { if (side && L.length >= 6) return; L.push(hand.m); hand = null; } sfx("pc"); };
  for (;;) {
    const b = await btn(), nc = side ? 2 : col, rows = side ? 3 : 5; if (b === "R") { c = (c + 1) % BOXES; S.box = c; sfx("mover"); continue; } const x = i % nc, y = Math.floor(i / nc);
    if (b === "left") { if (x > 0) i--; else if (!side) { side = 1; i = Math.min(2, y) * 2 + 1; } sfx("mover"); }
    else if (b === "right") { if (x < nc - 1) i++; else if (side) { side = 0; i = y * col; } else { c = (c + 1) % BOXES; i = y * col; S.box = c; } sfx("mover"); }
    else if (b === "up") { if (y > 0) i -= nc; else if (!side) { c = (c + BOXES - 1) % BOXES; S.box = c; } sfx("mover"); } else if (b === "down") { if (y < rows - 1) i += nc; else if (!side) { c = (c + 1) % BOXES; S.box = c; } sfx("mover"); }
    else if (b === "a") {
      if (hand) { place(); continue; } const m = cur(); if (!m) { sfx("tope"); continue; } const k = await menu([side ? "Mover" : S.party.length < 6 ? "Llevar" : "Mover", "Datos", "Liberar", "Salir"], { x: 150, y: 40 });
      if (k === 0) { if (!side && S.party.length < 6) { S.boxes[c].splice(i, 1); S.party.push(m); sfx("pc"); continue; } if (side && S.party.filter((q) => q.hp > 0 && q !== m).length < 1) { await say("¡Tiene que quedar al menos un FreeMon sano en el equipo!"); continue; } if (side) { const f = S.boxes[c].length < BOX ? c : S.boxes.findIndex((q) => q.length < BOX); if (await yes(`¿Dejar a ${name(m)} en la caja ${f + 1}?`)) { S.party.splice(i, 1); S.boxes[f].push(m); c = f; sfx("pc"); } else { hand = { m }; S.party.splice(i, 1); } } else { hand = { m }; S.boxes[c].splice(i, 1); } }
      else if (k === 1) { const L = side ? S.party : S.boxes[c]; i = await summary(L, i); }
      else if (k === 2) { if (side && S.party.filter((q) => q.hp > 0 && q !== m).length < 1) { await say("¡No podés quedarte sin FreeMon!"); continue; } if (await yes(`¿Liberar a ${name(m)}? No hay vuelta atrás.`)) { (side ? S.party : S.boxes[c]).splice(i, 1); await say(`Chau, ${name(m)}. ¡Que seas muy feliz!`); } }
      else if (k === 3) { drop(l); return; }
    } else { if (hand) { const L = S.party.length < 6 ? S.party : S.boxes.find((q) => q.length < BOX); L.push(hand.m); hand = null; sfx("no"); continue; } if (!S.party.some((q) => q.hp > 0)) { await say("¡Llevá al menos un FreeMon sano!"); continue; } sfx("no"); drop(l); return; }
  }
}

// ---------- Tienda ----------
export function stock() { const b = badges(), L = ["capsula", "pocion", "antidoto", "antiparalisis"]; if (b >= 1) L.push("superpocion", "despertar", "quemadura", "descongelar", "repelente", "cuerda"); if (b >= 2) L.push("supercapsula", "revivir"); if (b >= 3) L.push("superrepelente", "capsula_red", "capsula_noche"); if (b >= 4) L.push("hiperpocion", "curatotal", "eter"); if (b >= 5) L.push("ultracapsula", "p_fuego", "p_agua", "p_hoja", "p_trueno", "p_hielo", "p_metal", "p_tierra"); if (b >= 7) L.push("pocion_max", "proteina", "hierro", "calcio", "zinc", "carburante", "masvida"); if (b >= 8) L.push("revivir_max", "elixir"); const o = ["capsula", "supercapsula", "ultracapsula", "capsula_red", "capsula_noche", "pocion", "superpocion", "hiperpocion", "pocion_max", "revivir", "revivir_max"]; return L.sort((x, y) => (o.indexOf(x) + 99) % 99 - (o.indexOf(y) + 99) % 99 || 0); }
export async function shop(L = stock()) {
  for (;;) {
    const k = await ask("¡Hola! ¿Qué necesitás?", ["Comprar", "Vender", "Nada, gracias"]); if (k === 1) { await bagScreen({ sell: true }); continue; } if (k !== 0) { await say("¡Volvé cuando quieras!"); return; }
    let i = 0; for (;;) {
      i = await menu([...L.map((id) => itemInfo(id).n), "Salir"], { x: 104, y: 4, w: 132, rows: 7, i, draw: (j) => { box(4, 4, 96, 20); text(`$${G.S.money}`, 92, 9, "#404048", "#d0d0c8", 2); box(2, 116, W - 4, 42); if (L[j]) { item(L[j], 8, 124); wrap(itemInfo(L[j]).d, 190).slice(0, 2).forEach((t, q) => text(t, 36, 121 + q * 12)); text(`$${itemInfo(L[j]).p}   Tenés: ${G.S.bag[L[j]] || 0}`, 36, 144, "#a05020"); } } });
      if (i < 0 || i >= L.length) break; const it = itemInfo(L[i]), max = Math.min(99, Math.floor(G.S.money / it.p)); if (!max) { await say("No te alcanza el dinero."); continue; } const n = await amount(max, (n) => `$${n * it.p}`); if (!n) continue; G.S.money -= n * it.p; give(L[i], n); sfx("dinero"); await say(`¡Acá tenés! ${n} × ${it.n}.`); if (L[i] === "capsula" && n >= 10) { give("supercapsula"); await say("¡Y te llevás una Supercápsula de regalo!"); }
    }
  }
}

// ---------- Mapa de la región y vuelo ----------
export const TOWNS = { albor: [52, 128], sauce: [52, 104], roble: [52, 76], coral: [104, 82], voltaje: [104, 50], jacaranda: [70, 50], bruma: [70, 24], forja: [152, 28], nevada: [152, 18], cenit: [196, 34], meseta: [210, 20] };
const POS = { ruta1: [52, 116], ruta2: [52, 94], bosque: [52, 86], ruta3: [78, 80], ruta4: [104, 68], tunel: [104, 60], ruta5: [87, 50], ruta6: [70, 37], ruta7: [112, 26], ruta8: [152, 23], ruta9: [174, 24], ruta10: [203, 26] };
export async function mapScreen(fly) {
  const S = G.S, here = POS[S.map] || TOWNS[S.map] || TOWNS[S.door?.[0]] || POS[S.door?.[0]] || TOWNS.albor; const L = Object.keys(TOWNS).filter((k) => S.visited[k]); let i = Math.max(0, L.indexOf(S.door?.[0] || S.map));
  const ROADS = [["albor", "sauce"], ["sauce", "roble"], ["roble", "coral"], ["coral", "voltaje"], ["voltaje", "jacaranda"], ["jacaranda", "bruma"], ["bruma", "forja"], ["forja", "nevada"], ["nevada", "cenit"], ["cenit", "meseta"]];
  const l = push({ draw() {
    asTop(); cover((w, h) => { rect(0, 0, w, h, "#3870b8"); ctx.fillStyle = "#4880c8"; for (let k = 0; k < 70; k++) ctx.fillRect((k * 67 + Math.floor(G.t / 6)) % w, (k * 37) % h, 8, 1); }); const blob = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(x, y, w, h, 0, 0, 7); ctx.fill(); };
    for (const [dx, a, b] of [[2, "#285898", "#285898"], [0, "#58b058", "#e8f0f8"]]) { blob(66 + dx, 78 + dx, 46, 68, a); blob(96 + dx, 66 + dx, 34, 30, a); blob(182 + dx, 34 + dx, 48, 28, dx ? a : "#80b868"); if (!dx) { blob(160, 14, 24, 10, b); blob(180, 20, 14, 8, b); } }
    for (const [a, b] of ROADS) { const [x, y] = TOWNS[a], [u, v] = TOWNS[b]; ctx.strokeStyle = a === "bruma" ? "#a0d0f8" : "#e8d090"; ctx.lineWidth = 3; ctx.setLineDash(a === "bruma" ? [3, 3] : []); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(u, v); ctx.stroke(); } ctx.setLineDash([]); ctx.lineWidth = 1;
    for (const [k, [x, y]] of Object.entries(TOWNS)) { round(x - 5, y - 5, 10, 10, "#283848"); round(x - 4, y - 4, 8, 8, S.visited[k] ? "#f05840" : "#909098"); } const [hx, hy] = here; if (G.t % 40 < 28) char(S.g, hx - 8, hy - 26, 0, 1);
    const t = L[i]; if (t) { const [x, y] = TOWNS[t]; ctx.strokeStyle = "#fff060"; ctx.strokeRect(x - 7.5, y - 7.5, 15, 15); } box(0, H - 24, W, 24); text(t ? D.maps[t].n : "Región de Liria", 10, H - 17); text(fly ? "A: volar   B: volver" : "B: volver", W - 10, H - 17, "#707078", "#d0d0c8", 2);
  }, tap(x, y) { const k = L.map((n, j) => [Math.hypot(TOWNS[n][0] - x, TOWNS[n][1] - y), j]).sort((a, b) => a[0] - b[0])[0]; if (!k || k[0] > 14) return void (y > H - 24 && press(x < 150 ? "a" : "b")); if (k[1] === i && fly) press("a"); else { i = k[1]; sfx("mover"); } } }); flush();
  for (;;) { const b = await btn(); if (["up", "right"].includes(b)) i = (i + 1) % L.length; else if (["down", "left"].includes(b)) i = (i + L.length - 1) % L.length; else if (b === "a" && fly) { sfx("ok"); drop(l); return L[i]; } else { sfx("no"); drop(l); return null; } sfx("mover"); }
}

// ---------- Carnet, opciones, guardado ----------
export async function cardScreen() {
  const S = G.S; const l = push({ draw() { backdrop("#6878c0", "#606fb4"); box(8, 8, W - 16, H - 16); text("CARNET DE ENTRENADOR", 20, 16, "#3868a8"); text(`N.° ${S.id}`, 220, 16, "#707078", "#d0d0c8", 2); text(`Nombre: ${S.name}`, 20, 34); text(`Dinero: $${S.money}`, 20, 48); text(`FreeDex: ${Object.keys(S.dex.own).length} de ${D.species.length}`, 20, 62); text(`Tiempo: ${clock()}`, 20, 76); if (S.fama.length) text(`Campeonatos: ${S.fama.length}`, 20, 90, "#c08010"); trainer(S.g, 156, 30); for (let k = 0; k < 8; k++) { const x = 20 + k * 25.5, on = flag("m" + (k + 1)); badge(k, x, 112, on); } } });
  flush(); await btn(); drop(l); sfx("no");
}
const BC = [["#b08a48", "#7a5a28"], ["#4a90e8", "#2858a8"], ["#f0c828", "#a88010"], ["#60c058", "#2c7c30"], ["#8060a8", "#4c3070"], ["#a0a8b8", "#606878"], ["#90e0f0", "#4898b0"], ["#f070b0", "#a03070"]];
export function badge(k, x, y, on) { x = Math.round(x); const [a, b] = on ? BC[k] : ["#c8c8c0", "#b0b0a8"]; ctx.fillStyle = b; const poly = (r, n, rot) => { ctx.beginPath(); for (let i = 0; i < n * 2; i++) { const t = rot + i * Math.PI / n, q = i & 1 ? r * [0.95, 0.75, 0.5, 0.7, 0.85, 1, 0.6, 0.45][k] : r; ctx.lineTo(x + 10 + Math.cos(t) * q, y + 10 + Math.sin(t) * q); } ctx.closePath(); ctx.fill(); }; const n = [4, 3, 4, 5, 6, 3, 6, 5][k]; poly(11, n, -Math.PI / 2); ctx.fillStyle = a; poly(8.5, n, -Math.PI / 2); if (on) { ctx.fillStyle = "#ffffffb0"; ctx.fillRect(x + 6, y + 5, 3, 3); } }
export async function optionsScreen() {
  const OH = 11.8; // alto de cada renglón
  const o = G.S.opts; let i = 0; const V = ["No", "Bajo", "Medio", "Alto"], lv = [0, 0.25, 0.5, 1], rows = [["Texto", ["Lento", "Normal", "Rápido"], () => o.txt, (v) => { o.txt = v; }], ["Correr siempre", ["No", "Sí"], () => o.run || 0, (v) => { o.run = v; }], ["Animaciones", ["No", "Sí"], () => o.fx, (v) => { o.fx = v; }], ["Combate", ["Normal", "Rápido"], () => o.vel || 0, (v) => { o.vel = v; }], ["Avisar cambio", ["No", "Sí"], () => o.sw, (v) => { o.sw = v; }], ["Guía", ["No", "Sí"], () => o.guia ?? 1, (v) => { o.guia = v; }], ["Música", V, () => Math.max(0, lv.indexOf(o.mus)), (v) => { const z = o.mus; o.mus = lv[v]; setVolume(o.mus, o.sfx); if (!z !== !o.mus) resumeMusic(); }], ["Sonidos", V, () => o.sfx === 0.6 ? 2 : Math.max(0, lv.indexOf(o.sfx)), (v) => { o.sfx = lv[v]; setVolume(o.mus, o.sfx); }], ["Copiar partida", null], ["Pegar partida", null], ["Volver", null]];
  const l = push({ draw() { backdrop("#7888a0", "#708098"); head("OPCIONES"); box(4, 22, W - 8, 134); rows.forEach(([n, v, g], k) => { const y = 25 + k * OH; text(n, 24, y); if (k === i) text("▶", 14, y, "#d04030"); if (v) v.forEach((t, j) => text(t, 116 + j * (v.length === 4 ? 32 : 38), y, g() === j ? "#d04030" : "#a8a8a8")); }); }, tap(x, y) { if (y < 18) return void press("b"); const k = Math.floor((y - 25) / OH); if (!rows[k]) return; i = k; const v = rows[k][1]; if (!v) return void press("a"); const j = v.findIndex((_, q) => { const Z = v.length === 4 ? 32 : 38, X = 116 + q * Z; return x >= X - 5 && x < X + Z - 5; }); if (j >= 0) { rows[k][3](j); sfx("mover"); } } }); flush();
  for (;;) {
    const b = await btn(), r = rows[i]; if (b === "up") i = (i + rows.length - 1) % rows.length; else if (b === "down") i = (i + 1) % rows.length; else if ((b === "left" || b === "right" || b === "a") && r[1]) r[3]((r[2]() + (b === "left" ? r[1].length - 1 : 1)) % r[1].length);
    else if (b === "a" && r[0] === "Copiar partida") await codeBox("Copiá este código y guardalo donde quieras.", exportCode()); else if (b === "a" && r[0] === "Pegar partida") { const t = await codeBox("Pegá el código de una partida y tocá Listo.", ""); if (t) { const s = importCode(t); if (!s) await say("Ese código no sirve."); else if (await yes("¿Reemplazar la partida actual por la del código?")) { G.S = s; save(); location.reload(); await wait(999); } } } else if (b === "b" || b === "a" || b === "start") { sfx("no"); drop(l); return; } sfx("mover");
  }
}
export function codeBox(title, val) { return new Promise((res) => { const f = document.getElementById("codigo"), t = f.querySelector("textarea"); f.querySelector("label").textContent = title; t.value = val; t.readOnly = !!val; f.hidden = false; t.focus(); t.select(); const c = f.querySelector("[data-copiar]"); c.hidden = !val; c.onclick = () => { t.select(); navigator.clipboard?.writeText(val).then(() => { c.textContent = "¡Copiado!"; }).catch(() => document.execCommand("copy")); }; f.onsubmit = (e) => { e.preventDefault(); f.hidden = true; c.textContent = "Copiar"; flush(); res(val ? null : t.value.trim()); }; }); }
export async function saveScreen() { const S = G.S; const l = push({ draw() { box(4, 4, 128, 64); text(D.maps[S.map].n, 14, 11, "#3868a8"); text(`${S.name}   Medallas: ${badges()}`, 14, 25); text(`FreeDex: ${Object.keys(S.dex.own).length}`, 14, 38); text(`Tiempo: ${clock()}`, 14, 51); } }); if (await yes("¿Guardar la partida?")) { const ok = save(); sfx("guardar"); await say(ok ? "¡Partida guardada!" : "Este navegador no deja guardar. Usá «Copiar partida» en Opciones."); } drop(l); }

/** Dibujitos de los botones del menú, de unos 16x14 puntos. */
const GLYPH = {
  FREEDEX: (x, y) => { round(x, y, 16, 14, "#fff"); round(x + 1, y + 1, 14, 12, "#d83830"); rect(x + 3, y + 3, 6, 6, "#a0f0ff"); rect(x + 11, y + 3, 2, 2, "#ffe060"); rect(x + 11, y + 7, 2, 4, "#fff"); },
  EQUIPO: (x, y) => { const m = G.S.party[0]; if (m) icon(m, x - 4, y - 7, true); },
  MOCHILA: (x, y) => { round(x + 4, y - 1, 8, 5, "#7a4a20"); round(x + 1, y + 2, 14, 12, "#fff"); round(x + 2, y + 3, 12, 10, "#e08830"); rect(x + 2, y + 7, 12, 1, "#7a4a20"); rect(x + 7, y + 6, 2, 3, "#ffe8a0"); },
  DIARIO: (x, y) => { round(x + 1, y, 14, 14, "#fff"); round(x + 2, y + 1, 12, 12, "#8a5a38"); rect(x + 4, y + 1, 1, 12, "#5a3820"); rect(x + 7, y + 4, 5, 1, "#ffe8c0"); rect(x + 7, y + 7, 5, 1, "#ffe8c0"); },
  MAPA: (x, y) => { round(x, y + 1, 16, 12, "#fff"); rect(x + 1, y + 2, 14, 10, "#58a8e0"); round(x + 3, y + 3, 6, 7, "#68c060"); round(x + 10, y + 5, 4, 4, "#68c060"); rect(x + 5, y + 5, 2, 2, "#e84030"); },
  CARNET: (x, y) => { round(x, y + 1, 16, 12, "#fff"); round(x + 1, y + 2, 14, 10, "#5870c8"); rect(x + 3, y + 4, 4, 5, "#ffe0c0"); rect(x + 9, y + 4, 5, 1, "#fff"); rect(x + 9, y + 7, 4, 1, "#fff"); },
  GUARDAR: (x, y) => { round(x + 1, y, 14, 14, "#fff"); round(x + 2, y + 1, 12, 12, "#3868b8"); rect(x + 5, y + 1, 6, 4, "#d0d8e8"); rect(x + 4, y + 8, 8, 5, "#f8f8f8"); },
  OPCIONES: (x, y) => { for (let i = 0; i < 3; i++) { rect(x + 1, y + 2 + i * 5, 14, 1.5, "#fff"); round(x + [3, 9, 5][i], y + i * 5, 5, 5, "#ffd040"); } },
  SALIR: (x, y) => { round(x + 3, y, 10, 14, "#fff"); rect(x + 4, y + 1, 8, 12, "#805030"); rect(x + 10, y + 6, 1, 2, "#ffe060"); },
};
/** Menú principal (START). Devuelve una acción para el mapa o null. */
let mi = 0;
export async function startMenu() {
  const S = G.S, L = [["FREEDEX", dexScreen, flag("dex"), "#c84038"], ["EQUIPO", partyScreen, S.party.length, "#3f9850"], ["MOCHILA", () => bagScreen({}), 1, "#c07828"], ["DIARIO", diaryScreen, flag("dex"), "#8a6040"], ["MAPA", () => mapScreen(false), has("mapa"), "#3080b8"], ["CARNET", cardScreen, 1, "#5868b8"], ["GUARDAR", saveScreen, 1, "#30589c"], ["OPCIONES", optionsScreen, 1, "#606c80"], ["SALIR", null, 1, "#484e60"]].filter((x) => x[2]);
  const rowsN = Math.ceil(L.length / 3), top = 157 - rowsN * 34; let k = 0; const at = (j) => [6 + (j % 3) * 77, top + Math.floor(j / 3) * 34]; mi = Math.min(mi, L.length - 1);
  const l = push({ draw() {
    shade(0.45 * k); ctx.save(); ctx.translate(0, Math.round((1 - k) * 40)); ctx.globalAlpha = k; const a = top - 50; round(2, a, W - 4, 159 - a, "#182038"); round(3, a + 1, W - 6, 157 - a, "#2c3a60"); rect(5, a + 15, W - 10, 1, "#d8b048");
    white(S.name, 10, a + 3); white(`$${S.money}`, 120, a + 3, 1); white(clock(), W - 10, a + 3, 2);
    for (let j = 0; j < 6; j++) { const m = S.party[j], x = 7 + j * 38; round(x, a + 19, 36, 27, m ? "#48608c" : "#24304e"); if (m) { icon(m, x + 6, a + 17, true); hpBar(x + 4, a + 40, 28, m.hp / maxHp(m)); } }
    L.forEach(([n, , , c], j) => { const [x, y] = at(j), on = j === mi; round(x, y, 74, 31, on ? "#ffe060" : "#182038"); round(x + 1, y + 1, 72, 29, c); ctx.globalAlpha = k * 0.18; rect(x + 3, y + 2, 68, 10, "#fff"); ctx.globalAlpha = k; GLYPH[n](x + 29, y + 4 - (on ? Math.round(Math.abs(Math.sin(G.t * 0.1)) * 2) : 0)); white(n, x + 37, y + 18, 1); }); ctx.restore(); ctx.globalAlpha = 1;
  }, tap(x, y) { const j = L.findIndex((_, q) => { const [a, b] = at(q); return x >= a - 1 && x < a + 76 && y >= b - 1 && y < b + 33; }); if (j >= 0) { mi = j; press("a"); } else if (y < top - 50) press("b"); else if (y < top - 4 && S.party.length) { mi = L.findIndex((q) => q[0] === "EQUIPO"); press("a"); } } });
  await tween(8, (t) => { k = t; }); flush(); const out = (r) => { drop(l); return r; };
  for (;;) {
    const b = await btn(), n = L.length; if (b === "left") mi = (mi + n - 1) % n; else if (b === "right") mi = (mi + 1) % n; else if (b === "up") mi = mi >= 3 ? mi - 3 : Math.min(n - 1, mi + (rowsN - 1) * 3); else if (b === "down") mi = mi + 3 < n ? mi + 3 : mi % 3;
    else if (b === "a") { sfx("ok"); const f = L[mi][1]; if (!f) { mi = 0; return out(null); } l.hidden = L[mi][0] !== "GUARDAR"; const r = await f({}); l.hidden = false; flush(); if (r?.act) return out(r); continue; } else { sfx("no"); return out(null); } sfx("mover");
  }
}
/** Muestra una criatura grande en el centro mientras corre f. */
export async function showMon(id, f, sh) { const l = push({ draw() { box(84, 24, 72, 72); mon(id, 88, 28, { sh }); } }); cry(id); try { return await f(); } finally { drop(l); } }
export async function nameMon(m) { if (await yes(`¿Querés ponerle un apodo a ${sp(m.s).n}?`)) { m.nick = await input(`Apodo de ${sp(m.s).n}`, sp(m.s).n, 11); if (m.nick === sp(m.s).n) m.nick = ""; } }
