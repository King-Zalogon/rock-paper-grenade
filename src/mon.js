// Criaturas: creación, características, experiencia, ataques y evolución.
import { D, NATURES, sp } from "./data.js";
import { JUEGO } from "./juego.js";

export const R = { f: Math.random };
export const rnd = (n) => Math.floor(R.f() * n);
export const pick = (a) => a[rnd(a.length)];
export const chance = (p) => R.f() * 100 < p;
export function weighted(list, w = (x) => x[1]) { let t = R.f() * list.reduce((s, x) => s + w(x), 0); return list.find((x) => (t -= w(x)) < 0) || list[0]; }

export const xpFor = (g, l) => l <= 1 ? 0 : g === "lento" ? Math.floor(1.25 * l ** 3) : l ** 3;

export function makeMon(id, lv, o = {}) {
  const m = {
    s: id, lv, xp: xpFor(sp(id).g, lv), iv: Array.from({ length: 6 }, () => o.iv ?? (o.vigor ? 12 + rnd(20) : rnd(32))), ev: [0, 0, 0, 0, 0, 0], na: o.na ?? rnd(NATURES.length),
    sh: o.sh ?? (rnd(512) === 0 ? 1 : 0), pid: rnd(65536), st: null, sc: 0, mv: [], nick: o.nick || "", ball: o.ball || "capsula", ot: o.ot || "",
  };
  if (o.vigor) m.vg = 1;
  const known = sp(id).ls.filter(([l]) => l <= lv).map(([, k]) => k);
  m.mv = (o.mv || [...new Set(known.reverse())].slice(0, 4).reverse()).map(newMove);
  m.hp = stats(m)[0]; return m;
}
export const newMove = (id) => ({ id, pp: D.moves[id].pp });
export const name = (m) => m.nick || sp(m.s).n;

/** Las criaturas que andan a la vista tienen vigor: un 5 % más en todo (al menos 1 punto), también después de atraparlas. */
export const VIGOR = 1.05;
export function stats(m) {
  const e = sp(m.s), [, up, dn] = NATURES[m.na], g = e.crece, k = g ? g[2] + (1 - g[2]) * Math.max(0, Math.min(1, (m.lv - g[0]) / (g[1] - g[0]))) : 1, b = g ? e.st.map((v) => v * k) : e.st; // `crece`: especies sin evolución que se fortalecen de a poco
  const vg = (v) => m.vg ? Math.ceil(v * VIGOR) : v;
  return b.map((v, i) => {
    const c = Math.floor((2 * v + m.iv[i] + Math.floor(m.ev[i] / 4)) * m.lv / 100);
    return vg(i === 0 ? c + m.lv + 10 : Math.floor((c + 5) * (up === i ? 1.1 : dn === i ? 0.9 : 1)));
  });
}
export const maxHp = (m) => stats(m)[0];
export function heal(m) { m.hp = maxHp(m); m.st = null; m.sc = 0; for (const v of m.mv) v.pp = D.moves[v.id].pp; }

/** Suma puntos de esfuerzo según la especie derrotada: su mejor característica. */
export function addEffort(m, foe) {
  const b = sp(foe.s).st, i = b.indexOf(Math.max(...b)), n = b[i] >= 100 ? 3 : b[i] >= 75 ? 2 : 1;
  const t = m.ev.reduce((a, c) => a + c, 0); m.ev[i] = Math.min(252, m.ev[i] + Math.max(0, Math.min(n, 510 - t)));
}
export function xpYield(foe, lv, trainer) {
  const b = sp(foe.s).xp * foe.lv / 5 * (trainer ? 1.9 : 1.2);
  return Math.max(1, Math.floor(b * ((2 * foe.lv + 10) / (foe.lv + lv + 10)) ** 2.5) + 1);
}
/** Sube de nivel si la experiencia alcanza. Devuelve true si subió uno. */
export function levelUp(m) {
  if (m.lv >= 100 || m.xp < xpFor(sp(m.s).g, m.lv + 1)) return false;
  const a = maxHp(m); m.lv++; if (m.hp > 0) m.hp += maxHp(m) - a; return true;
}
export const movesAt = (m, lv = m.lv) => sp(m.s).ls.filter(([l, k]) => l === lv && !m.mv.some((v) => v.id === k)).map(([, k]) => k);

export function evolution(m, item) {
  const L = (sp(m.s).evo || []).filter((e) => (item ? e.item === item && m.lv >= (e.min || 0) : e.lv && m.lv >= e.lv) && (!e.si || JUEGO.condicion(e.si, m)));
  return L.length ? L[item ? 0 : m.pid % L.length].to : null;
}
export function evolve(m, to) { const a = maxHp(m); m.s = to; if (m.hp > 0) m.hp += maxHp(m) - a; }
export const gender = (m) => m.pid & 1 ? "♀" : "♂";
