// Motor de combate por turnos. No dibuja nada: avisa lo que pasa a través de `ui` (métodos async).
import { D, STATS, STATUS, ITEMS, effect, sp } from "./data.js";
import { JUEGO } from "./juego.js";
import { addEffort, chance, evolution, levelUp, maxHp, movesAt, name, newMove, pick, rnd, stats, weighted, xpYield } from "./mon.js";

const SK = { atk: 1, def: 2, spa: 3, spd: 4, spe: 5, acc: 6, eva: 7 };
const SNAME = [...STATS, "Precisión", "Evasión"];
const mult = (s) => s >= 0 ? (2 + s) / 2 : 2 / (2 - s);
const multA = (s) => s >= 0 ? (3 + s) / 3 : 3 / (3 - s);
/** Habilidades que potencian un tipo cuando queda poca vida. */
const APURO = { mar_llamas: "fuego", torrente: "agua", espesura: "planta", ...Object.fromEntries(Object.entries(JUEGO.tipos).map(([t, o]) => [o.apuro, t])) };
const parse = (e) => { const [k, a, b] = e.split(":"); return { k, a, b }; };

/** Interfaz vacía: sirve para simular combates sin pantalla. */
export const nullUI = new Proxy({}, { get: (_, k) => k === "then" ? undefined : async () => null });

export class Battle {
  /** o: {party, foes, trainer?, legend?, ui, cave?, ai?, share?, noRun?, noCatch?, potions?, edge?}. edge: 1 si quien juega sorprendió al rival, -1 al revés. */
  constructor(o) {
    Object.assign(this, { ui: nullUI, ai: 0, potions: 0, turn: 0, weather: null, wt: 0, runs: 0, result: null, seen: new Set(), imp: 0, edge: 0, tele: 2 + rnd(2) }, o); // imp: Impulso acumulado (0 a 3)
    this.p = this.side(0, o.party); this.e = this.side(1, o.foes);
  }
  side(id, party) { return { id, party, m: null, sg: Array(8).fill(0), v: {} }; }
  other(s) { return s === this.p ? this.e : this.p; }
  tag(s) { return s === this.p ? name(s.m) : this.trainer ? `${name(s.m)} enemigo` : `${name(s.m)} salvaje`; }
  types(s) { return sp(s.m.s).t; }
  ab(s) { return sp(s.m.s).ab; }
  stat(s, i) {
    let v = stats(s.m)[i] * mult(s.sg[i]);
    if (i === 5 && s.m.st === "par") v *= 0.5;
    if (i === 1 && s.m.st && this.ab(s) === "agallas") v *= 1.5; else if (i === 1 && s.m.st === "brn") v *= 0.5;
    return Math.max(1, Math.floor(v));
  }
  async enter(s, i) {
    s.m = s.party[i]; s.sg.fill(0); s.v = {}; if (s === this.p) this.seen.add(s.m); else { this.seen = new Set([this.p.m].filter(Boolean)); }
    await this.ui.send(s, s.m);
  }
  async onEnter(s) {
    if (s.m.hp > 0 && this.ab(s) === "intimidacion" && this.other(s).m.hp > 0) { await this.ui.msg(`¡La Intimidación de ${this.tag(s)} asusta al rival!`); await this.boost(this.other(s), 1, -1, true); }
  }

  async run() {
    const first = (P) => P.findIndex((m) => m.hp > 0);
    await this.ui.intro(this); await this.enter(this.e, first(this.e.party)); await this.enter(this.p, first(this.p.party));
    for (const s of this.order()) await this.onEnter(s);
    if (this.edge > 0) { await this.ui.msg(`¡Agarraste desprevenido a ${this.tag(this.e)}!`); await this.gainImp(1); } else if (this.edge < 0) await this.ui.msg(`¡${this.tag(this.e)} te tomó por sorpresa!`);
    while (!this.result) {
      this.turn++;
      const a = this.p.v.charge || this.p.v.recharge ? { t: "move", i: this.p.v.charge ?? 0 } : await this.ui.choose(this);
      if (this.turn === 1 && this.edge) { if (this.edge > 0) await this.playTurn(a, null); else await this.playTurn(a.t === "move" || a.t === "guard" ? null : a, this.foeAction()); } else await this.playTurn(a, this.foeAction());
      if (this.aguanta && !this.result && this.turn >= this.aguanta) { this.result = "win"; this.held = true; }
      if (this.turn > 500) this.result = "lose";
    }
    for (const m of this.p.party) if (m.st === "tox") m.st = "psn";
    await this.ui.end(this); return this.result;
  }
  order() { return this.stat(this.p, 5) >= this.stat(this.e, 5) ? [this.p, this.e] : [this.e, this.p]; }

