import assert from "node:assert/strict";
import test from "node:test";
import {
  createCustomProductColor,
  getProductColorLabel,
  getProductColorValue,
  normalizeProductColors,
  parseCustomProductColor,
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

test("creates named custom colors that retain their color values", () => {
  const color = createCustomProductColor(" Sky Blue ", "#00aacc");
  assert.equal(color, "#00AACC|Sky Blue");
  assert.deepEqual(parseCustomProductColor(color), {
    name: "Sky Blue",
    value: "#00AACC",
  });
  assert.equal(getProductColorValue(color), "#00AACC");
  assert.equal(getProductColorLabel(color), "Sky Blue");
  assert.equal(createCustomProductColor("Invalid", "blue"), null);
});
