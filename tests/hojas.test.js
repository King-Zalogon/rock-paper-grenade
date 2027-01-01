import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

// Imágenes de mentira: cada pedido queda anotado y se resuelve a mano.
const pedidos = []; globalThis.document = { documentElement: { dataset: {} } };
globalThis.Image = class { set src(s) { pedidos.push({ s, llega: () => this.onload(), falla: () => this.onerror() }); } };
const { G, IMG } = await import("../src/core.js"), { traer, viva } = await import("../src/hojas.js"), { VIVOS } = await import("../src/vivos.js");
const turno = () => new Promise((r) => setTimeout(r, 0));

test("las hojas se piden una sola vez, cuando aparece la criatura", async () => {
  assert.equal(viva("fosquin"), undefined); assert.equal(viva("fosquin"), undefined); assert.equal(viva("nadie"), undefined); assert.deepEqual(pedidos.map((p) => p.s), ["assets/criaturas/fosquin.png"]);
  const t = traer(["fosquin", "nadie"]); pedidos[0].llega(); await t; assert.ok(IMG["criaturas/fosquin"]); assert.equal(viva("fosquin"), VIVOS.fosquin); await traer(["fosquin"]); assert.equal(pedidos.length, 1);
});
test("si una hoja falla o tarda, el juego sigue, y más tarde se vuelve a pedir", async () => {
  pedidos.length = 0; const t = traer(["rizal"]); pedidos[0].falla(); await t; await turno(); assert.equal(viva("rizal"), undefined); assert.equal(pedidos.length, 1, "no insiste en cada cuadro");
  const ya = Date.now; Date.now = () => ya() + 9000; try { assert.equal(viva("rizal"), undefined); } finally { Date.now = ya; } assert.equal(pedidos.length, 2); pedidos[1].llega(); await turno(); assert.equal(viva("rizal"), VIVOS.rizal);
  await traer(["brotopo"], 5); assert.equal(viva("brotopo"), undefined); // lenta: no espera más que lo pedido
  G.nodraw = true; const n = pedidos.length; viva("montejon"); await traer(["montejon"]); G.nodraw = false; assert.equal(pedidos.length, n);
});
