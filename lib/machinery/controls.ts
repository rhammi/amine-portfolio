import type { Field, Tool, Values } from "./types";

const group = "Controls & protection";
const linearRef: [string, string] = [
  "NI · Current loop fundamentals",
  "https://www.ni.com/en/shop/data-acquisition/fundamentals--system-design--and-setup-for-the-4-to-20-ma-curren.html",
];
const lagRef: [string, string] = [
  "APMonitor · First-order response with delay",
  "https://www.apmonitor.com/pdc/index.php/Main/FirstOrderSystems",
];
const time: Field = {
  key: "time",
  label: "Elapsed time",
  unit: "s",
  initial: 20,
  min: 0,
  max: 120,
  step: 0.1,
};
const threshold: Field = {
  key: "threshold",
  label: "Example high threshold",
  unit: "%",
  initial: 75,
  min: 0,
  max: 100,
};
const span: Field[] = [
  {
    key: "lower",
    label: "Pressure at 4 mA",
    unit: "bar(g)",
    initial: 0,
    min: -1,
    max: 5000,
  },
  {
    key: "upper",
    label: "Pressure at 20 mA",
    unit: "bar(g)",
    initial: 10,
    min: -1,
    max: 5000,
  },
];

function pressureSpan({ lower, upper }: Values) {
  if (upper <= lower)
    throw new Error("The upper range value must exceed the lower one.");
  return upper - lower;
}

// Independent parallel terms, filtered derivative on measurement and a held output.
// Integrate the plant exactly over each interval, including a partial final sample.
function simulate({ time, target, tau, kp, ki, kd }: Values) {
  const dt = 0.1;
  const gain = -Math.expm1(-dt / tau);
  let y = 0;
  let previous = 0;
  let integral = 0;
  let rate = 0;
  let peak = 0;
  let output = 0;
  const last = Math.floor(time / dt + 1e-10);
  for (let i = 0; i <= last; i++) {
    const error = target - y;
    rate += (dt / (0.5 + dt)) * ((y - previous) / dt - rate);
    const raw = kp * error + integral - kd * rate;
    output = Math.min(100, Math.max(0, raw));
    // Stop integrating into a saturated rail, but permit recovery in the other direction.
    if (i === last) {
      y += (output - y) * -Math.expm1(-Math.max(0, time - i * dt) / tau);
    } else {
      if ((raw < 100 || error < 0) && (raw > 0 || error > 0))
        integral += ki * error * dt;
      previous = y;
      y += (output - y) * gain;
    }
    peak = Math.max(peak, y);
  }
  return { y, output, peak };
}