  async playTurn(pa, ea) {
    const acts = [[this.p, pa || { t: "wait" }], [this.e, ea || { t: "wait" }]]; for (const [s, a] of acts) { s.v.flinch = s.v.protect = s.v.guard = false; s.v.boost = a.t === "move" && a.imp && this.imp >= 3; }
    const pr = ([s, a]) => a.t !== "move" ? 10 : +(this.moveOf(s, a.i).e.map(parse).find((e) => e.k === "prio")?.a || 0);
    const sa = this.stat(this.p, 5), sb = this.stat(this.e, 5);
    if (pr(acts[1]) > pr(acts[0]) || (pr(acts[1]) === pr(acts[0]) && (sb > sa || (sb === sa && rnd(2))))) acts.reverse();
    for (const [s, a] of acts) {
      if (this.result || s.m.hp <= 0 || (a.t === "move" && this.other(s).m.hp <= 0)) continue;
      if (a.t === "move") await this.useMove(s, a.i);
      else if (a.t === "guard") { s.v.guard = true; delete s.v.cnf; await this.ui.guard?.(s); await this.ui.msg(`¡${this.tag(s)} se puso en guardia!`, true); }
      else if (a.t === "switch") { await this.ui.recall(s); await this.enter(s, a.i); await this.onEnter(s); }
      else if (a.t === "item") await this.useItem(s, a);
      else if (a.t === "run") await this.tryRun();
      await this.faints();
    }
    for (const s of [this.p, this.e]) { if (s.v.guard && this.imp < 3 && s === this.p && !this.result && s.m.hp > 0) await this.gainImp(this.e.v.power ? 2 : 1); s.v.power = false; }
    if (!this.result) await this.endTurn();
    if (!this.result) await this.announce();
    if (!this.result) await this.replace();
  }
  // ---------- Impulso, guardia y golpes anunciados ----------
  /** El Impulso se junta con golpes supereficaces, críticos, derrotas del rival y guardias. Con tres, un ataque sale potenciado. */
  async gainImp(n) { if (this.imp >= 3) return; this.imp = Math.min(3, this.imp + n); await this.ui.impulse?.(this.imp); }
  /** Líderes, legendarios y alfas avisan un turno antes su golpe más fuerte: es momento de ponerse en guardia. */
  async announce() {
    const s = this.e; if (!(this.trainer?.boss || this.legend || s.m.alfa) || s.m.hp <= 0 || this.turn < this.tele || s.v.charge !== undefined || s.v.recharge || ["slp", "frz"].includes(s.m.st)) return; if (!s.m.mv.some((v) => v.pp > 0 && D.moves[v.id].p > 0)) return;
    this.tele = this.turn + 3 + rnd(3); s.v.power = true; await this.ui.warn?.(s); await this.ui.msg(`¡${this.tag(s)} prepara un golpe tremendo!`);
  }
  async tryRun() {
    if (this.trainer || this.noRun) return this.ui.msg("¡No podés huir de este combate!");
    this.runs++; const a = this.stat(this.p, 5), b = this.stat(this.e, 5);
    if (this.ab(this.p) === "fuga" || a >= b || rnd(256) < a * 128 / b + 30 * this.runs) { this.result = "run"; await this.ui.ran?.(); await this.ui.msg("¡Escapaste sin problemas!"); } else await this.ui.msg("¡No pudiste escapar!");
  }

