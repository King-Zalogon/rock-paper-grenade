import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";

test("toda imagen que se dibuja está en la lista de carga y en assets", () => {
  const root = new URL("../", import.meta.url), code = readdirSync(new URL("src/", root)).map((f) => [f, readFileSync(new URL(`src/${f}`, root), "utf8")]);
  const list = code.find(([f]) => f === "core.js")[1].match(/P = \[([^\]]+)\]/)[1].match(/"\w+"/g).map((s) => s.slice(1, -1));
  for (const f of list) assert.ok(existsSync(new URL(`assets/${f}.png`, root)), `falta assets/${f}.png`);
  for (const [f, t] of code) for (const [, n] of t.matchAll(/\bIMG\.(\w+)/g)) assert.ok(list.includes(n), `${f} dibuja IMG.${n}, que no se carga`);
});
