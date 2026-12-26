import test from "node:test";
import assert from "node:assert/strict";
import { commissioningTools } from "../lib/machinery/commissioning.ts";

function check(id, overrides = {}) {
  const { fields, evaluate } = commissioningTools.find(
    (tool) => tool.id === id,
  );
  return evaluate({
    ...Object.fromEntries(fields.map((f) => [f.key, f.initial])),
    ...overrides,
  });
}
const output = (id, overrides) =>
  check(id, overrides).metrics.map((metric) => metric.value);
const near = (a, b, tol = 1e-8) =>
  assert.ok(Math.abs(a - b) < tol, `${a} vs ${b}`);

test("signed extrema, reversed slope and orthogonal movement use distinct conventions", () => {
  assert.deepEqual(output("runout"), [41, 9]);
  assert.deepEqual(output("runout", { high: -10, low: -51 }), [41, 9]);
  assert.throws(() => check("runout", { high: -11 }));
  near(output("base-level", { rise: -0.18 })[0], -0.12);
  assert.equal(check("base-level", { rise: -0.3 }).caution, true);
  assert.deepEqual(output("pipe-movement", { y1: -45 }), [50, 30, -40, 0]);
});
test("leakage accounts for collection time and excludes division by a zero baseline", () => {
  assert.deepEqual(output("leakage-trend"), [8, 5, 3, 60]);
  assert.deepEqual(output("leakage-trend", { previous: 0 }), [8, 0, 8]);
});
test("measurement intervals distinguish definite and indeterminate tolerance outcomes", () => {
  assert.match(check("test-point").note, /overlaps/);
  assert.equal(check("test-point", { value: 97.5 }).caution, false);
  assert.match(check("test-point", { value: 96.5 }).note, /overlaps/);
  assert.match(check("test-point", { value: 96.49 }).note, /outside/);
});
test("fit extremes and survey differences use deviations from the same nominal size", () => {
  assert.deepEqual(output("fit-stack"), [-15, 19, 34]);
  assert.match(
    check("fit-stack", { shaftMax: 35, shaftMin: 25 }).note,
    /Interference/,
  );
  assert.throws(() => check("fit-stack", { boreMin: 22 }));
  assert.deepEqual(output("seat-survey"), [8, 4, -5, 11]);
});
test("axial elasticity, tapered seat geometry and free ring growth give correct SI scaling", () => {
  near(output("bolt-stretch", { area: 100 })[0], 150);
  near(output("taper-advance")[0], 60);
  near(output("taper-advance")[1], 30);
  near(output("ring-expansion")[0], 50.6);
  near(output("ring-expansion")[1], 20.6);
  assert.equal(check("ring-expansion", { rise: 0 }).caution, true);
});
