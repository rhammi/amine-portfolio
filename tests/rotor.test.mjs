import test from "node:test";
import assert from "node:assert/strict";
import { rotorTools } from "../lib/machinery/rotor.ts";

function check(id, overrides = {}) {
  const { fields, evaluate } = rotorTools.find((tool) => tool.id === id);
  return evaluate({
    ...Object.fromEntries(fields.map((f) => [f.key, f.initial])),
    ...overrides,
  });
}
const balance = (overrides) =>
  check("balance", overrides).metrics.map((metric) => metric.value);
const near = (a, b, tol = 1e-8) =>
  assert.ok(Math.abs(a - b) < tol, `${a} vs ${b}`);

test("single-plane solution honours lag convention and unequal radii", () => {
  // Orthogonal 4 and 3 mm/s readings give a 5 mm/s change.
  const [mass, angle, moment, change] = balance();
  near(mass, 12.8);
  near(angle, 45 + (Math.atan(3 / 4) * 180) / Math.PI);
  near(moment, 1920);
  near(change, 5);
  near(balance({ radius: 75 })[0], mass * 2);
  near(balance({ initialPhase: 305, trialPhase: 35 })[1], angle);
});
test("Texas A&M p. 8 response ratio and angle are reproduced in scaled units", () => {
  const [mass, angle] = balance({
    initialSpeed: 5.6,
    initialPhase: 135,
    trialSpeed: 3.3,
    trialPhase: 238,
    trialMass: 74,
    trialAngle: 315,
    trialRadius: 100,
    radius: 100,
  });
  near(mass, 58.24, 0.05); // Source rounded intermediate coefficient.
  near(angle, 341.9, 0.05);
});
test("weak changes are rejected including a wrap at the phase origin", () => {
  for (const trialPhase of [0, 360, 2]) {
    assert.throws(
      () => balance({ initialPhase: 0, trialSpeed: 4, trialPhase }),
      /10%/,
    );
  }
  near(balance({ trialSpeed: 4.4, trialPhase: 30 })[3], 0.4);
  near(balance({ trialSpeed: 0 })[1], 45);
  near(balance({ trialSpeed: 8, trialPhase: 30 })[1], 225);
});
test("belt model converts mm to m and inverts the inclusive tension limits", () => {
  const result = check("belt");
  near(result.metrics[0].value, 597.1968);
  assert.equal(result.caution, false);
  for (const metric of result.metrics.slice(1)) {
    assert.equal(check("belt", { frequency: metric.value }).caution, false);
  }
  for (const frequency of [12, 48]) {
    const changed = check("belt", { frequency });
    near(changed.metrics[0].value, 597.1968 * (frequency / 24) ** 2);
    assert.equal(changed.caution, true);
  }
  assert.throws(() => check("belt", { high: 530 }), /maximum/);
});
