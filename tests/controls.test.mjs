import test from "node:test";
import assert from "node:assert/strict";
import { controlTools } from "../lib/machinery/controls.ts";

const run = (id, overrides = {}) => {
  const tool = controlTools.find((t) => t.id === id);
  const defaults = Object.fromEntries(
    tool.fields.map((f) => [f.key, f.initial]),
  );
  return tool.evaluate({ ...defaults, ...overrides });
};
const values = (id, overrides) =>
  run(id, overrides).metrics.map((m) => m.value);
const near = (a, b) =>
  assert.ok(Math.abs(a - b) < 1e-8, `${a} differs from ${b}`);

test("live-zero current scaling retains extrapolation warnings and series voltage losses", () => {
  assert.deepEqual(values("scaling"), [5, 50, 3]);
  assert.deepEqual(values("scaling", { current: 4, lower: -1 }), [-1, 0, 1]);
  assert.deepEqual(values("scaling", { current: 20 }), [10, 100, 5]);
  assert.equal(run("scaling", { current: 0 }).caution, true);
  assert.throws(() => run("scaling", { lower: 10 }), /exceed/);
  assert.deepEqual(values("loop-voltage"), [4, 6, 16]);
  assert.equal(run("loop-voltage", { wire: 400 }).caution, true);
});

test("differential pressure and calibration compare on their own spans", () => {
  assert.deepEqual(values("dp-flow"), [100, 25, 50]);
  assert.equal(run("dp-flow", { dp: 105 }).caution, true);
  near(values("calibration")[0], 0.125);
  assert.equal(run("calibration").caution, false);
  assert.match(run("calibration", { measured: 12.04 }).note, /inconclusive/);
  assert.match(run("calibration", { measured: 11.95 }).note, /exceeds/);
  assert.throws(
    () => run("calibration", { reference: 11 }),
    /configured range/,
  );
});

test("delayed first-order lag approaches the final value from either direction", () => {
  assert.equal(values("sensor-lag", { time: 1 })[0], 40);
  near(values("sensor-lag")[0], 80 - 40 / Math.E);
  const [reading, error, progress] = values("sensor-lag", {
    final: 0,
    time: 2 + 10 * Math.log(10),
  });
  near(reading, 4);
  near(error, -4);
  near(progress, 90);
});

test("sampled PID is causal, handles partial steps and converges for the example", () => {
  assert.deepEqual(values("pid", { time: 0 }), [0, 90, 60, 0]);
  near(values("pid", { time: 0.05 })[0], 90 * (1 - Math.exp(-0.05 / 5)));
  near(values("pid", { time: 0.1 })[0], 90 * (1 - Math.exp(-0.1 / 5)));
  near(values("pid", { time: 120 })[0], 60);
  near(values("pid", { time: 120, kp: 2, ki: 0, kd: 0 })[0], 40);
  const [y, output] = values("pid", {
    time: 100,
    kp: 20,
    ki: 5,
    kd: 10,
    tau: 0.5,
  });
  assert.ok(y >= 0 && y <= 100 && output >= 0 && output <= 100);
});

test("three binary inputs obey each voting rule for all eight combinations", () => {
  for (let mask = 0; mask < 8; mask++) {
    for (const needed of [1, 2, 3]) {
      const [a, b, c] = [1, 2, 4].map((bit) => (mask & bit ? 75 : 0));
      const expected = (a + b + c) / 75;
      const [votes, state] = values("voting", { a, b, c, needed });
      assert.equal(votes, expected);
      assert.equal(state, Number(expected >= needed));
    }
  }
});

test("hysteresis retains state only between the boundaries", () => {
  for (const prior of [0, 1]) {
    const output = (value, band = 5) =>
      values("deadband", { value, band, prior })[0];
    assert.equal(output(70), 0);
    assert.equal(output(73), prior);
    assert.equal(output(75), 1);
    assert.equal(output(75, 0), 1);
  }
  assert.throws(() => run("deadband", { band: 76 }), /release level/);
});

test("event order needs strict separation and every serial delay consumes budget", () => {
  assert.equal(run("first-out").caution, true);
  assert.equal(run("first-out", { bound: 3 }).caution, true);
  assert.match(run("first-out", { bound: 2 }).note, /Event A/);
  assert.match(run("first-out", { c: 10 }).note, /Event C/);
  assert.equal(run("first-out", { a: 106, bound: 0 }).caution, true);
  assert.deepEqual(values("response-time").slice(0, 3), [500, 100, 400]);
  assert.equal(run("response-time", { actuator: 500 }).caution, true);
});

test("tone folding works beyond multiple Nyquist zones", () => {
  assert.deepEqual(values("aliasing"), [250, 500, 0.5]);
  assert.equal(values("aliasing", { frequency: 2200 })[0], 200);
  assert.equal(values("aliasing", { frequency: 3000 })[0], 0);
  assert.equal(run("aliasing", { frequency: 500 }).caution, true);
  assert.throws(() => run("aliasing", { duration: 0.0025 }), /whole samples/);
});