  // ---------- Ataques ----------
  moveOf(s, i) { return D.moves[s.m.mv[i] && s.m.mv[i].pp > 0 ? s.m.mv[i].id : "forcejeo"]; }
  async useMove(s, i) {
    const f = this.other(s), m = s.m, slot = m.mv[i], T = this.tag(s);
    if (s.v.recharge) { s.v.recharge = false; return this.ui.msg(`¡${T} necesita recuperarse!`); }
    if (m.st === "slp") { if (--m.sc <= 0) { m.st = null; await this.ui.status(s); await this.ui.msg(`¡${T} se despertó!`); } else { delete s.v.charge; return this.ui.msg(`${T} está profundamente dormido.`); } }
    if (m.st === "frz") { if (chance(25)) { m.st = null; await this.ui.status(s); await this.ui.msg(`¡${T} se descongeló!`); } else return this.ui.msg(`¡${T} está congelado!`); }
    if (s.v.flinch) { delete s.v.charge; return this.ui.msg(`¡${T} retrocedió!`); }
    if (s.v.cnf) {
      if (--s.v.cnf <= 0) { s.v.cnf = 0; await this.ui.msg(`¡${T} ya no está confundido!`); } else {
        await this.ui.msg(`¡${T} está confundido!`);
        if (chance(33)) { const d = Math.max(1, Math.floor(((2 * m.lv / 5 + 2) * 40 * this.stat(s, 1) / this.stat(s, 2)) / 50 + 2)); await this.ui.msg("¡Se golpeó a sí mismo!"); await this.damage(s, d); return; }
      }
    }
    if (m.st === "par" && chance(25)) { delete s.v.charge; return this.ui.msg(`¡${T} está paralizado! ¡No se puede mover!`); }

    const id = slot && slot.pp > 0 ? slot.id : "forcejeo", mv = D.moves[id], fx = mv.e.map(parse), has = (k) => fx.find((e) => e.k === k);
    if (has("charge") && s.v.charge === undefined && !(id === "rayo_solar" && this.weather === "sun")) { s.v.charge = i; await this.ui.msg(`¡${T} usó ${mv.n}!`); return this.ui.msg(id === "excavar" ? `¡${T} se metió bajo tierra!` : `¡${T} junta energía!`); }
    if (s.v.charge !== undefined) delete s.v.charge;
    if (s.v.boost && s === this.p) { this.imp = 0; this.imps = (this.imps || 0) + 1; await this.ui.impulse?.(0, true); await this.ui.msg(`¡${T} usa todo su Impulso!`, true); }
    if (slot && id !== "forcejeo") slot.pp--;
    await this.ui.msg(`¡${T} usó ${mv.n}!`, true);
    if (!has("protect")) s.v.prot = 0;
    const targetsFoe = mv.c !== "S" || fx.some((e) => ["foe", "psn", "tox", "par", "slp", "brn", "frz", "cnf", "leech"].includes(e.k));
    if (targetsFoe) {
      if (f.v.protect) return this.ui.msg(`¡${this.tag(f)} se protegió!`);
      if (f.v.charge !== undefined && D.moves[f.m.mv[f.v.charge]?.id]?.t === "tierra" && mv.t !== "tierra") return this.ui.msg(`¡${this.tag(f)} está bajo tierra! No le llega.`);
      if (mv.a && !s.v.boost && !chance(mv.a * multA(Math.max(-6, Math.min(6, (this.ab(s) === "vista_lince" ? Math.max(0, s.sg[6]) : s.sg[6]) - f.sg[7]))) * (id === "trueno" && this.weather === "rain" ? 2 : 1) * (this.ab(f) === "espejismo" ? 0.88 : 1))) { await this.ui.msg(`¡El ataque de ${T} falló!`); if (has("boom")) await this.damage(s, s.m.hp); return; }
    }
    if (mv.c === "S") return this.statusMove(s, f, mv, fx, id);
    const eff = has("typeless") ? 1 : effect(mv.t, this.types(f));
    if (!eff) { await this.ui.msg(`No afecta a ${this.tag(f)}...`); if (has("boom")) await this.damage(s, s.m.hp); return; }
    await this.ui.anim(s, f, mv);
    const hits = has("hits") ? +has("hits").a : has("multi") ? pick([2, 2, 2, 3, 3, 3, 4, 5]) : 1; let n = 0, tot = 0, crit = false;
    for (; n < hits && f.m.hp > 0; n++) {
      const [d, c] = this.calc(s, f, mv, eff, has("crit")); crit = c;
      let x = Math.min(d, f.m.hp); if (x === f.m.hp && x === maxHp(f.m) && x > 1 && this.ab(f) === "robustez") { x--; f.v.rob = true; }
      tot += x; await this.ui.hit(f, eff); await this.damage(f, x); if (crit) await this.ui.msg("¡Un golpe crítico!");
      if (f.v.rob) { f.v.rob = false; await this.ui.msg(`¡${this.tag(f)} aguantó gracias a Robustez!`); }
    }
    if (hits > 1) await this.ui.msg(`¡Golpeó ${n} ${n > 1 ? "veces" : "vez"}!`);
    if (s === this.p && !s.v.boost && (eff > 1 || crit)) await this.gainImp(1); if (f.v.guard) { if (s.v.power) this.guards = (this.guards || 0) + 1; await this.ui.msg(`¡${this.tag(f)} resistió en guardia!`); if (s.v.power && s.m.hp > 0) { s.v.recharge = true; await this.ui.msg(`¡${T} quedó sin aliento!`); } }
    if (eff > 1) await this.ui.msg("¡Es supereficaz!"); else if (eff < 1) await this.ui.msg("No es muy eficaz...");
    if (f.m.st === "frz" && mv.t === "fuego" && f.m.hp > 0) { f.m.st = null; await this.ui.status(f); await this.ui.msg(`¡${this.tag(f)} se descongeló!`); }
    if (has("drain") && s.m.hp < maxHp(s.m)) { await this.cure(s, Math.max(1, Math.floor(tot / 2))); await this.ui.msg(`¡${T} absorbió energía!`); }
    if (has("recoil") && this.ab(s) !== "fuga") { await this.damage(s, Math.max(1, Math.floor(tot * has("recoil").a / 100))); await this.ui.msg(`¡${T} también se lastimó!`); }
    if (has("boom")) await this.damage(s, s.m.hp);
    if (has("recharge")) s.v.recharge = true;
    for (const e of fx) if (["foe", "self", "brn", "par", "psn", "tox", "frz", "slp", "cnf", "flinch"].includes(e.k)) {
      if (e.k === "self" && s.m.hp > 0) await this.applyBoost(s, e, true);
      else if (f.m.hp > 0 && e.k === "foe") await this.applyBoost(f, e);
      else if (f.m.hp > 0 && e.k === "flinch") { if (chance(+e.a)) f.v.flinch = true; } else if (f.m.hp > 0 && e.k === "cnf") { if (chance(+e.a)) await this.confuse(f); } else if (f.m.hp > 0 && STATUS[e.k] && (s.v.boost || chance(+(e.a || 100)))) await this.inflict(f, e.k, s, true);
    }
    if (mv.c === "F" && s.m.hp > 0 && f.v !== undefined) {
      const A = this.ab(f); if (A === "estatica" && chance(30)) await this.inflict(s, "par", f, true); else if (A === "punto_toxico" && chance(30)) await this.inflict(s, "psn", f, true); else if (A === "cuerpo_gelido" && chance(10)) await this.inflict(s, "frz", f, true);
    }
  }
  calc(s, f, mv, eff, hi, avg) {
    const ph = mv.c === "F", crit = !avg && rnd(this.ab(s) === "vista_lince" ? (hi ? 3 : 10) : hi ? 6 : 20) === 0;
    let a = this.stat(s, ph ? 1 : 3), d = this.stat(f, ph ? 2 : 4);
    if (crit) { a = Math.max(a, stats(s.m)[ph ? 1 : 3]); d = Math.min(d, stats(f.m)[ph ? 2 : 4]); }
    let x = Math.floor(Math.floor(Math.floor(2 * s.m.lv / 5 + 2) * mv.p * a / d) / 50) + 2;
    if (this.weather === "sun") x *= mv.t === "fuego" ? 1.5 : mv.t === "agua" ? 0.5 : 1; if (this.weather === "rain") x *= mv.t === "agua" ? 1.5 : mv.t === "fuego" ? 0.5 : 1;
    if (this.types(s).includes(mv.t)) x *= 1.5;
    if (s.m.hp * 3 <= maxHp(s.m) && APURO[this.ab(s)] === mv.t) x *= 1.5;
    if (ph && this.ab(f) === "cuerpo_vapor") x *= 0.75; if (this.ab(f) === "concha_marea" && f.m.hp * 2 <= maxHp(f.m)) x *= 0.7; if (s.v.boost) x *= 1.6; if (s.v.power) x *= 1.5; if (f.v.guard) x *= s.v.power ? 0.25 : 0.4;
    x *= eff * (crit ? 1.5 : 1) * (avg ? 0.92 : (85 + rnd(16)) / 100); return [Math.max(1, Math.floor(x)), crit];
  }
  async statusMove(s, f, mv, fx, id) {
    const T = this.tag(s); let shown = false, ok = false; const show = async () => { if (!shown) { shown = true; await this.ui.anim(s, f, mv); } };
    for (const e of fx) {
      if (e.k === "foe") { await show(); ok = await this.applyBoost(f, e) || ok; }
      else if (e.k === "self") { await show(); ok = await this.applyBoost(s, e, true) || ok; }
      else if (e.k === "heal") { if (s.m.hp >= maxHp(s.m)) { await this.ui.msg("¡Ya tiene la vida completa!"); return; } await show(); await this.cure(s, Math.floor(maxHp(s.m) * (id === "sintesis" && this.weather ? (this.weather === "sun" ? 0.66 : 0.25) : 0.5))); await this.ui.msg(`¡${T} recuperó salud!`); ok = true; }
      else if (e.k === "rest") { if (s.m.hp >= maxHp(s.m)) { await this.ui.msg("¡Pero falló!"); return; } await show(); s.m.st = "slp"; s.m.sc = 3; await this.ui.status(s); await this.cure(s, maxHp(s.m)); await this.ui.msg(`¡${T} se durmió y recuperó toda la salud!`); ok = true; }
      else if (e.k === "protect") { s.v.prot = s.v.prot || 0; if (chance(100 / 2 ** s.v.prot)) { await show(); s.v.protect = true; s.v.prot++; await this.ui.msg(`¡${T} se está protegiendo!`); } else { s.v.prot = 0; await this.ui.msg("¡Pero falló!"); } ok = true; }
      else if (e.k === "weather") { if (this.weather === e.a) { await this.ui.msg("¡Pero falló!"); return; } await show(); this.weather = e.a; this.wt = 5; await this.ui.weather?.(this.weather); await this.ui.msg({ sun: "¡El sol pega fuerte!", rain: "¡Empezó a llover!", hail: "¡Empezó a granizar!" }[e.a]); ok = true; }
      else if (e.k === "leech") { if (f.v.leech || this.types(f).includes("planta")) { await this.ui.msg(`No afecta a ${this.tag(f)}...`); return; } await show(); f.v.leech = true; await this.ui.msg(`¡${this.tag(f)} fue infectado!`); ok = true; }
      else if (e.k === "cnf") { if (f.v.cnf) { await this.ui.msg(`¡${this.tag(f)} ya está confundido!`); return; } await show(); await this.confuse(f); ok = true; }
      else if (STATUS[e.k]) { if (mv.t !== "normal" && !effect(mv.t, this.types(f))) { await this.ui.msg(`No afecta a ${this.tag(f)}...`); return; } if (f.m.st) { await this.ui.msg("¡Pero falló!"); return; } await show(); ok = await this.inflict(f, e.k, s) || ok; }
    }
  }
  async applyBoost(s, e, own) { const [, k, sign, n] = e.a.match(/([a-z]+)([+-])(\d)/); if (e.b && !chance(+e.b)) return false; return this.boost(s, SK[k], +(sign + n), !own, !!e.b); }
  async boost(s, i, n, foe, quiet) {
    if (s.m.hp <= 0) return false;
    if (foe && n < 0 && (this.ab(s) === "cuerpo_puro" || (this.ab(s) === "vista_lince" && i === 6))) { if (!quiet) await this.ui.msg(`¡La habilidad de ${this.tag(s)} lo protege!`); return false; }
    const o = s.sg[i]; s.sg[i] = Math.max(-6, Math.min(6, o + n));
    if (s.sg[i] === o) { if (!quiet) await this.ui.msg(`${SNAME[i]} de ${this.tag(s)} no puede ${n > 0 ? "subir" : "bajar"} más.`); return false; }
    await this.ui.boost?.(s, n); await this.ui.msg(`${SNAME[i]} de ${this.tag(s)} ${n > 0 ? "subió" : "bajó"}${Math.abs(n) > 1 ? " mucho" : ""}.`); return true;
  }
  async confuse(s) { if (s.v.cnf) return; s.v.cnf = 2 + rnd(4); await this.ui.msg(`¡${this.tag(s)} está confundido!`); }
  async inflict(s, k, by, quiet) {
    const t = this.types(s), imm = { brn: ["fuego"], psn: ["veneno", "metal"], tox: ["veneno", "metal"], par: ["electrico"], frz: ["hielo"], slp: [] }[k];
    if (s.m.st || s.m.hp <= 0) return false;
    if (imm.some((x) => t.includes(x)) || (k === "frz" && this.weather === "sun")) { if (!quiet) await this.ui.msg(`No afecta a ${this.tag(s)}...`); return false; }
    s.m.st = k; s.m.sc = k === "slp" ? 2 + rnd(3) : 0; s.v.tox = 0; await this.ui.status(s); await this.ui.msg(`¡${this.tag(s)} ${STATUS[k][2]}!`);
    if (this.ab(s) === "sincronia" && by && k !== "slp" && k !== "frz" && !by.m.st && by !== s) await this.inflict(by, k, null, true);
    return true;
  }
  async damage(s, d) { const a = s.m.hp; s.m.hp = Math.max(0, a - d); await this.ui.hp(s, a, s.m.hp); }
  async cure(s, d) { const a = s.m.hp; s.m.hp = Math.min(maxHp(s.m), a + d); await this.ui.hp(s, a, s.m.hp); }

