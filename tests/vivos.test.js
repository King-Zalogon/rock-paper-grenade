import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { VIVOS } from "../src/vivos.js";

test("las criaturas con dibujos propios existen y su hoja tiene la medida que espera el juego", () => {
  const lee = (f) => readFileSync(new URL(`../${f}`, import.meta.url)), especies = new Set(JSON.parse(lee("data/species.json")).map((s) => s.id));
  for (const [id, v] of Object.entries(VIVOS)) {
    assert.ok(especies.has(id), id); const png = lee(`assets/criaturas/${id}.png`); assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [704, 1312], id);
    assert.equal(v.y0.length, 2); assert.ok(v.z > 1 && v.z < 3, id); for (const p of [...v.frente, ...v.atras]) assert.ok("FOCTPAH".includes(p[0]) && p.length === 6, id);
  }
  const n = Object.keys(VIVOS).length, png = lee("assets/minivivas.png"); assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [896, Math.ceil(n / 16) * 56]);
});
