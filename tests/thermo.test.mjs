import test from "node:test";
import assert from "node:assert/strict";
import { thermoTools } from "../lib/machinery/thermo.ts";

function check(id, v = {}) {
  const t = thermoTools.find((tool) => tool.id === id);
  const values = Object.fromEntries(t.fields.map((f) => [f.key, f.initial]));
  return t.evaluate({ ...values, ...v });
}
const values = (id, v) => check(id, v).metrics.map((m) => m.value);
const near = (a, b) =>
  assert.ok(Math.abs(a - b) < 1e-8, `${a} differs from ${b}`);

test("centrifugal compression converts inlet °C to kelvin and treats both efficiencies separately", () => {
  // 3.375^(1/3) = 1.5, so 300 K becomes 450 K in the isentropic reference.
  const [shaft, outlet, gas] = values("centrifugal", {
    ratio: 3.375,
    inlet: 26.85,
    gamma: 1.5,
    eta: 75,
    mechanical: 80,
    mass: 2,
    cp: 1,
  });
  near(shaft, 500);
  near(outlet, 226.85);
  near(gas, 400);
});

test("surge margin uses the surge denominator and distinguishes the control line", () => {
  const result = check("surge", { flow: 11, surge: 10, control: 11 });
  assert.equal(result.caution, true);
  near(result.metrics[0].value, 10);
  near(result.metrics[1].value, 0);
  assert.match(check("surge", { flow: 10 }).note, /at or below/);
  assert.throws(() => check("surge", { control: 17 }), /control line/);
});

test("intercooling has minimum work at the geometric mean and symmetric power for stage swaps", () => {
  const [power, split, extra, duty] = values("intercooling", {});
  near(split, 4);
  near(extra, 0);
  near(power, 2 * duty);
  near(
    values("intercooling", { middle: 2 })[0],
    values("intercooling", { middle: 8 })[0],
  );
  assert.ok(values("intercooling", { middle: 2 })[0] > power);
  assert.throws(() => check("intercooling", { middle: 1 }), /between/);
});

test("double-acting swept flow sums two ends and only the crank end loses rod area", () => {
  const v = { bore: 100, rod: 50, stroke: 100, count: 1, rpm: 600 };
  const head = values("cylinder", { ...v, ends: 1, rod: undefined })[0];
  const crank = values("cylinder", { ...v, ends: 3 })[0];
  const [both, speed] = values("cylinder", v);
  near(head, 0.15 * Math.PI);
  near(crank, head * 0.75);
  near(both, crank + head);
  near(speed, 2);
  assert.throws(() => check("cylinder", { rod: 181 }), /diameter/);
  assert.throws(() => check("cylinder", { count: 1.5 }), /whole/);
});

test("re-expansion reduces capacity and an impossible cycle does not produce negative flow", () => {
  const [efficiency, flow, lost] = values("re-expansion", {
    n: 1,
    clearance: 10,
    ratio: 3,
    swept: 5,
  });
  near(efficiency, 80);
  near(flow, 4);
  near(lost, 1);
  near(values("re-expansion", { clearance: 0 })[0], 100);
  assert.throws(
    () => check("re-expansion", { n: 1, clearance: 50, ratio: 3 }),
    /stroke/,
  );
});

test("rotary screw specific energy uses hourly volume, and slip preserves negative differences", () => {
  const [energy, power, change] = values("screw", {
    flow: 10,
    power: 60,
    refFlow: 10,
    refPower: 50,
  });
  near(energy, 0.1);
  near(power, 6);
  near(change, 20);
  const [slip, capacity, efficiency] = values("screw-flow", { volume: 5 });
  near(slip, 3);
  near(capacity, 15);
  near(efficiency, 80);
  assert.equal(check("screw-flow", { flow: 19 }).caution, true);
});

test("fan at half speed needs one eighth of baseline power, and air power cannot exceed shaft power", () => {
  const [shaft, flow, rise] = values("fan", { speed: 500 });
  near(shaft, 15 / 8);
  near(flow, 10);
  near(rise, 120);
  assert.throws(() => check("fan", { power: 5 }), /Air power/);
});

test("steam power and specific steam rate reconcile mass balance and actual outlet enthalpy", () => {
  const [shaft, rate, outlet] = values("steam", {});
  near(shaft, 3724.8);
  near(shaft * rate, 24000);
  near(outlet, 2664);
  assert.throws(() => check("steam", { h2s: 3500 }), /lower/);
  const [output, loss, side, remainder] = values("extraction", {});
  near(output + loss, values("extraction", { fraction: 0 })[0]);
  near(loss, (4.8 / 3.6) * 400 * 0.97);
  near(side + remainder, 24);
  assert.throws(() => check("extraction", { h2: 2430 }), /decrease/);
});

test("Brayton efficiency reduces to 1 − r^(−2/7) for a lossless cycle", () => {
  const [output, efficiency, exhaust] = values("brayton", {
    ratio: 2 ** 3.5,
    compressor: 100,
    turbine: 100,
  });
  near(efficiency, 50);
  near(exhaust + 273.15, (1100 + 273.15) / 2);
  assert.ok(output > 0);
  assert.equal(check("brayton", { turbine: 20 }).caution, true);
  assert.throws(() => check("brayton", { hot: 100 }), /temperature/);
});

test("exhaust loss and cooler demand honour heat balance and temperature limits", () => {
  near(values("exhaust")[0], 13475);
  assert.equal(check("exhaust", { outlet: 140 }).caution, true);
  assert.throws(() => check("exhaust", { outlet: 520 }), /cooler/);
  const [water, heat, approach] = values("aftercooler", {});
  near(water * 4.18 * 10, heat);
  near(heat, 5 * 1.005 * 105);
  near(approach, 18);
  assert.throws(() => check("aftercooler", { target: 22 }), /positive/);
  assert.throws(() => check("aftercooler", { warm: 18 }), /warmer/);
  assert.throws(() => check("aftercooler", { inlet: 38 }), /below/);
});

test("piston force includes back pressure and preserves the sign of the net force", () => {
  const v = { bore: 100, rod: 50, head: 5, crank: 5, back: 1 };
  near(values("rod-force", v)[0], Math.PI / 4);
  near(values("rod-force", { ...v, back: 5 })[0], 0);
  assert.ok(values("rod-force", { ...v, head: 1 })[0] < 0);
  assert.throws(() => check("rod-force", { rod: 200 }), /diameter/);
});

test("impeller similarity uses diameter in metres and viscosity in Pa·s", () => {
  const [mach, tip, re] = values("impeller", {
    speed: 6000,
    diameter: 1000,
    density: 1,
    sound: 100 * Math.PI,
    viscosity: 20,
  });
  near(mach, 1);
  near(tip, 100 * Math.PI);
  near(re, Math.PI * 5e6);
});

test("polytropic work remains continuous at n = 1, and intake density uses absolute pressure", () => {
  const [power, iso] = values("indicated", { n: 1, flow: 60, low: 1, high: 2 });
  near(iso, 100 * Math.log(2));
  near(power, iso);
  near(
    values("indicated", { n: 1 + 1e-12, flow: 60, low: 1, high: 2 })[0],
    iso,
  );
  assert.throws(() => check("indicated", { high: 1 }), /exceed/);
  near(values("intake", { ambient: 15, loss: 0 })[2], 0);
  const [flow, density] = values("intake", {
    pressure: 100,
    loss: 10,
    ambient: 26.85,
  });
  near(density, 90 / (0.28705 * 300));
  near(flow, 30 * density);
  assert.throws(() => check("intake", { pressure: 20, loss: 20 }), /pressure/);
});