  // ---------- Fin de turno ----------
  async endTurn() {
    if (this.weather) {
      if (--this.wt <= 0) { await this.ui.msg({ sun: "El sol volvió a la normalidad.", rain: "Dejó de llover.", hail: "Dejó de granizar." }[this.weather]); this.weather = null; await this.ui.weather?.(null); }
      else if (this.weather === "hail") for (const s of this.order()) if (s.m.hp > 0 && !this.types(s).includes("hielo")) { await this.ui.msg(`¡El granizo golpea a ${this.tag(s)}!`); await this.damage(s, Math.max(1, maxHp(s.m) >> 4)); }
      await this.faints(); if (this.result) return;
    }
    for (const s of this.order()) {
      if (s.m.hp <= 0) continue; const M = maxHp(s.m), f = this.other(s);
      if (this.ab(s) === "luz_lunar" && s.m.hp < M) { await this.cure(s, Math.max(1, M >> 4)); await this.ui.msg(`¡${this.tag(s)} junta luz de luna!`, true); }
      if (s.v.leech && f.m.hp > 0) { const d = Math.min(s.m.hp, Math.max(1, M >> 3)); await this.ui.msg(`¡Las drenadoras le quitan energía a ${this.tag(s)}!`); await this.damage(s, d); await this.cure(f, d); }
      if (s.m.hp > 0 && s.m.st === "psn") { await this.ui.msg(`¡El veneno lastima a ${this.tag(s)}!`); await this.damage(s, Math.max(1, M >> 3)); }
      else if (s.m.hp > 0 && s.m.st === "tox") { s.v.tox = (s.v.tox || 0) + 1; await this.ui.msg(`¡El veneno lastima a ${this.tag(s)}!`); await this.damage(s, Math.max(1, Math.floor(M * s.v.tox / 16))); }
      else if (s.m.hp > 0 && s.m.st === "brn") { await this.ui.msg(`¡La quemadura lastima a ${this.tag(s)}!`); await this.damage(s, Math.max(1, M >> 4)); }
      await this.faints(); if (this.result) return;
    }
  }
  async faints() {
    for (const s of [this.e, this.p]) if (s.m.hp <= 0 && !s.v.out) {
      s.v.out = true; s.m.st = null; await this.ui.faint(s); await this.ui.msg(`¡${this.tag(s)} se debilitó!`);
      if (s === this.e) { await this.gainImp(1); await this.gain(s.m); }
    }
    if (this.result) return;
    if (!this.p.party.some((m) => m.hp > 0)) this.result = "lose"; else if (!this.e.party.some((m) => m.hp > 0)) this.result = "win";
  }
  async replace() {
    if (this.e.m.hp <= 0) {
      const i = this.bestFoe();
      if (this.p.m.hp > 0 && this.p.party.filter((m) => m.hp > 0).length > 1) { const k = await this.ui.offerSwitch?.(this, this.e.party[i]); if (k != null && this.p.party[k] !== this.p.m) { await this.ui.recall(this.p); await this.enter(this.p, k); } }
      await this.enter(this.e, i); await this.onEnter(this.e);
    }
    if (this.p.m.hp <= 0) { let i = await this.ui.forceSwitch(this); if (i == null || !(this.p.party[i]?.hp > 0)) i = this.p.party.findIndex((m) => m.hp > 0); await this.enter(this.p, i); await this.onEnter(this.p); }
  }
  async gain(foe) {
    for (const m of [...this.p.party]) {
      const part = this.seen.has(m); if (m.hp <= 0 || m.lv >= 100 || !(part || this.share)) continue;
      const n = Math.max(1, Math.floor(xpYield(foe, m.lv, !!this.trainer) / (part ? 1 : 2))); addEffort(m, foe);
      if (part) await this.ui.msg(`¡${name(m)} ganó ${n} puntos de experiencia!`); await this.giveXp(m, n);
    }
    if (this.share) await this.ui.msg?.("El resto del equipo también ganó experiencia.", true);
    this.seen = new Set([this.p.m].filter((m) => m.hp > 0));
  }
  async giveXp(m, n) {
    m.xp += n; if (m === this.p.m) await this.ui.xp(m);
    while (levelUp(m)) { await this.ui.level(m); await this.ui.msg(`¡${name(m)} subió al nivel ${m.lv}!`); for (const k of movesAt(m)) await learn(this.ui, m, k); if (m === this.p.m) await this.ui.xp(m); m.evoReady = true; }
  }

