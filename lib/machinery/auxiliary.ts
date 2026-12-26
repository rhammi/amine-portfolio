import type { Field, Tool } from "./types";

const auxiliary = "Auxiliary systems";
const sealing = "Sealing systems";
const mechanical = "Mechanical integrity";

const flowRef: [string, string] = [
  "OpenStax · Volume flow and hydrostatic pressure",
  "https://openstax.org/books/university-physics-volume-1/pages/14-key-equations",
];
const thermalRef: [string, string] = [
  "Prüftechnik · Thermal growth and shaft alignment",
  "https://blog.pruftechnik.com/thermal-expansion-shaft-misalignment/",
];

const density: Field = {
  key: "density",
  label: "Oil density",
  unit: "kg/m³",
  initial: 860,
  min: 1,
  max: 3000,
};
const coefficient: Field = {
  key: "alpha",
  label: "Expansion coefficient",
  unit: "µm/m·K",
  initial: 12,
  min: 0,
  max: 500,
  step: 0.1,
};
const temperature: Field = {
  key: "change",
  label: "Temperature change",
  unit: "K",
  initial: 50,
  min: -250,
  max: 1000,
  step: 1,
};

export const auxiliaryTools: Tool[] = [
  {
    id: "retention",
    name: "Oil reservoir retention",
    group: auxiliary,
    description:
      "Estimate average residence time from circulating volume and return flow.",
    fields: [
      {
        key: "flow",
        label: "Return flow",
        unit: "L/min",
        initial: 120,
        min: 0.01,
        max: 1e5,
        step: 1,
      },
      {
        key: "volume",
        label: "Active oil volume",
        unit: "L",
        initial: 840,
        min: 0.01,
        max: 1e6,
        hint: "Exclude freeboard, dead zones and isolated compartments.",
      },
      {
        key: "target",
        label: "Target retention",
        unit: "min",
        initial: 5,
        min: 0.01,
        max: 1e4,
      },
    ],
    evaluate({ flow, volume, target }) {
      const time = volume / flow;
      return {
        metrics: [
          { label: "Mean residence", value: time, unit: "min" },
          { label: "Target volume", value: flow * target, unit: "L" },
          { label: "Spare volume", value: volume - flow * target, unit: "L" },
          { label: "Turnovers", value: 60 / time, unit: "per h" },
        ],
        caution: time < target,
        note:
          time < target
            ? "At this flow, oil returns sooner on average than the target allows."
            : "The mean meets the target. Check for flow paths that bypass the settling area.",
      };
    },
    formula:
      "Mean residence time = active oil volume / return flow. Target volume = flow × target time.",
    limits:
      "Steady circulation. Individual fluid paths vary. The result cannot establish air release, water separation or cooling capacity.",
    sources: [flowRef],
  },
  {
    id: "coastdown",
    name: "Overhead rundown tank",
    group: auxiliary,
    description:
      "Check oil inventory and gravity pressure at the lowest usable level during coastdown.",
    fields: [
      {
        key: "flow",
        label: "Coastdown oil demand",
        unit: "L/min",
        initial: 75,
        min: 0.01,
        max: 1e5,
        step: 1,
      },
      {
        key: "time",
        label: "Required duration",
        unit: "min",
        initial: 4,
        min: 0.01,
        max: 1e4,
        hint: "Include any required additional run-down time.",
      },
      {
        key: "volume",
        label: "Usable oil volume",
        unit: "L",
        initial: 375,
        min: 0,
        max: 1e6,
      },
      {
        key: "head",
        label: "Minimum head above users",
        unit: "m",
        initial: 8,
        min: 0,
        max: 500,
      },
      density,
      {
        key: "loss",
        label: "Dynamic loss at demand",
        unit: "bar",
        initial: 0.1,
        min: 0,
        max: 100,
        hint: "Include line, valve and velocity effects. Update for each flow.",
      },
      {
        key: "required",
        label: "Required inlet pressure",
        unit: "bar(g)",
        initial: 0.4,
        min: 0,
        max: 100,
      },
    ],
    evaluate({ flow, time, volume, head, density, loss, required }) {
      const duration = volume / flow;
      const margin = (density * 9.80665 * head) / 1e5 - loss - required;
      const short = [
        duration < time && "oil volume",
        margin < 0 && "gravity pressure",
      ].filter(Boolean);
      return {
        metrics: [
          { label: "Available duration", value: duration, unit: "min" },
          { label: "Oil needed", value: flow * time, unit: "L" },
          { label: "Time margin", value: duration - time, unit: "min" },
          { label: "Pressure margin", value: margin, unit: "bar", digits: 3 },
        ],
        caution: !!short.length,
        note: short.length
          ? `Shortfall in ${short.join(" and ")} at the entered demand. Verify the rundown profile.`
          : "Both static checks meet the entered targets. Verify delivery through the full coastdown.",
      };
    },
    formula:
      "Duration = usable volume / demand. Pressure margin in bar = ρ × 9.80665 × minimum head / 100,000 − dynamic loss − required gauge pressure.",
    limits:
      "Vented tank with constant demand. The flow sweep holds loss fixed. Actual losses vary with flow and viscosity. Confirm pump transition, oil temperature and transient delivery with the OEM.",
    sources: [flowRef],
  },
  {
    id: "oil-cooler",
    name: "Oil cooler duty",
    group: auxiliary,
    description:
      "Convert an oil temperature drop into heat load and cooling water demand.",
    fields: [
      {
        key: "flow",
        label: "Oil flow",
        unit: "L/min",
        initial: 120,
        min: 0.01,
        max: 1e5,
        step: 1,
      },
      density,
      {
        key: "capacity",
        label: "Oil specific heat",
        unit: "kJ/kg·K",
        initial: 2,
        min: 0.01,
        max: 20,
      },
      {
        key: "drop",
        label: "Oil temperature drop",
        unit: "K",
        initial: 12,
        min: 0.01,
        max: 300,
      },
      {
        key: "rise",
        label: "Water temperature rise",
        unit: "K",
        initial: 5,
        min: 0.01,
        max: 100,
      },
    ],
    evaluate({ flow, density, capacity, drop, rise }) {
      const mass = (flow * density) / 60000;
      const duty = mass * capacity * drop;
      return {
        metrics: [
          { label: "Heat removed", value: duty, unit: "kW" },
          { label: "Oil mass flow", value: mass, unit: "kg/s" },
          { label: "Water demand", value: duty / (4.18 * rise), unit: "kg/s" },
        ],
        note: "A smaller allowed water temperature rise requires more water to carry the same heat load.",
      };
    },
    formula:
      "Oil mass flow = L/min × density / 60,000. Duty = mass flow × specific heat × temperature drop. Water demand = duty / (4.18 × water temperature rise).",
    limits:
      "Single-phase steady heat balance with constant properties and negligible ambient loss. Check terminal temperatures, approach, fouling and pressure drop separately.",
    sources: [
      [
        "Alfa Laval · Heat load calculation",
        "https://www.alfalaval.com/microsites/gphe/tools/calculation-method/",
      ],
    ],
  },
  {
    id: "face-pv",
    name: "Seal face PV",
    group: sealing,
    description:
      "Compare pressure times sliding speed with a supplier limit on the same basis.",
    fields: [
      {
        key: "rpm",
        label: "Relative speed",
        unit: "rpm",
        initial: 3000,
        min: 0,
        max: 2e5,
        step: 10,
      },
      {
        key: "diameter",
        label: "Mean rubbing diameter",
        unit: "mm",
        initial: 60,
        min: 0.01,
        max: 5000,
      },
      {
        key: "pressure",
        label: "Effective face pressure",
        unit: "MPa",
        initial: 0.4,
        min: 0,
        max: 1000,
        hint: "Use the vendor’s face load per unit area, not chamber pressure.",
      },
      {
        key: "limit",
        label: "Supplier PV limit",
        unit: "MPa·m/s",
        initial: 6,
        min: 0.001,
        max: 1e5,
      },
    ],
    evaluate({ rpm, diameter, pressure, limit }) {
      const speed = (Math.PI * diameter * rpm) / 60000;
      const pv = pressure * speed;
      return {
        metrics: [
          { label: "Face PV", value: pv, unit: "MPa·m/s" },
          { label: "Sliding speed", value: speed, unit: "m/s" },
          { label: "Limit used", value: (100 * pv) / limit, unit: "%" },
        ],
        caution: pv >= limit,
        note:
          pv >= limit
            ? "At or above the entered PV limit. Review face loading and the vendor curve for this service."
            : "The product is below the entered limit. Check pressure and speed separately against the supplier envelope.",
      };
    },
    formula:
      "Mean sliding speed = π × mean diameter in mm × relative rpm / 60,000. PV = effective face pressure × mean sliding speed.",
    limits:
      "Use only limits defined for this pressure and diameter convention, face pair, temperature, fluid and lubrication regime. PV alone cannot predict film stability, dry-running tolerance or seal life.",
    sources: [
      [
        "John Crane · Example of service-dependent PV limits, p. 2",
        "https://www.johncrane.com/media/togbhcif/iom_type-58u_feb_2026.pdf#page=2",
      ],
    ],
  },
  {
    id: "seal-gas",
    name: "Dry gas seal margin",
    group: sealing,
    description:
      "Trace the available seal gas differential across a compressor supply path.",
    fields: [
      {
        key: "supply",
        label: "Supply pressure",
        unit: "bar(a)",
        initial: 52,
        min: 0.001,
        max: 2000,
        step: 0.1,
      },
      {
        key: "process",
        label: "Process reference pressure",
        unit: "bar(a)",
        initial: 48,
        min: 0.001,
        max: 2000,
      },
      {
        key: "filter",
        label: "Filter loss",
        unit: "bar",
        initial: 0.5,
        min: 0,
        max: 2000,
      },
      {
        key: "other",
        label: "Other supply path losses",
        unit: "bar",
        initial: 1,
        min: 0,
        max: 2000,
      },
      {
        key: "target",
        label: "OEM minimum differential",
        unit: "bar",
        initial: 2,
        min: 0.001,
        max: 2000,
      },
    ],
    evaluate({ supply, process, filter, other, target }) {
      const seal = supply - filter - other;
      if (seal <= 0)
        throw new Error("Supply pressure must exceed the combined losses.");
      const delta = seal - process;
      return {
        metrics: [
          { label: "Gas differential", value: delta, unit: "bar", digits: 3 },
          { label: "At seal inlet", value: seal, unit: "bar(a)", digits: 3 },
          {
            label: "Above target",
            value: delta - target,
            unit: "bar",
            digits: 3,
          },
        ],
        caution: delta < target,
        note:
          delta <= 0
            ? "No positive differential remains. Process gas ingress is a concern."
            : delta < target
              ? "The pressure difference is positive but falls short of the OEM target."
              : "The entered pressure target is met. Verify gas flow and conditioning at standstill as well as running duty.",
      };
    },
    formula:
      "Seal inlet pressure = supply − filter loss − other losses. Differential = inlet − process reference. Headroom = differential − OEM minimum.",
    limits:
      "Use simultaneous pressures at the vendor’s reference points. Losses are fixed for this case. No gas flow, velocity, dew point, contamination or transient calculation.",
    sources: [
      [
        "John Crane · Seal gas differential at standstill",
        "https://www.johncrane.com/en/resources/blog/why-api-692-specifies-the-use-of-seal-gas-boosters-as-standard",
      ],
    ],
  },
  {
    id: "hot-clearance",
    name: "Hot journal clearance",
    group: mechanical,
    description:
      "Compare free thermal expansion of a shaft and bush with the cold diametral gap.",
    fields: [
      { ...temperature, label: "Shaft temperature change" },
      {
        key: "bushChange",
        label: "Bush temperature change",
        unit: "K",
        initial: 30,
        min: -250,
        max: 1000,
      },
      {
        key: "shaft",
        label: "Cold shaft diameter",
        unit: "mm",
        initial: 100,
        min: 0.1,
        max: 1e4,
      },
      {
        key: "cold",
        label: "Cold diametral gap",
        unit: "mm",
        initial: 0.15,
        min: 0,
        max: 100,
      },
      { ...coefficient, label: "Shaft expansion coefficient" },
      {
        ...coefficient,
        key: "bushAlpha",
        label: "Bush expansion coefficient",
        initial: 17,
      },
      {
        key: "minimum",
        label: "Minimum hot diametral gap",
        unit: "mm",
        initial: 0.1,
        min: 0,
        max: 100,
      },
    ],
    evaluate({ change, bushChange, shaft, cold, alpha, bushAlpha, minimum }) {
      const shaftGrowth = (shaft * alpha * change) / 1e6;
      const boreGrowth = ((shaft + cold) * bushAlpha * bushChange) / 1e6;
      const gap = cold + boreGrowth - shaftGrowth;
      return {
        metrics: [
          { label: "Hot diametral gap", value: gap, unit: "mm", digits: 4 },
          { label: "Shaft growth", value: shaftGrowth * 1000, unit: "µm" },
          { label: "Bore growth", value: boreGrowth * 1000, unit: "µm" },
          { label: "Gap margin", value: gap - minimum, unit: "mm", digits: 4 },
        ],
        caution: gap <= minimum,
        note:
          gap <= 0
            ? "The free-expansion model predicts contact or interference."
            : gap <= minimum
              ? "The estimated hot gap reaches or falls below the entered minimum."
              : "The estimated hot gap exceeds the entered minimum. Check housing restraint and oil film thickness separately.",
      };
    },
    formula:
      "Diameter change = cold diameter × coefficient × temperature change / 1,000,000. Hot gap = cold gap + bore change − shaft change.",
    limits:
      "Uniform free expansion only. Housing fit, lining, deflection, thermal gradients and shaft eccentricity can dominate actual running clearance.",
    sources: [
      [
        "OpenStax · Linear expansion of solids and holes",
        "https://openstax.org/books/university-physics-volume-2/pages/1-3-thermal-expansion",
      ],
    ],
  },
  {
    id: "growth",
    name: "Thermal growth",
    group: mechanical,
    description:
      "Estimate movement from a fixed datum as a component heats or cools.",
    fields: [
      temperature,
      {
        key: "length",
        label: "Cold length from datum",
        unit: "mm",
        initial: 500,
        min: 0.01,
        max: 1e6,
      },
      coefficient,
    ],
    evaluate({ change, length, alpha }) {
      const growth = (length * alpha * change) / 1e6;
      return {
        metrics: [
          { label: "Free movement", value: growth, unit: "mm", digits: 4 },
          {
            label: "Final length",
            value: length + growth,
            unit: "mm",
            digits: 4,
          },
          { label: "Thermal strain", value: alpha * change, unit: "µm/m" },
        ],
        note: "Positive movement increases the distance from the fixed datum. For vertical shaft movement use support height and its mean temperature change.",
      };
    },
    formula:
      "Movement in mm = cold length × material coefficient in µm/(m·K) × temperature change / 1,000,000.",
    limits:
      "Assumes uniform temperature, constant expansion coefficient and free movement. Restraint and gradients can change both magnitude and direction.",
    sources: [thermalRef],
  },
  {
    id: "alignment",
    name: "Cold alignment target",
    group: mechanical,
    description:
      "Translate unequal driver and driven growth into a vertical offset at the coupling.",
    fields: [
      {
        key: "driver",
        label: "Driver vertical growth",
        unit: "mm",
        initial: 0.35,
        min: -100,
        max: 100,
        step: 0.01,
      },
      {
        key: "driven",
        label: "Driven vertical growth",
        unit: "mm",
        initial: 0.15,
        min: -100,
        max: 100,
      },
      {
        key: "cold",
        label: "Measured cold offset",
        unit: "mm",
        initial: -0.1,
        min: -100,
        max: 100,
        hint: "Positive means the driver centreline is higher.",
      },
      {
        key: "target",
        label: "Required hot offset",
        unit: "mm",
        initial: 0,
        min: -100,
        max: 100,
      },
    ],
    evaluate({ driver, driven, cold, target }) {
      const difference = driver - driven;
      const required = target - difference;
      return {
        metrics: [
          { label: "Cold target", value: required, unit: "mm", digits: 3 },
          {
            label: "Predicted hot offset",
            value: cold + difference,
            unit: "mm",
            digits: 3,
          },
          {
            label: "Target − measured",
            value: required - cold,
            unit: "mm",
            digits: 3,
          },
        ],
        note: "Use the same coupling plane for every reading. A negative target means the driver centreline sits below the driven centreline when cold.",
      };
    },
    formula:
      "Hot offset = cold offset + driver growth − driven growth. Cold target = required hot offset − driver growth + driven growth.",
    limits:
      "Vertical parallel displacement only. Obtain verified hot movements and vendor targets. Account separately for angularity, pipe strain, base motion and soft foot before specifying shims.",
    sources: [thermalRef],
  },
  {
    id: "soft-foot",
    name: "Soft foot survey",
    group: mechanical,
    description: "Compare four measured foot lifts with an agreed site limit.",
    fields: [
      ...["Front left", "Front right", "Rear left", "Rear right"].map(
        (label, index) => ({
          key: ["fl", "fr", "rl", "rr"][index],
          label,
          unit: "mm",
          initial: [0.07, 0.02, 0.01, 0.03][index],
          min: 0,
          max: 10,
          step: 0.001,
        }),
      ),
      {
        key: "limit",
        label: "Maximum permitted lift",
        unit: "mm",
        initial: 0.05,
        min: 0,
        max: 10,
      },
    ],
    evaluate({ fl, fr, rl, rr, limit }) {
      const lifts = [fl, fr, rl, rr];
      const peak = Math.max(...lifts);
      const above = [
        "front left",
        "front right",
        "rear left",
        "rear right",
      ].filter((_, i) => lifts[i] > limit);
      return {
        metrics: [
          {
            label: "Front left margin",
            value: limit - fl,
            unit: "mm",
            digits: 3,
          },
          { label: "Maximum lift", value: peak, unit: "mm", digits: 3 },
          { label: "Worst margin", value: limit - peak, unit: "mm", digits: 3 },
          {
            label: "Above limit",
            value: above.length,
            unit: "feet",
            digits: 0,
          },
        ],
        caution: !!above.length,
        note: above.length
          ? `Excess lift at ${above.join(", ")}. Investigate contact, shims and external strain before alignment.`
          : "All four readings fall at or below the entered maximum. Confirm repeatability before alignment.",
      };
    },
    formula:
      "Margin at each foot = permitted lift − measured lift. The largest lift gives the smallest margin.",
    limits:
      "Use consistent lift magnitudes from an approved isolated-machine survey. One reading per foot cannot distinguish a parallel gap from angular distortion or prescribe shim thickness.",
    sources: [
      [
        "Prüftechnik · Types of soft foot",
        "https://blog.pruftechnik.com/what-to-know-about-soft-foot-symptoms-effects-and-types-part-1/",
      ],
    ],
  },
  {
    id: "accumulator",
    name: "Plan 53B accumulator",
    group: sealing,
    description:
      "Estimate barrier liquid released as a gas bladder expands between two pressures.",
    fields: [
      {
        key: "volume",
        label: "Precharged gas volume",
        unit: "L",
        initial: 20,
        min: 0.01,
        max: 1e5,
        step: 0.5,
      },
      {
        key: "precharge",
        label: "Precharge pressure",
        unit: "bar(a)",
        initial: 8,
        min: 0.01,
        max: 1000,
        hint: "Use the same reference temperature and absolute basis.",
      },
      {
        key: "low",
        label: "Low working pressure",
        unit: "bar(a)",
        initial: 10,
        min: 0.01,
        max: 1000,
      },
      {
        key: "high",
        label: "High working pressure",
        unit: "bar(a)",
        initial: 16,
        min: 0.01,
        max: 1000,
      },
      {
        key: "n",
        label: "Polytropic exponent",
        unit: "",
        initial: 1.2,
        min: 1,
        max: 1.4,
        hint: "1 for slow isothermal expansion, near 1.4 for rapid ideal nitrogen expansion.",
      },
    ],
    evaluate({ volume, precharge, low, high, n }) {
      if (precharge >= low || low >= high)
        throw new Error(
          "Require precharge below low pressure and low below high pressure.",
        );
      const atLow = volume * (precharge / low) ** (1 / n);
      const atHigh = volume * (precharge / high) ** (1 / n);
      return {
        metrics: [
          {
            label: "Liquid released",
            value: atLow - atHigh,
            unit: "L",
            digits: 3,
          },
          { label: "Gas at high pressure", value: atHigh, unit: "L" },
          { label: "Gas at low pressure", value: atLow, unit: "L" },
          { label: "Liquid left at low", value: volume - atLow, unit: "L" },
        ],
        note: "The liquid remaining at the low pressure is excluded from delivery. Confirm the low pressure still maintains barrier differential through the full cycle.",
      };
    },
    formula:
      "At absolute pressure P, gas volume = precharged volume × (precharge / P)^(1/n). Liquid delivered = gas volume at low pressure − gas volume at high pressure.",
    limits:
      "Ideal gas, incompressible liquid and negligible bladder volume. Real gas behaviour, ambient temperature and permitted bladder travel require vendor checks. This cannot set a precharge.",
    sources: [
      [
        "HYDAC · Accumulator sizing, p. 3",
        "https://betterfit-us.hydac.com/wp-content/uploads/AOSS-%20accumulators.pdf#page=3",
      ],
      [
        "John Crane · Plan 53B",
        "https://www.johncrane.com/en/api-682/piping-plans/api-plan-53b-bladder-accumulator",
      ],
    ],
  },
  {
    id: "face-heat",
    name: "Seal friction heat",
    group: sealing,
    description:
      "Estimate the heat from one rubbing interface and the liquid flow to absorb it.",
    fields: [
      {
        key: "rpm",
        label: "Relative speed",
        unit: "rpm",
        initial: 3000,
        min: 0,
        max: 2e5,
        step: 10,
      },
      {
        key: "diameter",
        label: "Mean rubbing diameter",
        unit: "mm",
        initial: 60,
        min: 0.01,
        max: 5000,
      },
      {
        key: "force",
        label: "Effective normal load",
        unit: "N",
        initial: 1000,
        min: 0,
        max: 1e7,
        hint: "Use net load on the rubbing interface after fluid lift.",
      },
      {
        key: "friction",
        label: "Friction coefficient",
        unit: "",
        initial: 0.05,
        min: 0,
        max: 2,
      },
      {
        key: "capacity",
        label: "Liquid specific heat",
        unit: "kJ/kg·K",
        initial: 2,
        min: 0.01,
        max: 20,
      },
      {
        key: "rise",
        label: "Allowed temperature rise",
        unit: "K",
        initial: 5,
        min: 0.01,
        max: 500,
      },
    ],
    evaluate({ rpm, diameter, force, friction, capacity, rise }) {
      const torque = (friction * force * diameter) / 2000;
      const watts = (torque * rpm * Math.PI) / 30;
      return {
        metrics: [
          { label: "Friction heat", value: watts, unit: "W" },
          { label: "Friction torque", value: torque, unit: "N·m", digits: 3 },
          {
            label: "Liquid mass flow",
            value: (watts * 3.6) / (capacity * rise),
            unit: "kg/h",
          },
        ],
        note: "This flow would remove the calculated friction heat alone. Review heat soak from the process and the vendor’s minimum circulation separately.",
      };
    },
    formula:
      "Torque = friction coefficient × net normal force × mean radius in metres. Power in watts = torque × 2π × rpm / 60. Liquid flow in kg/h = 3.6 × power / (specific heat × temperature rise).",
    limits:
      "Simplified contact friction with all heat entering the liquid. Excludes pumping, fluid shear, heat transfer to hardware and phase change. Unsuitable for non-contacting seals.",
    sources: [
      [
        "EagleBurgmann · Mechanical seal technology, p. 11",
        "https://media.eagleburgmann.com/literature-competences-products-solutions/division-mechanical-seals/competences/brochure-mechanical-seal-technology-and-selection#page=11",
      ],
    ],
  },
  {
    id: "buffer-gas",
    name: "Plan 72 buffer gas",
    group: sealing,
    description:
      "Check the containment cavity against chamber pressure and recovery backpressure.",
    fields: [
      {
        key: "buffer",
        label: "Buffer at seal cavity",
        unit: "bar(a)",
        initial: 1.3,
        min: 0.001,
        max: 1000,
        step: 0.01,
      },
      {
        key: "chamber",
        label: "Seal chamber pressure",
        unit: "bar(a)",
        initial: 5,
        min: 0.001,
        max: 1000,
      },
      {
        key: "header",
        label: "Recovery header pressure",
        unit: "bar(a)",
        initial: 1.1,
        min: 0.001,
        max: 1000,
      },
      {
        key: "minimum",
        label: "Required vent differential",
        unit: "bar",
        initial: 0.1,
        min: 0.001,
        max: 1000,
        hint: "Include line losses for the specified purge flow.",
      },
      {
        key: "maximum",
        label: "OEM cavity maximum",
        unit: "bar(a)",
        initial: 1.5,
        min: 0.001,
        max: 1000,
      },
    ],
    evaluate({ buffer, chamber, header, minimum, maximum }) {
      const margin = buffer - header - minimum;
      const issues = [
        buffer >= chamber && "buffer at or above chamber pressure",
        buffer > maximum && "cavity above its limit",
        margin < -1e-12 && "insufficient vent differential",
      ].filter(Boolean);
      return {
        metrics: [
          {
            label: "Cavity − header",
            value: buffer - header,
            unit: "bar",
            digits: 3,
          },
          {
            label: "Chamber − cavity",
            value: chamber - buffer,
            unit: "bar",
            digits: 3,
          },
          {
            label: "Vent headroom",
            value: Math.abs(margin) < 1e-12 ? 0 : margin,
            unit: "bar",
            digits: 3,
          },
          {
            label: "To cavity maximum",
            value: maximum - buffer,
            unit: "bar",
            digits: 3,
          },
        ],
        caution: !!issues.length,
        note: issues.length
          ? `Review ${issues.join(" and ")}.`
          : "The buffer is below process pressure and the vent has the entered margin. Confirm purge flow under variable backpressure.",
      };
    },
    formula:
      "Buffer pressure must remain below chamber pressure. Vent headroom = cavity pressure − header pressure − required differential. Compare actual cavity pressure with its separate OEM maximum.",
    limits:
      "For an unpressurised dual seal with a low-pressure gas buffer and recovery route. Use local absolute pressures. This does not model gas flow, condensation or a failed inboard seal.",
    sources: [
      [
        "John Crane · Plan 72 buffer gas, p. 3",
        "https://www.johncrane.com/media/h1qpt4tz/john-crane-plan-72-iom.pdf#page=3",
      ],
    ],
  },
  {
    id: "oil-line",
    name: "Oil line pressure loss",
    group: auxiliary,
    description:
      "Separate straight-pipe friction from local losses in a constant-bore oil line.",
    fields: [
      {
        key: "flow",
        label: "Oil flow",
        unit: "L/min",
        initial: 100,
        min: 0.01,
        max: 1e5,
        step: 1,
      },
      {
        key: "bore",
        label: "Internal diameter",
        unit: "mm",
        initial: 40,
        min: 0.1,
        max: 5000,
      },
      {
        key: "length",
        label: "Straight length",
        unit: "m",
        initial: 25,
        min: 0,
        max: 1e5,
      },
      density,
      {
        key: "factor",
        label: "Darcy friction factor",
        unit: "",
        initial: 0.04,
        min: 0.0001,
        max: 1000,
        hint: "Use a factor for the oil viscosity, flow regime and pipe roughness.",
      },
      {
        key: "loss",
        label: "Total local loss coefficient",
        unit: "K",
        initial: 4,
        min: 0,
        max: 1e5,
      },
    ],
    evaluate({ flow, bore, length, density, factor, loss }) {
      const diameter = bore / 1000;
      const speed = (4 * (flow / 60000)) / (Math.PI * diameter ** 2);
      const dynamic = (density * speed ** 2) / 2e5;
      const pipe = ((factor * length) / diameter) * dynamic;
      const fittings = loss * dynamic;
      return {
        metrics: [
          {
            label: "Pressure loss",
            value: pipe + fittings,
            unit: "bar",
            digits: 4,
          },
          { label: "Straight pipe", value: pipe, unit: "bar", digits: 4 },
          { label: "Fittings", value: fittings, unit: "bar", digits: 4 },
          { label: "Oil speed", value: speed, unit: "m/s" },
        ],
        note: "The sweep holds both resistance coefficients fixed. Recalculate the Darcy factor and local losses for each real operating point, particularly at cold start.",
      };
    },
    formula:
      "Velocity = volume flow / pipe area in SI units. Darcy–Weisbach loss in bar = (f × length / diameter + ΣK) × density × velocity² / 200,000.",
    limits:
      "Steady, single-phase flow. K values use the same reference velocity. Excludes elevation, filters and equipment unless their resistance is included. Darcy f is four times Fanning f.",
    sources: [
      [
        "NIST · Pipe and fitting pressure losses",
        "https://nvlpubs.nist.gov/nistpubs/TechnicalNotes/NIST.TN.2206.pdf#page=11",
      ],
    ],
  },
  {
    id: "oil-viscosity",
    name: "Oil viscosity at duty",
    group: auxiliary,
    description:
      "Interpolate between two oil data sheet values using a Walther curve.",
    fields: [
      {
        key: "temp",
        label: "Operating temperature",
        unit: "°C",
        initial: 60,
        min: 40,
        max: 100,
        step: 1,
      },
      {
        key: "cold",
        label: "Viscosity at 40 °C",
        unit: "mm²/s",
        initial: 46,
        min: 2,
        max: 1e5,
      },
      {
        key: "hot",
        label: "Viscosity at 100 °C",
        unit: "mm²/s",
        initial: 6.8,
        min: 2,
        max: 1e5,
      },
      { ...density, label: "Density at duty" },
    ],
    evaluate({ temp, cold, hot, density }) {
      if (cold <= hot)
        throw new Error(
          "Use an oil whose viscosity falls between 40 and 100 °C.",
        );
      const ordinate = (viscosity: number) =>
        Math.log(Math.log(viscosity + 0.7));
      const weight =
        Math.log((temp + 273.15) / 313.15) / Math.log(373.15 / 313.15);
      const kinematic =
        Math.exp(
          Math.exp(ordinate(cold) + weight * (ordinate(hot) - ordinate(cold))),
        ) - 0.7;
      return {
        metrics: [
          { label: "Kinematic viscosity", value: kinematic, unit: "mm²/s" },
          {
            label: "Dynamic viscosity",
            value: (kinematic * density) / 1000,
            unit: "mPa·s",
          },
          {
            label: "Relative to 40 °C",
            value: (100 * kinematic) / cold,
            unit: "%",
          },
        ],
        note: "Use the interpolated kinematic viscosity to check the bearing or hydraulic component against its operating range.",
      };
    },
    formula:
      "Interpolate ln(ln(ν + 0.7)) linearly against ln(temperature in kelvin), then invert both logs and subtract 0.7. Dynamic viscosity in mPa·s = ν in mm²/s × density / 1,000.",
    limits:
      "Two-point approximation for liquid hydrocarbon oils between 40 and 100 °C with both viscosities at least 2 mm²/s. The sweep holds density fixed. It cannot represent shear thinning or certify a test result.",
    sources: [
      [
        "ASTM · Scope of two-point oil viscosity interpolation",
        "https://store.astm.org/standards/d341",
      ],
    ],
  },
  {
    id: "lmtd",
    name: "Counterflow cooler LMTD",
    group: auxiliary,
    description:
      "Estimate the thermal conductance required from four terminal temperatures and duty.",
    fields: [
      {
        key: "hotIn",
        label: "Hot inlet",
        unit: "°C",
        initial: 75,
        min: -273,
        max: 1000,
        step: 1,
      },
      {
        key: "hotOut",
        label: "Hot outlet",
        unit: "°C",
        initial: 50,
        min: -273,
        max: 1000,
      },
      {
        key: "coldIn",
        label: "Cold inlet",
        unit: "°C",
        initial: 20,
        min: -273,
        max: 1000,
      },
      {
        key: "coldOut",
        label: "Cold outlet",
        unit: "°C",
        initial: 35,
        min: -273,
        max: 1000,
      },
      {
        key: "duty",
        label: "Heat duty",
        unit: "kW",
        initial: 100,
        min: 0.01,
        max: 1e7,
      },
    ],
    evaluate({ hotIn, hotOut, coldIn, coldOut, duty }) {
      if (hotIn <= hotOut || coldIn >= coldOut)
        throw new Error(
          "The hot fluid must cool and the cold fluid must warm.",
        );
      const first = hotIn - coldOut;
      const second = hotOut - coldIn;
      if (first <= 0 || second <= 0)
        throw new Error("Keep both counterflow terminal differences positive.");
      const mean =
        first === second
          ? first
          : (first - second) / Math.log1p((first - second) / second);
      return {
        metrics: [
          { label: "Log mean difference", value: mean, unit: "K" },
          { label: "Hot inlet end", value: first, unit: "K" },
          { label: "Hot outlet end", value: second, unit: "K" },
          { label: "Required UA", value: duty / mean, unit: "kW/K", digits: 3 },
        ],
        note: "The smaller terminal difference limits the temperature approach. Less driving temperature requires more conductance for the same duty.",
      };
    },
    formula:
      "A = hot inlet − cold outlet. B = hot outlet − cold inlet. LMTD = (A − B) / ln(A/B), or A when equal. Required conductance UA = duty / LMTD.",
    limits:
      "True counterflow, constant overall heat transfer coefficient and sensible heat. Check the duty against both stream balances. Multipass and crossflow units need separate correction.",
    sources: [
      [
        "Alfa Laval · Heat load and LMTD, p. 6",
        "https://www.alfalaval.com/globalassets/documents/microsites/heating-and-cooling-hub/alfa_laval_heating_and_cooling_hub_the_theory_behind_heat_transfer.pdf#page=6",
      ],
    ],
  },
  {
    id: "lube-pump",
    name: "Lube pump flow margin",
    group: auxiliary,
    description:
      "Compare positive-displacement pump delivery against the oil demand after bypass.",
    fields: [
      {
        key: "rpm",
        label: "Pump speed",
        unit: "rpm",
        initial: 1500,
        min: 0,
        max: 1e5,
        step: 10,
      },
      {
        key: "displacement",
        label: "Displacement",
        unit: "cm³/rev",
        initial: 80,
        min: 0.001,
        max: 1e5,
      },
      {
        key: "efficiency",
        label: "Volumetric efficiency",
        unit: "%",
        initial: 90,
        min: 0,
        max: 100,
      },
      {
        key: "bypass",
        label: "External bypass",
        unit: "L/min",
        initial: 8,
        min: 0,
        max: 1e5,
      },
      {
        key: "demand",
        label: "Total user demand",
        unit: "L/min",
        initial: 90,
        min: 0.01,
        max: 1e5,
      },
    ],
    evaluate({ rpm, displacement, efficiency, bypass, demand }) {
      const swept = (displacement * rpm) / 1000;
      const delivered = (swept * efficiency) / 100;
      if (bypass > delivered)
        throw new Error("External bypass cannot exceed pump delivery.");
      const net = delivered - bypass;
      return {
        metrics: [
          { label: "Flow margin", value: net - demand, unit: "L/min" },
          { label: "Swept delivery", value: swept, unit: "L/min" },
          { label: "Net supply", value: net, unit: "L/min" },
          {
            label: "Margin on demand",
            value: (100 * (net - demand)) / demand,
            unit: "%",
          },
        ],
        caution: net < demand,
        note:
          net < demand
            ? "Available supply falls short of demand. Review bypass and the pump curve at the required pressure."
            : "Net delivery covers the entered flow demand. Check pressure at the most remote user.",
      };
    },
    formula:
      "Swept flow in L/min = displacement × rpm / 1,000. Net supply = swept flow × volumetric efficiency as a fraction − external bypass. Margin = net supply − demand.",
    limits:
      "Fixed displacement at one duty. Efficiency includes internal leakage. The sweep holds efficiency and bypass fixed. No relief valve response, inlet, pressure or drive power check.",
    sources: [
      [
        "Bosch Rexroth · Gear pump displacement and flow data",
        "https://apps.boschrexroth.com/products/compact-hydraulics/ch-catalog/pdf/RE18306-02_gruppo%201_nlo.pdf#page=74",
      ],
    ],
  },
];
