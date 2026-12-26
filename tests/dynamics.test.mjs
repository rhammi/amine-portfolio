import test from "node:test";
import assert from "node:assert/strict";
import { dynamicTools } from "../lib/machinery/dynamics.ts";

function check(id, overrides = {}) {
  const { fields, evaluate } = dynamicTools.find((tool) => tool.id === id);
  return evaluate({
    ...Object.fromEntries(fields.map((f) => [f.key, f.initial])),
    ...overrides,
  });
}
const output = (id, overrides) =>
  check(id, overrides).metrics.map((metric) => metric.value);
const near = (a, b, tol = 1e-8) =>
  assert.ok(Math.abs(a - b) < tol, `${a} vs ${b}`);

test("residual unbalance uses maximum angular speed and whole-rotor mass", () => {
  const [moment, specific, mass] = output("unbalance", {
    rpm: 60,
    grade: 2 * Math.PI,
    mass: 2,
    radius: 100,
  });
  near(moment, 2000);
  near(specific, 1000);
  near(mass, 20);
});
test("critical speed uses the applicable edge, including contact and in-band cases", () => {
  near(output("critical")[0], 20);
  near(output("critical", { rpm: 1980 })[0], 10);
  for (const rpm of [2200, 2500, 3000]) {
    assert.equal(check("critical", { rpm }).caution, true);
    near(output("critical", { rpm })[0], 0);
  }
  assert.throws(() => check("critical", { low: 4000 }));
});
test("torsional mode and forced resonance obey closed form limits", () => {
  const [mode, crossing, reduced] = output("torsion");
  near(mode, 100 / Math.PI);
  near(crossing, mode * 30);
  near(reduced, 1);
  const [amplitude, ratio, phase] = output("response", { frequency: 30 });
  near(amplitude, 150);
  near(ratio, 10);
  near(phase, 90);
  assert.throws(() => check("response", { frequency: 30, damping: 0 }));
});
test("single-tone kinematics and order tracking use cycles per second", () => {
  const [travel, peak, rms, g] = output("amplitude", {
    frequency: 1 / (2 * Math.PI),
    velocity: 1000,
  });
  near(travel, 2e6 * Math.SQRT2);
  near(peak, 1000 * Math.SQRT2);
  near(rms, 1);
  near(g, Math.SQRT2 / 9.80665);
  near(output("orders")[0], 3);
  near(output("orders")[2], 75);
});
test("rolling-element geometry and tooth count set the candidate spectral lines", () => {
  const [outer, inner, ball, cage] = output("bearing-frequencies");
  near(outer, 96);
  near(inner, 144);
  near(ball, 72);
  near(cage, 12);
  assert.throws(() => check("bearing-frequencies", { count: 16 }));
  assert.throws(() => check("bearing-frequencies", { count: 7.5 }));
  assert.deepEqual(output("gear-mesh"), [600, 575, 625, 500]);
  near(output("gear-mesh", { shaft: 2 })[1], 600 - 500 / 60);
  assert.throws(() => check("gear-mesh", { gear: 71.2 }));
});
test("probe interpolation respects the calibration interval and polarity", () => {
  near(output("probe", { voltage: 8.9 })[0], 1.25);
  near(output("probe", { voltage: 3 })[2], 0);
  assert.throws(() => check("probe", { voltage: 2.9 }));
  assert.throws(() => check("probe", { nearV: 15 }));
});
test("gearbox power is conserved with losses, tooth loads resolve and factor applies once", () => {
  const [torque, rpm, power, loss] = output("gearbox");
  near(rpm, 500);
  near(torque, 855);
  near(power + loss, 15 * Math.PI);
  near(power, (torque * rpm * Math.PI) / 30000);
  const [tangential, radial, normal] = output("tooth-forces", { angle: 45 });
  near(tangential, 4000);
  near(radial, tangential);
  near(normal, 4000 * Math.SQRT2);
  near(output("coupling-torque", { power: 2 * Math.PI, rpm: 60 })[0], 1500);
  assert.equal(check("coupling-torque", { rating: 1 }).caution, true);
});
test("shaft stress and twist follow cubic and quartic laws", () => {
  const [twist, shear, stiffness] = output("shaft-twist");
  near(stiffness, 65449.84694978736);
  near(twist, output("shaft-twist", { diameter: 100 })[0] * 16);
  near(shear, output("shaft-stress")[2]);
  near(output("shaft-stress", { moment: 0 })[0], Math.sqrt(3) * shear);
  near(
    output("shaft-stress")[0],
    output("shaft-stress", { diameter: 100 })[0] * 8,
  );
});
test("bearing fatigue exponent, film geometry and journal speed basis are explicit", () => {
  near(output("bearing-life")[0], 512e6 / 90000);
  near(output("bearing-life", { type: 2 })[1], 1024);
  near(output("journal-film")[0], 18);
  assert.equal(check("journal-film", { ratio: 1 }).caution, true);
  const [S, pressure, LD] = output("sommerfeld", { clearance: 50 });
  near(S, 0.5);
  near(pressure, 2);
  near(LD, 0.75);
  assert.throws(() => check("sommerfeld", { clearance: 50000 }));
});