  // ---------- Objetos y captura ----------
  async useItem(s, a) {
    const it = ITEMS[a.id];
    if (it.u.ball) { await this.throwBall(a.id); return; }
    if (s === this.e) { await this.ui.msg(`¡${this.trainer.name} usó ${it.n}!`); if (it.u.st) { s.m.st = null; await this.ui.status(s); } await this.cure(s, it.u.hp); return; }
    const m = s.party[a.target]; await this.ui.msg(`¡Usaste ${it.n}!`); const h = m.hp, r = applyItem(a.id, m); if (m === s.m) { await this.ui.status(s); await this.ui.hp(s, h, m.hp); }
    await this.ui.msg(r || "No tuvo ningún efecto.");
  }
  /** Probabilidad (0 a 1) de que una cápsula funcione ahora. */
  odds(id) { return this.trainer || this.noCatch ? 0 : Math.min(1, this.catchRate(id) / 255); }
  /** Cuánta vida sacaría un ataque: [mínimo, máximo] en puntos, o null si no hace daño. */
  forecast(s, id, imp) {
    const f = this.other(s), mv = D.moves[id], eff = effect(mv.t, this.types(f)); if (mv.c === "S") return null; if (!eff) return [0, 0]; const b = s.v.boost; s.v.boost = imp; const d = this.calc(s, f, mv, eff, false, true)[0] / 0.92; s.v.boost = b;
    const h = mv.e.map(parse).find((e) => e.k === "multi" || e.k === "hits"), [a, z] = !h ? [1, 1] : h.k === "hits" ? [+h.a, +h.a] : [2, 5]; return [Math.max(1, Math.floor(d * 0.85)) * a, Math.max(1, Math.floor(d)) * z];
  }
  catchRate(id) {
    const f = this.e.m, u = ITEMS[id].u, M = maxHp(f); let b = u.ball; if (u.types && this.types(this.e).some((t) => u.types.includes(t))) b = u.x; if (u.cave && this.cave) b = u.cave;
    return (3 * M - 2 * f.hp) / (3 * M) * sp(f.s).cr * b * ({ slp: 2.5, frz: 2.5, par: 1.5, brn: 1.5, psn: 1.5, tox: 1.5 }[f.st] || 1) * 1.15;
  }
  async throwBall(id) {
    await this.ui.msg(`¡Lanzaste una ${ITEMS[id].n}!`, true);
    if (this.trainer) { await this.ui.ball(id, -1); return this.ui.msg("¡No se roban FreeMon ajenos! ¡No seas ladrón!"); }
    if (this.noCatch) { await this.ui.ball(id, 0); return this.ui.msg("¡Esquivó la cápsula! ¡A este no se lo puede atrapar!"); }
    const a = this.catchRate(id), q = a >= 255 ? 65536 : 65536 * (a / 255) ** 0.25; let k = 0; while (k < 4 && rnd(65536) < q) k++;
    await this.ui.ball(id, k);
    if (k < 4) return this.ui.msg(["¡Uh! ¡Se escapó enseguida!", "¡Parecía que lo tenías!", "¡Casi, casi!", "¡Nooo, faltó tan poco!"][k]);
    this.e.m.ball = id; this.caught = this.e.m; this.result = "catch"; await this.ui.msg(`¡Genial! ¡Atrapaste a ${sp(this.e.m.s).n}!`); await this.gain(this.e.m);
  }

