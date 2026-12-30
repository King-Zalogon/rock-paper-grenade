// Partida: estado, mochila, equipo, cajas y guardado.
import { D, itemInfo, sp } from "./data.js";
import { G } from "./core.js";
import { heal, maxHp, rnd } from "./mon.js";
import { JUEGO } from "./juego.js";
import { fetchCloud, pushCloud } from "./nube.js";

export const BOX = 30, BOXES = 14;
export const GYMS = ["Raíz", "Marea", "Chispa", "Pétalo", "Niebla", "Yunque", "Copo", "Estrella"];

export function newGame(name, rival, g) {
  return {
    v: 1, name, rival, g, id: 10000 + rnd(50000), juego: JUEGO.id, ...JUEGO.inicio, door: [...JUEGO.inicio.door], heal: null, money: 3000, bag: { pocion: 2 }, party: [], boxes: Array.from({ length: BOXES }, () => []),
    dex: { seen: {}, own: {} }, flags: {}, visited: {}, time: 0, steps: 0, rep: 0, care: null, enc: {}, fama: [], opts: { txt: 1, fx: 1, sw: 1, vel: 0, guia: 1, mus: 0.5, sfx: 0.6, share: 1 },
  };
}
export const flag = (k) => !!G.S.flags[k];
/** Qué se eligió en una decisión de la historia (1, 2 o undefined). */
export const picked = (k) => G.S.flags[k];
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
const store = { get: () => { try { return localStorage.getItem(JUEGO.clave) ?? mem; } catch { return mem; } }, set: (v) => { mem = v; try { localStorage.setItem(JUEGO.clave, v); return true; } catch { return false; } } };
export function save() { G.S.at = Date.now(); const t = JSON.stringify(G.S); pushCloud(t); return store.set(t); }
// Partidas de la primera versión: especies que ya no están y quién ocupa su lugar
const CAMBIOS = Object.fromEntries(`brotopo:anoleaf,gectile montejon:velocitile guijin:aardorn,stonifly,slichen,flummby monolito:aardart,cocrune,runesquito,glombroc,conglolem,flummack vamporm:katapill dracune:katacoon saltavolt:bugnin,apeoro grillin:tumbleworm,tetrchimp voltala:tumblebee,windeye vivipere:snaki vivisource:snokari bambu:capiti,teddisun,squabbit bosquen:capinyah,yamada,rabbitosaur,boxali eco:pickoon,fruitera,cackleen cavernal:raccscal,megafruitera,spectera,brumi,bewhich pual:lambert,tumblequill,hoodoll cardon:legko,moloch,tumbledillo,dandylion,wolololl coralin:budaye,turnipper cervarrecife:bamboon,frondly,beenstalker copin:shybulb,helipi catedralga:narcileaf,coppi,parappi orqui:trapsnap,rosarin,marvillar floraculo:sapsnap,toxiris,ninjasmine,marvantis mechin:cowpignon,sheye nimbel:chibiro,bumbulus,dandicub,hoarse chispana:joulraton,pythwire boltnu:nut exclawvate:bolt,arthrobolt selket:pawsand selmatek:knightsand,bishosand,rooksand pizcar:scarlant granitojo:shull,myrmison,dune_pincher brumol:nostray,jelillow,weedsea,cairfrey abisal:shnark,bedoo,manosting,possessun minabismo:shrab squink:skwib hectapod:octabode velin:gupphish tajamar:gupphire,golnagi,rhinocarpe fosilin:uglip,coleorus,lesmagu zumil:fancair tronarca:sockeserp tronero:nimbulex,equill,hoarseshoo garbita:foxfire candilza:vulpyre carboncho:furnursus,ruffalo volcazan:statursus,coaldiak banvengeance:wendigger templuga:weedlantis,shelagu,crustagu noctula:uneye noctalo:lendos banling:potturmeist bansaken:potturney memnomnom:eyenemy miaownolith:eyesore pantherafira:babysnitch criniotherme:baddrscratch hissiorite:masknake nevin:cohldrabi glaciarca:lettice,frostuce houndice:wolffsky grimachin:cataspike,puparmor tigrock:weavifly waysprite:merlicun angesnow:firomenis caper:medipup crankus:doctsky jemuar:askylpaws,erythroskyte metesaur:carcharock seraphice:tornicane lunaria:altie,lunight solumbre:mingdyn albaluna:yiinaang`.split(" ").flatMap((x) => { const [a, L] = x.split(":"); return L.split(",").map((o) => [o, a]); }));
/** Especies que cambiaron de identidad: conservan nivel, ataques, apodo y vida. */
function renombrar(s, C) {
  const fix = (m) => { if (!m || !C[m.s]) return; m.s = C[m.s]; m.hp = Math.min(m.hp, maxHp(m)); };
  s.party.forEach(fix); (s.boxes || []).forEach((b) => b.forEach(fix)); fix(s.care); for (const f of s.fama || []) for (const m of f.p) m[0] = C[m[0]] || m[0];
  for (const k of ["seen", "own"]) { const d = s.dex?.[k] || {}; for (const o in C) if (d[o]) { d[C[o]] = Math.max(d[C[o]] || 0, d[o]); delete d[o]; } } return s;
}
/** Actualiza una partida vieja para que siga andando. */
export function migrate(s) {
  if (!s || s.v !== 1 || !Array.isArray(s.party)) return s; if (JUEGO.id !== "freemon") return renombrar(s, JUEGO.cambios); const fix = (m) => { if (!m) return; if (CAMBIOS[m.s]) { m.s = CAMBIOS[m.s]; m.mv = m.mv.filter((v) => D.moves[v.id]); if (!m.mv.length) m.mv = [{ id: sp(m.s).ls[0][1], pp: 20 }]; m.hp = m.hp > 0 ? Math.min(m.hp, maxHp(m)) : 0; } };
  s.party.forEach(fix); (s.boxes || []).forEach((b) => b.forEach(fix)); fix(s.care); if (CAMBIOS[s.starter]) s.starter = CAMBIOS[s.starter]; else if (s.starter && !["brotopo", "fosquin", "rizal"].includes(s.starter)) s.starter = { agnite: "fosquin", kroki: "rizal" }[s.starter] || "fosquin";
  for (const k of ["seen", "own"]) for (const o of Object.keys(s.dex?.[k] || {})) { const n = CAMBIOS[o]; if (n) s.dex[k][n] = Math.max(s.dex[k][n] || 0, s.dex[k][o]); if (!sp(o)) delete s.dex[k][o]; }
  for (const f of s.fama || []) for (const m of f.p) m[0] = CAMBIOS[m[0]] || m[0]; s.enc ||= {}; s.opts.guia ??= 1; s.opts.vel ??= 0; return s;
}
export function valid(s) { return s && s.v === 1 && (s.juego || "freemon") === JUEGO.id && Array.isArray(s.party) && D.maps[s.map] && s.party.every((m) => sp(m.s) && m.mv.every((v) => D.moves[v.id])); }
export function load() { try { const s = migrate(JSON.parse(store.get())); return valid(s) ? s : null; } catch { return null; } }
/** Trae la partida de la nube si es más nueva que la de este dispositivo. */
export async function syncCloud() { const t = await fetchCloud(); if (!t) return; try { const s = migrate(JSON.parse(t)), own = load(); if (valid(s) && (s.at || 0) > (own?.at || 0)) store.set(JSON.stringify(s)); } catch { /* copia ilegible: se ignora */ } }
export const exportCode = () => btoa(unescape(encodeURIComponent(JSON.stringify(G.S))));
export function importCode(t) { try { const s = migrate(JSON.parse(decodeURIComponent(escape(atob(t.trim()))))); return valid(s) ? s : null; } catch { return null; } }
export const clock = (s = G.S.time) => `${Math.floor(s / 3600)}:${String(Math.floor(s / 60) % 60).padStart(2, "0")}`;
