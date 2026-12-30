import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";

// Misma cuenta que tools/version.py: si falla, correr `python3 tools/version.py`.
test("index.html lleva la versión de los archivos actuales", () => {
  const root = new URL("../", import.meta.url), files = ["css", "src", "data", "assets", "assets/music", "assets/criaturas"].flatMap((d) => readdirSync(new URL(`${d}/`, root), { withFileTypes: true }).filter((f) => f.isFile()).map((f) => `${d}/${f.name}`)).sort();
  const h = createHash("sha256"); for (const f of files) { h.update(f.split("/").pop() + "\0"); h.update(readFileSync(new URL(f, root))); }
  const v = h.digest("hex").slice(0, 10), page = readFileSync(new URL("index.html", root), "utf8");
  assert.ok(page.includes(`data-v="${v}"`) && page.includes(`src/main.js?v=${v}`) && page.includes(`css/style.css?v=${v}`));
  for (const f of files.filter((f) => /^src\/.*\.js$/.test(f))) assert.ok(page.includes(`"./${f}":"./${f}?v=${v}"`), f);
});
