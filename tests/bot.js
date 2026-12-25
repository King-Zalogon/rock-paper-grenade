// Jugador automático: recorre toda la historia con las mismas reglas que una persona.
import { D, ITEMS, effect, sp } from "../src/data.js";
import { G, frame } from "../src/core.js";
import { applyItem } from "../src/battle.js";
import { maxHp, stats } from "../src/mon.js";
import { DIR } from "../src/world.js";
import { stock } from "../src/menus.js";

const SOLO = new Set(["centro", "tienda"]);
const DOORS = {}; // interior -> celda de afuera
function doors() { for (const [id, m] of Object.entries(D.maps)) if (m.k === "out") for (const [x, y, to] of m.wp || []) if (!SOLO.has(to)) DOORS[to] = [id, x, y + 1]; }

// Objetivos en orden: [bandera, mapa, sc o id del personaje, o "x,y"]
export const PLAN = [
  ["starter", "lab", "inicial_"], ["rival1", "lab", "6,9"], ["repartir", "sauce2", "regalo_repartir"], ["bosque_ok", "bosque", "10,5"], ["m1", "gim1", "lider1"], ["machete", "roble2", "machete"], ["rival2", "ruta3", "13,14"], ["m2", "gim2", "lider2"], ["cana", "coral", "cana"],
  ["tunel_ok", "tunel", "26,5"], ["usina_ok", "usina", "vera2"], ["m3", "gim3", "lider3"], ["m4", "gim4", "lider4"], ["tabla", "jaca1", "tabla"], ["rival3", "torre2", "6,14"], ["torre_ok", "torre3", "10,9"], ["silbato", "bruma1", "silbato"], ["m5", "gim5", "lider5"],
  ["hq_ok", "hq3", "10,9"], ["m6", "gim6", "lider6"], ["mingdyn_ok", "volcan", "mingdyn"], ["m7", "gim7", "lider7"], ["lunight_ok", "gruta", "lunight"], ["vera3", "templo", "vera3"], ["templo_ok", "templo", "14,5"], ["m8", "gim8", "lider8"], ["rival4", "ruta10", "rival4"], ["drokoro_ok", "victoria2", "drokoro"],
  ["@meseta", "meseta", "13,20"], ["elite1_ok", "liga1", "elite1"], ["elite2_ok", "liga2", "elite2"], ["elite3_ok", "liga3", "elite3"], ["elite4_ok", "liga4", "elite4"], ["campeon_ok", "liga5", "campeon"], ["campeon", "fama", "4,6"], ["yiinaang_ok", "origen", "yiinaang"],
];
const inLiga = (id) => /^liga[1-5]$|^fama$/.test(id);