export const controlTools: Tool[] = [
  {
    id: "scaling",
    name: "4–20 mA scaling",
    group,
    description:
      "Convert a linear current signal to pressure, span fraction and receiver voltage.",
    fields: [
      {
        key: "current",
        label: "Loop current",
        unit: "mA",
        initial: 12,
        min: 0,
        max: 24,
        step: 0.1,
      },
      ...span,
      {
        key: "resistance",
        label: "Receiver resistance",
        unit: "Ω",
        initial: 250,
        min: 0.1,
        max: 1e5,
      },
    ],
    evaluate(v) {
      const { current, resistance, lower } = v;
      const fraction = (current - 4) / 16;
      const outside = fraction < 0 || fraction > 1;
      return {
        metrics: [
          {
            label: "Indicated pressure",
            value: lower + pressureSpan(v) * fraction,
            unit: "bar(g)",
            digits: 3,
          },
          { label: "Fraction of span", value: 100 * fraction, unit: "%" },
          {
            label: "Receiver drop",
            value: (current * resistance) / 1000,
            unit: "V",
          },
        ],
        caution: outside,
        note: outside
          ? "Outside the nominal current range. The pressure is a mathematical extrapolation. Review transmitter diagnostics before interpreting it."
          : "A 12 mA signal represents the midpoint between the two configured pressures.",
      };
    },
    formula:
      "Fraction = (current in mA − 4) / 16. Pressure = lower value + fraction × span. Receiver voltage = current in mA × resistance / 1,000.",
    limits:
      "Linear rising output only. Fault currents, clamps and diagnostics vary by instrument.",
    sources: [linearRef],
  },
  {
    id: "loop-voltage",
    name: "Loop voltage budget",
    group,
    description:
      "Estimate transmitter voltage after cable, receiver and fixed series losses.",
    fields: [
      {
        key: "current",
        label: "Loop current",
        unit: "mA",
        initial: 20,
        min: 0.01,
        max: 30,
        step: 0.1,
      },
      {
        key: "supply",
        label: "Minimum supply",
        unit: "V",
        initial: 24,
        min: 0.01,
        max: 60,
      },
      {
        key: "wire",
        label: "Round-trip cable resistance",
        unit: "Ω",
        initial: 50,
        min: 0,
        max: 1e5,
      },
      {
        key: "receiver",
        label: "Receiver resistance",
        unit: "Ω",
        initial: 250,
        min: 0,
        max: 1e5,
      },
      {
        key: "fixed",
        label: "Other series drops",
        unit: "V",
        initial: 2,
        min: 0,
        max: 60,
      },
      {
        key: "minimum",
        label: "Transmitter minimum",
        unit: "V",
        initial: 12,
        min: 0.01,
        max: 60,
      },
    ],
    evaluate({ current, wire, receiver, fixed, minimum, supply }) {
      const drop = (current * (wire + receiver)) / 1000;
      const available = supply - fixed - drop;
      return {
        metrics: [
          { label: "Voltage margin", value: available - minimum, unit: "V" },
          { label: "Resistive loss", value: drop, unit: "V" },
          { label: "Available to device", value: available, unit: "V" },
        ],
        caution: available < minimum,
        note:
          available < minimum
            ? "The supply cannot support the assumed current and drops at the required transmitter voltage."
            : "The assumed drops leave enough transmitter voltage. Repeat at the highest specified current.",
      };
    },
    formula:
      "Resistive drop = current in amperes × total series resistance. Margin = supply − fixed drops − resistive drop − minimum device voltage.",
    limits:
      "DC two-wire series model. Negative available voltage indicates an infeasible case. This excludes transient behaviour, communication and hazardous-area certification.",
    sources: [
      [
        "NI · Current and resistor voltage",
        "https://www.ni.com/docs/en-US/csh?context=nidaqmx_daqhelp_measuring_current",
      ],
    ],
  },
  {
    id: "dp-flow",
    name: "Differential pressure flow",
    group,
    description:
      "Convert the pressure drop across a fixed restriction to an estimated liquid flow.",
    fields: [
      {
        key: "dp",
        label: "Measured differential",
        unit: "kPa",
        initial: 25,
        min: 0,
        max: 1e5,
        step: 1,
      },
      {
        key: "rated",
        label: "Full-scale differential",
        unit: "kPa",
        initial: 100,
        min: 0.001,
        max: 1e5,
      },
      {
        key: "flow",
        label: "Full-scale flow",
        unit: "m³/h",
        initial: 200,
        min: 0.001,
        max: 1e7,
      },
    ],
    evaluate({ dp, rated, flow }) {
      const fraction = dp / rated;
      return {
        metrics: [
          {
            label: "Estimated flow",
            value: flow * Math.sqrt(fraction),
            unit: "m³/h",
          },
          { label: "Differential span", value: 100 * fraction, unit: "%" },
          { label: "Flow span", value: 100 * Math.sqrt(fraction), unit: "%" },
        ],
        caution: dp > rated,
        note:
          dp > rated
            ? "Above the calibrated differential range. Treat this value as extrapolated."
            : "A quarter of the differential gives half flow. Apply the square root only once in the measurement chain.",
      };
    },
    formula:
      "Flow = rated flow × √(measured differential / rated differential).",
    limits:
      "Forward liquid flow, fixed geometry, constant density and discharge coefficient. Excludes low-flow cut-off, impulse line error and gas expansion.",
    sources: [
      [
        "Emerson · Differential pressure flow, p. 24",
        "https://www.emerson.com/is/content/emerson/en/measurement-instrumentation/marketing/products/dp-flow/documents/doc-emerson-00805-0100-1041.pdf#page=24",
      ],
    ],
  },
  {
    id: "calibration",
    name: "Calibration point error",
    group,
    description:
      "Compare a transmitter reading with the expected current at one reference pressure.",
    fields: [
      {
        key: "measured",
        label: "Measured output",
        unit: "mA",
        initial: 12.02,
        min: 0,
        max: 24,
        step: 0.01,
      },
      {
        key: "reference",
        label: "Reference pressure",
        unit: "bar(g)",
        initial: 5,
        min: -1,
        max: 5000,
      },
      ...span,
      {
        key: "limit",
        label: "Allowed absolute error",
        unit: "% span",
        initial: 0.25,
        min: 0,
        max: 100,
      },
      {
        key: "bound",
        label: "Combined error bound",
        unit: "± mA",
        initial: 0.005,
        min: 0,
        max: 20,
        hint: "Include reference and readout effects on the output scale.",
      },
    ],
    evaluate(v) {
      const { measured, reference, lower, upper, limit, bound } = v;
      const range = pressureSpan(v);
      if (reference < lower || reference > upper)
        throw new Error(
          "Use a reference pressure inside the configured range.",
        );
      const expected = 4 + (16 * (reference - lower)) / range;
      const error = measured - expected;
      const tolerance = 0.16 * limit;
      const outside = Math.abs(error) - bound > tolerance + 1e-12;
      const inside = Math.abs(error) + bound <= tolerance + 1e-12;
      return {
        metrics: [
          {
            label: "Signed error",
            value: (100 * error) / 16,
            unit: "% span",
            digits: 3,
          },
          { label: "Expected output", value: expected, unit: "mA", digits: 3 },
          { label: "Current error", value: error, unit: "mA", digits: 3 },
          {
            label: "Allowed magnitude",
            value: tolerance,
            unit: "mA",
            digits: 3,
          },
        ],
        caution: !inside,
        note: inside
          ? "The entire error interval lies inside the entered tolerance at this point."
          : outside
            ? "Even the smallest plausible error magnitude exceeds the entered tolerance."
            : "The error interval reaches across the tolerance boundary. The comparison is inconclusive.",
      };
    },
    formula:
      "Expected current = 4 + 16 × (reference − lower) / span. Error in percent of span = 100 × (measured − expected) / 16. Compare the full bounded interval with the tolerance.",
    limits:
      "One linear point only. The bound is an input, not a calculated uncertainty budget. Repeatability, hysteresis, full-range accuracy and calibration certification require a separate procedure.",
    sources: [
      [
        "Fluke · Transmitter calibration, p. 40",
        "https://assets.fluke.com/manuals/719pro__umeng0000.pdf#page=40",
      ],
    ],
  },
  {
    id: "sensor-lag",
    name: "Sensor step response",
    group,
    description:
      "Explore how transport delay and sensor lag hide a sudden temperature change.",
    fields: [
      { ...time, initial: 12 },
      {
        key: "initial",
        label: "Initial reading",
        unit: "°C",
        initial: 40,
        min: -273,
        max: 5000,
      },
      {
        key: "final",
        label: "Final temperature",
        unit: "°C",
        initial: 80,
        min: -273,
        max: 5000,
      },
      {
        key: "tau",
        label: "Sensor time constant",
        unit: "s",
        initial: 10,
        min: 0.001,
        max: 1e4,
      },
      {
        key: "delay",
        label: "Transport delay",
        unit: "s",
        initial: 2,
        min: 0,
        max: 1e4,
      },
    ],
    evaluate({ time, initial, final, tau, delay }) {
      if (initial === final)
        throw new Error("Choose different initial and final temperatures.");
      const progress = -Math.expm1(-Math.max(time - delay, 0) / tau);
      const reading = initial + (final - initial) * progress;
      return {
        metrics: [
          { label: "Sensor reading", value: reading, unit: "°C" },
          { label: "Final − reading", value: final - reading, unit: "K" },
          { label: "Step completed", value: 100 * progress, unit: "%" },
          {
            label: "Time to 90%",
            value: delay + tau * Math.log(10),
            unit: "s",
          },
        ],
        note:
          time <= delay
            ? "The change has yet to reach the sensor."
            : "After one time constant beyond the delay, the reading has covered about 63% of the step.",
      };
    },
    formula:
      "After the delay, fraction complete = 1 − exp(−elapsed time since arrival / time constant). Before arrival the fraction is zero.",
    limits:
      "One first-order lag and a pure delay for an ideal step. Excludes noise, bias, heat conduction and signal filtering elsewhere in the loop.",
    sources: [lagRef],
  },
  {
    id: "pid",
    name: "PID step response",
    group,
    description:
      "Simulate a sampled controller acting on a fictional first-order process.",
    fields: [
      time,
      {
        key: "target",
        label: "Demand step from zero",
        unit: "%",
        initial: 60,
        min: 1,
        max: 100,
      },
      {
        key: "tau",
        label: "Process time constant",
        unit: "s",
        initial: 5,
        min: 0.5,
        max: 100,
      },
      {
        key: "kp",
        label: "Proportional gain",
        unit: "",
        initial: 1.5,
        min: 0,
        max: 20,
      },
      {
        key: "ki",
        label: "Integral gain",
        unit: "1/s",
        initial: 0.5,
        min: 0,
        max: 5,
      },
      {
        key: "kd",
        label: "Derivative gain",
        unit: "s",
        initial: 0.3,
        min: 0,
        max: 10,
      },
    ],
    evaluate(v) {
      const { y, output, peak } = simulate(v);
      const clipped = output === 100 || output === 0;
      return {
        metrics: [
          { label: "Process response", value: y, unit: "%" },
          { label: "Held output", value: output, unit: "%" },
          { label: "Demand − response", value: v.target - y, unit: "pp" },
          {
            label: "Peak overshoot so far",
            value: Math.max(0, peak - v.target),
            unit: "pp",
          },
        ],
        note: clipped
          ? "The controller output is at a limit at this sample. Compare the process response with the demand over time."
          : "The output changes every 0.1 s. The peak covers only the simulated interval. Error and overshoot are in percentage points.",
        caution: clipped,
      };
    },
    formula:
      "Every 0.1 s, output = Kp × error + integral − Kd × filtered measurement rate, limited to 0–100%. The integral accumulates Ki × error × 0.1 unless it drives further into saturation. The rate uses a 0.5 s backward-Euler filter. Each held step moves the process by (output − response) × (1 − exp(−Δt / τ)).",
    limits:
      "Illustrative parallel PID with unity plant gain and no dead time, disturbances or actuator dynamics. Chart samples can miss oscillations. These gains are for this simulation only.",
    sources: [
      [
        "NI · Sampled PID and output limits",
        "https://www.ni.com/docs/en-US/bundle/labview/page/implementing-the-pid-algorithm-with-the-pid-vis.html",
      ],
      lagRef,
    ],
  },
  {
    id: "voting",
    name: "Channel voting",
    group,
    description:
      "See which high readings satisfy a selected voting rule in a three-channel example.",
    fields: [
      {
        key: "a",
        label: "Channel A",
        unit: "%",
        initial: 81,
        min: 0,
        max: 100,
        step: 1,
      },
      {
        key: "b",
        label: "Channel B",
        unit: "%",
        initial: 78,
        min: 0,
        max: 100,
      },
      {
        key: "c",
        label: "Channel C",
        unit: "%",
        initial: 71,
        min: 0,
        max: 100,
      },
      threshold,
      {
        key: "needed",
        label: "Rule",
        unit: "",
        initial: 2,
        options: [
          [1, "1 out of 3"],
          [2, "2 out of 3"],
          [3, "3 out of 3"],
        ],
      },
    ],
    evaluate({ a, b, c, threshold, needed }) {
      const channels = [a, b, c];
      const names = ["A", "B", "C"].filter((_, i) => channels[i] >= threshold);
      const ranked = channels.sort((x, y) => y - x);
      const active = names.length >= needed;
      return {
        metrics: [
          {
            label: "Votes above or at limit",
            value: names.length,
            unit: "of 3",
            digits: 0,
          },
          {
            label: "Logic output",
            value: Number(active),
            unit: "bit",
            digits: 0,
          },
          { label: "Channel spread", value: ranked[0] - ranked[2], unit: "pp" },
        ],
        note: `${names.length ? "High readings on " + names.join(", ") : "No high readings"}. The ${needed}-out-of-3 condition is ${active ? "true" : "false"}. Review individual readings as well as the vote.`,
      };
    },
    formula:
      "Each channel at or above the example threshold contributes one vote. The output is 1 when the number of votes equals or exceeds the required count and 0 otherwise.",
    limits:
      "Static logic for three valid input values. The graph samples discrete states. No fault handling, diagnostics, delays, bypasses, common-cause analysis or safety integrity validation.",
    sources: [
      [
        "Emerson · Example of 2-out-of-3 voting, p. 257",
        "https://www.emerson.com/is/content/emerson/es/final-control/isolation-valves/documents/control-valve-handbook-en-3661206.pdf#page=257",
      ],
    ],
  },
  {
    id: "deadband",
    name: "Alarm deadband",
    group,
    description:
      "Explore how the previous alarm state changes the result inside a hysteresis band.",
    fields: [
      {
        key: "value",
        label: "Current reading",
        unit: "%",
        initial: 73,
        min: 0,
        max: 100,
        step: 0.1,
      },
      threshold,
      {
        key: "band",
        label: "Deadband",
        unit: "pp",
        initial: 5,
        min: 0,
        max: 100,
      },
      {
        key: "prior",
        label: "Previous state",
        unit: "",
        initial: 1,
        options: [
          [0, "Clear"],
          [1, "Active"],
        ],
      },
    ],
    evaluate({ value, threshold, band, prior }) {
      if (band > threshold)
        throw new Error("The release level must be within the 0–100% range.");
      const clear = threshold - band;
      const active = value >= threshold || (prior === 1 && value > clear);
      const inside = value < threshold && value > clear;
      return {
        metrics: [
          { label: "New state", value: Number(active), unit: "bit", digits: 0 },
          {
            label: "Reading − high level",
            value: value - threshold,
            unit: "pp",
          },
          { label: "Release level", value: clear, unit: "%" },
        ],
        note: `The example alarm is ${active ? "active" : "clear"}. ${inside ? "The reading is between the boundaries, so changing the previous state changes the result." : "The reading has reached a boundary that determines the state."}`,
      };
    },
    formula:
      "Activate at or above the high level. Clear at or below high level minus deadband. Between them, retain the previous state. With zero deadband, activation takes precedence at equality.",
    limits:
      "One update of a non-latching high alarm. The previous state is supplied manually and held fixed during the sweep. Real systems may have different boundary conventions and time delays.",
    sources: [
      [
        "Inductive Automation · Alarm deadbands",
        "https://docs.inductiveautomation.com/docs/8.3/platform/alarming/configuring-alarms",
      ],
    ],
  },
  {
    id: "first-out",
    name: "First-out timing",
    group,
    description:
      "Check whether three event timestamps can establish a unique first event.",
    fields: [
      {
        key: "a",
        label: "Event A time",
        unit: "ms",
        initial: 100,
        min: 0,
        max: 1e8,
        step: 1,
      },
      {
        key: "b",
        label: "Event B time",
        unit: "ms",
        initial: 106,
        min: 0,
        max: 1e8,
      },
      {
        key: "c",
        label: "Event C time",
        unit: "ms",
        initial: 114,
        min: 0,
        max: 1e8,
      },
      {
        key: "bound",
        label: "Error per timestamp",
        unit: "± ms",
        initial: 4,
        min: 0,
        max: 1e6,
        hint: "Include time resolution, clock offset and acquisition delay uncertainty.",
      },
    ],
    evaluate({ a, b, c, bound }) {
      const events = [
        { name: "A", t: a },
        { name: "B", t: b },
        { name: "C", t: c },
      ].sort((x, y) => x.t - y.t);
      const gap = events[1].t - events[0].t;
      const possible = events.filter(
        (event) => event.t - events[0].t <= 2 * bound + 1e-10,
      );
      return {
        metrics: [
          {
            label: "Separation after error",
            value: gap - 2 * bound,
            unit: "ms",
          },
          { label: "First recorded time", value: events[0].t, unit: "ms" },
          { label: "First two time gap", value: gap, unit: "ms" },
        ],
        note:
          possible.length > 1
            ? `Timing alone cannot distinguish the first event. Possible first events are ${possible.map((e) => e.name).join(", ")}.`
            : `Event ${events[0].name} precedes both other events even after allowing for the entered errors. This does not establish cause.`,
        caution: possible.length > 1,
      };
    },
    formula:
      "Sort timestamps from a common time origin. Subtract twice the individual error bound from the first-to-second gap. Only positive separation identifies a unique first event.",
    limits:
      "Assumes each timestamp is within the stated bound. Check synchronisation, sensor dynamics, filtering and missing events before drawing causal conclusions.",
    sources: [
      [
        "SEL · Timing for sequential event records, p. 2",
        "https://cdn.selinc.com/assets/Literature/Publications/Technical%20Papers/6272_TimingOptions_RM-KF_20070227_Web.pdf?v=20160511-231226#page=2",
      ],
    ],
  },
  {
    id: "response-time",
    name: "Response time budget",
    group,
    description:
      "Add the delays along one illustrative path from sensing to final movement.",
    fields: [
      {
        key: "sensor",
        label: "Sensor response",
        unit: "ms",
        initial: 45,
        min: 0,
        max: 1e6,
        step: 1,
      },
      {
        key: "input",
        label: "Input transfer and filter",
        unit: "ms",
        initial: 20,
        min: 0,
        max: 1e6,
      },
      {
        key: "logic",
        label: "Controller reaction",
        unit: "ms",
        initial: 25,
        min: 0,
        max: 1e6,
        hint: "Include scheduling, scan delays and jitter.",
      },
      {
        key: "output",
        label: "Output transfer",
        unit: "ms",
        initial: 10,
        min: 0,
        max: 1e6,
      },
      {
        key: "actuator",
        label: "Final element travel",
        unit: "ms",
        initial: 400,
        min: 0,
        max: 1e6,
      },
      {
        key: "budget",
        label: "Example time allowance",
        unit: "ms",
        initial: 600,
        min: 0.001,
        max: 1e7,
      },
    ],
    evaluate({ sensor, input, logic, output, actuator, budget }) {
      const total = sensor + input + logic + output + actuator;
      const longest = Math.max(sensor, input, logic, output, actuator);
      return {
        metrics: [
          { label: "End-to-end delay", value: total, unit: "ms" },
          { label: "Time remaining", value: budget - total, unit: "ms" },
          { label: "Largest stage", value: longest, unit: "ms" },
          { label: "Budget used", value: (100 * total) / budget, unit: "%" },
        ],
        caution: total >= budget,
        note:
          total >= budget
            ? "The listed delays consume the entire allowance or exceed it."
            : "Some allowance remains in the example. Confirm the worst case for every stage and account for unlisted delays.",
      };
    },
    formula:
      "Total delay = sensor + input path + controller + output path + final element. Time remaining = allowance − total delay.",
    limits:
      "Serial timing model. Use independently established worst-case bounds without double counting. This does not establish process safety time or validate a protective function.",
    sources: [
      [
        "Schneider Electric · Reaction time components, p. 153",
        "https://download.se.com/files?p_Doc_Ref=QGH46982#page=153",
      ],
    ],
  },
  {
    id: "aliasing",
    name: "Sampling and aliasing",
    group,
    description:
      "See where a sinusoidal vibration tone appears after uniform sampling.",
    fields: [
      {
        key: "frequency",
        label: "Signal frequency",
        unit: "Hz",
        initial: 750,
        min: 0,
        max: 1e7,
        step: 1,
      },
      {
        key: "rate",
        label: "Sampling rate",
        unit: "S/s",
        initial: 1000,
        min: 0.001,
        max: 1e8,
      },
      {
        key: "duration",
        label: "Record length",
        unit: "s",
        initial: 2,
        min: 0.001,
        max: 1e5,
      },
    ],
    evaluate({ frequency, rate, duration }) {
      const samples = rate * duration;
      if (
        Math.round(samples) < 2 ||
        Math.abs(samples - Math.round(samples)) > 1e-8
      )
        throw new Error(
          "Use a duration and sampling rate giving at least two whole samples.",
        );
      const remainder = frequency % rate;
      return {
        metrics: [
          {
            label: "Folded frequency",
            value: Math.min(remainder, rate - remainder),
            unit: "Hz",
            digits: 3,
          },
          {
            label: "Nyquist frequency",
            value: rate / 2,
            unit: "Hz",
            digits: 3,
          },
          {
            label: "FFT bin spacing",
            value: 1 / duration,
            unit: "Hz",
            digits: 4,
          },
        ],
        caution: frequency >= rate / 2,
        note:
          frequency > rate / 2
            ? "The tone folds into the displayed band. A lower apparent frequency may be an alias."
            : frequency === rate / 2
              ? "At the Nyquist boundary, phase can hide the tone entirely."
              : "This tone is below Nyquist. Verify the input bandwidth and anti-alias filtering for other components.",
      };
    },
    formula:
      "Let r be the remainder after dividing tone frequency by sample rate. The folded frequency is the smaller of r and sample rate − r. FFT bin spacing = 1 / record length.",
    limits:
      "Ideal sampling of one unfiltered sinusoid. Actual spectra also depend on analogue filtering, noise, windowing and leakage. Bin spacing alone does not determine resolution.",
    sources: [
      [
        "NI · Nyquist sampling and aliasing",
        "https://www.ni.com/en/shop/data-acquisition/measurement-fundamentals/analog-fundamentals/acquiring-an-analog-signal--bandwidth--nyquist-sampling-theorem-.html",
      ],
    ],
  },
];
