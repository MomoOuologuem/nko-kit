// Loads the built package the way users do, through its "exports" map:
// with import (ESM) and with require (CommonJS). Run after `npm run build`.
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const esm = await import("nko-kit");
const cjs = require("nko-kit");

const nko = "ߒߞߏ"; // ߒߞߏ
for (const [how, kit] of [["import", esm], ["require", cjs]]) {
  assert.equal(kit.toLatin(nko), "nko", how);
  assert.equal(kit.toNko("bolo", { elideVowels: true }), "ߓߟߏ", how);
  assert.equal(kit.searchKey(nko), "nko", how);
  assert.equal(kit.textDirection(nko), "rtl", how);
  assert.deepEqual(Object.keys(kit).sort(), Object.keys(esm).sort(), how);
}
console.log(`dist OK: ${Object.keys(esm).length} exports through import and require`);