export class Bot {
  constructor(o = {}) { Object.assign(this, { log: [], i: 0, path: null, losses: 0, battles: 0, wilds: 0, need: null, steps: 0, starter: "agnite", stuck: 0, grind: 0, catchAll: true }, o); doors(); }
  note(...a) { const s = a.join(" "); this.log.push(s); console.log("[bot] " + s); }
  btn() { return "a"; }
  menu(items, o) { if (items[0] === "Comprar") return 2; if (o.force || items.length === 2 || /^Sí/.test(items[0])) { if (this.noNext) { this.noNext = false; return 1; } return 0; } return items.length - 1; }
  forget(m, k) { const v = (id) => this.value(m, D.moves[id], m.mv.filter((x) => x.id !== id)); const L = m.mv.map((x, i) => [v(x.id), i]).sort((a, b) => a[0] - b[0]); return v(k) > L[0][0] ? L[0][1] : -1; }
  value(m, mv, rest) { if (mv.c === "S") return 12; const st = stats(m), a = (mv.c === "F" ? st[1] : st[3]) / Math.max(st[1], st[3]); let v = mv.p * a * (mv.a || 100) / 100 * (sp(m.s).t.includes(mv.t) ? 1.5 : 1); if (mv.e.some((e) => /charge|recharge|boom/.test(e))) v *= 0.45; if (rest.some((x) => D.moves[x.id].t === mv.t && D.moves[x.id].p >= mv.p)) v *= 0.5; return v; }
  bestMove(b, m, foe) { const s = { m, sg: b.p.sg, v: {} }, r = m.mv.map((v, i) => { const mv = D.moves[v.id]; if (v.pp <= 0 || mv.c === "S") return [0, i]; const e = effect(mv.t, sp(foe.s).t); return [e ? b.calc(s, b.e, mv, e, false, true)[0] * (mv.a || 100) / 100 * (mv.e.some((q) => /charge|boom/.test(q)) ? 0.5 : 1) : 0, i]; }); return r.sort((x, y) => y[0] - x[0])[0]; }
  threat(b, m) { return Math.max(1, ...b.e.m.mv.map((v) => { const mv = D.moves[v.id]; if (mv.c === "S") return 0; const e = effect(mv.t, sp(m.s).t); return e ? b.calc(b.e, { m, sg: Array(8).fill(0), v: {} }, mv, e, false, true)[0] : 0; })); }
  choose(b) {
    const P = G.S.party, m = b.p.m, bag = G.S.bag, foe = b.e.m; const [d, i] = this.bestMove(b, m, foe); const th = this.threat(b, m);
    if (!b.trainer && !b.noCatch) { const want = b.legend || (P.length < 6 && !G.S.dex.own[foe.s] && !P.some((q) => q.s === foe.s)); const ball = ["ultracapsula", "supercapsula", "capsula"].find((k) => bag[k]); if (want && ball && b.turn < 25) { if (foe.hp > maxHp(foe) * 0.4 && d < foe.hp * 0.9 && b.turn < 6) return { t: "move", i }; if (--bag[ball] <= 0) delete bag[ball]; return { t: "item", id: ball }; } }
    if (!b.trainer && !b.legend && !this.training && m.hp < maxHp(m) * 0.3) return { t: "run" };
    if (b.trainer || b.legend) {
      const pot = ["superpocion", "hiperpocion", "pocion_max", "pocion"].find((k) => bag[k]); if (pot && m.hp < maxHp(m) * 0.35 && m.hp <= th && th < maxHp(m) * 0.6 && d < foe.hp && this.pots++ < 8) { if (--bag[pot] <= 0) delete bag[pot]; return { t: "item", id: pot, target: P.indexOf(m) }; }
      const turns = foe.hp / Math.max(1, d), live = m.hp / th; if (turns > live && (b.sw || 0) < b.turn - 2) { const alt = P.map((q, k) => [q !== m && q.hp > 0 ? (q.hp / this.threat(b, q) - 1) / Math.max(1, foe.hp / Math.max(1, this.bestMove(b, q, foe)[0])) : -1, k]).sort((x, y) => y[0] - x[0])[0]; if (alt[0] > live / turns * 1.6) { b.sw = b.turn; return { t: "switch", i: alt[1] }; } }
    }
    return { t: "move", i };
  }
  party(o) { const P = G.S.party; if (o.mode === "forzado") { const b = this.world.b; void b; return P.map((m, i) => [m.hp > 0 ? m.lv * 10 + m.hp / maxHp(m) : -1, i]).sort((x, y) => y[0] - x[0])[0][1]; } return -1; }

