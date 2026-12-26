import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import {
  check,
  example,
  asNumbers,
  sample,
  report,
  readCase,
  conversions,
  convert,
} from "../lib/machinery/workbench.ts";
const tools = [];
for (const f of readdirSync(
  new URL("../lib/machinery", import.meta.url),
).filter(
  (f) =>
    !["index.ts", "types.ts", "workbench.ts"].includes(f) && f.endsWith(".ts"),
)) {
  const mod = await import("../lib/machinery/" + f);
  for (const [name, val] of Object.entries(mod))
    if (name.endsWith("Tools")) tools.push(...val);
}
const model = (id) => tools.find((t) => t.id === id);
const trial = (id, edits = {}) =>
  check(model(id), { ...asNumbers(example(model(id))), ...edits });
const values = (id, edits) =>
  trial(id, edits).data.reading.metrics.map((m) => m.value);
const near = (a, b) =>
  assert.ok(Math.abs(a - b) < 1e-8, a + " differs from " + b);
test("every tool has a unique address, a valid default, a useful scenario sweep and a portable case", () => {
  assert.equal(tools.length, 110);
  assert.equal(new Set(tools.map((t) => t.id)).size, tools.length);
  for (const tool of tools) {
    assert.match(tool.id, /^[a-z0-9-]+$/);
    assert.equal(
      new Set(tool.fields.map((f) => f.key)).size,
      tool.fields.length,
    );
    const { id } = tool;
    const res = trial(id);
    assert.ok(res.data, id + " " + res.error);
    const { inputs, reading } = res.data;
    assert.ok(
      reading.metrics.length > 0 && reading.note && tool.limits && tool.formula,
      id,
    );
    const trace = sample(tool, inputs);
    assert.ok(trace.filter((p) => p.y !== null).length > 3, id);
    assert.ok(!trace.some((p) => p.y !== null && !Number.isFinite(p.y)), id);
    assert.equal(
      trace.find((p) => p.x === tool.fields[0].initial).y,
      reading.metrics[0].value,
    );
    assert.deepEqual(readCase(tool, { version: 1, id, inputs }), example(tool));
    const csv = report(tool, res.data, res.data);
    assert.ok(
      csv.includes(tool.name) &&
        csv.includes("Pinned") &&
        !csv.includes("[object Object]"),
    );
    for (const f of tool.fields) {
      for (const value of [
        NaN,
        Infinity,
        ...(f.min != null ? [f.min - 1] : []),
        ...(f.max != null ? [f.max + 1] : []),
      ]) {
        if (f.visible && !f.visible(inputs)) continue;
        assert.ok(trial(id, { [f.key]: value }).error, id + " " + f.key);
      }
    }
  }
});
test("no fabricated values when a field is blank, a plan changes or a file is malformed", () => {
  const tool = model("seal");
  const v = asNumbers({ ...example(tool), support: "" });
  assert.ok(check(tool, v).error);
  const single = check(tool, { ...v, plan: 1 }).data;
  assert.equal("support" in single.inputs, false);
  assert.equal(
    report(tool, single).includes("Buffer or barrier at seal"),
    false,
  );
  assert.throws(() => readCase(tool, { version: 1, id: "seal", inputs: {} }));
  assert.throws(() =>
    readCase(tool, { id: "belt", inputs: single.inputs, version: 1 }),
  );
  assert.throws(() =>
    readCase(tool, {
      id: "seal",
      inputs: { ...single.inputs, chamber: "1+2" },
      version: 1,
    }),
  );
});
test("US converter round-trips and distinguishes absolute and differential temperature", () => {
  for (const unit in conversions)
    near(convert(unit, convert(unit, 82.203), true), 82.203);
  near(convert("mm", 25.4), 1);
  near(convert("°C", 0), 32);
  near(convert("K", 10), 18);
  near(convert("bar(a)", 1), 14.50377377);
});
test("pump affinity, energy chain and measured efficiency agree at a reconstructed operating point", () => {
  assert.deepEqual(values("affinity", { rpm: 740 }), [60, 11.25, 2.375, -87.5]);
  const [elec, hyd, shaft] = values("power");
  near(hyd, (998 * 9.80665 * 45) / 30000);
  near(elec, shaft / 0.94);
  near(values("power-test", { drive: 94, power: elec })[0], 78);
  assert.ok(trial("power-test", { power: 3 }).data.reading.caution);
  near(
    values("npsh", { tank: 1, vap: 1, height: 9, loss: 1, required: 6 })[0],
    2,
  );
  near(
    values("head-test", { s: 100, d: 100, z: 0, rho: 1000, dp: 0.980665 })[0],
    10,
  );
  near(values("specific-speed", { q: 3600, h: 1 })[0], 1480);
});
test("quadratic intersections, parallel units and physical domain errors", () => {
  const args = { lift: 27 };
  near(values("operating-point", args)[0], 120);
  const [p, s, q] = values("pump-bank", args);
  near(q, 120);
  assert.ok(p > q && p < 2 * q && s > q);
  assert.ok(trial("operating-point", { lift: 60 }).error);
  assert.ok(trial("pump-bank", { duty: 61 }).error);
  near(values("temperature-rise", { q: 36, p: 4, rho: 1000, cp: 4 })[0], 0.1);
  near(values("pd-pump", { speed: 1000, vol: 100, eff: 90, dp: 10 })[2], 1.5);
  near(
    values("bypass", { q: 36, dp: 0.5, rho: 1000, cd: 1 })[0],
    2000 * Math.sqrt(0.001 / Math.PI),
  );
  near(values("kv", { flow: 50, rho: 1000, dp: 4 })[0], 25);
  near(
    values("pipe", { flow: (36 * Math.PI) / 4, id: 100, rho: 1000, mu: 1 })[0],
    100000,
  );
  near(
    values("fittings", { flow: (36 * Math.PI) / 4, id: 100, k: 2 })[0],
    1 / 9.80665,
  );
});
test("RAM limits, active redundancy and the cold standby model", () => {
  near(
    values("conditional", { t: 100, beta: 1, eta: 100, age: 8000 })[0],
    100 * (1 - 1 / Math.E),
  );
  near(values("weibull", { t: 7900 })[0], 100 / Math.E);
  near(
    values("train", { driver: 3000, pump: 3000, coupling: 3000 })[0],
    100 / Math.E,
  );
  near(values("redundancy", { mtbf: 1000 / Math.log(2) })[0], 50);
  near(values("standby", { mtbf: 1000, switching: 100 })[0], 200 / Math.E);
  near(
    values("stock", { lead: 365, annual: 1, stock: 1 })[0],
    100 * (1 - 2 / Math.E),
  );
  near(values("stock", { lead: 0 })[0], 0);
  near(values("zero-failures", { confidence: 90 })[0], 30000 / Math.log(10));
  assert.ok(trial("redundancy", { k: 4 }).error);
  assert.ok(trial("mtbf", { count: 0.5 }).error);
  near(values("mtbf")[0], 5000);
  near(values("maintainability", { window: 6 })[0], 100 * (1 - 1 / Math.E));
});
test("workload and downtime scenarios use correct denominators and boundaries", () => {
  near(values("backlog")[2], 8);
  assert.match(
    trial("backlog", { capacity: 0 }).error,
    /Weekly productive capacity/,
  );
  assert.equal(values("backlog", { incoming: 301 }).length, 2);
  near(values("outage")[0], 22.4);
  near(values("downtime", { repair: 0 })[1], 100);
  near(values("lifecycle", { discount: 0 })[0], 28500);
  near(
    values("inspection", { interval: 30, window: 15, sensitivity: 80 })[0],
    40,
  );
  near(
    values("inspection", { interval: 20, window: 40, sensitivity: 50 })[0],
    75,
  );
});
