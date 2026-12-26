import test from "node:test";
import assert from "node:assert/strict";
import { fieldTools } from "../lib/machinery/field.ts";

const [clearance, seal] = fieldTools.map(
  (tool) => (overrides) =>
    tool.evaluate({
      ...Object.fromEntries(tool.fields.map((f) => [f.key, f.initial])),
      ...overrides,
    }),
);
const near = (a, b) =>
  assert.ok(Math.abs(a - b) < 1e-8, `${a} differs from ${b}`);

test("clearance uses the measured baseline and elapsed run time in either direction", () => {
  const opening = clearance({});
  near(opening.metrics[0].value, 30);
  near(opening.metrics[3].value, 6000);
  const closing = clearance({ previous: 0.4, found: 0.3, direction: -1 });
  near(closing.metrics[0].value, 25);
  near(closing.metrics[3].value, 6000);
});

test("inconclusive changes and limits do not return a spurious overhaul interval", () => {
  for (const overrides of [
    { found: 0.2 },
    { found: 0.21 },
    { found: 0.17 },
    { found: 0.15 },
    { found: 0.5 },
    { found: 0.14 },
    { found: 0.51 },
    { found: 0.495 },
    { previous: 0.12 },
  ]) {
    const result = clearance(overrides);
    assert.equal(result.caution, true);
    assert.equal(result.metrics.length, 3);
  }
  assert.throws(() => clearance({ lower: 0.5 }), /maximum/);
});

test("seal pressure includes both flush directions, vapour margin and support pressure", () => {
  assert.deepEqual(
    seal({}).metrics.map((m) => m.value),
    [3.5, 3, 2, 0.5],
  );
  assert.deepEqual(
    seal({ plan: 1, flush: 13, source: 4 }).metrics.map((m) => m.value),
    [3.5, 2, 1],
  );
  assert.deepEqual(
    seal({ plan: 52, support: 5, flush: 32 }).metrics.map((m) => m.value),
    [3.5, 3, 1, -0.5],
  );
  for (const plan of [531, 532, 533, 54]) {
    assert.equal(seal({ plan, support: 5 }).caution, true);
    assert.equal(seal({ plan, support: 7.4, minSupport: 1.4 }).caution, false);
  }
  assert.equal(seal({ plan: 52, support: 1 }).caution, false);
  assert.equal(seal({ plan: 52, support: 8 }).caution, true);
  assert.equal(seal({ plan: 1, flush: 13 }).caution, true);
  assert.equal(seal({ vapour: 5 }).caution, true);
});
