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
