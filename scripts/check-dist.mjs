// Loads the built package the way users do, through its "exports" map:
// with import (ESM) and with require (CommonJS). Run after `npm run build`.
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const esm = await import("nko-kit");
const cjs = require("nko-kit");

const nko = "\u07D2\u07DE\u07CF"; // ߒߞߏ
for (const [how, kit] of [["import", esm], ["require", cjs]]) {
  assert.equal(kit.toLatin(nko), "nko", how);
  assert.equal(kit.toNko("bolo", { elideVowels: true }), "\u07D3\u07DF\u07CF", how); // ߓߟߏ
  // Variables stay as they are: ߌ ߞߊ %1$s ߥߋߟߋ
  assert.equal(kit.toNko("I ka %1$s wele"), "\u07CC \u07DE\u07CA %1$s \u07E5\u07CB\u07DF\u07CB", how);
  assert.deepEqual(kit.untonedWords("I ka %1$s wele"), ["i", "ka", "wele"], how);
  assert.equal(kit.toNkoDetailed("Muso", { lexicon: { muso: "mùsó" } }).missingTones, 0, how);
  assert.equal(kit.searchKey(nko), "nko", how);
  assert.equal(kit.textDirection(nko), "rtl", how);
  assert.deepEqual(Object.keys(kit).sort(), Object.keys(esm).sort(), how);
}
console.log(`dist OK: ${Object.keys(esm).length} exports through import and require`);
