import type { Field, Metric, Tool } from "./types";
const group = "Reliability & RAM";
const dist: [string, string] = [
  "NIST · Weibull model",
  "https://itl.nist.gov/div898/handbook/apr/section1/apr162.htm",
];
const hpp: [string, string] = [
  "NIST · Constant failure rate model",
  "https://itl.nist.gov/div898/handbook/apr/section4/apr451.htm",
];
const structure: [string, string] = [
  "NIST · Reliability of systems",
  "https://itl.nist.gov/div898/handbook/apr/section1/apr18.htm",
];
const pois: [string, string] = [
  "NIST · Poisson distribution",
  "https://itl.nist.gov/div898/software/dataplot/refman2/ch8/poicdf.pdf",
];
const f = (
  key: string,
  label: string,
  unit: string,
  initial: number,
  min = 0,
  max = 1e7,
  step = 1,
): Field => ({ key, label, unit, initial, min, max, step });
const m = (label: string, value: number, unit: string, digits = 2): Metric => ({
  label,
  value,
  unit,
  digits,
});
const t = f("t", "Mission duration", "h", 1000, 0, 1e6, 10);
const eta = f("eta", "Characteristic life η", "h", 7900, 1);
const beta = f("beta", "Shape β", "", 2.37, 0.1, 10, 0.01);
const mtbf = f("mtbf", "Mean time between failures", "h", 12000, 0.1);
const scale = f("scale", "Total operating exposure", "h", 30000, 1, 1e8, 100);
const constant =
  "Independent items with constant failure rates, no repair during the mission and no shared failure modes.";
