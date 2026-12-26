import type { Field, Metric, Tool } from "./types";

function input(
  key: string,
  label: string,
  unit: string,
  initial: number,
  min: number,
  max: number,
  step = 1,
  hint?: string,
): Field {
  return { key, label, unit, initial, min, max, step, hint };
}

const result = (
  label: string,
  value: number,
  unit: string,
  digits = 2,
): Metric => ({ label, value, unit, digits });

const nasaCompression: [string, string] = [
  "NASA Glenn · Compressor thermodynamics",
  "https://www.grc.nasa.gov/www/k-12/airplane/compth.html",
];

const airInlet = input("inlet", "Inlet temperature", "°C", 25, -80, 160, 1);
const compressorEfficiency = input(
  "eta",
  "Isentropic efficiency",
  "%",
  82,
  1,
  100,
  1,
);
const gasFlow = input("mass", "Gas mass flow", "kg/s", 5, 0.001, 5000, 0.1);
const gasRatio = input(
  "gamma",
  "Heat capacity ratio γ",
  "–",
  1.4,
  1.01,
  1.67,
  0.01,
);
const heatCapacity = input(
  "cp",
  "Specific heat at constant pressure",
  "kJ/kg·K",
  1.005,
  0.01,
  25,
  0.01,
);
const mechanical = input(
  "mechanical",
  "Mechanical efficiency",
  "%",
  97,
  1,
  100,
);
const compressors = "Compressors";
const drivers = "Drivers";

