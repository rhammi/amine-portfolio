import test from "node:test";
import assert from "node:assert/strict";
import { motorTools } from "../lib/machinery/motors.ts";

function check(id, v = {}) {
  const tool = motorTools.find((t) => t.id === id);
  const defaults = Object.fromEntries(
    tool.fields.map((f) => [f.key, f.initial]),
  );
  return tool.evaluate({ ...defaults, ...v });
}
const values = (id, v) => check(id, v).metrics.map((m) => m.value);
const near = (a, b) =>
  assert.ok(Math.abs(a - b) < 1e-8, `${a} differs from ${b}`);

test("three-phase loading separates apparent, real and mechanical power", () => {
  const [load, output, input, apparent] = values("motor-load", {
    current: 100,
    voltage: 1000 / Math.sqrt(3),
    factor: 0.8,
    eta: 90,
    rated: 90,
  });
  near(apparent, 100);
  near(input, 80);
  near(output, 72);
  near(load, 80);
  assert.equal(check("motor-load", { current: 200 }).caution, true);
});

test("starting current equal to transformer rated current yields the transformer impedance percentage", () => {
  const [dip, voltage, rated] = values("voltage-dip", {
    voltage: 400,
    rating: 400 * Math.sqrt(3),
    locked: 1000,
  });
  near(rated, 1000);
  near(dip, 5);
  near(voltage, 380);
  assert.throws(() => check("voltage-dip", { rating: 10 }), /100%/);
  assert.equal(check("voltage-dip", { limit: 1 }).caution, true);
});

test("induction slip at standstill, rated speed, synchronous speed and overspeed", () => {
  const [slip, synchronous, frequency] = values("motor-slip");
  near(synchronous, 1500);
  near(slip, 2);
  near(frequency, 1);
  near(values("motor-slip", { rpm: 0 })[2], 50);
  near(values("motor-slip", { rpm: 1500 })[0], 0);
  near(values("motor-slip", { rpm: 1530 })[0], -2);
  near(values("motor-slip", { rpm: 1530 })[2], 1);
  assert.throws(() => check("motor-slip", { poles: 3 }), /even/);
});

test("motor duty and upgrade economics preserve actual energy units and negative savings", () => {
  const [energy, idle, cost] = values("motor-energy", {
    hours: 100,
    share: 80,
    loaded: 10,
    idle: 5,
    tariff: 0.2,
  });
  near(energy, 900);
  near(idle, 100);
  near(cost, 180);
  const [saved, saving] = values("motor-upgrade", {
    hours: 100,
    shaft: 72,
    baseline: 80,
    proposed: 90,
    tariff: 0.2,
  });
  near(saved, 1000);
  near(saving, 200);
  assert.ok(values("motor-upgrade", { proposed: 85 })[0] < 0);
  near(values("motor-upgrade", { hours: 0 })[0], 0);
});

test("rotor acceleration doubles time and quadruples energy for double speed", () => {
  const [time, energy, alpha] = values("runup", {
    inertia: 10,
    torque: 120,
    load: 20,
    rpm: 600,
  });
  near(alpha, 10);
  near(time, 2 * Math.PI);
  near(energy, 2 * Math.PI ** 2);
  const [secondTime, secondEnergy] = values("runup", {
    inertia: 10,
    torque: 120,
    load: 20,
    rpm: 1200,
  });
  near(secondTime, 2 * time);
  near(secondEnergy, 4 * energy);
  assert.throws(() => check("runup", { torque: 100 }), /exceed/);
});

test("copper loss distinguishes phase and line current at equal per-winding resistance", () => {
  const v = { current: 100, resistance: 100, hours: 1000 };
  const [loss, phase, energy] = values("copper-loss", v);
  near(loss, 3000);
  near(phase, 100);
  near(energy, 3000);
  near(values("copper-loss", { ...v, connection: 2 })[0], 1000);
  near(values("copper-loss", { ...v, current: 200 })[0], 4 * loss);
});
