import assert from "node:assert/strict";
import test from "node:test";
import {
  getProductColorLabel,
  getProductColorValue,
  normalizeProductColors,
  toggleProductColor,
} from "../lib/productColors.mjs";

test("normalizes existing color arrays and comma-separated legacy values", () => {
  assert.deepEqual(normalizeProductColors([" Green ", "Green", null]), ["Green"]);
  assert.deepEqual(normalizeProductColors("Green, Cream"), ["Green", "Cream"]);
});

test("toggles palette colors without duplicating case-insensitive selections", () => {
  assert.deepEqual(toggleProductColor(["green"], "Green"), []);
  assert.deepEqual(toggleProductColor(["Green"], "Cream"), ["Green", "Cream"]);
});

test("resolves palette names and preserves custom color values", () => {
  assert.equal(getProductColorValue("Cream"), "#FFFDD0");
  assert.equal(getProductColorValue("#AA44CC"), "#AA44CC");
  assert.equal(getProductColorLabel("Cream"), "كريمي");
});