const baseModels: Tool[] = [
  {
    id: "centrifugal",
    group: compressors,
    name: "Centrifugal compressor duty",
    description:
      "Estimate the shaft input and discharge temperature of a single adiabatic stage.",
    fields: [
      input(
        "ratio",
        "Pressure ratio",
        "–",
        2.5,
        1.01,
        6,
        0.01,
        "Divide absolute discharge pressure by absolute suction pressure.",
      ),
      airInlet,
      gasFlow,
      compressorEfficiency,
      mechanical,
      gasRatio,
      heatCapacity,
    ],
    evaluate: ({ ratio, inlet, mass, eta, mechanical, gamma, cp }) => {
      const rise =
        ((inlet + 273.15) * (ratio ** (1 - 1 / gamma) - 1)) / (eta / 100);
      const power = mass * cp * rise;
      return {
        metrics: [
          result("Shaft input", power / (mechanical / 100), "kW", 1),
          result("Discharge temperature", inlet + rise, "°C", 1),
          result("Power to gas", power, "kW", 1),
        ],
        note: "The shaft supplies both the gas enthalpy rise and mechanical losses. Compare the predicted temperature with the gas and material limits.",
      };
    },
    formula:
      "ΔT = T₁ [r^((γ−1)/γ) − 1] / ηᵢₛ. Gas power = ṁ cₚ ΔT. Shaft input = gas power / ηₘ. Use kelvin and decimal efficiencies.",
    limits:
      "Ideal gas with constant properties. Use consistent total pressures, temperature, γ and cₚ. Real-gas effects, cooling and proximity to surge require a performance map and a property model.",
    sources: [nasaCompression],
  },
  {
    id: "surge",
    group: compressors,
    name: "Surge flow margin",
    description:
      "Compare a centrifugal compressor operating point with the surge and control lines at one corrected speed.",
    fields: [
      input(
        "flow",
        "Operating flow",
        "kg/s",
        22,
        0,
        50,
        0.1,
        "Use corrected mass flow on the same map basis for all three points.",
      ),
      input("surge", "Surge line flow", "kg/s", 17, 0.001, 5000, 0.1),
      input("control", "Control line flow", "kg/s", 19, 0.001, 5000, 0.1),
    ],
    evaluate: ({ flow, surge, control }) => {
      if (control <= surge)
        throw new Error("Enter a control line flow above the surge line flow.");
      return {
        metrics: [
          result(
            "Margin over surge flow",
            (100 * (flow - surge)) / surge,
            "%",
            1,
          ),
          result("Flow above control line", flow - control, "kg/s"),
          result("Flow above surge line", flow - surge, "kg/s"),
        ],
        caution: flow <= control,
        note:
          flow <= surge
            ? "The point is at or below the entered surge flow. The steady operating assumption may no longer hold."
            : flow <= control
              ? "The point has reached or crossed the control line despite a positive surge margin."
              : "This point lies above the entered control flow. A sudden process change can still move it towards surge.",
      };
    },
    formula:
      "Flow margin = 100 × (Q − Qₛ) / Qₛ. Control distance = Q − Q꜀. The denominator here is the surge flow.",
    limits:
      "Compare points on the same corrected speed line for the same gas. Map conventions differ. This static distance cannot establish anti-surge settings, transient protection or valve sizing.",
    sources: [
      [
        "Emerson · Surge and anti-surge control",
        "https://www.emerson.com/is/content/emerson/en/corporate/shared-assets/documents/emerson-solution-for-optimal-turbomachinery-control.pdf#page=10",
      ],
    ],
  },
  {
    id: "intercooling",
    group: compressors,
    name: "Two-stage intercooling",
    description:
      "Vary the stage split to find the lowest compression work with complete intercooling.",
    fields: [
      input("middle", "Interstage pressure", "bar(a)", 4, 0.1, 25, 0.1),
      input("low", "Inlet pressure", "bar(a)", 1, 0.01, 100, 0.1),
      input("high", "Final pressure", "bar(a)", 16, 0.1, 200, 0.1),
      airInlet,
      compressorEfficiency,
      gasFlow,
    ],
    evaluate: ({ middle, low, high, inlet, eta, mass }) => {
      if (!(low < middle && middle < high))
        throw new Error(
          "Keep interstage pressure strictly between inlet and final pressure.",
        );
      // Constant-property dry air, with both stages starting at the same temperature.
      const power = (ratio: number) =>
        (mass * 1.005 * (inlet + 273.15) * (ratio ** (2 / 7) - 1)) /
        (eta / 100);
      const first = power(middle / low);
      const total = first + power(high / middle);
      const optimum = Math.sqrt(low * high);
      const penalty = total - 2 * power(Math.sqrt(high / low));
      return {
        metrics: [
          result("Power to gas", total, "kW", 1),
          result("Minimum-work split", optimum, "bar(a)"),
          result("Extra power vs minimum", Math.max(0, penalty), "kW", 1),
          result("Intercooler heat duty", first, "kW", 1),
        ],
        note: "Equal stage pressure ratios minimise work here. The intercooler removes the entire first-stage enthalpy rise before the next stage.",
      };
    },
    formula:
      "r₁ = pₘ/p₁, r₂ = p₂/pₘ. P = ṁ cₚ T₁ (r₁^(2/7) + r₂^(2/7) − 2) / ηᵢₛ. Minimum at pₘ = √(p₁ p₂). T₁ in K.",
    limits:
      "Dry air with γ = 1.4 and cₚ = 1.005 kJ/(kg·K), equal efficiencies, no pressure losses and cooling to inlet temperature. Excludes drive losses, condensate and phase changes.",
    sources: [
      [
        "Purdue University · Multistage compression",
        "https://engineering.purdue.edu/CFDLAB/class/me200/filesFall2010/me200_notes_f10_week12.pdf#page=6",
      ],
      nasaCompression,
    ],
  },
  {
    id: "cylinder",
    group: compressors,
    name: "Reciprocating displacement",
    description:
      "Relate crank speed and cylinder geometry to swept flow and mean piston speed.",
    fields: [
      input("rpm", "Crank speed", "rpm", 900, 10, 3000, 10),
      input("bore", "Cylinder bore", "mm", 180, 1, 2000, 1),
      input("stroke", "Piston stroke", "mm", 130, 1, 2000, 1),
      {
        key: "ends",
        label: "Active ends",
        unit: "",
        initial: 2,
        options: [
          [1, "Head end only"],
          [2, "Double acting"],
          [3, "Crank end only"],
        ],
      },
      {
        ...input("rod", "Piston rod diameter", "mm", 40, 0.1, 1500, 1),
        visible: (v) => v.ends !== 1,
      },
      input("count", "Identical cylinders in parallel", "–", 2, 1, 24),
    ],
    evaluate: ({ rpm, bore, stroke, rod, count, ends }) => {
      if (ends !== 1 && rod >= bore)
        throw new Error("Rod diameter must be smaller than the bore.");
      if (!Number.isInteger(count))
        throw new Error("Enter a whole number of parallel cylinders.");
      const head = (Math.PI * bore ** 2) / 4;
      const crank = ends === 1 ? 0 : head - (Math.PI * rod ** 2) / 4;
      const litres = (((ends === 3 ? 0 : head) + crank) * stroke) / 1e6;
      return {
        metrics: [
          result("Swept flow", (litres * count * rpm) / 1000, "m³/min", 3),
          result("Mean piston speed", (2 * stroke * rpm) / 60000, "m/s"),
          result("Per cylinder per turn", litres, "L", 3),
        ],
        note: "Use swept flow in the clearance calculation to estimate suction capacity. Mean piston speed uses the full out-and-back distance regardless of the active ends.",
      };
    },
    formula:
      "Aₕ = πD²/4, A꜀ = π(D²−d²)/4. Swept flow = sum of active areas × stroke × rpm × cylinder count. Mean speed = 2 × stroke × rpm / 60 with lengths in metres.",
    limits:
      "One rod on the crank side. Only add cylinders sharing one suction condition. Clearance, leakage, valve dynamics, peak speeds and allowable loads need separate checks.",
    sources: [
      [
        "Ariel · Piston displacement",
        "https://www.arielcorp.com/support/application-manual/definitions-and-terms/piston_displacement.html",
      ],
      [
        "Ariel · Piston speed",
        "https://www.arielcorp.com/support/application-manual/performance-application-limits/maximum_allowable_piston_speed.html",
      ],
    ],
  },
  {
    id: "re-expansion",
    group: compressors,
    name: "Clearance & re-expansion",
    description:
      "See how trapped gas reduces fresh suction capacity in a reciprocating compressor.",
    fields: [
      input(
        "clearance",
        "Clearance volume",
        "%",
        8,
        0,
        60,
        0.1,
        "Express trapped volume as a percentage of swept volume.",
      ),
      input("ratio", "Absolute pressure ratio", "–", 3, 1.01, 20, 0.01),
      input("n", "Re-expansion exponent", "–", 1.3, 1, 1.67, 0.01),
      input("swept", "Swept flow", "m³/min", 11.6, 0.001, 10000, 0.1),
    ],
    evaluate: ({ clearance, ratio, n, swept }) => {
      const loss = (clearance / 100) * (ratio ** (1 / n) - 1);
      if (loss >= 1)
        throw new Error(
          "Re-expansion consumes the full stroke. Check clearance and absolute pressure ratio.",
        );
      return {
        metrics: [
          result("Volumetric efficiency", 100 * (1 - loss), "%", 1),
          result("Fresh suction flow", swept * (1 - loss), "m³/min", 3),
          result("Lost capacity", swept * loss, "m³/min", 3),
        ],
        note: "Trapped gas expands before the suction valve can open. Report volume at inlet conditions and use a separate calculation for each end if clearances differ.",
      };
    },
    formula:
      "For pVⁿ = constant, ηᵥ = 1 − C (r^(1/n) − 1). Inlet capacity = swept flow × ηᵥ. C is the clearance fraction.",
    limits:
      "A geometric estimate only. Assumes fixed polytropic exponent, no valve pressure drop, no leakage and no inlet heating. Clearance here is a volume fraction, not a measured wear gap.",
    sources: [
      [
        "Ariel · Effect of clearance on capacity",
        "https://www.arielcorp.com/support/application-manual/calculations/compressor_theory.html",
      ],
    ],
  },
  {
    id: "screw",
    group: compressors,
    name: "Rotary screw specific energy",
    description:
      "Compare the energy per unit of free air delivered across two operating points.",
    fields: [
      input(
        "flow",
        "Free air delivery",
        "m³/min",
        12,
        0.1,
        50,
        0.1,
        "Use inlet-referenced flow at the package discharge.",
      ),
      input("power", "Package input", "kW", 78, 0.01, 5000, 0.1),
      input(
        "refFlow",
        "Reference free air delivery",
        "m³/min",
        13,
        0.01,
        5000,
        0.1,
      ),
      input("refPower", "Reference package input", "kW", 80, 0.01, 5000, 0.1),
    ],
    evaluate: ({ flow, power, refFlow, refPower }) => {
      const rate = power / flow;
      const reference = refPower / refFlow;
      return {
        metrics: [
          result("Specific energy", rate / 60, "kWh/m³", 4),
          result("Specific power", rate, "kW/(m³/min)"),
          result("Change vs reference", 100 * (rate / reference - 1), "%", 1),
        ],
        note:
          rate > reference
            ? "Energy per delivered cubic metre is higher. Check discharge pressure, loading and the package boundary before attributing the difference to wear."
            : "Energy per delivered cubic metre is at or below the reference. Verify that both cases meet the same delivery pressure.",
      };
    },
    formula:
      "Specific power = package kW / free air delivery in m³/min. Divide by 60 for kWh/m³. Change = 100 × (specific power / reference specific power − 1).",
    limits:
      "Compare like inlet bases, discharge pressures and auxiliaries. Use concurrent measured power and flow. A flow sweep at fixed power is a sensitivity check, not a part-load curve.",
    sources: [
      [
        "CAGI · Rotary compressor data sheet",
        "https://www.cagi.org/assets/documents/pdfs/RotaryCompressorUniformTestMethodNotApplicable.pdf?updated=1655232511",
      ],
    ],
  },
  {
    id: "fan",
    group: compressors,
    name: "Fan speed & power",
    description:
      "Estimate the effect of a speed change on airflow, pressure rise and shaft demand.",
    fields: [
      input("speed", "Proposed speed", "rpm", 900, 100, 2400, 10),
      input("base", "Measured speed", "rpm", 1000, 1, 20000, 1),
      input("flow", "Measured airflow", "m³/s", 20, 0.001, 5000, 0.1),
      input("rise", "Measured total pressure rise", "Pa", 480, 1, 20000, 1),
      input("power", "Measured shaft input", "kW", 15, 0.001, 5000, 0.1),
    ],
    evaluate: ({ speed, base, flow, rise, power }) => {
      if (flow * rise > 1000 * power)
        throw new Error(
          "Air power exceeds shaft input. Check flow, total pressure and units.",
        );
      const r = speed / base;
      return {
        metrics: [
          result("Shaft input", power * r ** 3, "kW"),
          result("Airflow", flow * r, "m³/s"),
          result("Total pressure rise", rise * r ** 2, "Pa", 1),
          result("Power change", (r ** 3 - 1) * 100, "%", 1),
        ],
        note: "Power scales with speed cubed at similar operating points. Check the system curve, blade stress, motor capacity and drive limits before considering a speed change.",
      };
    },
    formula:
      "For r = new speed / measured speed, Q₂ = Q₁ r, Δp₂ = Δp₁ r² and P₂ = P₁ r³.",
    limits:
      "Constant density, geometry and efficiency at dynamically similar points. Static system pressure, changed blade pitch, compressibility or stall can invalidate the projection.",
    sources: [
      [
        "AMCA · Similarity and fan laws, Annex E",
        "https://www.amca.org/assets/resources/public/pdf/Education%20Modules/AMCA%20210-16.pdf#page=62",
      ],
    ],
  },
  {
    id: "steam",
    group: drivers,
    name: "Steam turbine output",
    description:
      "Calculate shaft power and steam consumption from an isentropic enthalpy drop.",
    fields: [
      input("flow", "Steam flow", "t/h", 24, 0.1, 150, 0.1),
      input("h1", "Inlet enthalpy", "kJ/kg", 3240, 1, 6000),
      input(
        "h2s",
        "Isentropic outlet enthalpy",
        "kJ/kg",
        2520,
        1,
        6000,
        1,
        "Look up at outlet pressure and inlet entropy.",
      ),
      input("eta", "Isentropic efficiency", "%", 80, 1, 100),
      mechanical,
    ],
    evaluate: ({ flow, h1, h2s, eta, mechanical }) => {
      if (h2s >= h1)
        throw new Error(
          "Isentropic outlet enthalpy must be lower than inlet enthalpy.",
        );
      const drop = ((h1 - h2s) * eta) / 100;
      const specific = (drop * mechanical) / 100;
      return {
        metrics: [
          result("Shaft output", (specific * flow) / 3.6, "kW", 1),
          result("Specific steam rate", 3600 / specific, "kg/kWh"),
          result("Actual outlet enthalpy", h1 - drop, "kJ/kg", 1),
        ],
        note: "The steam rate is the mass required per shaft kWh. At a fixed enthalpy drop and fixed efficiencies, it stays constant as flow changes.",
      };
    },
    formula:
      "Δh = ηᵢₛ (h₁ − h₂ₛ). Shaft kW = (flow in t/h ÷ 3.6) × Δh × ηₘ. Steam rate = 3600 / (Δh × ηₘ).",
    limits:
      "Single adiabatic expansion with no extraction, leakage or generator losses. Use consistent steam-table states. Exhaust quality, wetness and mechanical limits need separate review.",
    sources: [
      [
        "Purdue University · Isentropic turbine efficiency",
        "https://www.purdue.edu/freeform/me200/wp-content/uploads/sites/29/2023/03/ME-200-Chapter-6.pdf#page=54",
      ],
    ],
  },
  {
    id: "brayton",
    group: drivers,
    name: "Gas turbine cycle",
    description:
      "Explore how compressor pressure ratio changes net Brayton cycle output and thermal efficiency.",
    fields: [
      input("ratio", "Pressure ratio", "–", 12, 1.1, 40, 0.1),
      input("inlet", "Compressor inlet", "°C", 15, -80, 120),
      input("hot", "Turbine inlet", "°C", 1100, 100, 1800),
      input(
        "compressor",
        "Compressor efficiency",
        "%",
        85,
        1,
        100,
        1,
        "Isentropic efficiency",
      ),
      input(
        "turbine",
        "Turbine efficiency",
        "%",
        89,
        1,
        100,
        1,
        "Isentropic efficiency",
      ),
      input("mass", "Air mass flow", "kg/s", 35, 0.01, 5000, 0.1),
    ],
    evaluate: ({ ratio, inlet, hot, compressor, turbine, mass }) => {
      const t1 = inlet + 273.15;
      const t3 = hot + 273.15;
      const factor = ratio ** (2 / 7);
      const rise = (t1 * (factor - 1)) / (compressor / 100);
      const drop = (t3 * (1 - 1 / factor) * turbine) / 100;
      const heat = t3 - t1 - rise;
      if (heat <= 0)
        throw new Error(
          "Turbine inlet temperature must exceed the compressor discharge temperature.",
        );
      const net = drop - rise;
      return {
        metrics: [
          result("Net cycle output", net * mass * 1.005, "kW", 1),
          result("Thermal efficiency", (100 * net) / heat, "%", 1),
          result("Exhaust temperature", hot - drop, "°C", 1),
          result("Compressor input", rise * mass * 1.005, "kW", 1),
        ],
        caution: net <= 0,
        note:
          net <= 0
            ? "The turbine cannot cover the compressor demand at this point. The model predicts no positive net output."
            : "The compressor consumes part of the expansion work. Setting both efficiencies to 100% gives the ideal air-standard cycle.",
      };
    },
    formula:
      "x = r^(2/7). ΔT꜀ = T₁ (x − 1) / η꜀. ΔTₜ = T₃ (1 − 1/x) ηₜ. Net power = ṁ cₚ (ΔTₜ − ΔT꜀). Efficiency = (ΔTₜ − ΔT꜀) / (T₃ − T₁ − ΔT꜀). Temperatures in kelvin.",
    limits:
      "Simple air-standard cycle with γ = 1.4, cₚ = 1.005 kJ/(kg·K) and equal compression and expansion ratios. Ignores fuel mass, cooling bleeds, pressure losses and mechanical or generator losses.",
    sources: [
      nasaCompression,
      [
        "NASA Glenn · Turbine thermodynamics",
        "https://www.grc.nasa.gov/www/k-12/airplane/powtrbth.html",
      ],
    ],
  },
  {
    id: "exhaust",
    group: drivers,
    name: "Exhaust heat recovery",
    description:
      "Estimate the sensible heat available as exhaust gas cools and compare the selected stack temperature with a site limit.",
    fields: [
      input("outlet", "Stack temperature", "°C", 160, 30, 600),
      input("inlet", "Exhaust inlet", "°C", 510, 31, 1800),
      input("mass", "Exhaust mass flow", "kg/s", 35, 0.001, 5000, 0.1),
      input("cp", "Mean specific heat", "kJ/kg·K", 1.1, 0.01, 25, 0.01),
      input(
        "minimum",
        "Minimum stack temperature",
        "°C",
        140,
        0,
        1000,
        1,
        "Use a site-specific value accounting for dew point and corrosion.",
      ),
    ],
    evaluate: ({ outlet, inlet, mass, cp, minimum }) => {
      if (outlet >= inlet)
        throw new Error("The stack must be cooler than the incoming exhaust.");
      return {
        metrics: [
          result("Heat released", mass * cp * (inlet - outlet), "kW", 1),
          result("Temperature drop", inlet - outlet, "K", 1),
          result("Margin over minimum", outlet - minimum, "K", 1),
        ],
        caution: outlet <= minimum,
        note:
          outlet <= minimum
            ? "At or below the entered minimum. The heat estimate assumes dry gas and can become invalid if condensate forms."
            : "This is the gas-side energy change. Check heat demand, the cold-side temperature profile and exchanger losses to estimate useful recovery.",
      };
    },
    formula: "Heat released = ṁ cₚ (Tᵢₙ − Tₒᵤₜ). Stack margin = Tₒᵤₜ − Tₘᵢₙ.",
    limits:
      "Steady sensible cooling with a mean specific heat, no phase change and no bypass. The example minimum is illustrative. Determine dew point and minimum metal temperatures separately.",
    sources: [
      [
        "California State University, Northridge · Heat exchanger balances",
        "https://www.csun.edu/~lcaretto/me375/09-heat%20exchangers.pdf#page=4",
      ],
    ],
  },
];

