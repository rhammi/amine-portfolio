import type { Field, Metric, Reading, Tool, Values } from "./types";

export type Draft = Record<string, string>;
export type Case = { inputs: Values; reading: Reading };
export type Check = { error: string; key?: string } | { data: Case };
export const example = (tool: Tool): Draft =>
  Object.fromEntries(tool.fields.map((f) => [f.key, String(f.initial)]));
export const asNumbers = (draft: Draft): Values =>
  Object.fromEntries(
    Object.entries(draft).map(([k, s]) => [
      k,
      s.trim() === "" ? NaN : Number(s),
    ]),
  );
export const visible = (tool: Tool, v: Values) =>
  tool.fields.filter((f) => !f.visible || f.visible(v));
export function check(tool: Tool, v: Values): Check {
  const inputs: Values = {};
  for (const f of visible(tool, v)) {
    const n = v[f.key];
    const problem = (message: string) => ({ key: f.key, error: message });
    if (!Number.isFinite(n))
      return problem("Enter a number for " + f.label.toLowerCase() + ".");
    if (f.options && !f.options.some(([option]) => option === n))
      return problem("Choose a valid " + f.label.toLowerCase() + ".");
    if (f.min !== undefined && n < f.min)
      return problem(`${f.label} must be at least ${f.min} ${f.unit}.`);
    if (f.max !== undefined && n > f.max)
      return problem(`${f.label} cannot exceed ${f.max} ${f.unit}.`);
    inputs[f.key] = n;
  }
  try {
    const reading = tool.evaluate(inputs);
    if (!reading.metrics.every((m) => Number.isFinite(m.value)))
      return {
        error: "Calculation outside the numerical range. Review the inputs.",
      };
    return { data: { inputs, reading } };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Check the inputs." };
  }
}
export const labelOf = (f: Field, n: number) =>
  f.options?.find(([k]) => k === n)?.[1] ?? String(n);
export function format(value: number, digits = 2) {
  if (value && (Math.abs(value) < 10 ** -digits || Math.abs(value) >= 1e7))
    return value.toExponential(2).replace("e+", "e");
  return value.toLocaleString("en-GB", { maximumFractionDigits: digits });
}
export const show = (m: Metric) => format(m.value, m.digits);
export function slider(tool: Tool, x: number) {
  const first = tool.fields[0],
    { initial, step = 1 } = first;
  const fixed: Record<string, [number, number]> = {
    clearance: [0, 0.65],
    seal: [1, 12],
    belt: [10, 40],
    balance: [40, 300],
    pid: [0, 120],
    "sensor-lag": [0, 60],
    scaling: [0, 24],
    calibration: [11.8, 12.2],
    voting: [0, 100],
    deadband: [0, 100],
    "first-out": [75, 125],
    affinity: [500, 2100],
    weibull: [0.1, 15000],
  };
  const extent = Math.max(initial * 0.8, step * 6);
  const [a, b] = fixed[tool.id] ?? [initial - extent, initial + extent];
  const lo = first.min ?? -1e8,
    hi = first.max ?? 1e8;
  const value = Number.isFinite(x) && x >= lo && x <= hi ? x : initial;
  const min = Math.max(lo, Math.min(value, a)),
    max = Math.min(hi, Math.max(value, b));
  return {
    min: Number(min.toPrecision(10)),
    max: Number(max.toPrecision(10)),
    step,
    value,
  };
}
export function sample(tool: Tool, inputs: Values) {
  const key = tool.fields[0].key;
  const { min, max } = slider(tool, inputs[key]);
  const count = tool.id === "pid" ? 480 : 120;
  const xs = Array.from(
    { length: count + 1 },
    (_, i) => min + ((max - min) * i) / count,
  );
  xs.push(inputs[key]);
  return xs
    .sort((a, b) => a - b)
    .map((x) => {
      const checked = check(tool, { ...inputs, [key]: x });
      return {
        x,
        y: "data" in checked ? checked.data.reading.metrics[0].value : null,
      };
    });
}
export function report(tool: Tool, current: Case, baseline?: Case) {
  const rows = [
    ["Rotating Equipment Lab", tool.name],
    [
      "Basis",
      "Educational scenario only. Confirm all limits and units independently.",
    ],
  ];
  for (const [name, data] of [
    ["Current", current],
    ["Pinned", baseline],
  ] as const) {
    if (!data) continue;
    rows.push([name, "Quantity", "Value", "Unit"]);
    for (const f of visible(tool, data.inputs))
      rows.push(["Input", f.label, labelOf(f, data.inputs[f.key]), f.unit]);
    for (const m of data.reading.metrics)
      rows.push(["Result", m.label, String(m.value), m.unit]);
    rows.push(["Interpretation", data.reading.note]);
  }
  rows.push(
    ["Method", tool.formula],
    ["Limitations", tool.limits],
    ...(tool.sources ?? []),
  );
  return (
    "\ufeff" +
    rows
      .map((row) =>
        row.map((cell) => '"' + cell.replaceAll('"', '""') + '"').join(","),
      )
      .join("\r\n")
  );
}
// Inputs only. Saved results are never trusted or evaluated as code.
export function readCase(tool: Tool, parsed: unknown) {
  if (
    !parsed ||
    typeof parsed !== "object" ||
    !("id" in parsed) ||
    parsed.id !== tool.id ||
    !("version" in parsed) ||
    parsed.version !== 1 ||
    !("inputs" in parsed) ||
    !parsed.inputs ||
    typeof parsed.inputs !== "object"
  )
    throw new Error("Open a saved case for this calculator.");
  const data = parsed.inputs as Values;
  const result = check(tool, data);
  if ("error" in result) throw new Error(result.error);
  return {
    ...example(tool),
    ...Object.fromEntries(
      Object.entries(result.data.inputs).map(([k, v]) => [k, String(v)]),
    ),
  };
}
export const conversions: Record<string, [string, number, number?]> = {
  mm: ["in", 1 / 25.4],
  "± mm": ["± in", 1 / 25.4],
  m: ["ft", 1 / 0.3048],
  µm: ["mil", 1 / 25.4],
  "mm/s": ["in/s", 1 / 25.4],
  "m³/h": ["US gpm", 4.4028675393],
  "L/min": ["US gpm", 0.2641720524],
  "m³/min": ["cfm", 35.31466672],
  "m³/s": ["cfm", 2118.880003],
  L: ["US gal", 0.2641720524],
  kW: ["hp", 1.34102209],
  N: ["lbf", 0.224808943],
  kN: ["kip", 0.224808943],
  kg: ["lb", 2.204622622],
  "kg/m": ["lb/ft", 0.671968975],
  "kg/m³": ["lb/ft³", 0.06242796],
  g: ["oz", 1 / 28.349523125],
  bar: ["psi", 14.50377377],
  "bar(a)": ["psia", 14.50377377],
  "bar(g)": ["psig", 14.50377377],
  kPa: ["psi", 0.1450377377],
  MPa: ["psi", 145.0377377],
  Pa: ["psi", 0.0001450377377],
  "°C": ["°F", 1.8, 32],
  K: ["°F change", 1.8],
  "N·m": ["lbf·ft", 0.73756215],
  "m/s": ["ft/s", 1 / 0.3048],
};
export const convert = (unit: string, value: number, reverse = false) => {
  const [, factor, offset = 0] = conversions[unit];
  return reverse ? (value - offset) / factor : value * factor + offset;
};
