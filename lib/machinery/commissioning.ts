import type { Field, Metric, Tool } from "./types";

const repair = "Repair & maintenance";
const commissioning = "Commissioning";
const microns = (key: string, label: string, initial: number): Field => ({
  key,
  label,
  initial,
  unit: "µm",
  min: -1e5,
  max: 1e5,
  step: 1,
});
const limit: Field = {
  key: "limit",
  label: "Specified maximum",
  unit: "µm",
  initial: 50,
  min: 0,
  max: 1e5,
  hint: "Example only. Use the job-specific limit.",
};
const reading = (
  label: string,
  value: number,
  unit = "µm",
  digits = 2,
): Metric => ({ label, value, unit, digits });
const installation: [string, string] = [
  "SKF · Shaft and housing measurements",
  "https://cdn.skfmediahub.skf.com/api/public/0901d19680054a8a/pdf_preview_medium/0901d19680054a8a_pdf_preview_medium.pdf#page=36",
];
const isolation: [string, string] = [
  "HSE · Maintenance and safe isolation",
  "https://www.hse.gov.uk/work-equipment-machinery/maintenance.htm",
];

export const commissioningTools: Tool[] = [
  {
    id: "runout",
    group: commissioning,
    name: "Dial indicator runout",
    description:
      "Compare the full indicator excursion over a revolution with a specified limit.",
    fields: [
      microns("high", "Highest reading", 32),
      microns("low", "Lowest reading", -9),
      limit,
    ],
    evaluate({ high, low, limit }) {
      if (low > high)
        throw new Error("Highest reading must be at least the lowest reading.");
      const tir = high - low;
      return {
        metrics: [
          reading("Total runout", tir),
          reading("Remaining margin", limit - tir),
        ],
        caution: tir > limit,
        note: `The indicator range ${tir > limit ? "exceeds" : "is within"} the entered limit. A shift in the indicator zero changes both readings equally and leaves the range unchanged.`,
      };
    },
    formula:
      "Total indicator reading (TIR) = maximum − minimum. Margin = specified maximum TIR − measured TIR.",
    limits:
      "Use signed extrema from a full revolution on one measurement track against a fixed datum. Roundness, tilt and fixture movement can all contribute. TIR alone cannot isolate shaft eccentricity.",
    sources: [
      [
        "Mitutoyo · Indicator maximum, minimum and TIR modes",
        "https://www.mitutoyo.com/webfoo/wp-content/uploads/E11003-Quick-Guide.pdf#page=39",
      ],
      isolation,
    ],
  },
  {
    id: "base-level",
    group: commissioning,
    name: "Baseplate level",
    description:
      "Convert an elevation difference into a signed slope and an angular tilt.",
    fields: [
      {
        key: "rise",
        label: "End minus start elevation",
        unit: "mm",
        initial: 0.18,
        min: -1e4,
        max: 1e4,
        step: 0.01,
      },
      {
        key: "run",
        label: "Horizontal span",
        unit: "mm",
        initial: 1500,
        min: 0.1,
        max: 1e6,
      },
      {
        key: "limit",
        label: "Specified slope limit",
        unit: "mm/m",
        initial: 0.15,
        min: 0,
        max: 1e4,
      },
    ],
    evaluate({ rise, run, limit }) {
      const slope = (1000 * rise) / run;
      const excess = Math.abs(slope) > limit + 1e-12;
      return {
        metrics: [
          reading("Signed slope", slope, "mm/m", 4),
          reading(
            "Inclination",
            (Math.atan(rise / run) * 180) / Math.PI,
            "°",
            5,
          ),
          reading("Allowed difference", (limit * run) / 1000, "mm", 3),
        ],
        caution: excess,
        note: `The absolute slope ${excess ? "exceeds" : "is within"} the entered limit. A positive slope means the end is higher than the start.`,
      };
    },
    formula:
      "Slope in mm/m = 1,000 × rise / horizontal span. Inclination = arctan(rise / span).",
    limits:
      "Two points define one line. Separate cross-level and flatness surveys are needed to detect twist or local distortion. Use a common datum and the project specification.",
    sources: [
      [
        "WYLER · Inclination measurement",
        "https://www.wylerag.com/en/applications/technologies-in-inclination-measurement/basics-inclination-technology/",
      ],
    ],
  },
  {
    id: "pipe-movement",
    group: commissioning,
    name: "Pipe strain movement",
    description:
      "Compare horizontal and vertical shaft positions across a piping connection change.",
    fields: [
      microns("x1", "Horizontal after", 35),
      microns("x0", "Horizontal before", 5),
      microns("y1", "Vertical after", 20),
      microns("y0", "Vertical before", -5),
      { ...limit, label: "Resultant movement limit" },
    ],
    evaluate({ x0, x1, y0, y1, limit }) {
      const x = x1 - x0;
      const y = y1 - y0;
      const shift = Math.hypot(x, y);
      return {
        metrics: [
          reading("Resultant shift", shift),
          reading("Horizontal change", x),
          reading("Vertical change", y),
          reading("Remaining margin", limit - shift),
        ],
        caution: shift > limit,
        note: `The resultant movement ${shift > limit ? "exceeds" : "is within"} the entered limit. Review support conditions and the before-and-after alignment data.`,
      };
    },
    formula:
      "Δx = x after − x before. Δy = y after − y before. In-plane movement = √(Δx² + Δy²).",
    limits:
      "Use a fixed reference and the same shaft point, temperature and measurement orientation. Compare only with a resultant limit. This displacement does not yield nozzle loads or pipe stress. Use authorised measurements from isolated equipment.",
    sources: [
      [
        "Acoem · Pipe strain and alignment",
        "https://acoem.us/blog/other-topics/pipe-strain-stress/",
      ],
      isolation,
    ],
  },
  {
    id: "leakage-trend",
    group: commissioning,
    name: "Seal leakage trend",
    description:
      "Normalise two liquid collection records to compare unequal observation periods.",
    fields: [
      {
        key: "volume",
        label: "Recent recorded volume",
        unit: "mL",
        initial: 12,
        min: 0,
        max: 1e8,
        step: 0.5,
      },
      {
        key: "minutes",
        label: "Recent duration",
        unit: "min",
        initial: 90,
        min: 0.01,
        max: 1e7,
      },
      {
        key: "previous",
        label: "Earlier recorded volume",
        unit: "mL",
        initial: 10,
        min: 0,
        max: 1e8,
      },
      {
        key: "duration",
        label: "Earlier duration",
        unit: "min",
        initial: 120,
        min: 0.01,
        max: 1e7,
      },
    ],
    evaluate({ volume, minutes, previous, duration }) {
      const recent = (60 * volume) / minutes;
      const old = (60 * previous) / duration;
      const metrics = [
        reading("Recent rate", recent, "mL/h"),
        reading("Earlier rate", old, "mL/h"),
        reading("Rate change", recent - old, "mL/h"),
      ];
      if (old > 0)
        metrics.push(
          reading("Relative change", (100 * (recent - old)) / old, "%"),
        );
      return {
        metrics,
        caution: recent > old,
        note:
          old === 0
            ? "The earlier recorded volume was zero, so a percentage change is undefined. Check the detection threshold and site procedures."
            : `The recorded rate ${recent > old ? "increased" : recent === old ? "was unchanged" : "decreased"}. Check that duty, fluid properties and collection efficiency were comparable.`,
      };
    },
    formula:
      "Rate = 60 × captured volume / elapsed minutes. Relative change = 100 × (recent − earlier) / earlier.",
    limits:
      "Use existing readings from an approved closed collection system. This measures captured liquid only. Evaporation or incomplete collection can hide losses. Follow site leak response procedures regardless of trend.",
    sources: [
      [
        "John Crane · Liquid leakage detection systems",
        "https://www.johncrane.com/en/products/seal-support-systems/pump-seal-support-systems/pd-65a-pd-65b",
      ],
    ],
  },
  {
    id: "test-point",
    group: commissioning,
    name: "Test point deviation",
    description:
      "Compare a test reading and its error bound with a symmetric tolerance.",
    fields: [
      {
        key: "value",
        label: "Measured reading",
        unit: "units",
        initial: 102.6,
        min: -1e10,
        max: 1e10,
        step: 0.1,
        hint: "Use one consistent engineering unit for all entries.",
      },
      {
        key: "target",
        label: "Target reading",
        unit: "units",
        initial: 100,
        min: -1e10,
        max: 1e10,
      },
      {
        key: "tolerance",
        label: "Tolerance either side",
        unit: "± units",
        initial: 3,
        min: 0,
        max: 1e10,
      },
      {
        key: "error",
        label: "Measurement error bound",
        unit: "± units",
        initial: 0.5,
        min: 0,
        max: 1e10,
      },
    ],
    evaluate({ value, target, tolerance, error }) {
      const delta = value - target;
      const remaining = tolerance - Math.abs(delta);
      const epsilon =
        8 *
        Number.EPSILON *
        Math.max(Math.abs(value), Math.abs(target), tolerance, error);
      const within = remaining - error >= -epsilon;
      const outside = remaining + error < -epsilon;
      return {
        metrics: [
          reading("Signed deviation", delta, "units", 3),
          reading("Nominal margin", remaining, "units", 3),
          reading("Bounded margin", remaining - error, "units", 3),
        ],
        caution: !within,
        note: within
          ? "The whole measurement interval lies inside or on the tolerance limits."
          : outside
            ? "The whole measurement interval falls outside tolerance. Review the test setup and specification."
            : "The measurement interval overlaps a tolerance limit. The data cannot establish a definite result under this rule.",
      };
    },
    formula:
      "Deviation = reading − target. Nominal margin = tolerance − |deviation|. Bounded margin = nominal margin − error bound.",
    limits:
      "An illustrative interval rule with inclusive limits and an exact target. Use a justified bound in absolute units. A formal test requires the agreed decision rule and uncertainty budget.",
    sources: [
      [
        "Eurachem · Use of uncertainty in compliance assessment",
        "https://www.eurachem.org/index.php/publications/guides/uncertcompliance",
      ],
    ],
  },
  {
    id: "fit-stack",
    group: repair,
    name: "Shaft and bore fit",
    description:
      "Stack four drawing deviations to find the tightest and loosest possible fits.",
    fields: [
      {
        ...microns("shaftMax", "Shaft upper deviation", 15),
        hint: "Enter all signed deviations from one nominal diameter.",
      },
      microns("shaftMin", "Shaft lower deviation", 2),
      microns("boreMax", "Bore upper deviation", 21),
      microns("boreMin", "Bore lower deviation", 0),
    ],
    evaluate({ shaftMax, shaftMin, boreMax, boreMin }) {
      if (shaftMax < shaftMin || boreMax < boreMin)
        throw new Error(
          "Each upper deviation must be at least its lower deviation.",
        );
      const least = boreMin - shaftMax;
      const most = boreMax - shaftMin;
      const kind =
        least === 0 && most === 0
          ? "Exact line-to-line fit"
          : least >= 0
            ? "Clearance fit"
            : most <= 0
              ? "Interference fit"
              : "Transition fit";
      return {
        metrics: [
          reading("Minimum gap", least),
          reading("Maximum gap", most),
          reading("Fit range", most - least),
        ],
        note: `${kind}. Negative gaps indicate diametral interference. Zero means the limiting diameters coincide.`,
      };
    },
    formula:
      "Minimum gap = smallest bore − largest shaft. Maximum gap = largest bore − smallest shaft. The common nominal diameter cancels.",
    limits:
      "Worst-case diameter stack at a common temperature. Form, roughness, elastic deformation and operating temperature affect the assembled clearance.",
    sources: [
      [
        "SKF · Tolerances and resultant fits",
        "https://www.skf.com/us/products/rolling-bearings/principles-of-rolling-bearing-selection/bearing-selection-process/bearing-interfaces/tolerances-and-resultant-fits",
      ],
    ],
  },
  {
    id: "bolt-stretch",
    group: repair,
    name: "Elastic bolt elongation",
    description:
      "Estimate ideal stretch under a known tensile force using an effective section.",
    fields: [
      {
        key: "force",
        label: "Known tensile force",
        unit: "kN",
        initial: 25,
        min: 0,
        max: 1e6,
        step: 0.5,
      },
      {
        key: "length",
        label: "Effective loaded length",
        unit: "mm",
        initial: 120,
        min: 0.1,
        max: 1e5,
      },
      {
        key: "area",
        label: "Effective tensile area",
        unit: "mm²",
        initial: 157,
        min: 0.01,
        max: 1e6,
      },
      {
        key: "modulus",
        label: "Young’s modulus",
        unit: "GPa",
        initial: 200,
        min: 0.01,
        max: 1e4,
      },
    ],
    evaluate({ force, length, area, modulus }) {
      const stress = (force * 1000) / area;
      const strain = stress / (1000 * modulus);
      return {
        metrics: [
          reading("Extension", strain * length * 1000),
          reading("Axial stress", stress, "MPa"),
          reading("Axial strain", 1e6 * strain, "µε"),
        ],
        note: "Doubling the effective loaded length doubles the extension for the same force and section. Nominal stress remains unchanged.",
      };
    },
    formula:
      "σ = F / A. Strain = σ / E. Extension = F L / (A E), using N, mm and MPa.",
    limits:
      "Uniform elastic bar approximation. Real thread, shank and joint stiffness can differ. This estimate cannot specify a safe preload, tightening torque or fastener grade.",
    sources: [
      [
        "University of Arizona · Axial deformation",
        "https://wp.optics.arizona.edu/optomech/wp-content/uploads/sites/53/2016/10/OPTI_222_W5.pdf",
      ],
    ],
  },
  {
    id: "taper-advance",
    group: repair,
    name: "Taper and axial advance",
    description:
      "Translate measured axial movement along a taper into a geometric diameter change.",
    fields: [
      {
        key: "advance",
        label: "Advance towards larger end",
        unit: "mm",
        initial: 0.72,
        min: 0,
        max: 1e4,
        step: 0.01,
      },
      {
        key: "ratio",
        label: "Diametral taper 1 in N",
        unit: "N",
        initial: 12,
        min: 0.1,
        max: 1e5,
        hint: "Enter 12 for a 1 in 12 diameter taper.",
      },
    ],
    evaluate({ advance, ratio }) {
      const change = (1000 * advance) / ratio;
      return {
        metrics: [
          reading("Diameter change", change),
          reading("Radial change", change / 2),
          reading(
            "Half-angle",
            (Math.atan(0.5 / ratio) * 180) / Math.PI,
            "°",
            4,
          ),
        ],
        note: "The radial rise is half the diametral change. The two values must be distinguished when comparing a drawing and a gauge reading.",
      };
    },
    formula:
      "For diameter taper 1 in N, ΔD = axial advance / N. Δr = ΔD / 2. Half-angle = arctan[1 / (2N)].",
    limits:
      "Ideal conical geometry. No allowance for interference, contact deformation or ring stiffness. Use the bearing manufacturer’s data for actual drive-up and internal clearance reduction.",
    sources: [
      [
        "SKF · Tolerances for tapered seats",
        "https://cdn.skfmediahub.skf.com/api/public/0901d196802809de/pdf_preview_medium/Rolling_bearings_-_17000_1_EN_pdf_preview_medium.pdf#page=149",
      ],
    ],
  },
  {
    id: "ring-expansion",
    group: repair,
    name: "Bearing ring expansion",
    description:
      "Compare free bore expansion with a measured cold interference.",
    fields: [
      {
        key: "rise",
        label: "Measured temperature rise",
        unit: "K",
        initial: 55,
        min: 0,
        max: 1e3,
        step: 1,
      },
      {
        key: "bore",
        label: "Cold ring bore",
        unit: "mm",
        initial: 80,
        min: 0.01,
        max: 1e4,
      },
      {
        key: "alpha",
        label: "Linear expansion coefficient",
        unit: "µm/m·K",
        initial: 11.5,
        min: 0.001,
        max: 1e3,
      },
      {
        key: "interference",
        label: "Cold diametral interference",
        unit: "µm",
        initial: 30,
        min: 0,
        max: 1e5,
      },
    ],
    evaluate({ rise, bore, alpha, interference }) {
      const growth = (alpha * bore * rise) / 1000;
      const gap = growth - interference;
      return {
        metrics: [
          reading("Bore expansion", growth),
          reading("Predicted gap", gap),
          reading("Expanded bore", bore + growth / 1000, "mm", 4),
        ],
        caution: gap <= 0,
        note:
          gap > 0
            ? "The idealised bore is larger than the cold shaft. Temperature gradients and transfer time can reduce the available gap."
            : "The assumed expansion leaves no positive gap relative to the cold shaft.",
      };
    },
    formula:
      "Bore growth ΔD = α D ΔT. With α in µm/(m·K) and D in mm, divide the product by 1,000 to obtain µm.",
    limits:
      "Uniform, unconstrained ring with a constant coefficient and an unchanged shaft. This calculation gives no heating target or permissible temperature. Follow the specific bearing, seal and lubricant limits.",
    sources: [
      [
        "Santa Monica College · Linear expansion",
        "https://www.smc.edu/academics/academic-departments/physical-sciences/physics/documents/physics-23/Phys_23_T1_Thermal_expansion.pdf",
      ],
      installation,
    ],
  },
  {
    id: "seat-survey",
    group: repair,
    name: "Bearing seat survey",
    description:
      "Compare four diameters at each of two sections for signs of shape or size change.",
    fields: [
      {
        ...microns("a", "Section A · 0°", 12),
        hint: "Use signed diameter deviations from one nominal size.",
      },
      microns("b", "Section A · 45°", 8),
      microns("c", "Section A · 90°", 4),
      microns("d", "Section A · 135°", 8),
      microns("e", "Section B · 0°", 5),
      microns("f", "Section B · 45°", 3),
      microns("g", "Section B · 90°", 1),
      microns("h", "Section B · 135°", 3),
    ],
    evaluate({ a, b, c, d, e, f, g, h }) {
      const first = [a, b, c, d];
      const second = [e, f, g, h];
      const range = (v: number[]) => Math.max(...v) - Math.min(...v);
      return {
        metrics: [
          reading("A diameter spread", range(first)),
          reading("B diameter spread", range(second)),
          reading("Mean B minus A", (e + f + g + h - a - b - c - d) / 4),
          reading("Overall spread", range([...first, ...second])),
        ],
        note: "A difference between section means suggests an axial change in size. A spread within a section suggests angular variation or measurement error.",
      };
    },
    formula:
      "Spread = maximum − minimum measured diameter. Mean change = average of the four readings at B minus the corresponding average at A.",
    limits:
      "Sparse two-point measurements can miss lobing and local defects. This comparison cannot certify roundness or cylindricity. Confirm geometry using the drawing’s required inspection method.",
    sources: [installation],
  },
];