const additionalModels: Tool[] = [
  {
    id: "screw-flow",
    group: compressors,
    name: "Screw displacement & slip",
    description:
      "Compare theoretical rotor displacement with measured inlet-referenced capacity at one speed.",
    fields: [
      input("flow", "Measured inlet flow", "m³/min", 12, 0, 30, 0.1),
      input(
        "volume",
        "Displacement per drive turn",
        "L/rev",
        4.5,
        0.001,
        1000,
        0.01,
      ),
      input("speed", "Drive rotor speed", "rpm", 3000, 1, 100000, 10),
    ],
    evaluate: ({ flow, volume, speed }) => {
      const capacity = (volume * speed) / 1000;
      const excess = flow > capacity;
      return {
        metrics: [
          result("Apparent slip", capacity - flow, "m³/min", 3),
          result("Geometric capacity", capacity, "m³/min", 3),
          result("Volumetric efficiency", (flow / capacity) * 100, "%", 1),
        ],
        caution: excess,
        note: excess
          ? "Flow exceeds geometric capacity. Reconcile inlet reference conditions, the rotor speed and displacement before interpreting the difference."
          : "The flow difference includes more than internal leakage. Inlet heating, throttling, unloading and flow measurement bias can change the result.",
      };
    },
    formula:
      "Swept capacity = litres per rotor revolution × rpm / 1000. Apparent slip = capacity − flow. Volumetric efficiency = 100 × flow / capacity.",
    limits:
      "Use the full-load displacement for the measured drive rotor and a common inlet basis. This difference alone cannot diagnose rotor or casing wear.",
    sources: [
      [
        "Purdue University · Positive displacement compressors",
        "https://www.purdue.edu/freeform/me418/wp-content/uploads/sites/30/2024/09/Chapter-SM-6-Ref-Compressors.pdf",
      ],
    ],
  },
  {
    id: "rod-force",
    group: compressors,
    name: "Piston gas force",
    description:
      "Resolve opposing pressure forces across a double-acting piston at a single crank angle.",
    fields: [
      input("head", "Head-end pressure", "bar(a)", 12, 0.1, 80, 0.1),
      input("crank", "Crank-end pressure", "bar(a)", 3, 0.01, 1000, 0.1),
      input(
        "back",
        "Pressure on exposed rod end",
        "bar(a)",
        1,
        0.01,
        1000,
        0.1,
      ),
      input("bore", "Cylinder bore", "mm", 180, 1, 2000, 1),
      input("rod", "Piston rod diameter", "mm", 40, 0.1, 1500, 1),
    ],
    evaluate: ({ head, crank, back, bore, rod }) => {
      if (rod >= bore)
        throw new Error("Rod diameter must be smaller than the bore.");
      const headForce = ((head - back) * Math.PI * bore ** 2) / 4e4;
      const crankForce =
        ((crank - back) * Math.PI * (bore ** 2 - rod ** 2)) / 4e4;
      return {
        metrics: [
          result("Net gas force", headForce - crankForce, "kN"),
          result("Head-end contribution", headForce, "kN"),
          result("Crank-end contribution", -crankForce, "kN"),
        ],
        note: "Positive force acts towards the crank. Use simultaneous internal cylinder pressures, since line measurements miss valve losses and angular variation.",
      };
    },
    formula:
      "F = (pₕ − pᵦ) πD²/4 − (p꜀ − pᵦ) π(D²−d²)/4. Multiply bar × mm² by 0.0001 for kN.",
    limits:
      "One rod, one back pressure and one instant. No inertia, friction or angular sweep. Peak rod loading and crosshead pin reversal require a complete crank-angle analysis.",
    sources: [
      [
        "Ariel · Internal gas rod load",
        "https://www.arielcorp.com/support/application-manual/definitions-and-terms/internal_rod_load_gas.html",
      ],
    ],
  },
  {
    id: "aftercooler",
    group: compressors,
    name: "Aftercooler water demand",
    description:
      "Estimate the cooling water needed to meet a discharge gas outlet temperature.",
    fields: [
      input("target", "Gas outlet target", "°C", 40, 5, 160, 1),
      input("inlet", "Hot gas inlet", "°C", 145, 1, 1000),
      gasFlow,
      heatCapacity,
      input("cold", "Water inlet", "°C", 22, 1, 95),
      input("warm", "Water outlet", "°C", 32, 1, 98),
    ],
    evaluate: ({ target, inlet, mass, cp, cold, warm }) => {
      if (cold >= warm)
        throw new Error("Cooling water must leave warmer than it enters.");
      if (target >= inlet)
        throw new Error("Set a gas outlet temperature below the gas inlet.");
      const approach = Math.min(target - cold, inlet - warm);
      if (approach <= 0)
        throw new Error(
          "Both counterflow end temperature differences must be positive.",
        );
      const heat = mass * cp * (inlet - target);
      return {
        metrics: [
          result("Water mass flow", heat / (4.18 * (warm - cold)), "kg/s"),
          result("Heat duty", heat, "kW", 1),
          result("Minimum end approach", approach, "K", 1),
        ],
        note: "A smaller gas outlet target increases cooling duty. Check the gas dew point before assuming all heat transfer is sensible.",
      };
    },
    formula:
      "Duty = ṁg cₚ,g (Tg,in − Tg,out). Water demand = duty / [4.18 (Tw,out − Tw,in)].",
    limits:
      "Counterflow exchanger with liquid water at 4.18 kJ/(kg·K), dry gas, constant properties and no losses. Condensation adds latent heat. Surface area, fouling and pressure drop are outside this balance.",
    sources: [
      [
        "California State University, Northridge · Heat exchanger balances",
        "https://www.csun.edu/~lcaretto/me375/09-heat%20exchangers.pdf#page=4",
      ],
    ],
  },
  {
    id: "impeller",
    group: compressors,
    name: "Impeller tip similarity",
    description:
      "Compare blade tip speed with inlet sound speed and calculate a diameter-based Reynolds number.",
    fields: [
      input("speed", "Shaft speed", "rpm", 18000, 100, 50000, 100),
      input("diameter", "Impeller diameter", "mm", 320, 1, 5000),
      input("sound", "Inlet speed of sound", "m/s", 345, 1, 5000),
      input("density", "Inlet density", "kg/m³", 1.18, 0.001, 1000, 0.01),
      input("viscosity", "Dynamic viscosity", "µPa·s", 18.5, 0.01, 10000, 0.1),
    ],
    evaluate: ({ speed, diameter, sound, density, viscosity }) => {
      const metres = diameter / 1000;
      const tip = (Math.PI * metres * speed) / 60;
      return {
        metrics: [
          result("Tip Mach number", tip / sound, "–", 3),
          result("Tip speed", tip, "m/s"),
          result(
            "Reynolds number",
            (density * tip * metres) / (viscosity * 1e-6),
            "–",
            0,
          ),
        ],
        note: "Use the same reference diameter, velocity and gas state when comparing machines. Local relative Mach number also depends on the inlet velocity triangle.",
      };
    },
    formula:
      "U = πDN / 60. Mᵤ = U / a. Reᴅ = ρ U D / μ. Diameter in m, speed in rpm and dynamic viscosity in Pa·s.",
    limits:
      "Similarity indicators only. Diameter-based Reynolds number differs from blade-width or chord definitions. Neither quantity establishes choke, mechanical speed limits or allowable stress.",
    sources: [
      [
        "NASA Glenn · Mach number",
        "https://www.grc.nasa.gov/www/k-12/airplane/mach.html",
      ],
      [
        "NASA Glenn · Reynolds number",
        "https://www.grc.nasa.gov/www/k-12/airplane/reynolds.html",
      ],
    ],
  },
  {
    id: "indicated",
    group: compressors,
    name: "Reciprocating compression power",
    description:
      "Compare ideal polytropic compression with the isothermal limit for the same fresh inlet flow.",
    fields: [
      input("high", "Discharge pressure", "bar(a)", 6, 0.1, 30, 0.1),
      input("low", "Suction pressure", "bar(a)", 2, 0.01, 300, 0.1),
      input("flow", "Fresh suction flow", "m³/min", 10, 0.001, 5000, 0.1),
      input("n", "Polytropic exponent", "–", 1.3, 1, 1.67, 0.01),
    ],
    evaluate: ({ high, low, flow, n }) => {
      if (high <= low)
        throw new Error("Discharge pressure must exceed suction pressure.");
      const logRatio = Math.log(high / low);
      const scale = (100 * low * flow) / 60;
      const exponent = (n - 1) / n;
      const isothermal = scale * logRatio;
      const power =
        n === 1
          ? isothermal
          : (scale * Math.expm1(exponent * logRatio)) / exponent;
      return {
        metrics: [
          result("Ideal indicated power", power, "kW"),
          result("Isothermal power", isothermal, "kW"),
          result(
            "Extra work vs isothermal",
            100 * (power / isothermal - 1),
            "%",
            1,
          ),
        ],
        note: "Use fresh inlet volume after clearance effects. As the exponent approaches one, compression approaches the constant-temperature case.",
      };
    },
    formula:
      "r = p₂/p₁, a = (n−1)/n. Ideal power = p₁ Q₁ (rᵃ−1) / a. At n = 1 use p₁ Q₁ ln(r). Use kPa and m³/s.",
    limits:
      "Ideal gas, reversible compression and matching re-expansion exponents. A measured pressure–volume loop is needed for actual indicated work. Excludes leakage, valves, friction and drive losses.",
    sources: [
      [
        "Purdue University · Polytropic compression",
        "https://engineering.purdue.edu/CFDLAB/class/me200/filesFall2010/me200_notes_f10_week12.pdf#page=6",
      ],
    ],
  },
  {
    id: "extraction",
    group: drivers,
    name: "Steam extraction balance",
    description:
      "Compare the power produced with and without a side stream between two turbine stages.",
    fields: [
      input("fraction", "Steam extracted", "%", 20, 0, 99, 1),
      input("flow", "Inlet flow", "t/h", 24, 0.01, 5000, 0.1),
      input("h1", "Inlet enthalpy", "kJ/kg", 3240, 1, 6000),
      input("h2", "Extraction enthalpy", "kJ/kg", 2900, 1, 6000),
      input("h3", "Exhaust enthalpy", "kJ/kg", 2500, 1, 6000),
      mechanical,
    ],
    evaluate: ({ fraction, flow, h1, h2, h3, mechanical }) => {
      if (!(h1 > h2 && h2 > h3))
        throw new Error("Enthalpy must decrease through both turbine stages.");
      const extracted = (fraction * flow) / 100;
      const noBleed = ((flow / 3.6) * (h1 - h3) * mechanical) / 100;
      const lost = ((extracted / 3.6) * (h2 - h3) * mechanical) / 100;
      return {
        metrics: [
          result("Shaft output", noBleed - lost, "kW", 1),
          result("Power forgone", lost, "kW", 1),
          result("Steam extracted", extracted, "t/h"),
          result("Exhaust flow", flow - extracted, "t/h"),
        ],
        note: "The upstream stage still sees the full flow. Each tonne extracted bypasses only the downstream expansion in this comparison.",
      };
    },
    formula:
      "P = ηₘ ṁ [(h₁ − h₂) + (1 − y)(h₂ − h₃)]. Use actual stream enthalpies, mass flow in kg/s and extraction fraction y.",
    limits:
      "One adiabatic extraction at fixed actual steam states. Excludes reheat, gland leaks, off-design efficiency changes and minimum exhaust flow constraints.",
    sources: [
      [
        "University of Colorado Boulder · Two-stage steam turbine",
        "https://ceae.colorado.edu/~silverst/aren2110/homework%207%20s11%20solutions.pdf#page=7",
      ],
    ],
  },
  {
    id: "intake",
    group: drivers,
    name: "Gas turbine intake density",
    description:
      "Estimate how ambient conditions and inlet losses change the air mass available at fixed volume flow.",
    fields: [
      input("ambient", "Inlet temperature", "°C", 35, -60, 75),
      input(
        "pressure",
        "Atmospheric pressure",
        "kPa(a)",
        101.325,
        10,
        130,
        0.1,
      ),
      input("loss", "Intake pressure loss", "kPa", 1.2, 0, 30, 0.1),
      input("flow", "Inlet volume flow", "m³/s", 30, 0.001, 2000, 0.1),
    ],
    evaluate: ({ ambient, pressure, loss, flow }) => {
      if (loss >= pressure)
        throw new Error(
          "Pressure loss must be less than absolute atmospheric pressure.",
        );
      const density = (pressure - loss) / (0.28705 * (ambient + 273.15));
      const reference = 101.325 / (0.28705 * 288.15);
      return {
        metrics: [
          result("Air mass flow", density * flow, "kg/s"),
          result("Inlet density", density, "kg/m³", 3),
          result(
            "Change vs reference",
            100 * (density / reference - 1),
            "%",
            1,
          ),
        ],
        note: "The reference uses 15 °C, 101.325 kPa absolute and no inlet losses. Warmer air carries less mass per cubic metre at constant pressure.",
      };
    },
    formula:
      "ρ = (pₐₜₘ − Δp) / (R T), ṁ = ρ Q. Use dry air R = 0.28705 kJ/(kg·K), absolute temperature in K and pressure in kPa.",
    limits:
      "Fixed volumetric throughput and ideal dry air. Humidity, compressor matching, corrected speed and turbine control affect actual output. The mass-flow change is not a power derating factor.",
    sources: [
      [
        "NASA Glenn · Equation of state",
        "https://www.grc.nasa.gov/www/k-12/airplane/eqstat.html",
      ],
    ],
  },
];

export const thermoTools: Tool[] = [...baseModels, ...additionalModels].sort(
  (a, b) => (a.group === b.group ? 0 : a.group === compressors ? -1 : 1),
);
