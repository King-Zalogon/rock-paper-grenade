import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { D, ITEMS, TYPE_IDS, ABILITIES, effect, setData } from "../src/data.js";
import { Battle, nullUI } from "../src/battle.js";
import { R, evolution, makeMon, maxHp, levelUp, stats, xpFor } from "../src/mon.js";

const J = (n) => JSON.parse(readFileSync(new URL(`../data/${n}.json`, import.meta.url)));
setData({ species: J("species"), moves: J("moves"), tms: J("tms"), maps: J("maps"), meta: J("meta") });
const seed = (a) => { R.f = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const botUI = (o = {}) => new Proxy(o, { get: (t, k) => t[k] || (k === "choose" ? async (b) => ({ t: "move", i: best(b) }) : k === "then" ? undefined : async () => null) });
const best = (b) => b.p.m.mv.map((v, i) => [i, v.pp > 0 ? b.score(b.p, b.e, D.moves[v.id]) : -1]).sort((x, y) => y[1] - x[1])[0][0];

test("los datos son coherentes", () => {
  for (const s of D.species) {
    assert.ok(ABILITIES[s.ab], s.id); assert.equal(s.st.length, 6); for (const t of s.t) assert.ok(TYPE_IDS.includes(t));
    for (const [, m] of s.ls) assert.ok(D.moves[m], `${s.id} ${m}`); for (const m of s.tm) assert.ok(D.tms.includes(m)); for (const e of s.evo) { assert.ok(D.byId[e.to]); if (e.item) assert.ok(ITEMS[e.item]); }
    assert.ok(makeMon(s.id, 5).mv.some((v) => D.moves[v.id].p > 0), `${s.id} sin ataque a nivel 5`);
  }
  for (const m of Object.values(D.moves)) { assert.ok(TYPE_IDS.includes(m.t)); assert.ok(D.meta.anims[m.an], m.an); }
  for (const i of Object.keys(ITEMS)) assert.ok(D.meta.items.includes(i), i);
});
test("tabla de tipos", () => { assert.equal(effect("agua", ["fuego"]), 2); assert.equal(effect("electrico", ["tierra"]), 0); assert.equal(effect("planta", ["agua", "tierra"]), 4); });
test("experiencia y evolución", () => { const m = makeMon("fosquin", 21); m.xp = xpFor(D.byId.fosquin.g, 22); assert.ok(levelUp(m)); assert.equal(evolution(m), "fogarron"); assert.ok(m.hp === maxHp(m)); });
test("las criaturas visibles son un poco más fuertes", () => {
  seed(5); for (const s of D.species) for (const lv of [5, 50]) { const o = { iv: 15, na: 0 }, a = stats(makeMon(s.id, lv, o)), v = makeMon(s.id, lv, { ...o, vigor: 1 }), b = stats(v); assert.equal(v.hp, b[0]); a.forEach((n, i) => assert.ok(b[i] > n && b[i] <= n * 1.05 + 1, `${s.id} ${n} ${b[i]}`)); }
});
test("400 combates al azar terminan y dejan estados válidos", async () => {
  seed(7); const ids = D.species.map((s) => s.id), res = {};
  for (let i = 0; i < 400; i++) {
    const lv = 5 + (i % 60), team = (n) => Array.from({ length: n }, () => makeMon(ids[Math.floor(R.f() * ids.length)], lv));
    const party = team(3), b = new Battle({ party, foes: team(3), trainer: { name: "Test" }, ai: i % 3, share: true, potions: i % 2, ui: botUI() }), r = await b.run(); res[r] = (res[r] || 0) + 1;
    assert.ok(["win", "lose"].includes(r)); assert.ok(b.turn < 400, "combate eterno"); for (const m of party) { assert.ok(m.hp >= 0 && m.hp <= maxHp(m)); assert.ok(m.mv.length <= 4 && m.mv.every((v) => v.pp >= 0)); }
  }
  assert.ok(res.win > 120 && res.lose > 60, JSON.stringify(res));
});
test("captura: más fácil con poca vida", async () => {
  seed(3); const rate = async (hp) => { let n = 0; for (let i = 0; i < 300; i++) { const w = makeMon("elofly", 4); w.hp = Math.max(1, Math.floor(w.hp * hp)); const b = new Battle({ party: [makeMon("kroki", 5)], foes: [w], ui: botUI({ choose: async () => ({ t: "item", id: "capsula" }) }) }); b.e.m = w; b.p.m = b.p.party[0]; await b.throwBall("capsula"); n += b.result === "catch"; } return n / 300; };
  const a = await rate(1), c = await rate(0.1); assert.ok(a > 0.2 && c > a, `${a} ${c}`); void nullUI;
});
