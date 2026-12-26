import type { Metric, Tool, Values } from "./types";

const clearance: Tool = {
  id: "clearance",
  group: "Field checks",
  name: "Clearance wear rate",
  description:
    "Compare as-found clearance with OEM limits and trace wear per 1,000 running hours.",
  fields: [
    {
      key: "found",
      label: "As-found clearance",
      unit: "mm",
      initial: 0.32,
      min: 0,
      max: 100,
      step: 0.001,
    },
    {
      key: "previous",
      label: "Previous clearance",
      unit: "mm",
      initial: 0.2,
      min: 0,
      max: 100,
      hint: "Use a measured baseline from the same location and condition.",
    },
    {
      key: "hours",
      label: "Run time between readings",
      unit: "h",
      initial: 4000,
      min: 1,
      max: 1e6,
    },
    {
      key: "direction",
      label: "Effect of wear",
      unit: "",
      initial: 1,
      options: [
        [1, "Gap opens"],
        [-1, "Gap closes"],
      ],
    },
    {
      key: "lower",
      label: "OEM minimum in service",
      unit: "mm",
      initial: 0.15,
      min: 0,
      max: 100,
    },
    {
      key: "upper",
      label: "OEM maximum in service",
      unit: "mm",
      initial: 0.5,
      min: 0,
      max: 100,
    },
    {
      key: "uncertainty",
      label: "Error bound per reading",
      unit: "± mm",
      initial: 0.005,
      min: 0,
      max: 100,
      hint: "Use a verified bound for each reading. Zero ignores error.",
    },
  ],
  evaluate({ found, previous, hours, lower, upper, direction, uncertainty }) {
    if (upper <= lower)
      throw new Error("The OEM maximum must exceed the minimum.");
    const delta = direction * (found - previous);
    const gap = direction === 1 ? upper - found : found - lower;
    const target = direction === 1 ? "upper" : "lower";
    const metrics: Metric[] = [
      {
        label: "Signed wear rate",
        value: (delta * 1e6) / hours,
        unit: "µm/1,000 h",
        digits: 2,
      },
      { label: "Above minimum", value: found - lower, unit: "mm", digits: 3 },
      { label: "Below maximum", value: upper - found, unit: "mm", digits: 3 },
    ];
    const review = (note: string) => ({ metrics, caution: true, note });
    if (found <= lower || found >= upper) {
      const bound = found <= lower ? "minimum" : "maximum";
      const position = found === lower || found === upper ? "at" : "outside";
      return review(
        `As found, the gap is ${position} the OEM ${bound}. Verify the measurement and review the service limit before extrapolating.`,
      );
    }
    if (found - uncertainty <= lower || found + uncertainty >= upper) {
      return review(
        "The reading is inside the band, but its error range reaches a limit. Repeat the measurement before projecting a trend.",
      );
    }
    if (previous < lower || previous > upper) {
      return review(
        "The previous reading lies outside the OEM band. Check for repairs or a change in measurement method.",
      );
    }
    // Either measurement may differ by the entered bound, in opposite directions.
    if (Math.abs(delta) <= 2 * uncertainty + 1e-12) {
      return review(
        "The gap is inside the OEM band. The change is indistinguishable from measurement error, so no time to limit is shown.",
      );
    }
    if (delta < 0) {
      return review(
        "The gap is inside the OEM band but moved opposite to the selected wear direction. Check the baseline, orientation and duty.",
      );
    }
    metrics.push({
      label: `To ${target} limit at this rate`,
      value: (gap * hours) / delta,
      unit: "h",
      digits: 0,
    });
    return {
      metrics,
      note: `Within the OEM band. If the measured rate persists, the gap will reach the ${target} limit after the hours shown. Confirm with further readings before planning work.`,
    };
  },
  formula:
    "Rate = (as found − previous) × direction × 1,000,000 / running hours, in µm per 1,000 h. Direction is +1 for opening and −1 for closing. Hours to limit = remaining gap × hours / signed change.",
  limits:
    "Use the same radial or diametral basis, temperature and datum. A two-point trend assumes steady duty and no repairs. The error check allows both readings to move in opposite directions. The projection uses central values and cannot set an overhaul interval.",
  sources: [
    [
      "Ariel · OEM compressor clearance references",
      "https://www.arielcorp.com/support/software-and-apps/torque-app.html",
    ],
  ],
};

const dual = ({ plan }: Values) => plan !== 1;
const supportAdvice: Record<number, string> = {
  1: "Verify face cooling at minimum flow.",
  52: "Check vent backpressure and buffer circulation.",
  531: "Review gas entrainment in the reservoir.",
  532: "Check the accumulator over its full pressure cycle.",
  533: "Confirm the piston tracks chamber pressure through transients.",
  54: "Review the external supply under peak demand.",
};