  // ---------- Recorrido ----------
  /** Celda siguiente al caminar en d, o null. Los arbustos y rocas se pueden romper si hay herramienta. */
  next(w, [id, x, y], d) {
    const S = G.S, [dx, dy] = DIR[d]; let q = w.norm(id, x + dx, y + dy); if (!q) return null; let c = w.cell(...q); const e = w.at(...q); if (e && !(e.n.s === "*arbusto" && S.bag.machete) && !(e.n.s === "*piedra" && S.bag.pico) && !(e.n.mv)) return null; if (c === "#" || c === null) return null; if (c === "w" && !S.bag.tabla) return null;
    if ("v<>".includes(c)) { if ({ v: "d", "<": "l", ">": "r" }[c] !== d) return null; q = w.norm(q[0], q[1] + dx, q[2] + dy); return q && !w.at(...q) && ".gc".includes(w.cell(...q) || "#") ? q : null; }
    while (c === "i") { const z = [q[0], q[1] + dx, q[2] + dy]; const k = w.cell(...z); if (k === "#" || k === null || w.at(...z)) break; q = z; c = k; } return q;
  }
  route(w, goal) {
    const S = G.S, s = [S.map, S.x, S.y], key = (c) => c.join(), prev = new Map([[key(s), null]]), Q = [s];
    for (let h = 0; h < Q.length; h++) {
      const c = Q[h]; if (goal(c) && h) { const out = []; let k = key(c); while (prev.get(k)) { const [p, d] = prev.get(k); out.push(d); k = key(p); } return out.reverse(); }
      for (const d of "udlr") {
        let n = this.next(w, c, d); if (!n) continue; if (goal(n) && !prev.has(key(n))) { prev.set(key(n), [c, d]); Q.splice(h + 1, 0, n); continue; }
        const g = (D.maps[n[0]].wp || []).find((v) => v[0] === n[1] && v[1] === n[2]); if (g) { if (SOLO.has(g[2])) continue; if (g[2] === "@") { n = SOLO.has(n[0]) || n[0] === S.map ? S.door.slice(0, 3) : DOORS[n[0]]; if (!n) continue; } else { const a = g[3] || D.maps[g[2]].sp.in; n = [g[2], a[0], a[1]]; } }
        const t = (D.maps[n[0]].tg || []).find((t) => (t.sc === "puerta_liga" || t.sc === "alto_ruta") && n[1] >= t.x && n[1] < t.x + t.w && n[2] >= t.y && n[2] < t.y + t.h && !G.S.flags[t.no]); if (t) continue;
        if (!prev.has(key(n))) { prev.set(key(n), [c, d]); Q.push(n); }
      }
    } return null;
  }
  target(w, map, what) {
    if (/^\d+,\d+$/.test(what)) { const [x, y] = what.split(",").map(Number); return { goal: (c) => c[0] === map && c[1] === x && c[2] === y }; }
    const n = D.maps[map].np.find((n) => (n.sc || "").startsWith(what === "inicial_" ? what + this.starter : what)); return { e: n, goal: (c) => c[0] === map && Object.values(DIR).some(([dx, dy]) => c[1] + dx === n.x && c[2] + dy === n.y) };
  }
  async walk(w, d) {
    const S = G.S, a = [S.map, S.x, S.y].join(), [dx, dy] = DIR[d]; w.dir = d; const q = w.norm(S.map, S.x + dx, S.y + dy), e = q && w.at(...q); if (e && e.n.s[0] === "*") { await w.interact(); return; } if (q && w.cell(...q) === "w" && !S.surf) S.surf = 1;
    await w.move(d); this.steps++; if ([S.map, S.x, S.y].join() === a) { if (++this.stuck > 3) await w.move("udlr"[Math.floor(Math.random() * 4)]); if (this.stuck > 200) { this.note("TRABADO en", a, "yendo", d); this.dead = true; } } else this.stuck = 0;
  }
  weak() { const P = G.S.party; return P.length && (P.filter((m) => m.hp <= 0).length > Math.max(0, P.length / 3) || P.reduce((s, m) => s + m.hp / maxHp(m), 0) / P.length < 0.45 || P.every((m) => m.mv.filter((v) => D.moves[v.id].p).every((v) => v.pp < 3))); }
  shop() { const S = G.S, L = stock(); const buy = (id, n) => { const p = ITEMS[id].p; while (n-- > 0 && S.money >= p + 200 && L.includes(id)) { S.money -= p; S.bag[id] = (S.bag[id] || 0) + 1; } }; const pot = ["pocion_max", "hiperpocion", "superpocion", "pocion"].find((k) => L.includes(k)); buy(S.party.length < 6 ? "capsula" : pot, S.party.length < 6 ? Math.max(0, 8 - (S.bag.capsula || 0)) : 0); buy(pot, Math.max(0, 6 - (S.bag[pot] || 0))); }
  fieldHeal() { const S = G.S; for (const m of S.party) for (const id of ["revivir", "curatotal", "antidoto", "pocion", "superpocion", "hiperpocion"]) while (S.bag[id] > (id === "superpocion" || id === "hiperpocion" ? 3 : 0) && (m.hp <= 0 ? id === "revivir" : m.st || m.hp < maxHp(m) * 0.5) && applyItem(id, m)) if (--S.bag[id] <= 0) delete S.bag[id]; }
  discs() { const S = G.S; for (const id in S.bag) if (id.startsWith("tm:")) { const k = id.slice(3); for (const m of S.party) if (sp(m.s).tm.includes(k) && !m.mv.some((v) => v.id === k)) { if (m.mv.length < 4) m.mv.push({ id: k, pp: 5 }); else { const i = this.forget(m, k); if (i >= 0) m.mv[i] = { id: k, pp: 5 }; } } } }
  order() { const S = G.S; S.party.sort((a, b) => (b.hp > 0) - (a.hp > 0) || b.lv - a.lv); }

