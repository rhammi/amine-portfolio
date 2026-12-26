import type { Tool } from "./types";

const deg = Math.PI / 180;
const isolation: [string, string] = [
  "HSE · Maintenance and safe isolation",
  "https://www.hse.gov.uk/work-equipment-machinery/maintenance.htm",
];

export const rotorTools: Tool[] = [
  {
    id: "balance",
    name: "Single-plane balancing",
    group: "Field checks",
    description:
      "Estimate a correction mass and angle from two synchronous vibration readings.",
    fields: [
      {
        key: "radius",
        label: "Correction radius",
        unit: "mm",
        initial: 150,
        min: 0.1,
        max: 10000,
        step: 1,
      },
      {
        key: "trialRadius",
        label: "Trial radius",
        unit: "mm",
        initial: 120,
        min: 0.1,
        max: 10000,
      },
      {
        key: "trialMass",
        label: "Trial mass",
        unit: "g",
        initial: 20,
        min: 0.001,
        max: 100000,
      },
      {
        key: "trialAngle",
        label: "Trial mass angle",
        unit: "°",
        initial: 45,
        min: 0,
        max: 360,
        hint: "From the shaft reference, opposite rotation.",
      },
      {
        key: "initialSpeed",
        label: "Initial 1× velocity",
        unit: "mm/s",
        initial: 4,
        min: 0.0001,
        max: 1000,
        hint: "RMS at running speed, same sensor for both readings.",
      },
      {
        key: "initialPhase",
        label: "Initial phase lag",
        unit: "°",
        initial: 30,
        min: 0,
        max: 360,
      },
      {
        key: "trialSpeed",
        label: "1× with trial mass",
        unit: "mm/s",
        initial: 3,
        min: 0,
        max: 1000,
        hint: "Total RMS vibration at 1× with the mass fitted.",
      },
      {
        key: "trialPhase",
        label: "Trial phase lag",
        unit: "°",
        initial: 120,
        min: 0,
        max: 360,
      },
    ],
    evaluate({
      radius,
      trialRadius,
      trialMass,
      trialAngle,
      initialSpeed,
      initialPhase,
      trialSpeed,
      trialPhase,
    }) {
      // Work in the initial response's frame so only the change in phase is relevant.
      const shift = (trialPhase - initialPhase) * deg;
      const dx = trialSpeed * Math.cos(shift) - initialSpeed;
      const dy = trialSpeed * Math.sin(shift);
      const response = Math.hypot(dx, dy);
      if (response < 0.1 * initialSpeed - Number.EPSILON * initialSpeed) {
        throw new Error(
          "The trial changed the 1× vector by less than 10%. The estimated correction is too sensitive to measurement error.",
        );
      }
      const moment = (trialMass * trialRadius * initialSpeed) / response;
      const angle = (trialAngle + 180 - Math.atan2(dy, dx) / deg + 360) % 360;
      return {
        metrics: [
          {
            label: "Correction mass",
            value: moment / radius,
            unit: "g",
            digits: 2,
          },
          { label: "Additive angle", value: angle, unit: "°", digits: 1 },
          { label: "Mass × radius", value: moment, unit: "g·mm", digits: 1 },
          { label: "Vector change", value: response, unit: "mm/s", digits: 2 },
        ],
        note: "The result assumes the trial mass is removed. Both mass angles increase opposite rotation from one shaft mark. A larger correction radius reduces the mass for the same moment.",
      };
    },
    formula:
      "For complex 1× readings V₀ and V₁, U = −mₜ rₜ exp(iθₜ) V₀ / (V₁ − V₀). Correction mass = |U| / r. Angle = arg(U) modulo 360°.",
    limits:
      "Assumes a rigid rotor with linear single-plane response at fixed speed and load, using phase lag. The 10% vector change is a screening rule. A competent engineer must verify the cause, isolation, attachment, loads and guarded test procedure before any work.",
    sources: [
      [
        "Texas A&M · Rotor balancing tutorial, pp. 8 and 26–28",
        "https://rotorlab.tamu.edu/me459/Rotor%20Balancing/2016%20TPS%20Tut%20ROTOR%20BALANCING%20Pavelek.pdf#page=8",
      ],
      [
        "Acoem · Single-plane vector method",
        "https://acoem.us/blog/other-topics/a-vector-approach-to-single-plane-balancing/",
      ],
      isolation,
    ],
  },
  {
    id: "belt",
    name: "Fin-fan belt tension",
    group: "Field checks",
    description:
      "Check static belt tension against an OEM range using the span’s fundamental frequency.",
    fields: [
      {
        key: "frequency",
        label: "Fundamental frequency",
        unit: "Hz",
        initial: 24,
        min: 0.01,
        max: 5000,
        step: 0.1,
        hint: "Use a stationary, isolated drive. A harmonic overstates tension.",
      },
      {
        key: "span",
        label: "Free span",
        unit: "mm",
        initial: 1200,
        min: 1,
        max: 50000,
        hint: "Between the two pulley contact points.",
      },
      {
        key: "mass",
        label: "Effective linear mass",
        unit: "kg/m",
        initial: 0.18,
        min: 0.00001,
        max: 100,
        hint: "Use the maker’s value for one belt or the full joined band.",
      },
      {
        key: "low",
        label: "OEM minimum",
        unit: "N",
        initial: 530,
        min: 0.01,
        max: 1e7,
      },
      {
        key: "high",
        label: "OEM maximum",
        unit: "N",
        initial: 630,
        min: 0.01,
        max: 1e7,
      },
    ],
    evaluate({ frequency, span, mass, low, high }) {
      if (low >= high)
        throw new Error("Enter an OEM maximum above the minimum tension.");
      const length = span / 1000;
      const tension = 4 * mass * (length * frequency) ** 2;
      const frequencyAt = (force: number) =>
        Math.sqrt(force / mass) / (2 * length);
      const tolerance = 8 * Number.EPSILON * tension;
      const position =
        tension < low - tolerance
          ? "below"
          : tension > high + tolerance
            ? "above"
            : "within";
      return {
        metrics: [
          { label: "Static tension", value: tension, unit: "N", digits: 1 },
          {
            label: "Lower frequency",
            value: frequencyAt(low),
            unit: "Hz",
            digits: 2,
          },
          {
            label: "Upper frequency",
            value: frequencyAt(high),
            unit: "Hz",
            digits: 2,
          },
        ],
        note: `Estimated tension is ${position} the entered range. Compare the same belt or band, drive load and run-in condition. Verify the frequency and free span first, as both enter the equation squared.`,
        caution: position !== "within",
      };
    },
    formula:
      "T = 4 μ L² f², with span L in metres and linear mass μ in kg/m. Each force limit gives f = √(T / μ) / (2L).",
    limits:
      "The example forces are fictional. Use the manufacturer’s installation or run-in limits. Stiffness can bias this ideal string model. Check separate belts individually. Follow site isolation procedures, including protection against wind-driven fan rotation.",
    sources: [
      [
        "Gates · Sonic tension meter manual, pp. 5–7",
        "https://www.gates.com/content/dam/documents-library/operating-manuals/sonic-tension-meter-manual-emea.pdf#page=6",
      ],
      isolation,
    ],
  },
];
