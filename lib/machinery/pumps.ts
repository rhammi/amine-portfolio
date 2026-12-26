import type { Field, Metric, Tool } from "./types";

const g = 9.80665;
const group = "Pumps";
const hi: [string, string] = [
  "Hydraulic Institute · Pump curves and affinity rules",
  "https://datatool.pumps.org/pump-fundamentals/pump-curves.html",
];
const system: [string, string] = [
  "Hydraulic Institute · System curves",
  "https://datatool.pumps.org/pump-fundamentals/sys-curves",
];
const loss: [string, string] = [
  "Hydraulic Institute · Pipe friction",
  "https://datatool.pumps.org/fluid-flow-iii/general",
];
const bernoulli: [string, string] = [
  "NASA Glenn · Bernoulli’s equation",
  "https://www1.grc.nasa.gov/beginners-guide-to-aeronautics/bernoullis-equation/",
];
const f = (
  key: string,
  label: string,
  unit: string,
  initial: number,
  min = 0.0001,
  max = 1e6,
  step = 1,
): Field => ({ key, label, unit, initial, min, max, step });
const m = (label: string, value: number, unit: string, digits = 2): Metric => ({
  label,
  value,
  unit,
  digits,
});
const flow = f("flow", "Flow", "m³/h", 120);
const head = f("head", "Total head", "m", 45);
const rho = f("rho", "Liquid density", "kg/m³", 998, 1, 30000);
const eta = f("eta", "Pump efficiency", "%", 78, 0.1, 100, 0.5);
const speed = f("speed", "Shaft speed", "rpm", 1480);
const bore = f("id", "Inside diameter", "mm", 150);
const pressure = f(
  "dp",
  "Differential pressure",
  "bar",
  3.5,
  0.001,
  10000,
  0.05,
);
const fluidPower = (q: number, h: number, density: number) =>
  (q * density * g * h) / 3.6e6;
const velocity = (q: number, d: number) =>
  q / 3600 / (Math.PI * (d / 2000) ** 2);
