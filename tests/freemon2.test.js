// Que el guion y los mapas de FreeMon 2 digan lo mismo: todo lo que un mapa nombra existe en la historia, y al revés.
import { test } from "node:test"; import assert from "node:assert/strict"; import { readFileSync } from "node:fs";
const lee = (f) => readFileSync(new URL("../" + f, import.meta.url), "utf8"), M = JSON.parse(lee("freemon2/data/maps.json")), story = lee("freemon2/src/story.js"), escena = lee("src/escena.js"), enc = lee("freemon2/src/encargos.js"), casos = lee("freemon2/src/casos.js"), ganchos = lee("freemon2/src/ganchos.js"), cosas = lee("freemon2/src/cosas-tabla.js");
const np = Object.entries(M).flatMap(([id, m]) => (m.np || []).map((n) => [id, n])), all = [...np, ...Object.entries(M).flatMap(([id, m]) => (m.tg || []).map((t) => [id, t]))];
const define = (s, k) => new RegExp(`(^|[\\s,{])(async )?${k}(\\(|:)`, "m").test(s);

test("cada guion que nombran los mapas existe", () => {
  const falta = new Set(); for (const [id, n] of all) { const k = n.sc; if (!k) continue; if (k.startsWith("enc_")) { if (!define(enc, k.slice(4))) falta.add(`${id}: ${k}`); } else if (!/^luz[1-8]$/.test(k) && !define(story, k) && !define(escena, k)) falta.add(`${id}: ${k}`); }
  assert.deepEqual([...falta], []);
});
test("cada condición de los mapas depende de algo que la historia enciende", () => {
  const set = new Set([...(story + casos + enc).matchAll(/setFlag\("(\w+)"/g)].map((m) => m[1])), ok = (f) => set.has(f) || /^(m[1-8]|c[1-9]_(ini|v|fin|1|2)|cero_(ini|fin)|k[1-8]|e[1-3]|(sol|lun|dro|alb)_ok|p\d[abc])$/.test(f), mal = new Set();
  for (const [id, n] of all) for (const t of (n.q || "").split(/[ |]/).filter(Boolean)) { const f = t.replace(/^!/, ""); if (!/^luz(>=|<)\d$/.test(f) && !ok(f)) mal.add(`${id}: ${t}`); }
  assert.deepEqual([...mal], []);
});
test("cada pista está en un mapa y en su caso", () => {
  const enMapa = new Set(np.filter(([, n]) => n.p).map(([, n]) => n.p)), enCaso = new Set(); for (const l of casos.split("\n  ")) { const k = l.match(/^(\d): \{/)?.[1]; if (k) var act = k; const p = l.match(/^  pistas: \{(.*)\},$/)?.[1]; if (p) for (const m of p.matchAll(/(?:^ |\], )([abc]): \[/g)) enCaso.add(act + m[1]); }
  assert.deepEqual([...enCaso].sort(), [...enMapa].sort()); assert.ok(enMapa.size >= 17);
});
test("cada cosa que cambia tiene dibujo", () => { const mal = new Set(np.filter(([, n]) => n.s === "*cosa" && !new RegExp(`(^|[\\s,{])${n.k}(\\(|:)`, "m").test(ganchos + cosas)).map(([id, n]) => `${id}: ${n.k}`)); assert.deepEqual([...mal], []); });
test("las dos partidas se guardan aparte", () => { const c = (s) => s.match(/clave: "([^"]+)"/)[1]; assert.notEqual(c(lee("src/juego.js")), c(lee("freemon2/src/juego.js"))); });

// ---------- Criaturas propias: se arma el juego en una carpeta temporal y se prueba como lo recibe quien juega ----------
import { execFileSync } from "node:child_process"; import { mkdtempSync } from "node:fs"; import { tmpdir } from "node:os"; import { join } from "node:path"; import { fileURLToPath, pathToFileURL } from "node:url";
const dir = join(mkdtempSync(join(tmpdir(), "freemon2-")), "juego"); execFileSync("python3", [fileURLToPath(new URL("../tools/juntar.py", import.meta.url)), "freemon2", dir]);
const trae = (f) => import(pathToFileURL(join(dir, "src", f)).href), dato = (f) => JSON.parse(readFileSync(join(dir, "data", f + ".json"), "utf8"));
const { D, ABILITIES, TYPE_IDS, effect, setData } = await trae("data.js"), { makeMon, evolution, stats } = await trae("mon.js"), { Battle } = await trae("battle.js"), { G } = await trae("core.js"), luna = await trae("luna.js"), { JUEGO } = await trae("juego.js"), { migrate } = await trae("state.js"), { jugar } = await trae("ganchos.js");
setData({ species: dato("species"), moves: dato("moves"), rigs: dato("rigs") });
test("las criaturas propias están completas", () => {
  assert.equal(D.species.length, 162); D.species.forEach((s, i) => { assert.equal(s.no, i + 1); assert.ok(D.rigs[s.id], s.id); assert.ok(ABILITIES[s.ab], s.id); for (const t of s.t) assert.ok(TYPE_IDS.includes(t), s.id); for (const [, k] of s.ls) assert.ok(D.moves[k], `${s.id}: ${k}`); for (const e of s.evo) assert.ok(D.byId[e.to], s.id); });
  const png = readFileSync(join(dir, "assets/monsters.png")); assert.ok(png.readUInt32BE(20) >= Math.ceil(162 / 16) * 128);
});
test("bestia, máquina y espíritu se ganan en ronda", () => { for (const [a, b] of [["bestia", "maquina"], ["maquina", "espiritu"], ["espiritu", "bestia"]]) { assert.equal(effect(a, [b]), 2); assert.equal(effect(b, [a]), 0.5); } });
test("los iniciales no evolucionan pero crecen", () => { for (const id of ["rumblet", "coglet", "wispurr"]) { assert.deepEqual(D.byId[id].evo, []); const t = (lv) => stats(makeMon(id, lv, { iv: 15, na: 0 })).reduce((a, b) => a + b), f = (lv) => stats(makeMon("fogarron", lv, { iv: 15, na: 0 })).reduce((a, b) => a + b); assert.ok(t(8) < f(8) * 0.92); assert.ok(t(40) > f(40) * 0.97); } });
test("Selenewt tiene dos caminos", () => {
  assert.ok(luna.brillo(luna.fase(Date.UTC(2024, 0, 25, 18))) > 0.99, "luna llena del 25/1/2024"); assert.ok(luna.brillo(luna.fase(Date.UTC(2024, 3, 8, 18))) < 0.01, "eclipse solar del 8/4/2024");
  const m = makeMon("selenewt", 26), chico = makeMon("selenewt", 25); assert.equal(evolution(m), null); assert.equal(evolution(m, "caracola"), "selenautilus"); assert.equal(evolution(chico, "caracola"), null);
  G.S = { time: 0 }; G.hour = 12; jugar(m, "Lu"); jugar(m, "Lu"); assert.equal(m.vin, 1, "jugar sin pausa no suma"); G.hour = 23; for (let i = 1; i < 6; i++) { G.S.time += 60; jugar(m, "Lu"); jugar(chico, "Bi"); } assert.equal(evolution(m), "selenutria"); assert.equal(m.evoReady, 1); assert.equal(evolution(chico), null); assert.equal(chico.evoReady, undefined); delete G.hour;
});
test("las partidas con Plenewt y Novinewt siguen", () => {
  const v = (s, hp) => ({ ...makeMon("selenewt", 40), s, hp, nick: "Lu" }), s = migrate({ v: 1, juego: "freemon2", map: "oficina", party: [v("plenewt", 999), v("novinewt", 0)], boxes: [[v("novinewt", 20)]], dex: { seen: { plenewt: 2 }, own: { plenewt: 1, novinewt: 1 } } });
  assert.deepEqual(s.party.map((m) => m.s), ["selenautilus", "selenutria"]); assert.equal(s.party[0].hp, stats(s.party[0])[0]); assert.equal(s.party[1].hp, 0); assert.equal(s.party[0].nick, "Lu"); assert.equal(s.boxes[0][0].s, "selenutria"); assert.deepEqual(s.dex, { seen: { selenautilus: 2 }, own: { selenautilus: 1, selenutria: 1 } });
});
test("combates al azar con las criaturas nuevas terminan bien", async () => {
  const L = D.species.slice(151).map((s) => s.id); for (let i = 0; i < 120; i++) { const a = makeMon(L[i % L.length], 40), b = makeMon(L[(i * 7 + 3) % L.length], 40), B = new Battle({ party: [a], foes: [b], ai: 1, trainer: { name: "x" }, ui: new Proxy({}, { get: (_, k) => k === "then" ? undefined : k === "choose" ? async () => ({ t: "move", i: i % a.mv.length }) : async () => null }) }); assert.ok(["win", "lose"].includes(await B.run())); }
});
test("los iniciales tienen su caminata: cuatro direcciones de cinco cuadros", () => {
  const A = JUEGO.andar, png = readFileSync(join(dir, `assets/${A.hoja}.png`)); assert.ok(JUEGO.imagenes.includes(A.hoja)); for (const id of ["rumblet", "coglet", "wispurr"]) assert.ok(A.ids.includes(id), id); for (const id of [...A.ids, ...A.flotan]) assert.ok(D.byId[id], id);
  assert.equal(png.readUInt32BE(16), 5 * 64); assert.equal(png.readUInt32BE(20), A.ids.length * 4 * 64);
  const orden = readFileSync(new URL("../freemon2/criaturas.py", import.meta.url), "utf8").match(/ANDAR, PASO = dict\((.*?)\)/)[1]; assert.deepEqual([...orden.matchAll(/(\w+)=/g)].map((m) => m[1]), A.ids, "mismo orden que la hoja");
});
test("la compañera sigue de cerca y sin saltos", async () => {
  const { Vida } = await trae("vida.js"), v = new Vida({}); v.step("r"); v.k = 1; let antes = v.pos();
  for (const d of "rrddlluu") { v.step(d); for (let i = 0; i <= 16; i++) { v.k = i / 16; const p = v.pos(); assert.ok(Math.hypot(p[0] - antes[0], p[1] - antes[1]) < 2, `${d} ${i}`); assert.ok(Math.hypot(...p) <= 16.01); antes = p; } }
  v.step("u"); assert.equal(v.face, "u"); v.step("l"); assert.equal(v.face, "u", "dobla recién donde dobló quien juega"); v.step("l"); assert.equal(v.face, "l");
});
test("volver a hablar con quien ya te dio su regalo no rompe el juego", async () => {
  const { once } = await trae("escena.js"), { newGame } = await trae("state.js"); G.S = newGame("Leo", "Bruno", "chico"); G.S.flags.beto2 = 1;
  await once("beto2", "Tomá.", "hiperpocion", 2); assert.equal(G.S.bag.hiperpocion, undefined);
});
test("toda sala con rejas o piedras sabe a qué entrada volver", async () => {
  const { World } = await trae("world.js"), antes = D.maps;
  for (const f of ["data/maps.json", "freemon2/data/maps.json"]) { D.maps = JSON.parse(lee(f)); for (const [id, m] of Object.entries(D.maps)) if ((m.np || []).some((n) => n.s === "*bocha" || n.s === "*barrera")) { const e = World.prototype.entrada.call({ S: { map: id }, m }); assert.ok(Number.isInteger(e?.[0]) && Number.isInteger(e[1]), id); } }
  D.maps = antes;
});