  // ---------- Inteligencia del rival ----------
  bestFoe() {
    const L = this.e.party.map((m, i) => [m, i]).filter(([m]) => m.hp > 0); if (this.ai < 2) return L[0][1];
    const val = ([m]) => Math.max(...m.mv.map((v) => D.moves[v.id].p * effect(D.moves[v.id].t, sp(this.p.m.s).t))) / (1 + Math.max(...sp(this.p.m.s).t.map((t) => effect(t, sp(m.s).t))));
    const last = L.length > 1 ? L.filter(([, i]) => i !== this.e.party.length - 1) : L; return last.sort((a, b) => val(b) - val(a))[0][1];
  }
  foeAction() {
    const s = this.e, f = this.p; if (s.v.charge !== undefined) return { t: "move", i: s.v.charge }; if (s.v.recharge) return { t: "move", i: 0 };
    if (this.potions > 0 && s.m.hp * 4 < maxHp(s.m)) { this.potions--; return { t: "item", id: s.m.lv > 40 ? "pocion_max" : s.m.lv > 25 ? "hiperpocion" : "superpocion" }; }
    const L = s.m.mv.map((v, i) => [i, D.moves[v.id], v.pp]).filter((x) => x[2] > 0); if (!L.length) return { t: "move", i: 0 };
    if (!this.ai && !s.v.power) return { t: "move", i: pick(L)[0] };
    if (s.v.power) { const A = L.filter(([, mv]) => mv.p > 0 && !mv.e.some((e) => /^(boom|charge)/.test(e))); if (A.length) return { t: "move", i: A.map((x) => [x[0], this.score(s, f, x[1])]).sort((x, y) => y[1] - x[1])[0][0] }; }
    const sc = L.map(([i, mv]) => [i, Math.max(0.5, this.score(s, f, mv))]);
    if (this.ai >= 2) { const b = Math.max(...sc.map((x) => x[1])); return { t: "move", i: pick(sc.filter((x) => x[1] >= b * 0.92))[0] }; }
    return { t: "move", i: weighted(sc, (x) => x[1] ** 1.6)[0] };
  }
  score(s, f, mv) {
    const fx = mv.e.map(parse), H = f.m.hp, half = s.m.hp / maxHp(s.m), has = (k) => fx.some((e) => e.k === k);
    if (mv.c !== "S") {
      const eff = effect(mv.t, this.types(f)); if (!eff) return 0; const n = has("multi") ? 3 : has("hits") ? 2 : 1, d = this.calc(s, f, mv, eff, false, true)[0] * n;
      let v = Math.min(1, d / H) * 100 * (mv.a ? mv.a / 100 : 1); if (d >= H) v += 40 + (has("prio") ? 15 : 0); if (has("charge") || has("recharge")) v *= 0.6; if (has("boom")) v *= half < 0.3 ? 0.9 : 0.1; return v;
    }
    let v = 0;
    for (const e of fx) {
      if (e.k === "slp") v += f.m.st ? 0 : 55; else if (e.k === "par" || e.k === "tox") v += f.m.st || !effect(mv.t, this.types(f)) ? 0 : 42; else if (e.k === "psn" || e.k === "brn") v += f.m.st ? 0 : 34; else if (e.k === "cnf") v += f.v.cnf ? 0 : 30;
      else if (e.k === "leech") v += f.v.leech || this.types(f).includes("planta") ? 0 : 40; else if (e.k === "heal" || e.k === "rest") v += half < 0.45 ? 70 : 0; else if (e.k === "protect") v += 6; else if (e.k === "weather") v += this.weather ? 0 : 22;
      else if (e.k === "self" || e.k === "foe") { const [, k, , n] = e.a.match(/([a-z]+)([+-])(\d)/), cur = (e.k === "self" ? s.sg : f.sg)[SK[k]]; v += Math.abs(cur) >= 2 ? 0 : (half > 0.6 ? 16 : 5) * +n; }
    }
    return v;
  }
}