  async step(w) {
    this.world = w; const S = G.S; if (this.dead || this.done) { G.turbo = 0; await frame(); return; } this.pots = 0;
    if (S.party.length) { const f = this.fights ||= 0; void f; }
    const [f, map, what] = PLAN[this.i] || []; if (!f) { this.done = true; this.note("FIN", JSON.stringify(this.summary())); return; }
    if (S.flags[f] || (f[0] === "@" && S.visited[f.slice(1)] && S.map === f.slice(1))) { this.note(`${f} ✓ ${Math.floor(S.time / 60)}min pasos=${S.steps} perdidas=${this.losses} plata=${S.money} equipo=${S.party.map((m) => m.s + m.lv).join(" ")}`); if (f[0] === "@") this.need = "heal"; this.i++; this.path = null; this.grind = 0; return; }
    if (S.map === "casa_j" && this.lastMap === "?" || S.party.length && this.wasLost) { this.wasLost = false; }
    if (/^elite|^campeon_ok/.test(f) && f !== "elite1_ok" && !S.flags.elite1_ok) { this.i = PLAN.findIndex((p) => p[0] === "@meseta"); this.grind = 6; return; }
    this.fieldHeal(); if (S.steps % 50 === 0) this.discs(); if (S.party.length && !inLiga(S.map)) this.order();
    // Curarse: caminar hasta el Centro más cercano (o a casa) y hablar
    if (!inLiga(S.map) && S.party.length && (this.weak() || (this.need === "heal"))) {
      this.need = "heal"; const r = this.route(w, (c) => (D.maps[c[0]].wp || []).some((g) => g[2] === "centro" && g[0] === c[1] && g[1] === c[2])) || this.route(w, this.target(w, "casa_j", "mama").goal);
      if (S.map === "centro") { while (S.x !== 6 || S.y !== 5) { const r2 = this.route(w, (c) => c[0] === "centro" && c[1] === 6 && c[2] === 5); if (!r2) break; await this.walk(w, r2[0]); } w.dir = "u"; await w.interact(); this.shop(); this.need = null; this.path = null; return; }
      if (S.map === "casa_j") { const t = this.target(w, "casa_j", "mama"); if (t.goal([S.map, S.x, S.y])) { this.face(w, t.e); await w.interact(); this.need = null; this.path = null; return; } }
      if (r) { await this.follow(w, r); return; } this.need = null; }
    // Entrenar un poco si perdió o si viene corto de nivel
    if (this.grind > 0 && !inLiga(S.map)) { const L = S.party.reduce((a, m) => a + m.lv, 0); if (this.gl === undefined) this.gl = L; if (L >= this.gl + this.grind) { this.grind = 0; this.gl = undefined; } else { const c = w.cell(S.map, S.x, S.y); if (c === "g" || c === "c") { const d = "udlr".split("").find((d) => { const n = this.next(w, [S.map, S.x, S.y], d); return n && n[0] === S.map && "gc".includes(w.cell(...n)) && Math.random() < 0.6; }); if (d) { this.training = true; await this.walk(w, d); this.training = false; } return; } const r = this.route(w, (c) => D.maps[c[0]].en?.g && "gc".includes(w.cell(...c))); if (r) { await this.follow(w, r); return; } this.grind = 0; } }
    const t = this.target(w, map, what); if (t.e && t.goal([S.map, S.x, S.y])) { this.face(w, t.e); await w.interact(); this.path = null; this.tries = (this.tries || 0) + 1; if (this.tries > 40) { this.note("NO AVANZA", f); this.dead = true; } return; } this.tries = 0;
    const r = this.route(w, t.goal); if (!r) { if (++this.stuck > 30) { this.note("SIN CAMINO a", f, map, what, "desde", S.map, S.x, S.y); this.dead = true; } await frame(); return; } await this.follow(w, r);
  }
  face(w, e) { const S = G.S; w.dir = Object.entries(DIR).find(([, [dx, dy]]) => S.x + dx === e.x && S.y + dy === e.y)[0]; }
  async follow(w, r) { const S = G.S; for (const d of r) { const n = this.next(w, [S.map, S.x, S.y], d), a = S.money, b = this.battles, m = S.map; if (!n) return; await this.walk(w, d); void a; if (this.battles !== b || (S.map !== m && !D.maps[m].co) || [S.map, S.x, S.y].join() !== n.join() || this.weak()) return; } }
  summary() { const S = G.S; return { pasos: S.steps, min: Math.floor(S.time / 60), combates: this.battles, perdidas: this.losses, plata: S.money, dex: Object.keys(S.dex.own).length, equipo: S.party.map((m) => `${m.s} ${m.lv}`) }; }
}