const integer = (n: number) => {
  if (!Number.isInteger(n))
    throw new Error("Enter a whole number for counts or complete years.");
};
function poissonTail(x: number, k: number) {
  // Sum the smaller tail directly for rare stock-outs.
  let term = Math.exp(-x);
  if (k < x) {
    let c = term;
    for (let i = 1; i <= k; i++) {
      term *= x / i;
      c += term;
    }
    return Math.max(0, 1 - c);
  }
  for (let i = 1; i <= k; i++) term *= x / i;
  let sum = 0;
  for (let j = k + 1; j <= 2000; j++) {
    term *= x / j;
    sum += term;
    if (term <= sum * 1e-16) break;
  }
  return sum;
}
export const ramTools: Tool[] = [
  {
    id: "mtbf",
    group,
    name: "MTBF & observed availability",
    description:
      "Separate run time from downtime when estimating repeat failure rates.",
    fields: [
      scale,
      f("count", "Functional failures", "", 6, 1, 1e6),
      f("down", "Total downtime", "h", 120),
    ],
    evaluate: ({ scale, count, down }) => {
      integer(count);
      return {
        metrics: [
          m("Observed MTBF", scale / count, "h", 1),
          m("Availability", (100 * scale) / (scale + down), "%", 3),
          m("Failures per 1,000 h", (1000 * count) / scale, "", 3),
        ],
        note: "Use a consistent exposure basis across the fleet. Include all downtime during required service in this availability calculation.",
      };
    },
    formula:
      "MTBF = running hours / failures. Availability = running hours / (running hours + downtime).",
    limits:
      "Excludes idle time. Assumes complete event capture and comparable service. A historical average does not predict the next failure.",
    sources: [hpp],
  },
  {
    id: "weibull",
    group,
    name: "Weibull survival & B10",
    description:
      "Explore the survival probability and instantaneous hazard at an operating age.",
    fields: [
      { ...t, label: "Operating age", initial: 5250, min: 0.1 },
      eta,
      beta,
    ],
    evaluate: ({ t, eta, beta }) => ({
      metrics: [
        m("Survival", 100 * Math.exp(-((t / eta) ** beta)), "%", 3),
        m("B10 life", eta * (-Math.log(0.9)) ** (1 / beta), "h", 1),
        m(
          "Hazard per 1,000 h",
          ((1000 * beta) / eta) * (t / eta) ** (beta - 1),
          "",
          4,
        ),
      ],
      note:
        beta === 1
          ? "The hazard is constant. Age alone gives no reduction in failure risk."
          : beta > 1
            ? "Hazard rises with age. Check costs and uncertainty before choosing any replacement interval."
            : "Hazard falls with age. Investigate early-life causes and installation quality.",
    }),
    formula:
      "S(t) = exp[−(t/η)^β]. B10 = η(−ln 0.9)^(1/β). Hazard = β(t/η)^(β−1)/η.",
    limits:
      "Two-parameter model, single population. The hazard is a rate, not a probability. The Reliability Lab shows how to fit censored data.",
    sources: [dist],
  },
  {
    id: "conditional",
    group,
    name: "Remaining mission risk",
    description:
      "Estimate failure risk over the next run given survival to the current age.",
    fields: [t, f("age", "Current age", "h", 5600), eta, beta],
    evaluate: ({ t, age, eta, beta }) => {
      const dh =
        age === 0
          ? (t / eta) ** beta
          : (age / eta) ** beta * Math.expm1(beta * Math.log1p(t / age));
      return {
        metrics: [
          m("Conditional risk", -100 * Math.expm1(-dh), "%", 3),
          m("Risk from new", -100 * Math.expm1(-((t / eta) ** beta)), "%", 3),
        ],
        note: "Compare equal future durations. Conditioning on survival changes the answer whenever the hazard varies with age.",
      };
    },
    formula:
      "Risk = 1 − S(age + duration) / S(age), evaluated using the difference in cumulative hazards.",
    limits:
      "The same Weibull model must apply across both intervals. No repair or change of duty.",
    sources: [dist],
  },
  {
    id: "train",
    group,
    name: "Series equipment train",
    description:
      "Combine driver, coupling and pump reliability when all must run.",
    fields: [
      t,
      f("driver", "Driver MTBF", "h", 40000, 0.1),
      f("coupling", "Coupling MTBF", "h", 80000, 0.1),
      f("pump", "Pump MTBF", "h", 18000, 0.1),
    ],
    evaluate: ({ t, driver, coupling, pump }) => {
      const rate = 1 / driver + 1 / coupling + 1 / pump;
      return {
        metrics: [
          m("Train survival", 100 * Math.exp(-t * rate), "%", 3),
          m("Mean time to failure", 1 / rate, "h", 1),
          m("Pump share of rate", 100 / pump / rate, "%"),
        ],
        note: "Every required component adds its failure rate to the train. Check shared utilities separately.",
      };
    },
    formula: "λtrain = Σ(1 / MTBFᵢ). R(t) = exp(−λtrain t). MTTF = 1/λtrain.",
    limits: constant,
    sources: [structure],
  },
  {
    id: "redundancy",
    group,
    name: "Active redundancy",
    description:
      "Find the probability that at least k of n running units survive.",
    fields: [
      t,
      mtbf,
      f("n", "Active units", "", 3, 1, 60),
      f("k", "Required units", "", 2, 1, 60),
    ],
    evaluate: ({ t, mtbf, n, k }) => {
      integer(n);
      integer(k);
      if (k > n) throw new Error("Required units cannot exceed active units.");
      const r = Math.exp(-t / mtbf);
      let c = 1,
        prob = 0;
      for (let i = 0; i <= n; i++) {
        if (i >= k) prob += c * r ** i * (1 - r) ** (n - i);
        c *= (n - i) / (i + 1);
      }
      return {
        metrics: [
          m("System survival", 100 * Math.min(prob, 1), "%", 4),
          m("One unit", 100 * r, "%", 4),
        ],
        note: "A spare running in parallel improves mission survival only if the remaining units can carry the load.",
      };
    },
    formula: "For p = exp(−t/MTBF), sum C(n,i) pⁱ (1−p)ⁿ⁻ⁱ from i = k to n.",
    limits: constant + " Identical units with no load dependence.",
    sources: [structure],
  },
  {
    id: "standby",
    group,
    name: "Duty & cold standby",
    description:
      "Compare a single machine with one standby and an imperfect transfer.",
    fields: [
      t,
      mtbf,
      f("switching", "Successful transfer", "%", 95, 0, 100, 0.1),
    ],
    evaluate: ({ t, mtbf, switching }) => {
      const x = t / mtbf,
        r = Math.exp(-x);
      return {
        metrics: [
          m("Pair survival", 100 * r * (1 + (x * switching) / 100), "%", 3),
          m("Duty alone", 100 * r, "%", 3),
          m("Gain", r * x * switching, "pp", 3),
        ],
        note: "The transfer contribution requires the standby to start and survive the remaining mission. Check dormant failures separately.",
      };
    },
    formula:
      "With x = t/MTBF and transfer probability c, Rpair = e^(−x) (1 + cx).",
    limits:
      constant +
      " Identical active failure rates, instant transfer and no standby deterioration.",
    sources: [structure],
  },
  {
    id: "stock",
    group,
    name: "Spares stock-out risk",
    description:
      "Compare available stock with uncertain demand over a replenishment lead time.",
    fields: [
      f("lead", "Replenishment lead time", "days", 45, 0, 365),
      f("annual", "Expected annual demand", "units", 12, 0, 500, 0.1),
      f("stock", "Available spares", "units", 3, 0, 500),
    ],
    evaluate: ({ lead, annual, stock }) => {
      integer(stock);
      const x = (lead * annual) / 365;
      return {
        metrics: [
          m("Stock-out risk", 100 * poissonTail(x, stock), "%", 3),
          m("Mean demand", x, "units"),
          m("With one more spare", 100 * poissonTail(x, stock + 1), "%", 3),
        ],
        note: "A stock-out occurs if demand exceeds stock. The extra-spare case quantifies the marginal change in risk.",
      };
    },
    formula:
      "Mean μ = annual demand × days / 365. Stock-out = P(X > stock) for X following a Poisson distribution with mean μ.",
    limits:
      "Constant independent demand with fixed lead time, no partial deliveries or repair returns. Outage campaigns may cluster demand.",
    sources: [pois],
  },
  {
    id: "zero-failures",
    group,
    name: "Zero-failure evidence",
    description:
      "Calculate a one-sided lower MTBF bound for an exposure with no failures.",
    fields: [
      scale,
      f("confidence", "Confidence level", "%", 95, 1, 99.999, 0.1),
      f("target", "Target MTBF", "h", 20000, 0.1),
    ],
    evaluate: ({ scale, confidence, target }) => {
      const k = -Math.log1p(-confidence / 100);
      return {
        metrics: [
          m("Lower MTBF bound", scale / k, "h", 1),
          m("Exposure for target", target * k, "h", 1),
        ],
        note: "No failures observed does not mean an infinite demonstrated life. State the exposure, confidence and test conditions with the bound.",
      };
    },
    formula: "P(0) = exp(−T / MTBF). Lower bound = T / [−ln(1−confidence)].",
    limits:
      "Predefined test duration, independent homogeneous Poisson failures. Use only for zero observed events.",
    sources: [hpp],
  },
  {
    id: "maintainability",
    group,
    name: "Restoration probability",
    description:
      "Estimate the fraction of repairs completed within an available window.",
    fields: [
      f("window", "Repair window", "h", 8, 0, 1e4, 0.25),
      f("mean", "Mean restoration time", "h", 6, 0.01, 1e5, 0.1),
    ],
    evaluate: ({ window, mean }) => ({
      metrics: [
        m("Restored in time", -100 * Math.expm1(-window / mean), "%"),
        m("Median", mean * Math.log(2), "h"),
        m("90th percentile", mean * Math.log(10), "h"),
      ],
      note: "A small number of long restorations can dominate the mean. Check the observed duration distribution and treatment of waiting time.",
    }),
    formula: "P(T ≤ t) = 1 − exp(−t/mean). The p quantile is −mean ln(1−p).",
    limits:
      "Exponential restoration times. Excludes multiple competing jobs, spares constraints and special delays unless captured in the mean.",
    sources: [dist],
  },
  {
    id: "outage",
    group,
    name: "Shutdown work capacity",
    description:
      "Compare planned labour content with available productive hours.",
    fields: [
      f("hours", "Shutdown duration", "h", 72, 0.01, 8760),
      f("crew", "People on duty", "", 6, 1, 10000),
      f("use", "Productive fraction", "%", 70, 0, 100),
      f("need", "Planned labour", "person·h", 280),
    ],
    evaluate: ({ hours, crew, use, need }) => {
      integer(crew);
      const capacity = (hours * crew * use) / 100;
      return {
        metrics: [
          m("Labour margin", capacity - need, "person·h", 1),
          m("Available", capacity, "person·h", 1),
        ],
        caution: capacity < need,
        note:
          capacity < need
            ? "The work exceeds available labour. Review scope and trade-specific constraints."
            : "Total hours cover the estimate. Check sequencing, access conflicts, shifts and fatigue constraints.",
      };
    },
    formula:
      "Available hours = elapsed hours × concurrent crew × productive fraction. Margin = available − planned.",
    limits:
      "Average crew coverage across shifts. This is a capacity balance, not a critical path or safe staffing calculation.",
  },
  {
    id: "backlog",
    group,
    name: "Maintenance backlog",
    description:
      "Estimate how long the ready backlog takes to clear as new jobs arrive.",
    fields: [
      f("load", "Ready backlog", "person·h", 720, 0, 1e8, 10),
      f("capacity", "Weekly productive capacity", "person·h", 300, 0.001),
      f("incoming", "Weekly new labour", "person·h", 210),
    ],
    evaluate: ({ load, capacity, incoming }) => {
      const net = capacity - incoming;
      return {
        metrics: [
          m("Static backlog", load / capacity, "weeks"),
          m("Net capacity", net, "person·h/week"),
          ...(net > 0 ? [m("Time to clear", load / net, "weeks")] : []),
        ],
        note:
          net > 0
            ? "Static weeks ignore incoming work. Use the net rate to estimate when the existing queue can clear."
            : "Work arrives at least as fast as it can be completed. There is no positive clearance rate.",
        caution: net <= 0,
      };
    },
    formula:
      "Static weeks = open hours / weekly capacity. Net rate = capacity − arrivals. Time to clear = open hours / positive net rate.",
    limits:
      "Constant workload and resource mix. Account separately for job criticality, parts, access and skills.",
  },
  {
    id: "downtime",
    group,
    name: "Annual downtime exposure",
    description:
      "Translate the repair cycle into a long-run availability and production cost scenario.",
    fields: [
      f("repair", "Mean downtime per cycle", "h", 18, 0, 1e5, 0.5),
      mtbf,
      f("hours", "Annual required time", "h", 8000, 0, 8760),
      f("rate", "Lost contribution", "£/h", 2500),
    ],
    evaluate: ({ repair, mtbf, hours, rate }) => {
      const down = (repair / (repair + mtbf)) * hours;
      return {
        metrics: [
          m("Expected downtime", down, "h/year"),
          m("Availability", (100 * mtbf) / (mtbf + repair), "%", 3),
          m("Cost exposure", down * rate, "£/year", 0),
        ],
        note: "Use lost contribution only for time when the asset actually constrains production. A standby can change that relationship.",
      };
    },
    formula:
      "A = MTBF / (MTBF + mean downtime). Expected downtime = required hours × (1 − A).",
    limits:
      "Alternating up and down cycles with stationary means. Ignores partial production and common outages. Fictional costs only.",
    sources: [hpp],
  },
  {
    id: "lifecycle",
    group,
    name: "Retrofit lifecycle cost",
    description:
      "Compare upfront spend with discounted annual maintenance and energy changes.",
    fields: [
      f("benefit", "Annual avoided cost", "£", 18000, -1e8, 1e8, 500),
      f("invest", "Initial outlay", "£", 80000),
      f("years", "Evaluation period", "years", 7, 1, 100),
      f("discount", "Real discount rate", "%", 6, 0, 100, 0.1),
      f("extra", "Added annual cost", "£", 2500),
    ],
    evaluate: ({ benefit, invest, years, discount, extra }) => {
      integer(years);
      const r = discount / 100,
        pv =
          (benefit - extra) *
          (r === 0 ? years : -Math.expm1(-years * Math.log1p(r)) / r);
      return {
        metrics: [
          m("Net present value", pv - invest, "£", 0),
          m("Present benefit", pv, "£", 0),
          m("Annual net change", benefit - extra, "£/year", 0),
        ],
        note: "Recalculate with lower realised savings and a shorter service life. Compare alternatives on the same cost basis.",
      };
    },
    formula:
      "Present benefit = annual net saving × [1 − (1+r)^(−years)] / r. At zero rate multiply by years. Deduct initial cost.",
    limits:
      "Illustrative constant real year-end flows. No tax, disposal, residual or financing adjustments. This is an engineering cost comparison.",
  },
  {
    id: "inspection",
    group,
    name: "Inspection opportunities",
    description:
      "Estimate detection probability during a fixed detectable fault window.",
    fields: [
      f("interval", "Inspection spacing", "days", 14, 0.001, 3650, 0.5),
      f("window", "Detectable interval", "days", 32, 0, 1e4),
      f("sensitivity", "Detection per inspection", "%", 75, 0, 100),
    ],
    evaluate: ({ interval, window, sensitivity }) => {
      const x = window / interval,
        n = Math.floor(x),
        w = x - n,
        q = 1 - sensitivity / 100;
      const miss = q ** n * (1 - w * (1 - q));
      return {
        metrics: [
          m("Detected before failure", 100 * (1 - miss), "%", 3),
          m("Mean opportunities", x, ""),
          m("Miss probability", 100 * miss, "%", 3),
        ],
        note: "Repeated checks help only when the method can detect the fault and missed detections are independent.",
      };
    },
    formula:
      "Let window / spacing = n + w with integer n and 0 ≤ w < 1. For miss probability q per check, overall miss = qⁿ [(1−w) + wq].",
    limits:
      "Random onset relative to scheduled checks, constant detectable window, independent inspections and no response delay. This model cannot set safety inspection intervals.",
  },
];
