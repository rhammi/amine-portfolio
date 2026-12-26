import test from "node:test";
import assert from "node:assert/strict";
import { auxiliaryTools } from "../lib/machinery/auxiliary.ts";

const run = (id, overrides = {}) => {
  const tool = auxiliaryTools.find((t) => t.id === id);
  const defaults = Object.fromEntries(
    tool.fields.map((f) => [f.key, f.initial]),
  );
  return tool.evaluate({ ...defaults, ...overrides });
};
const values = (id, overrides) =>
  run(id, overrides).metrics.map((m) => m.value);
const near = (a, b) =>
  assert.ok(Math.abs(a - b) < 1e-8, `${a} differs from ${b}`);

test("oil inventory and gravity pressure are independent constraints", () => {
  assert.deepEqual(
    values("retention", { flow: 100, volume: 600 }),
    [6, 500, 100, 10],
  );
  assert.equal(run("retention", { flow: 200 }).caution, true);
  assert.equal(run("coastdown").caution, false);
  assert.equal(run("coastdown", { head: 2 }).caution, true);
  assert.equal(run("coastdown", { volume: 200 }).caution, true);
  near(values("coastdown", { head: 10, density: 1000 })[3], 0.480665);
});

test("oil and water heat balances agree in kW", () => {
  const [duty, oil, water] = values("oil-cooler");
  near(oil, 1.72);
  near(duty, 41.28);
  near(water * 4.18 * 5, duty);
});

test("service-dependent seal limits and bad pressure budgets are detected", () => {
  near(values("face-pv")[0], 1.2 * Math.PI);
  assert.equal(run("face-pv", { rpm: 6000 }).caution, true);
  assert.deepEqual(values("seal-gas"), [2.5, 50.5, 0.5]);
  assert.equal(run("seal-gas", { supply: 49 }).caution, true);
  assert.throws(() => run("seal-gas", { supply: 1 }), /combined losses/);
});

test("thermal geometry preserves sign and distinguishes diametral gaps from radii", () => {
  near(values("growth")[0], 0.3);
  near(values("growth", { change: -50 })[0], -0.3);
  near(values("hot-clearance")[0], 0.1410765);
  assert.equal(run("hot-clearance", { change: 200 }).caution, true);
  near(values("alignment")[0], -0.2);
  near(values("alignment")[1], 0.1);
  near(values("alignment")[2], -0.1);
  near(values("alignment", { driver: 0.15 })[0], 0);
});

test("soft foot checks all four locations and treats the stated maximum as inclusive", () => {
  assert.equal(run("soft-foot", { fl: 0.05 }).caution, false);
  const reading = run("soft-foot", { rr: 0.07 });
  assert.equal(reading.metrics[3].value, 2);
  assert.match(reading.note, /front left, rear right/);
});

test("Plan 53B bladder inventory follows Boyle’s law in the isothermal limit", () => {
  assert.deepEqual(values("accumulator", { n: 1 }), [6, 10, 16, 4]);
  assert.throws(() => run("accumulator", { precharge: 10 }), /precharge/);
  assert.throws(() => run("accumulator", { low: 17 }), /low/);
});

test("friction torque and flush heat balance agree with force times velocity", () => {
  const [watts, torque, flow] = values("face-heat");
  near(watts, 50 * 3 * Math.PI);
  near(torque, 1.5);
  near((flow * 2 * 5) / 3.6, watts);
});

test("buffer gas checks both pressure directions and cavity rating independently", () => {
  assert.equal(run("buffer-gas").caution, false);
  assert.equal(run("buffer-gas", { chamber: 1.3 }).caution, true);
  assert.equal(run("buffer-gas", { header: 1.25 }).caution, true);
  assert.equal(run("buffer-gas", { maximum: 1.2 }).caution, true);
});

test("oil resistance and pump margins agree with simple balances", () => {
  const [total, straight, local, speed] = values("oil-line", {
    bore: 100,
    length: 10,
    flow: 150 * Math.PI,
    factor: 0.02,
    loss: 1,
    density: 1000,
  });
  near(speed, 1);
  near(straight, 0.01);
  near(local, 0.005);
  near(total, 0.015);
  near(values("oil-line", { flow: 200 })[0], 4 * values("oil-line")[0]);
  assert.deepEqual(values("lube-pump").slice(0, 3), [10, 120, 100]);
  assert.equal(run("lube-pump", { demand: 110 }).caution, true);
  assert.throws(() => run("lube-pump", { bypass: 109 }), /bypass/);
});

test("Walther interpolation preserves both endpoints and the geometric-temperature midpoint", () => {
  near(values("oil-viscosity", { temp: 40 })[0], 46);
  near(values("oil-viscosity", { temp: 100 })[0], 6.8);
  const mid = Math.sqrt(313.15 * 373.15) - 273.15;
  const [nu, mu] = values("oil-viscosity", { temp: mid });
  near(nu, Math.exp(Math.sqrt(Math.log(46.7) * Math.log(7.5))) - 0.7);
  near(mu, nu * 0.86);
  assert.throws(() => run("oil-viscosity", { hot: 60 }), /falls/);
});

test("counterflow LMTD handles equal end differences and rejects a zero pinch", () => {
  const [mean, first, second, ua] = values("lmtd", { hotIn: 65 });
  assert.deepEqual([mean, first, second], [30, 30, 30]);
  near(ua, 100 / 30);
  near(values("lmtd")[0], 10 / Math.log(4 / 3));
  assert.throws(() => run("lmtd", { coldOut: 75 }), /positive/);
});
