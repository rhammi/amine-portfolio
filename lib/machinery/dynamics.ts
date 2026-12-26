import type { Field, Tool } from "./types";

const turn = 2 * Math.PI;
const dynamics = "Rotordynamics";
const gearbox = "Drivetrain";
const bearings = "Bearings";
const shaftTheory: [string, string] = [
  "University of Texas · Circular shaft torsion",
  "https://sites.utexas.edu/landis/wp-content/uploads/sites/6083/2019/09/Week05-1.pdf#page=8",
];
const filmTheory: [string, string] = [
  "Texas A&M · Static journal bearing performance",
  "https://rotorlab.tamu.edu/me626/Notes_pdf/Notes04%20Static%20Load%20JBs%2010.pdf",
];
const torque: Field = {
  key: "torque",
  label: "Applied torque",
  unit: "N·m",
  initial: 300,
  min: 0,
  max: 1e10,
  step: 5,
};
const shaft: Field = {
  key: "diameter",
  label: "Solid shaft diameter",
  unit: "mm",
  initial: 50,
  min: 0.1,
  max: 1e4,
};
const clearance: Field = {
  key: "clearance",
  label: "Radial clearance",
  unit: "µm",
  initial: 60,
  min: 0.01,
  max: 1e5,
  hint: "Half the diametral clearance.",
};
const monitoring = "Condition monitoring";
const rpm = (label: string, initial = 1800): Field => ({
  key: "rpm",
  label,
  unit: "rpm",
  initial,
  min: 0.01,
  max: 1e6,
  step: 10,
});
const frequency = (label: string, initial: number): Field => ({
  key: "frequency",
  label,
  unit: "Hz",
  initial,
  min: 0.001,
  max: 1e6,
  step: 0.1,
});
const spectrum: [string, string] = [
  "SKF · Spectrum analysis",
  "https://cdn.skfmediahub.skf.com/api/public/0901d1968024acef/pdf_preview_medium/0901d1968024acef_pdf_preview_medium.pdf",
];