const seal: Tool = {
  id: "seal",
  group: "Field checks",
  name: "Seal chamber pressure",
  description:
    "Check vapour, flush and support pressure margins for selected API 682 arrangements.",
  fields: [
    {
      key: "chamber",
      label: "Seal chamber pressure",
      unit: "bar(a)",
      initial: 6,
      min: 0.001,
      max: 1000,
      step: 0.1,
      hint: "Use absolute pressures for one operating case.",
    },
    {
      key: "vapour",
      label: "Vapour pressure at seal",
      unit: "bar(a)",
      initial: 2.5,
      min: 0.000001,
      max: 1000,
      hint: "Use the chamber liquid at local temperature and composition.",
    },
    {
      key: "minVapour",
      label: "Required vapour margin",
      unit: "bar",
      initial: 2,
      min: 0.001,
      max: 1000,
    },
    {
      key: "flush",
      label: "Inboard flush plan",
      unit: "",
      initial: 11,
      options: [
        [11, "11 · From discharge"],
        [13, "13 · To suction"],
        [32, "32 · External supply"],
      ],
    },
    {
      key: "source",
      label: "Flush connection pressure",
      unit: "bar(a)",
      initial: 9,
      min: 0.001,
      max: 1000,
      hint: "11 discharge, 13 suction or 32 external supply.",
    },
    {
      key: "minFlush",
      label: "Required flush Δp",
      unit: "bar",
      initial: 1,
      min: 0.001,
      max: 1000,
      hint: "Include losses at the required flush flow.",
    },
    {
      key: "plan",
      label: "Arrangement and support plan",
      unit: "",
      initial: 531,
      options: [
        [1, "1 · Single seal"],
        [52, "2 · Buffer 52"],
        [531, "3 · Barrier 53A"],
        [532, "3 · Barrier 53B"],
        [533, "3 · Barrier 53C"],
        [54, "3 · Barrier 54"],
      ],
    },
    {
      key: "support",
      label: "Buffer or barrier at seal",
      unit: "bar(a)",
      initial: 8,
      min: 0.001,
      max: 1000,
      visible: dual,
    },
    {
      key: "minSupport",
      label: "Required support Δp",
      unit: "bar",
      initial: 1.5,
      min: 0.001,
      max: 1000,
      visible: dual,
    },
  ],
  evaluate(v) {
    const {
      chamber,
      vapour,
      source,
      support,
      minVapour,
      minFlush,
      minSupport,
      flush,
      plan,
    } = v;
    const checks: [string, number, number][] = [
      ["Vapour margin", chamber - vapour, minVapour],
      [
        flush === 13
          ? "To suction"
          : flush === 11
            ? "From discharge"
            : "External flush",
        flush === 13 ? chamber - source : source - chamber,
        minFlush,
      ],
    ];
    if (dual(v)) {
      checks.push(
        plan === 52
          ? ["Chamber − buffer", chamber - support, minSupport]
          : ["Barrier − chamber", support - chamber, minSupport],
      );
    }
    const metrics = checks.map(([label, value]) => ({
      label,
      value,
      unit: "bar",
      digits: 3,
    }));
    // Compare differences with a small tolerance for decimal bar inputs.
    const short = checks.filter(
      ([, value, minimum]) => value < minimum - 1e-12,
    );
    const worst = Math.min(
      ...checks.map(([, value, minimum]) => value - minimum),
    );
    metrics.push({
      label: "Least headroom",
      value: Math.abs(worst) < 1e-12 ? 0 : worst,
      unit: "bar",
      digits: 3,
    });
    const advice =
      flush === 13
        ? "Verify return flow to suction."
        : flush === 32
          ? "Check dilution and compatibility."
          : "Check the orifice and fluid cleanliness.";
    return {
      metrics,
      caution: short.length > 0,
      note: short.length
        ? `Below the entered minimum for ${short.map(([label]) => label.toLowerCase()).join(", ")}. Verify pressure references and transient conditions with the seal vendor.`
        : `The entered differentials meet their targets in this case. ${advice} ${supportAdvice[plan]}`,
    };
  },
  formula:
    "Subtract vapour pressure from chamber pressure. For Plans 11 and 32, subtract chamber pressure from supply. For 13, subtract suction from chamber. Buffer pressure must be below chamber and barrier pressure above. Least headroom is the smallest differential left after subtracting its required minimum.",
  limits:
    "Use vendor targets for the specified service. Example margins are illustrative. Repeat at start-up, shutdown and extreme duty. This liquid pressure screen excludes flow, thermal loading and materials. It cannot certify API 682 compliance or select a seal.",
  sources: [
    [
      "John Crane · API 682 piping plans",
      "https://www.johncrane.com/en/api-682/piping-plans",
    ],
    [
      "John Crane · Plan 13 return flow",
      "https://www.johncrane.com/en/api-682/piping-plans/api-plan-13-flush-to-suction",
    ],
  ],
};

export const fieldTools: Tool[] = [clearance, seal];