/** Aplica un objeto de curación a una criatura. Devuelve el texto del resultado o null si no sirvió. */
export function applyItem(id, m) {
  const u = ITEMS[id].u, M = maxHp(m), N = name(m);
  if (u.rev) { if (m.hp > 0) return null; m.hp = Math.max(1, Math.floor(M * u.rev)); return `¡${N} se recuperó!`; }
  if (m.hp <= 0) return null;
  if (u.hp) { if (m.hp >= M) return null; const a = m.hp; m.hp = Math.min(M, a + u.hp); return `${N} recuperó ${m.hp - a} PS.`; }
  if (u.st) { if (!u.st.includes(m.st)) return null; m.st = null; m.sc = 0; return `¡${N} se curó!`; }
  if (u.pp) { if (m.mv.every((v) => v.pp >= D.moves[v.id].pp)) return null; for (const v of m.mv) v.pp = Math.min(D.moves[v.id].pp, v.pp + u.pp); return `Los ataques de ${N} recuperaron PP.`; }
  return null;
}
/** Enseña un ataque; si ya tiene cuatro, pregunta cuál olvidar. */
export async function learn(ui, m, k) {
  if (m.mv.some((v) => v.id === k)) return false; const N = name(m), n = D.moves[k].n;
  if (m.mv.length < 4) { m.mv.push(newMove(k)); await ui.jingle?.("nivel"); await ui.msg(`¡${N} aprendió ${n}!`); return true; }
  const i = await ui.forget(m, k); if (i == null || i < 0) { await ui.msg(`${N} no aprendió ${n}.`); return false; }
  await ui.msg(`${N} olvidó ${D.moves[m.mv[i].id].n} y aprendió ${n}.`); m.mv[i] = newMove(k); return true;
}
export { evolution };
