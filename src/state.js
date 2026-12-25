// Partida: estado, mochila, equipo, cajas y guardado.
import { D, itemInfo, sp } from "./data.js";
import { G } from "./core.js";
import { heal, rnd } from "./mon.js";
import { fetchCloud, pushCloud } from "./nube.js";

const KEY = "freemon.partida";
export const BOX = 30, BOXES = 14;
export const GYMS = ["Raíz", "Marea", "Chispa", "Pétalo", "Niebla", "Yunque", "Copo", "Estrella"];

export function newGame(name, rival, g) {
  return {
    v: 1, name, rival, g, id: 10000 + rnd(50000), map: "cuarto", x: 4, y: 5, d: 0, door: ["albor", 6, 8], heal: null, money: 3000, bag: { pocion: 2 }, party: [], boxes: Array.from({ length: BOXES }, () => []),
    dex: { seen: {}, own: {} }, flags: {}, visited: {}, time: 0, steps: 0, rep: 0, care: null, fama: [], opts: { txt: 1, fx: 1, sw: 1, mus: 0.5, sfx: 0.6, share: 1 },
  };
}
export const flag = (k) => !!G.S.flags[k];
export const setFlag = (k, v = 1) => { G.S.flags[k] = v; };
export const badges = () => [1, 2, 3, 4, 5, 6, 7, 8].filter((i) => G.S.flags["m" + i]).length;
export const has = (id) => (G.S.bag[id] || 0) > 0;
export function give(id, n = 1) { G.S.bag[id] = Math.min(999, (G.S.bag[id] || 0) + n); }
export function take(id, n = 1) { const v = (G.S.bag[id] || 0) - n; if (v > 0) G.S.bag[id] = v; else delete G.S.bag[id]; }
export const pocket = (k) => Object.keys(G.S.bag).filter((i) => itemInfo(i)?.k === k);
export const healAll = () => G.S.party.forEach(heal);
export const alive = () => G.S.party.some((m) => m.hp > 0);

/** Suma una criatura al equipo o, si está lleno, a la primera caja libre. Devuelve el número de caja (0 = equipo). */
export function addMon(m) {
  const S = G.S; m.ot ||= S.name; S.dex.seen[m.s] = 2; S.dex.own[m.s] = 1; if (S.party.length < 6) { S.party.push(m); return 0; }
  const i = S.boxes.findIndex((b) => b.length < BOX); if (i < 0) return -1; heal(m); S.boxes[i].push(m); return i + 1;
}

let mem = null;
const store = { get: () => { try { return localStorage.getItem(KEY) ?? mem; } catch { return mem; } }, set: (v) => { mem = v; try { localStorage.setItem(KEY, v); return true; } catch { return false; } } };
export function save() { G.S.at = Date.now(); const t = JSON.stringify(G.S); pushCloud(t); return store.set(t); }
export function valid(s) { return s && s.v === 1 && Array.isArray(s.party) && D.maps[s.map] && s.party.every((m) => sp(m.s) && m.mv.every((v) => D.moves[v.id])); }
export function load() { try { const s = JSON.parse(store.get()); return valid(s) ? s : null; } catch { return null; } }
/** Trae la partida de la nube si es más nueva que la de este dispositivo. */
export async function syncCloud() { const t = await fetchCloud(); if (!t) return; try { const s = JSON.parse(t), own = load(); if (valid(s) && (s.at || 0) > (own?.at || 0)) store.set(t); } catch { /* copia ilegible: se ignora */ } }
export const exportCode = () => btoa(unescape(encodeURIComponent(JSON.stringify(G.S))));
export function importCode(t) { try { const s = JSON.parse(decodeURIComponent(escape(atob(t.trim())))); return valid(s) ? s : null; } catch { return null; } }
export const clock = (s = G.S.time) => `${Math.floor(s / 3600)}:${String(Math.floor(s / 60) % 60).padStart(2, "0")}`;