const characteristic = [
  f("shut", "Shut-off head", "m", 60),
  f("ref", "Reference flow", "m³/h", 120),
  f("duty", "Head at reference flow", "m", 45),
  f("friction", "System loss at reference flow", "m", 18),
];
export const pumpTools: Tool[] = [
  {
    id: "affinity",
    group,
    name: "Pump speed & affinity",
    description: "Scale a known duty point at constant impeller diameter.",
    fields: [
      f("rpm", "New speed", "rpm", 1300),
      f("base", "Reference speed", "rpm", 1480),
      flow,
      head,
      f("shaft", "Reference shaft input", "kW", 19),
    ],
    evaluate: ({ rpm, base, flow, head, shaft }) => {
      const r = rpm / base;
      return {
        metrics: [
          m("Scaled flow", flow * r, "m³/h"),
          m("Head", head * r ** 2, "m"),
          m("Shaft input", shaft * r ** 3, "kW"),
          m("Power change", 100 * (r ** 3 - 1), "%", 1),
        ],
        note: "Power scales with the cube of speed at similar points. Check the intersection with the actual system curve and the driver speed range.",
      };
    },
    formula: "r = n₂ / n₁. Q₂ = Q₁ r, H₂ = H₁ r², P₂ = P₁ r³.",
    limits:
      "Fixed impeller, similar flow and constant efficiency and fluid properties. This projects one point, not the new system duty.",
    sources: [hi, system],
  },
  {
    id: "npsh",
    group,
    name: "NPSH margin",
    description:
      "Compare available suction head with pump requirements at the same flow.",
    fields: [
      f("height", "Surface above pump datum", "m", 2, -1000, 1000, 0.1),
      f("tank", "Surface pressure", "bar(a)", 1.013, 0.001, 2000, 0.01),
      f("vap", "Vapour pressure", "bar(a)", 0.23, 0.000001, 2000, 0.01),
      rho,
      f("loss", "Suction losses", "m", 1.3, 0),
      f("required", "NPSH required", "m", 4),
      f("target", "Specified extra head", "m", 1.5, 0),
    ],
    evaluate: ({ height, tank, vap, rho, loss, required, target }) => {
      const a = (1e5 * (tank - vap)) / (rho * g) + height - loss;
      const surplus = a - required;
      return {
        metrics: [
          m("NPSH margin", surplus, "m"),
          m("Available", a, "m"),
          m("Available / required", a / required, "×"),
        ],
        caution: surplus < target || a <= 0,
        note:
          surplus < target
            ? "The specified margin is missing. Recheck the lowest surface level, hottest liquid and suction losses."
            : "The specified margin is available in this case. Verify the vendor’s NPSH basis at all operating flows.",
      };
    },
    formula:
      "NPSHₐ = (pₛ − pᵥ) × 100,000 / (ρg) + z − hL. Margin = NPSHₐ − NPSHᵣ.",
    limits:
      "Large vessel with negligible surface velocity. Use absolute pressures and a common pump datum. A positive margin cannot rule out cavitation.",
    sources: [
      [
        "KSB · NPSH and reference levels",
        "https://www.ksb.com/en-global/centrifugal-pump-lexicon/article/npsh-1116954",
      ],
      hi,
    ],
  },
  {
    id: "power",
    group,
    name: "Pump power chain",
    description: "Follow the power demand from the liquid back to the supply.",
    fields: [
      flow,
      head,
      rho,
      eta,
      f("motor", "Motor efficiency", "%", 94, 0.1, 100),
    ],
    evaluate: ({ flow, head, rho, eta, motor }) => {
      const h = fluidPower(flow, head, rho);
      const s = (h * 100) / eta;
      const e = (s * 100) / motor;
      return {
        metrics: [
          m("Electrical input", e, "kW"),
          m("Hydraulic", h, "kW"),
          m("Shaft", s, "kW"),
          m("Total losses", e - h, "kW"),
        ],
        note: "Check the motor against the shaft load across the operating range. Electrical demand includes motor losses.",
      };
    },
    formula:
      "Hydraulic kW = ρgQH / 3,600,000 for Q in m³/h. Divide successively by decimal pump and motor efficiencies.",
    limits:
      "Steady incompressible flow, direct drive, no inverter losses. Use efficiencies at the actual duty.",
    sources: [hi],
  },
  {
    id: "operating-point",
    group,
    name: "Pump & system intersection",
    description:
      "Solve for the flow where pump head balances static lift and pipe losses.",
    fields: [
      f("lift", "Static head", "m", 20, 0, 5000, 0.5),
      ...characteristic,
    ],
    evaluate: ({ lift, shut, ref, duty, friction }) => {
      if (shut <= duty)
        throw new Error(
          "Enter a shut-off head above the reference head for this falling curve.",
        );
      if (lift >= shut)
        throw new Error(
          "The pump cannot overcome this static head at positive flow.",
        );
      const r = Math.sqrt((shut - lift) / (shut - duty + friction));
      return {
        metrics: [
          m("Operating flow", ref * r, "m³/h"),
          m("Head", lift + friction * r * r, "m"),
          m("Flow vs reference", 100 * r, "%"),
        ],
        caution: r > 1,
        note:
          r > 1
            ? "The intersection is beyond the reference flow. Check the full manufacturer curve."
            : "Increasing static head shifts the intersection to lower flow. Check the allowable operating region.",
      };
    },
    formula:
      "Let x = Q / Qref. Solve H₀ − (H₀ − Href)x² = Hstatic + Hloss x² for x ≥ 0.",
    limits:
      "Two-point parabolic fit with quadratic system resistance. Excludes drooping curves, speed control and runout limits.",
    sources: [hi, system],
  },
  {
    id: "pump-bank",
    group,
    name: "Series & parallel pumps",
    description:
      "Compare one pump and a matched pair on the same system curve.",
    fields: [
      f("lift", "Static head", "m", 18, 0, 5000, 0.5),
      ...characteristic,
    ],
    evaluate: ({ lift, shut, ref, duty, friction }) => {
      if (shut <= duty || shut <= lift)
        throw new Error(
          "For a three-way comparison, shut-off head must exceed both reference head and static lift.",
        );
      const q = (n: number, b: number) =>
        ref *
        Math.sqrt(
          (n * shut - lift) / (friction + (n * (shut - duty)) / b ** 2),
        );
      return {
        metrics: [
          m("Parallel flow", q(1, 2), "m³/h"),
          m("Series flow", q(2, 1), "m³/h"),
          m("Single pump", q(1, 1), "m³/h"),
        ],
        note: "In parallel, each pump sees half the combined flow. In series, each delivers half the combined head. System resistance limits the gain.",
      };
    },
    formula:
      "Q = Qref √[(nH₀ − Hstatic)/(Hloss + n(H₀ − Href)/b²)]. n pumps per series branch, b parallel branches.",
    limits:
      "Identical fixed-speed pumps, equal sharing and negligible manifold losses. Verify actual curves, interstage pressure and NPSH.",
    sources: [hi, system],
  },
  {
    id: "specific-speed",
    group,
    name: "Pump specific speed",
    description:
      "Compare impeller duties using the metric specific-speed convention.",
    fields: [
      speed,
      f("q", "BEP flow per impeller eye", "m³/h", 160),
      f("h", "BEP head per stage", "m", 38),
    ],
    evaluate: ({ speed, q, h }) => ({
      metrics: [
        m(
          "Metric specific speed",
          (speed * Math.sqrt(q / 3600)) / h ** 0.75,
          "nq",
        ),
        m("Flow per eye", q / 3600, "m³/s", 4),
      ],
      note: "Compare with data using the same speed, flow and head convention. The numerical index changes with units.",
    }),
    formula:
      "nq = n √(Q / 3,600) / H^0.75 with n in rpm, Q in m³/h and H in metres.",
    limits:
      "Best efficiency point only. Enter half the total flow for a double-entry impeller. This is a unit-dependent index.",
    sources: [
      [
        "KSB · Specific speed",
        "https://www.ksb.com/en-global/centrifugal-pump-lexicon/article/specific-speed-1116898",
      ],
    ],
  },
  {
    id: "temperature-rise",
    group,
    name: "Low-flow temperature rise",
    description:
      "Estimate bulk liquid heating from pump losses at reduced flow.",
    fields: [
      f("q", "Throughflow", "m³/h", 15, 0.01, 100000, 0.1),
      f("p", "Loss to liquid", "kW", 12),
      rho,
      f("cp", "Specific heat", "kJ/(kg·K)", 4.18),
      f("allow", "Specified maximum rise", "K", 2),
    ],
    evaluate: ({ q, p, rho, cp, allow }) => {
      const rise = (3600 * p) / (rho * q * cp);
      return {
        metrics: [
          m("Temperature rise", rise, "K", 3),
          m("Thermal flow floor", (q * rise) / allow, "m³/h"),
        ],
        caution: rise > allow,
        note: "The thermal floor uses the entered power loss. Hydraulic stability, seal cooling and the vendor’s minimum flow may govern instead.",
      };
    },
    formula:
      "ΔT = Ploss / (ṁ cₚ). At constant loss, Qmin = 3,600 Ploss / (ρ cₚ ΔTmax).",
    limits:
      "Steady single-pass heat balance, all stated loss enters the liquid. Excludes recirculation heating and phase change. Never extrapolate to shut-off.",
    sources: [hi],
  },
  {
    id: "bypass",
    group,
    name: "Bypass orifice estimate",
    description:
      "Estimate a restriction bore for a specified liquid return flow.",
    fields: [
      f("q", "Bypass flow", "m³/h", 12, 0.001, 10000, 0.1),
      pressure,
      rho,
      f("cd", "Discharge coefficient", "", 0.62, 0.01, 1, 0.01),
    ],
    evaluate: ({ q, dp, rho, cd }) => {
      const speed = Math.sqrt((2 * dp * 1e5) / rho);
      const area = q / 3600 / (speed * cd);
      return {
        metrics: [
          m("Equivalent bore", 2000 * Math.sqrt(area / Math.PI), "mm"),
          m("Mean bore velocity", cd * speed, "m/s"),
        ],
        note: "Only the available differential across the restriction drives this flow. Check downstream pressure, erosion and cavitation.",
      };
    },
    formula: "Q = Cd A √(2 Δp / ρ) in SI units. Bore d = √(4A / π).",
    limits:
      "Incompressible, non-flashing liquid, negligible upstream velocity, fixed coefficient. A preliminary estimate only.",
    sources: [bernoulli],
  },
  {
    id: "pd-pump",
    group,
    name: "Positive displacement pump",
    description:
      "Estimate flow, slip and hydraulic output for a metering or rotary pump.",
    fields: [
      speed,
      f("vol", "Displacement", "cm³/rev", 70),
      f("eff", "Volumetric efficiency", "%", 94, 0.01, 100),
      pressure,
    ],
    evaluate: ({ speed, vol, eff, dp }) => {
      const ideal = (speed * vol) / 1000;
      const q = (ideal * eff) / 100;
      return {
        metrics: [
          m("Delivered flow", q, "L/min"),
          m("Slip", ideal - q, "L/min"),
          m("Hydraulic output", (q * dp) / 600, "kW"),
        ],
        note: "Delivered flow depends on leakage at the stated differential pressure. Confirm the performance curve and independent overpressure protection.",
      };
    },
    formula:
      "Ideal L/min = rpm × cm³/rev / 1,000. Delivered = ideal × ηᵥ. Hydraulic kW = bar × L/min / 600.",
    limits:
      "Constant slip fraction at a single condition, no pulsation or compressibility. This does not size or set a relief device.",
    sources: [
      [
        "Bosch Rexroth · Gear pump displacement and flow data",
        "https://apps.boschrexroth.com/products/compact-hydraulics/ch-catalog/pdf/RE18306-02_gruppo%201_nlo.pdf#page=74",
      ],
    ],
  },
  {
    id: "head-test",
    group,
    name: "Measured differential head",
    description: "Correct gauge readings for velocity and tap elevation.",
    fields: [
      pressure,
      rho,
      flow,
      f("s", "Suction bore", "mm", 180),
      f("d", "Discharge bore", "mm", 125),
      f("z", "Discharge tap above suction", "m", 0.5, -1000),
    ],
    evaluate: ({ dp, rho, flow, s, d, z }) => {
      const pressure = (dp * 1e5) / (rho * g);
      const correction =
        (velocity(flow, d) ** 2 - velocity(flow, s) ** 2) / (2 * g);
      return {
        metrics: [
          m("Total head", pressure + correction + z, "m"),
          m("Pressure head", pressure, "m"),
          m("Velocity correction", correction, "m"),
        ],
        note: "Compare the corrected total head with the curve at the measured speed and flow. Check the pressure datum for both taps.",
      };
    },
    formula: "H = Δp/(ρg) + (v₂² − v₁²)/(2g) + Δz. v = Q/A, using SI units.",
    limits:
      "Steady liquid flow with taps at the pump connections. Use discharge minus suction for pressure and height.",
    sources: [hi, bernoulli],
  },
  {
    id: "pipe",
    group: "Process systems",
    name: "Pipe velocity & Reynolds number",
    description:
      "Check the flow regime before selecting a pipe friction model.",
    fields: [flow, bore, rho, f("mu", "Dynamic viscosity", "mPa·s", 1.1)],
    evaluate: ({ flow, id, rho, mu }) => {
      const v = velocity(flow, id),
        re = (rho * v * id) / mu;
      return {
        metrics: [
          m("Reynolds number", re, "", 0),
          m("Velocity", v, "m/s"),
          m("Velocity head", (v * v) / (2 * g), "m"),
        ],
        note:
          re < 2300
            ? "Laminar estimate. Check entry length and viscosity at operating temperature."
            : re < 4000
              ? "Transitional range. Friction estimates can be sensitive to disturbances."
              : "Turbulent estimate. Include roughness in the pressure loss model.",
        caution: re >= 2300 && re < 4000,
      };
    },
    formula: "v = 4Q/(πD²). Re = ρvD/μ. Velocity head = v²/(2g). Use SI units.",
    limits:
      "Full round pipe, Newtonian liquid. The 2,300 and 4,000 boundaries indicate approximate regimes.",
    sources: [loss],
  },
  {
    id: "fittings",
    group: "Process systems",
    name: "Fitting losses",
    description:
      "Combine local resistance coefficients at a common pipe velocity.",
    fields: [flow, bore, f("k", "Total loss coefficient", "", 6.4, 0), rho],
    evaluate: ({ flow, id, k, rho }) => {
      const v = velocity(flow, id);
      const h = (k * v * v) / (2 * g);
      return {
        metrics: [
          m("Local head loss", h, "m"),
          m("Pressure loss", (rho * g * h) / 1e5, "bar", 4),
          m("Velocity", v, "m/s"),
        ],
        note: "Use a separate calculation for fittings that refer to a different bore or velocity.",
      };
    },
    formula: "hL = ΣK v²/(2g). Δp = ρg hL.",
    limits:
      "Incompressible steady flow. Coefficients must use the same reference velocity. Excludes straight-pipe friction.",
    sources: [loss, system],
  },
  {
    id: "kv",
    group: "Process systems",
    name: "Liquid valve capacity",
    description:
      "Estimate the required metric flow coefficient at a given pressure drop.",
    fields: [flow, pressure, rho, f("rated", "Full-open Kv", "m³/h", 110)],
    evaluate: ({ flow, dp, rho, rated }) => {
      const k = flow * Math.sqrt(rho / 1000 / dp);
      return {
        metrics: [
          m("Required Kv", k, "m³/h"),
          m("Rated capacity used", (100 * k) / rated, "%"),
        ],
        note:
          k > rated
            ? "The estimated coefficient exceeds the full-open rating. Check the available pressure drop."
            : "Capacity fraction is not valve travel. Use the actual characteristic to estimate opening.",
        caution: k > rated,
      };
    },
    formula: "Kv = Q √(SG / Δp), with Q in m³/h, SG = ρ / 1,000 and Δp in bar.",
    limits:
      "Turbulent, non-choked liquid flow without attached fittings. Check cavitation, flashing, viscosity and rangeability separately.",
    sources: [
      [
        "Emerson · Valve sizing calculations",
        "https://www.emerson.com/is/content/emerson/en/final-control/flow-controls/documents/d351798x012_02.pdf",
      ],
    ],
  },
  {
    id: "power-test",
    group: "Pumps",
    name: "Field efficiency test",
    description:
      "Infer pump efficiency from measured electrical power, head and flow.",
    fields: [
      flow,
      head,
      rho,
      f("power", "Electrical input", "kW", 21),
      f("drive", "Combined drive efficiency", "%", 92, 0.01, 100),
    ],
    evaluate: ({ flow, head, rho, power, drive }) => {
      const s = (power * drive) / 100,
        h = fluidPower(flow, head, rho),
        eff = (100 * h) / s;
      return {
        metrics: [
          m("Apparent efficiency", eff, "%"),
          m("Shaft input", s, "kW"),
          m("Hydraulic output", h, "kW"),
        ],
        note:
          eff > 100
            ? "Output exceeds input. Check simultaneous readings, units and the measurement boundary."
            : "Compare against a baseline at the same flow and speed before attributing a change to wear.",
        caution: eff > 100,
      };
    },
    formula: "η = ρgQH / (Pelectrical ηdrive) in consistent SI units.",
    limits:
      "Use measured real input power, total head and simultaneous flow. Uncertainty can dominate at low load.",
    sources: [hi],
  },
];