export const dynamicTools: Tool[] = [
  {
    id: "unbalance",
    group: dynamics,
    name: "Permissible residual unbalance",
    description:
      "Convert a specified balance grade into a whole-rotor tolerance.",
    fields: [
      rpm("Maximum service speed", 3000),
      {
        key: "mass",
        label: "Rotor mass",
        unit: "kg",
        initial: 80,
        min: 0.001,
        max: 1e7,
      },
      {
        key: "grade",
        label: "Specified grade G",
        unit: "mm/s",
        initial: 2.5,
        min: 0.001,
        max: 1e5,
        hint: "Use the grade in the rotor specification.",
      },
      {
        key: "radius",
        label: "Reference radius",
        unit: "mm",
        initial: 125,
        min: 0.1,
        max: 1e5,
      },
    ],
    evaluate({ rpm, mass, grade, radius }) {
      const eccentricity = (1000 * grade) / ((turn * rpm) / 60);
      const moment = mass * eccentricity;
      return {
        metrics: [
          { label: "Total allowance", value: moment, unit: "g·mm", digits: 2 },
          {
            label: "Specific allowance",
            value: eccentricity,
            unit: "µm",
            digits: 3,
          },
          {
            label: "Equivalent mass",
            value: moment / radius,
            unit: "g",
            digits: 3,
          },
        ],
        note: "Doubling the service speed halves the allowable residual moment at constant grade and rotor mass.",
      };
    },
    formula:
      "ω = 2π n / 60. Specific allowance e = 1,000 G / ω in µm. Total U = m e in g·mm. Equivalent mass = U / radius.",
    limits:
      "Rigid rotors only. The total allowance needs an engineering allocation between balance planes. The equivalent mass gives a scale only and has no correction angle. Grade G describes residual unbalance, distinct from bearing housing vibration.",
    sources: [
      [
        "Schenck · Balance quality and rigid rotors",
        "https://www.schenck-rotec.com/en-us/landingpage/balancing-machine/",
      ],
      [
        "Texas A&M · Rotor balancing tutorial, p. 9",
        "https://rotorlab.tamu.edu/me459/Rotor%20Balancing/2016%20TPS%20Tut%20ROTOR%20BALANCING%20Pavelek.pdf#page=9",
      ],
    ],
  },
  {
    id: "critical",
    group: dynamics,
    name: "Critical speed separation",
    description:
      "Locate a measured resonance relative to the continuous operating band.",
    fields: [
      rpm("Critical speed", 3600),
      {
        key: "low",
        label: "Minimum continuous",
        unit: "rpm",
        initial: 2200,
        min: 0.01,
        max: 1e6,
      },
      {
        key: "high",
        label: "Maximum continuous",
        unit: "rpm",
        initial: 3000,
        min: 0.01,
        max: 1e6,
      },
      {
        key: "required",
        label: "Specified separation",
        unit: "%",
        initial: 15,
        min: 0,
        max: 1000,
        hint: "Illustrative target. Match the applicable speed basis.",
      },
    ],
    evaluate({ rpm, low, high, required }) {
      if (low > high)
        throw new Error(
          "Minimum continuous speed must be at or below maximum speed.",
        );
      const edge = Math.max(low, Math.min(high, rpm));
      const gap = Math.abs(rpm - edge);
      const margin = (100 * gap) / edge;
      const side = rpm < low ? "minimum" : "maximum";
      const short = margin + 1e-10 < required;
      return {
        metrics: [
          { label: "Separation", value: margin, unit: "%", digits: 2 },
          { label: "Distance to band", value: gap, unit: "rpm", digits: 1 },
          { label: "1× at critical", value: rpm / 60, unit: "Hz", digits: 2 },
        ],
        caution: gap === 0 || short,
        note:
          gap === 0
            ? "The critical speed lies on or inside the operating band. Review the measured response and operating restrictions with a rotordynamics specialist."
            : `Relative to the ${side} continuous speed, separation ${short ? "falls short of" : "meets"} the entered target. Check the response during run-up and coast-down as well.`,
      };
    },
    formula:
      "Below the band use 100 (nMin − nCritical) / nMin. Above it use 100 (nCritical − nMax) / nMax. Inside the band separation is zero.",
    limits:
      "A geometric 1× comparison only. Actual acceptance depends on machine type, amplification factor, damping, response amplitudes and the governing specification.",
    sources: [
      [
        "Texas A&M · Amplification and separation margins",
        "https://rotorlab.tamu.edu/me459/guest%20lectures/2019%2003%2028%20Seminar%208%20459%20Ed%20Wilcox%20PPP.pdf#page=16",
      ],
    ],
  },
  {
    id: "torsion",
    group: dynamics,
    name: "Two-inertia torsional mode",
    description:
      "Explore how coupling stiffness shifts the first elastic twist mode.",
    fields: [
      {
        key: "stiffness",
        label: "Torsional stiffness",
        unit: "N·m/rad",
        initial: 40000,
        min: 0.001,
        max: 1e13,
        step: 100,
      },
      {
        key: "driver",
        label: "Driver inertia",
        unit: "kg·m²",
        initial: 1.5,
        min: 1e-8,
        max: 1e9,
      },
      {
        key: "load",
        label: "Driven inertia",
        unit: "kg·m²",
        initial: 3,
        min: 1e-8,
        max: 1e9,
      },
      {
        key: "order",
        label: "Excitation order",
        unit: "×",
        initial: 2,
        min: 0.001,
        max: 1e5,
      },
    ],
    evaluate({ stiffness, driver, load, order }) {
      const reduced = (driver * load) / (driver + load);
      const natural = Math.sqrt(stiffness / reduced) / turn;
      return {
        metrics: [
          { label: "Elastic mode", value: natural, unit: "Hz", digits: 2 },
          {
            label: "Order crossing",
            value: (60 * natural) / order,
            unit: "rpm",
            digits: 1,
          },
          {
            label: "Reduced inertia",
            value: reduced,
            unit: "kg·m²",
            digits: 3,
          },
        ],
        note: "At the crossing speed, the selected torque harmonic coincides with the elastic mode. Check actual torque excitation and damping before drawing conclusions about stress.",
      };
    },
    formula:
      "Reduced inertia J = J₁ J₂ / (J₁ + J₂). Natural frequency f = √(k / J) / (2π). Crossing speed = 60 f / order.",
    limits:
      "Two free inertias on a common speed basis, linked by a massless linear spring. Excludes distributed inertia, gearing effects, damping and the zero-frequency rigid-body mode.",
    sources: [
      [
        "Worcester Polytechnic Institute · Two-disc torsional model",
        "https://users.wpi.edu/~cfurlong/me3320/lect20/Lect18-19-20.pdf#page=23",
      ],
    ],
  },
  {
    id: "response",
    group: dynamics,
    name: "Forced vibration response",
    description:
      "Sweep a sinusoidal force through a damped single-degree-of-freedom mode.",
    fields: [
      frequency("Forcing frequency", 28),
      {
        key: "natural",
        label: "Natural frequency",
        unit: "Hz",
        initial: 30,
        min: 0.001,
        max: 1e6,
      },
      {
        key: "damping",
        label: "Damping ratio",
        unit: "%",
        initial: 5,
        min: 0,
        max: 1000,
        hint: "Percentage of critical damping.",
      },
      {
        key: "deflection",
        label: "Static deflection F₀/k",
        unit: "µm",
        initial: 15,
        min: 0.0001,
        max: 1e6,
      },
    ],
    evaluate({ frequency, natural, damping, deflection }) {
      const r = frequency / natural;
      const x = 1 - r * r;
      const y = (2 * damping * r) / 100;
      const denominator = Math.hypot(x, y);
      if (denominator === 0)
        throw new Error(
          "At undamped resonance the model has no finite steady-state response.",
        );
      return {
        metrics: [
          {
            label: "Peak displacement",
            value: deflection / denominator,
            unit: "µm",
            digits: 2,
          },
          {
            label: "Magnification",
            value: 1 / denominator,
            unit: "×",
            digits: 3,
          },
          {
            label: "Phase lag",
            value: (Math.atan2(y, x) * 360) / turn,
            unit: "°",
            digits: 1,
          },
          { label: "Frequency ratio", value: r, unit: "×", digits: 3 },
        ],
        note:
          denominator < 1
            ? "Dynamic displacement exceeds the static deflection. Try increasing damping and compare the response near the natural frequency."
            : "At this frequency the displacement is at or below the static deflection for the same force amplitude.",
      };
    },
    formula:
      "r = f / fₙ. For damping fraction ζ, magnification M = 1 / √[(1 − r²)² + (2ζr)²]. Peak displacement = M F₀ / k. Lag = atan2(2ζr, 1 − r²).",
    limits:
      "Linear harmonic force with constant amplitude and viscous damping. This model excludes base excitation, speed-dependent unbalance forces and transients. For zero damping it shows only the forced component.",
    sources: [
      [
        "UC Santa Barbara · Dynamic compliance, equation 4.12",
        "https://sites.engineering.ucsb.edu/~bamieh/pubs_new/vibrations.pdf#page=90",
      ],
    ],
  },
  {
    id: "amplitude",
    group: monitoring,
    name: "Sinusoidal vibration conversion",
    description:
      "Translate one spectral line between velocity, displacement and acceleration.",
    fields: [
      frequency("Component frequency", 50),
      {
        key: "velocity",
        label: "RMS velocity",
        unit: "mm/s",
        initial: 3.5,
        min: 0,
        max: 1e5,
      },
    ],
    evaluate({ frequency, velocity }) {
      const w = turn * frequency;
      const peak = Math.SQRT2 * velocity;
      return {
        metrics: [
          {
            label: "Peak-to-peak travel",
            value: (2000 * peak) / w,
            unit: "µm",
            digits: 2,
          },
          { label: "Peak velocity", value: peak, unit: "mm/s", digits: 3 },
          {
            label: "RMS acceleration",
            value: (w * velocity) / 1000,
            unit: "m/s²",
            digits: 3,
          },
          {
            label: "Peak acceleration",
            value: (w * peak) / 9806.65,
            unit: "g",
            digits: 4,
          },
        ],
        note: "At fixed RMS velocity, doubling frequency halves the travel and doubles the acceleration.",
      };
    },
    formula:
      "ω = 2πf. For a single sine wave, vₚ = √2 vᵣₘₛ, xₚ₋ₚ = 2vₚ / ω and aᵣₘₛ = ω vᵣₘₛ. Standard gravity is 9.80665 m/s².",
    limits:
      "Use one sinusoidal component at the same measurement point. Broadband RMS and impulsive signals need spectral or time-domain processing.",
    sources: [
      [
        "PCB Piezotronics · Vibration measurement units",
        "https://www.pcb.com/resources/technical-information/tips-from-techs/displacement-sensor",
      ],
    ],
  },
  {
    id: "bearing-frequencies",
    group: monitoring,
    name: "Bearing fault frequencies",
    description:
      "Identify the outer race, inner race, rolling element and cage frequencies to inspect.",
    fields: [
      rpm("Inner-ring speed"),
      {
        key: "count",
        label: "Rolling elements per row",
        unit: "",
        initial: 8,
        min: 2,
        max: 1000,
      },
      {
        key: "diameter",
        label: "Rolling element diameter",
        unit: "mm",
        initial: 10,
        min: 0.01,
        max: 1e4,
      },
      {
        key: "pitch",
        label: "Pitch diameter",
        unit: "mm",
        initial: 50,
        min: 0.01,
        max: 1e5,
      },
      {
        key: "angle",
        label: "Contact angle",
        unit: "°",
        initial: 0,
        min: 0,
        max: 90,
      },
    ],
    evaluate({ rpm, count, diameter, pitch, angle }) {
      if (!Number.isInteger(count))
        throw new Error("Enter a whole number of rolling elements.");
      if (diameter >= pitch || diameter > pitch * Math.sin(Math.PI / count)) {
        throw new Error(
          "The rolling elements cannot fit on this pitch circle. Check diameter and count.",
        );
      }
      const ratio = diameter / pitch;
      const q = ratio * Math.cos((angle * turn) / 360);
      const hz = rpm / 60;
      return {
        metrics: [
          {
            label: "Outer race · BPFO",
            value: (hz * count * (1 - q)) / 2,
            unit: "Hz",
            digits: 2,
          },
          {
            label: "Inner race · BPFI",
            value: (hz * count * (1 + q)) / 2,
            unit: "Hz",
            digits: 2,
          },
          {
            label: "Ball spin · BSF",
            value: (hz * (1 - q * q)) / (2 * ratio),
            unit: "Hz",
            digits: 2,
          },
          {
            label: "Cage · FTF",
            value: (hz * (1 - q)) / 2,
            unit: "Hz",
            digits: 2,
          },
        ],
        note: "Look for families of peaks, harmonics and sidebands. Damage on a ball can produce two impacts per spin, so inspect 2× BSF too.",
      };
    },
    formula:
      "f = rpm / 60, q = (d / D) cos θ. BPFO and BPFI = Z f (1 ∓ q) / 2. BSF = D f (1 − q²) / (2d). FTF = f (1 − q) / 2.",
    limits:
      "Fixed outer ring, rotating inner ring and ideal rolling. Slip and changes in load angle shift actual peaks. A frequency match alone cannot establish bearing damage.",
    sources: [
      spectrum,
      [
        "SKF · Bearing frequency calculator",
        "https://productselect.skf.com/bearing-frequency-calculator/",
      ],
    ],
  },
  {
    id: "gear-mesh",
    group: monitoring,
    name: "Gear mesh and sidebands",
    description:
      "Find the tooth passing frequency and first sidebands for a fixed-axis gear pair.",
    fields: [
      rpm("Input shaft speed", 1500),
      {
        key: "pinion",
        label: "Input teeth",
        unit: "",
        initial: 24,
        min: 2,
        max: 1e5,
      },
      {
        key: "gear",
        label: "Output teeth",
        unit: "",
        initial: 72,
        min: 2,
        max: 1e5,
      },
      {
        key: "shaft",
        label: "Modulating shaft",
        unit: "",
        initial: 1,
        options: [
          [1, "Input"],
          [2, "Output"],
        ],
      },
    ],
    evaluate({ rpm, pinion, gear, shaft }) {
      if (!Number.isInteger(pinion) || !Number.isInteger(gear))
        throw new Error("Use whole numbers for both tooth counts.");
      const mesh = (rpm * pinion) / 60;
      const spacing = mesh / (shaft === 1 ? pinion : gear);
      return {
        metrics: [
          { label: "Mesh frequency", value: mesh, unit: "Hz", digits: 2 },
          {
            label: "Lower sideband",
            value: mesh - spacing,
            unit: "Hz",
            digits: 2,
          },
          {
            label: "Upper sideband",
            value: mesh + spacing,
            unit: "Hz",
            digits: 2,
          },
          {
            label: "Output speed",
            value: (mesh * 60) / gear,
            unit: "rpm",
            digits: 1,
          },
        ],
        note: "The mesh frequency is common to both gears. Switch the selected shaft to compare the spacing expected from once-per-turn modulation.",
      };
    },
    formula:
      "Mesh frequency = input rpm × input teeth / 60. Output rpm = 60 × mesh frequency / output teeth. Sidebands = mesh frequency ± selected shaft frequency.",
    limits:
      "One fixed-axis stage at steady speed. Shows candidate spectral lines only. Normal load changes can produce modulation.",
    sources: [spectrum],
  },
  {
    id: "orders",
    group: monitoring,
    name: "Vibration orders",
    description:
      "Check how a measured spectral peak would move if it tracked shaft speed.",
    fields: [
      frequency("Measured peak", 89.4),
      rpm("Measured shaft speed", 1788),
      {
        key: "second",
        label: "Comparison speed",
        unit: "rpm",
        initial: 1500,
        min: 0.01,
        max: 1e6,
      },
    ],
    evaluate({ frequency, rpm, second }) {
      const order = (frequency * 60) / rpm;
      return {
        metrics: [
          { label: "Shaft order", value: order, unit: "×", digits: 3 },
          { label: "Shaft frequency", value: rpm / 60, unit: "Hz", digits: 2 },
          {
            label: "Predicted peak",
            value: (order * second) / 60,
            unit: "Hz",
            digits: 2,
          },
        ],
        note: "Compare the prediction against a second spectrum. A peak that stays at the same frequency when speed changes may have a different source.",
      };
    },
    formula:
      "Order = 60 f / rpm. At a second speed, the predicted frequency is order × new rpm / 60.",
    limits:
      "Use the correct reference shaft and simultaneous tachometer data. A single spectral peak cannot distinguish the cause of vibration.",
    sources: [
      [
        "NI · Order analysis",
        "https://www.ni.com/en/shop/labview/vibration-analysis-and-signal-processing-in-labview.html",
      ],
    ],
  },
  {
    id: "probe",
    group: monitoring,
    name: "Proximity probe gap",
    description:
      "Interpolate a static gap using two calibration points from a negative-output probe.",
    fields: [
      {
        key: "voltage",
        label: "Measured DC magnitude",
        unit: "V",
        initial: 10,
        min: 0,
        max: 100,
        step: 0.1,
        hint: "Enter 10 for −10 V. Use magnitudes throughout.",
      },
      {
        key: "near",
        label: "Near calibration gap",
        unit: "mm",
        initial: 0.5,
        min: 0,
        max: 100,
      },
      {
        key: "nearV",
        label: "Near DC magnitude",
        unit: "V",
        initial: 3,
        min: 0,
        max: 100,
      },
      {
        key: "far",
        label: "Far calibration gap",
        unit: "mm",
        initial: 2,
        min: 0,
        max: 100,
      },
      {
        key: "farV",
        label: "Far DC magnitude",
        unit: "V",
        initial: 14.8,
        min: 0,
        max: 100,
      },
    ],
    evaluate({ voltage, near, nearV, far, farV }) {
      if (far <= near || farV <= nearV)
        throw new Error(
          "Gap and DC magnitude must both increase from the near to the far calibration point.",
        );
      if (voltage < nearV || voltage > farV)
        throw new Error(
          "The signal lies outside the calibrated interval. Check the probe curve and wiring before using this reading.",
        );
      const sensitivity = (farV - nearV) / (far - near);
      const gap = near + (voltage - nearV) / sensitivity;
      return {
        metrics: [
          { label: "Estimated gap", value: gap, unit: "mm", digits: 3 },
          {
            label: "Slope magnitude",
            value: sensitivity,
            unit: "V/mm",
            digits: 3,
          },
          {
            label: "To nearer endpoint",
            value: Math.max(0, Math.min(gap - near, far - gap)),
            unit: "mm",
            digits: 3,
          },
        ],
        note: "The last distance is the remaining calibration span in the nearer direction. It does not represent mechanical clearance to contact.",
        caution: voltage === nearV || voltage === farV,
      };
    },
    formula: "S = (|V₂| − |V₁|) / (g₂ − g₁). Gap = g₁ + (|V| − |V₁|) / S.",
    limits:
      "Illustrative calibration only. Use the installed probe, cable, driver and target material’s verified linear curve. This static interpolation cannot establish thrust position or protection setpoints.",
    sources: [
      [
        "Bently Nevada · Proximity system characteristics, p. 5",
        "https://dam.bakerhughes.com/m/23d2a1de24360b13/original/3300-XL-8mm-Proximity-Transducer-System-Datasheet-141194-pdf.pdf#page=5",
      ],
    ],
  },
  {
    id: "gearbox",
    group: gearbox,
    name: "Gear ratio and losses",
    description: "Follow shaft speed, torque and lost power across a gearbox.",
    fields: [
      {
        key: "ratio",
        label: "Input / output speed",
        unit: "ratio",
        initial: 3,
        min: 0.001,
        max: 1e5,
        step: 0.1,
      },
      rpm("Input speed", 1500),
      { ...torque, label: "Input torque" },
      {
        key: "efficiency",
        label: "Overall efficiency",
        unit: "%",
        initial: 95,
        min: 0.01,
        max: 100,
      },
    ],
    evaluate({ ratio, rpm, torque, efficiency }) {
      const power = (turn * rpm * torque) / 60000;
      const eta = efficiency / 100;
      return {
        metrics: [
          { label: "Output torque", value: torque * ratio * eta, unit: "N·m" },
          { label: "Output speed", value: rpm / ratio, unit: "rpm" },
          { label: "Output power", value: power * eta, unit: "kW", digits: 3 },
          {
            label: "Power lost",
            value: power * (1 - eta),
            unit: "kW",
            digits: 3,
          },
        ],
        note: "The ratio trades speed for torque. With input power and efficiency held fixed, the predicted heat loss stays constant.",
      };
    },
    formula:
      "For ratio i and fractional efficiency η, n₂ = n₁ / i and T₂ = η i T₁. Power lost = (1 − η) 2π n₁ T₁ / 60,000 kW.",
    limits:
      "Steady forward power transmission, speed and torque magnitudes only. Efficiency varies with speed, load and oil temperature. Check thermal and tooth ratings separately.",
    sources: [
      [
        "Oriental Motor · Gearhead speed and torque",
        "https://www.orientalmotor.com/products/pdfs/A_OM/World-K-Series-RoHS-brochure.pdf#page=97",
      ],
    ],
  },
  {
    id: "tooth-forces",
    group: gearbox,
    name: "Spur gear tooth forces",
    description:
      "Resolve a pitch-line load into tangential and radial components.",
    fields: [
      torque,
      {
        key: "diameter",
        label: "Operating pitch diameter",
        unit: "mm",
        initial: 150,
        min: 0.1,
        max: 1e5,
      },
      {
        key: "angle",
        label: "Operating pressure angle",
        unit: "°",
        initial: 20,
        min: 0,
        max: 89,
      },
    ],
    evaluate({ torque, diameter, angle }) {
      const tangential = (2000 * torque) / diameter;
      const pressure = (angle * turn) / 360;
      return {
        metrics: [
          { label: "Tangential", value: tangential, unit: "N" },
          {
            label: "Radial",
            value: tangential * Math.tan(pressure),
            unit: "N",
          },
          {
            label: "Normal",
            value: tangential / Math.cos(pressure),
            unit: "N",
          },
        ],
        note: "Tangential force transmits torque. Radial force tends to separate the two gear centres and adds to the shaft bearing load.",
      };
    },
    formula:
      "For pitch diameter d in metres and pressure angle α, Fₜ = 2T / d, Fᵣ = Fₜ tan α and Fₙ = Fₜ / cos α.",
    limits:
      "Ideal frictionless external spur gears. Excludes helical thrust, impact, tooth stiffness and load sharing. Use forces in a separate shaft equilibrium calculation.",
    sources: [
      [
        "Worcester Polytechnic Institute · Gear forces",
        "https://users.wpi.edu/~cfurlong/me3320/lect26-27/Lect26-27.pdf",
      ],
    ],
  },
  {
    id: "coupling-torque",
    group: gearbox,
    name: "Coupling service factor",
    description:
      "Compare a catalogue torque rating with the factored shaft duty.",
    fields: [
      {
        key: "power",
        label: "Transmitted shaft power",
        unit: "kW",
        initial: 75,
        min: 0.001,
        max: 1e7,
        step: 1,
      },
      rpm("Coupling speed", 1480),
      {
        key: "factor",
        label: "Catalogue service factor",
        unit: "×",
        initial: 1.5,
        min: 1,
        max: 100,
      },
      {
        key: "rating",
        label: "Applicable torque rating",
        unit: "N·m",
        initial: 900,
        min: 0.001,
        max: 1e10,
      },
    ],
    evaluate({ power, rpm, factor, rating }) {
      const torque = (power * 60000) / (turn * rpm);
      const required = torque * factor;
      const short = required > rating;
      return {
        metrics: [
          { label: "Design torque", value: required, unit: "N·m" },
          { label: "Running torque", value: torque, unit: "N·m" },
          { label: "Rating less duty", value: rating - required, unit: "N·m" },
        ],
        note: short
          ? "The factored duty exceeds the entered torque rating."
          : "The entered rating covers this torque calculation. Check transient loads, speed limits, bore and alignment separately.",
        caution: short,
      };
    },
    formula:
      "Running torque = 60,000 P / (2π n) in N·m for P in kW and n in rpm. Design torque = running torque × service factor.",
    limits:
      "Use the same manufacturer’s selection method, service factor and derated torque rating. This comparison alone cannot establish coupling suitability.",
    sources: [
      [
        "Lovejoy · QUICK FLEX coupling torque selection, p. 6",
        "https://www.lovejoy-inc.com/wp-content/uploads/2026/02/QF-Full-Catalog-10509-Rev-E-02-09-26.pdf#page=6",
      ],
    ],
  },
  {
    id: "shaft-twist",
    group: gearbox,
    name: "Shaft torsional twist",
    description:
      "Estimate elastic twist and maximum shear stress in a solid shaft.",
    fields: [
      torque,
      shaft,
      {
        key: "length",
        label: "Loaded length",
        unit: "mm",
        initial: 750,
        min: 0.01,
        max: 1e6,
      },
      {
        key: "modulus",
        label: "Shear modulus",
        unit: "GPa",
        initial: 80,
        min: 0.001,
        max: 1e4,
      },
    ],
    evaluate({ torque, diameter, length, modulus }) {
      const J = (Math.PI * diameter ** 4) / 32;
      const stiffness = (modulus * J) / length;
      return {
        metrics: [
          {
            label: "Twist angle",
            value: ((torque / stiffness) * 360) / turn,
            unit: "°",
            digits: 4,
          },
          {
            label: "Surface shear",
            value: (500 * torque * diameter) / J,
            unit: "MPa",
            digits: 2,
          },
          { label: "Stiffness", value: stiffness, unit: "N·m/rad", digits: 1 },
        ],
        note: "Doubling the diameter multiplies torsional stiffness by 16 for unchanged length and material.",
      };
    },
    formula:
      "J = πd⁴ / 32. In consistent SI units, k = GJ / L, twist = T / k in radians and surface shear τ = Td / (2J).",
    limits:
      "Uniform solid circular shaft, small elastic strain and constant torque. Keyways, steps and coupling compliance need separate treatment.",
    sources: [shaftTheory],
  },
  {
    id: "shaft-stress",
    group: gearbox,
    name: "Shaft bending and torsion",
    description:
      "Combine nominal bending and torsional stress at one shaft section.",
    fields: [
      {
        key: "moment",
        label: "Resultant bending moment",
        unit: "N·m",
        initial: 450,
        min: 0,
        max: 1e10,
        step: 5,
      },
      torque,
      shaft,
    ],
    evaluate({ moment, torque, diameter }) {
      const shear = (16000 * torque) / (Math.PI * diameter ** 3);
      const bending = (32000 * moment) / (Math.PI * diameter ** 3);
      return {
        metrics: [
          {
            label: "von Mises stress",
            value: Math.hypot(bending, Math.sqrt(3) * shear),
            unit: "MPa",
          },
          { label: "Bending stress", value: bending, unit: "MPa" },
          { label: "Torsional shear", value: shear, unit: "MPa" },
        ],
        note: "At unchanged loading, doubling the diameter divides both nominal surface stresses by eight. Rotating bending can still cause fatigue.",
      };
    },
    formula:
      "For moments in N·mm, σ = 32M / (πd³), τ = 16T / (πd³) and σᵥ = √(σ² + 3τ²).",
    limits:
      "Solid circular section under simultaneous bending and torsion only. No axial load, stress concentration, residual stress or fatigue assessment.",
    sources: [
      shaftTheory,
      [
        "D. B. Wallace · Basic stress equations",
        "https://www.faculty.fairfield.edu/wdornfeld/ME311/BasicStressEqns-DBWallace.pdf",
      ],
    ],
  },
  {
    id: "bearing-life",
    group: bearings,
    name: "Basic bearing life L10",
    description:
      "Explore how equivalent dynamic load affects rolling contact fatigue life.",
    fields: [
      {
        key: "load",
        label: "Equivalent dynamic load P",
        unit: "kN",
        initial: 8,
        min: 0.0001,
        max: 1e6,
        step: 0.1,
        hint: "Use catalogue load factors for the actual radial and axial loads.",
      },
      {
        key: "rating",
        label: "Dynamic load rating C",
        unit: "kN",
        initial: 64,
        min: 0.0001,
        max: 1e6,
      },
      rpm("Operating speed", 1500),
      {
        key: "type",
        label: "Rolling element",
        unit: "",
        initial: 1,
        options: [
          [1, "Ball"],
          [2, "Roller"],
        ],
      },
    ],
    evaluate({ load, rating, rpm, type }) {
      const ratio = rating / load;
      const life = ratio ** (type === 1 ? 3 : 10 / 3);
      return {
        metrics: [
          {
            label: "Basic L10 life",
            value: (life * 1e6) / (60 * rpm),
            unit: "h",
            digits: 1,
          },
          {
            label: "Rated revolutions",
            value: life,
            unit: "million",
            digits: 3,
          },
          { label: "C / P", value: ratio, unit: "×" },
        ],
        note: "L10 is the fatigue life expected to be reached or exceeded by 90% of a comparable bearing population under the model assumptions.",
      };
    },
    formula:
      "L10 = (C / P)ᵖ million revolutions. p = 3 for balls or 10/3 for rollers. Hours = 10⁶ L10 / (60 n).",
    limits:
      "Constant speed and load, within the manufacturer’s validated load range. Check minimum and static loads separately. Contamination, lubrication and mounting can dominate actual service life.",
    sources: [
      [
        "SKF · Basic rating life",
        "https://cdn.skfmediahub.skf.com/api/public/0901d1968020b9ca/pdf_preview_medium/0901d1968020b9ca_pdf_preview_medium.pdf#page=153",
      ],
    ],
  },
  {
    id: "journal-film",
    group: bearings,
    name: "Journal film thickness",
    description:
      "Relate shaft eccentricity to the narrowest oil gap in a circular bearing.",
    fields: [
      {
        key: "ratio",
        label: "Eccentricity ratio",
        unit: "e/c",
        initial: 0.7,
        min: 0,
        max: 1,
        step: 0.01,
      },
      clearance,
    ],
    evaluate({ ratio, clearance }) {
      return {
        metrics: [
          { label: "Minimum film", value: clearance * (1 - ratio), unit: "µm" },
          { label: "Centre offset", value: clearance * ratio, unit: "µm" },
          { label: "Maximum film", value: clearance * (1 + ratio), unit: "µm" },
        ],
        caution: ratio === 1,
        note:
          ratio === 1
            ? "The ideal surfaces touch at this offset. The positive-film assumption breaks down."
            : "Moving the journal centre away from the bearing centre closes the gap on one side and opens it on the other.",
      };
    },
    formula:
      "For operating radial clearance c and eccentricity ratio ε, the offset e = c ε. Minimum film = c − e. Maximum film = c + e.",
    limits:
      "Rigid, circular and aligned surfaces. The ratio must come from measurements or a separate bearing model. Positive geometric clearance alone cannot establish full-film lubrication.",
    sources: [filmTheory],
  },
  {
    id: "sommerfeld",
    group: bearings,
    name: "Sommerfeld number",
    description:
      "Compare speed, lubricant viscosity and load on a consistent journal bearing basis.",
    fields: [
      rpm("Journal speed", 3000),
      {
        key: "viscosity",
        label: "Dynamic viscosity",
        unit: "mPa·s",
        initial: 20,
        min: 0.0001,
        max: 1e7,
        hint: "At operating film temperature.",
      },
      {
        key: "load",
        label: "Radial load",
        unit: "kN",
        initial: 15,
        min: 0.0001,
        max: 1e6,
      },
      {
        key: "diameter",
        label: "Journal diameter",
        unit: "mm",
        initial: 100,
        min: 0.1,
        max: 1e4,
      },
      {
        key: "length",
        label: "Bearing length",
        unit: "mm",
        initial: 75,
        min: 0.1,
        max: 1e5,
      },
      clearance,
    ],
    evaluate({ rpm, viscosity, load, diameter, length, clearance }) {
      const pressure = (1000 * load) / (length * diameter);
      const radius = 500 * diameter;
      if (radius <= clearance)
        throw new Error(
          "Radial clearance must be smaller than the journal radius. Check µm versus mm.",
        );
      return {
        metrics: [
          {
            label: "Sommerfeld S",
            value:
              ((viscosity * 1e-9 * (rpm / 60)) / pressure) *
              (radius / clearance) ** 2,
            unit: "–",
            digits: 5,
          },
          {
            label: "Projected pressure",
            value: pressure,
            unit: "MPa",
            digits: 3,
          },
          {
            label: "Length / diameter",
            value: length / diameter,
            unit: "–",
            digits: 3,
          },
        ],
        note: "At constant load, doubling the radial clearance reduces S by a factor of four. Compare against a chart using the same speed convention and length ratio.",
      };
    },
    formula:
      "p = W / (LD). S = (μ N / p) (R / c)², using Pa·s, revolutions per second, pascals and consistent units for radius and radial clearance.",
    limits:
      "Conventional Sommerfeld number for a plain journal bearing. Some charts use angular speed or a modified short-bearing number. No stability, thermal or minimum-film prediction is implied.",
    sources: [filmTheory],
  },
];
