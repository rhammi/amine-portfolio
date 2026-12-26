import type { Field, Tool } from "./types";

const motor = "Drivers";
const loadRef: [string, string] = [
  "US Department of Energy · Determining electric motor load and efficiency",
  "https://www.energy.gov/sites/prod/files/2014/04/f15/10097517.pdf",
];
const energyRef: [string, string] = [
  "US Department of Energy · Motor selection and application guide",
  "https://www.energy.gov/sites/default/files/2014/04/f15/amo_motors_handbook_web.pdf",
];
const hours: Field = {
  key: "hours",
  label: "Annual running hours",
  unit: "h",
  initial: 6000,
  min: 0,
  max: 8760,
  step: 100,
};
const tariff: Field = {
  key: "tariff",
  label: "Electricity price",
  unit: "£/kWh",
  initial: 0.18,
  min: 0,
  max: 100,
  step: 0.01,
};
const voltage: Field = {
  key: "voltage",
  label: "Line-to-line voltage",
  unit: "V",
  initial: 400,
  min: 1,
  max: 50000,
};
const shaft: Field = {
  key: "shaft",
  label: "Shaft demand",
  unit: "kW",
  initial: 55,
  min: 0.001,
  max: 1e5,
};
const root3 = Math.sqrt(3);

export const motorTools: Tool[] = [
  {
    id: "motor-load",
    name: "Three-phase motor load",
    group: motor,
    description:
      "Estimate electrical demand and shaft loading from measured line quantities at one operating point.",
    fields: [
      {
        key: "current",
        label: "Line current",
        unit: "A",
        initial: 87,
        min: 0.1,
        max: 1e5,
        step: 1,
      },
      voltage,
      {
        key: "factor",
        label: "Power factor",
        unit: "–",
        initial: 0.87,
        min: 0.001,
        max: 1,
        step: 0.01,
      },
      {
        key: "eta",
        label: "Efficiency at this load",
        unit: "%",
        initial: 94,
        min: 0.1,
        max: 100,
        step: 0.1,
      },
      {
        key: "rated",
        label: "Rated shaft output",
        unit: "kW",
        initial: 55,
        min: 0.001,
        max: 1e5,
      },
    ],
    evaluate({ current, voltage, factor, eta, rated }) {
      const apparent = (root3 * voltage * current) / 1000;
      const real = apparent * factor;
      const output = (real * eta) / 100;
      return {
        metrics: [
          {
            label: "Shaft loading",
            value: (100 * output) / rated,
            unit: "%",
            digits: 1,
          },
          { label: "Shaft output", value: output, unit: "kW" },
          { label: "Real input", value: real, unit: "kW" },
          { label: "Apparent input", value: apparent, unit: "kVA" },
        ],
        caution: output > rated,
        note:
          output > rated
            ? "Estimated demand exceeds rated shaft output. Check simultaneous power readings, the driven load and duty rating."
            : "Use the efficiency and power factor at the measured load. A current ratio alone can overstate loading when the motor is lightly loaded.",
      };
    },
    formula:
      "Input kW = √3 × line volts × line amps × power factor / 1000. Shaft load = input kW × efficiency / rated output, expressed as a percentage.",
    limits:
      "Balanced sinusoidal supply with RMS measurements at the motor terminals. Use suitable power measurements for unbalanced or inverter-fed motors. This estimate cannot establish winding temperature.",
    sources: [loadRef],
  },
  {
    id: "voltage-dip",
    name: "Motor starting voltage dip",
    group: motor,
    description:
      "Estimate the transformer contribution to voltage drop during a direct-on-line motor start.",
    fields: [
      {
        key: "locked",
        label: "Locked-rotor line current",
        unit: "A",
        initial: 600,
        min: 1,
        max: 1e6,
        step: 10,
        hint: "Use the rated-voltage starting current from the manufacturer.",
      },
      {
        key: "rating",
        label: "Transformer rating",
        unit: "kVA",
        initial: 500,
        min: 0.01,
        max: 1e6,
      },
      { ...voltage, label: "Secondary line voltage" },
      {
        key: "impedance",
        label: "Transformer impedance",
        unit: "%",
        initial: 5,
        min: 0.01,
        max: 100,
        step: 0.1,
      },
      {
        key: "limit",
        label: "Project dip limit",
        unit: "%",
        initial: 8,
        min: 0.001,
        max: 100,
        step: 0.1,
      },
    ],
    evaluate({ locked, rating, voltage, impedance, limit }) {
      const rated = (rating * 1000) / (root3 * voltage);
      const dip = (locked / rated) * impedance;
      if (dip >= 100)
        throw new Error(
          "The drop estimate reaches 100%. Check the transformer rating and use a network model.",
        );
      return {
        metrics: [
          { label: "Estimated dip", value: dip, unit: "%" },
          {
            label: "Secondary voltage",
            value: voltage * (1 - dip / 100),
            unit: "V",
            digits: 1,
          },
          {
            label: "Rated secondary current",
            value: rated,
            unit: "A",
            digits: 1,
          },
        ],
        caution: dip >= limit,
        note:
          dip >= limit
            ? "This transformer alone reaches or exceeds the project dip limit in the approximation."
            : "The estimated transformer drop is below the entered limit. Feeders, existing loads and upstream impedance also affect the motor terminal voltage.",
      };
    },
    formula:
      "Iᵣ = transformer VA / (√3 × line voltage). Dip (%) ≈ transformer impedance (%) × locked-rotor current / Iᵣ.",
    limits:
      "First-order estimate for a small voltage drop with a stiff primary supply. Ignores impedance angles, current reduction at lower voltage and starting dynamics. Confirm with a motor-start study.",
    sources: [
      [
        "Schneider Electric · Motor starting and transformer impedance",
        "https://www.se.com/us/en/faqs/FA102209/",
      ],
    ],
  },
  {
    id: "motor-slip",
    name: "Induction motor slip",
    group: motor,
    description:
      "Relate shaft speed to the rotating magnetic field and the rotor current frequency.",
    fields: [
      {
        key: "rpm",
        label: "Measured rotor speed",
        unit: "rpm",
        initial: 1470,
        min: 0,
        max: 1e5,
        step: 1,
      },
      {
        key: "frequency",
        label: "Supply frequency",
        unit: "Hz",
        initial: 50,
        min: 0.1,
        max: 1000,
        step: 0.1,
      },
      {
        key: "poles",
        label: "Magnetic poles",
        unit: "–",
        initial: 4,
        min: 2,
        max: 200,
        step: 2,
        hint: "Enter the total number of poles, not pole pairs.",
      },
    ],
    evaluate({ rpm, frequency, poles }) {
      if (poles % 2 !== 0) throw new Error("Enter an even number of poles.");
      const synchronous = (120 * frequency) / poles;
      const slip = (synchronous - rpm) / synchronous;
      return {
        metrics: [
          { label: "Slip", value: 100 * slip, unit: "%" },
          {
            label: "Synchronous speed",
            value: synchronous,
            unit: "rpm",
            digits: 1,
          },
          {
            label: "Rotor frequency",
            value: Math.abs(slip) * frequency,
            unit: "Hz",
          },
        ],
        caution: slip <= 0 || rpm === 0,
        note:
          rpm === 0
            ? "At standstill, rotor frequency equals supply frequency."
            : slip < 0
              ? "Negative slip means the shaft is above synchronous speed. Check for generating operation or inconsistent inputs."
              : slip === 0
                ? "Zero slip leaves no induced rotor current in the ideal steady induction model."
                : "Positive slip is consistent with motoring. Compare against a baseline at the same operating frequency, temperature and load.",
      };
    },
    formula:
      "Synchronous speed = 120 f / poles. Slip fraction s = (synchronous speed − rotor speed) / synchronous speed. Rotor current frequency = |s| f.",
    limits:
      "Assumes rotation in the direction of the field. For variable-speed drives use the electrical output frequency. Slip alone does not determine shaft load or rotor condition.",
    sources: [loadRef],
  },
  {
    id: "motor-energy",
    name: "Motor duty cycle energy",
    group: motor,
    description:
      "Separate loaded and idle energy consumption over a year of operation.",
    fields: [
      {
        key: "share",
        label: "Time under load",
        unit: "%",
        initial: 75,
        min: 0,
        max: 100,
        step: 1,
      },
      {
        key: "loaded",
        label: "Loaded electrical input",
        unit: "kW",
        initial: 58,
        min: 0,
        max: 1e5,
      },
      {
        key: "idle",
        label: "Idle electrical input",
        unit: "kW",
        initial: 4.5,
        min: 0,
        max: 1e5,
        step: 0.1,
      },
      hours,
      tariff,
    ],
    evaluate({ share, loaded, idle, hours, tariff }) {
      const idleEnergy = hours * (1 - share / 100) * idle;
      const total = ((hours * share) / 100) * loaded + idleEnergy;
      return {
        metrics: [
          { label: "Annual electricity", value: total, unit: "kWh", digits: 0 },
          { label: "Idle energy", value: idleEnergy, unit: "kWh", digits: 0 },
          { label: "Annual cost", value: total * tariff, unit: "£", digits: 2 },
        ],
        caution: idle > loaded,
        note:
          idle > loaded
            ? "Idle input exceeds loaded input. Check measurement boundaries and the operating state assigned to each reading."
            : "Idle energy identifies a period to investigate. Any shutdown proposal must account for restart limits, process demand and auxiliary services.",
      };
    },
    formula:
      "Annual kWh = running hours × [loaded kW × loaded fraction + idle kW × (1 − loaded fraction)]. Cost = kWh × unit price.",
    limits:
      "Two steady operating states in a 365-day year. Excludes starts, standby loads outside the stated hours, variable tariffs and demand charges.",
    sources: [energyRef],
  },
  {
    id: "runup",
    name: "Run-up time & stored energy",
    group: motor,
    description:
      "Estimate acceleration from rest for a shaft train at constant net torque.",
    fields: [
      {
        key: "rpm",
        label: "Target speed",
        unit: "rpm",
        initial: 1480,
        min: 1,
        max: 1e5,
        step: 10,
      },
      {
        key: "inertia",
        label: "Total reflected inertia",
        unit: "kg·m²",
        initial: 12,
        min: 0.00001,
        max: 1e7,
        step: 0.1,
      },
      {
        key: "torque",
        label: "Motor torque",
        unit: "N·m",
        initial: 450,
        min: 0.001,
        max: 1e8,
      },
      {
        key: "load",
        label: "Resisting torque",
        unit: "N·m",
        initial: 180,
        min: 0,
        max: 1e8,
      },
    ],
    evaluate({ rpm, inertia, torque, load }) {
      if (torque <= load)
        throw new Error(
          "Motor torque must exceed resisting torque for acceleration from rest.",
        );
      const omega = (rpm * Math.PI) / 30;
      const acceleration = (torque - load) / inertia;
      return {
        metrics: [
          { label: "Run-up time", value: omega / acceleration, unit: "s" },
          {
            label: "Stored kinetic energy",
            value: (0.5 * inertia * omega ** 2) / 1000,
            unit: "kJ",
          },
          {
            label: "Angular acceleration",
            value: acceleration,
            unit: "rad/s²",
          },
        ],
        note: "The rotor stores four times as much kinetic energy at twice the speed. Real run-up depends on the torque margin at every speed.",
      };
    },
    formula:
      "ω = π × rpm / 30. Angular acceleration α = (motor torque − resisting torque) / J. Starting time = ω / α. Stored energy = Jω² / 2 in joules.",
    limits:
      "Refer all inertia and torque to one shaft. Constant torque omits pull-up dips, speed-dependent load and supply effects. Check the actual torque curves and permissible hot and cold start times separately.",
    sources: [
      [
        "ABB · Motor guide, starting time",
        "https://library.e.abb.com/public/1fd380f8ca8b4934ae3fa609d764fd33/21043_ABB_Motor_Guide_REV_D.pdf#page=42",
      ],
      [
        "OpenStax · Rotational kinetic energy",
        "https://openstax.org/books/university-physics-volume-1/pages/10-4-moment-of-inertia-and-rotational-kinetic-energy",
      ],
    ],
  },
  {
    id: "copper-loss",
    name: "Stator copper losses",
    group: motor,
    description:
      "Estimate winding heat from phase resistance and line current for a balanced three-phase motor.",
    fields: [
      {
        key: "current",
        label: "Line current",
        unit: "A",
        initial: 90,
        min: 0,
        max: 1e5,
        step: 1,
      },
      {
        key: "resistance",
        label: "Hot phase resistance",
        unit: "mΩ",
        initial: 65,
        min: 0.0001,
        max: 1e7,
        step: 0.1,
        hint: "Use individual winding resistance at operating temperature, not line-to-line resistance.",
      },
      {
        key: "connection",
        label: "Winding connection",
        unit: "",
        initial: 1,
        options: [
          [1, "Star (Y)"],
          [2, "Delta (Δ)"],
        ],
      },
      hours,
    ],
    evaluate({ current, resistance, connection, hours }) {
      const phase = connection === 1 ? current : current / root3;
      const loss = (3 * phase ** 2 * resistance) / 1000;
      return {
        metrics: [
          { label: "Stator copper loss", value: loss, unit: "W", digits: 1 },
          { label: "Phase current", value: phase, unit: "A" },
          {
            label: "Annual loss",
            value: (loss * hours) / 1000,
            unit: "kWh",
            digits: 1,
          },
        ],
        note: "Winding heating scales with current squared for a fixed resistance. In a delta connection, each winding carries less current than the line.",
      };
    },
    formula:
      "Iₚ = line current for star or line current / √3 for delta. Total loss in watts = 3 Iₚ² R, with R in ohms per phase.",
    limits:
      "Balanced sinusoidal RMS currents and identical phase resistances. Assumes fixed current and hot resistance over running hours. Excludes rotor, iron, mechanical and stray losses.",
    sources: [energyRef],
  },
  {
    id: "motor-upgrade",
    name: "Motor efficiency comparison",
    group: motor,
    description:
      "Compare annual electricity use at the same shaft output and operating hours.",
    fields: [
      {
        key: "proposed",
        label: "Proposed efficiency",
        unit: "%",
        initial: 95,
        min: 0.1,
        max: 100,
        step: 0.1,
      },
      {
        key: "baseline",
        label: "Existing efficiency",
        unit: "%",
        initial: 92,
        min: 0.1,
        max: 100,
        step: 0.1,
      },
      shaft,
      hours,
      tariff,
    ],
    evaluate({ proposed, baseline, shaft, hours, tariff }) {
      const existing = (shaft * 100) / baseline;
      const replacement = (shaft * 100) / proposed;
      const difference = (existing - replacement) * hours;
      return {
        metrics: [
          {
            label: "Annual energy saved",
            value: difference,
            unit: "kWh",
            digits: 1,
          },
          { label: "Annual cost saved", value: difference * tariff, unit: "£" },
          { label: "Proposed input", value: replacement, unit: "kW" },
          { label: "Existing input", value: existing, unit: "kW" },
        ],
        caution: difference <= 0,
        note:
          difference < 0
            ? "The proposed machine would use more energy at this duty. Negative savings represent an increase."
            : difference === 0
              ? "These inputs give no change in annual energy use."
              : "Confirm efficiency at the actual operating point. A small speed increase can raise fan or pump demand and erode the estimated saving.",
      };
    },
    formula:
      "Annual kWh saved = shaft kW × hours × (1/η₁ − 1/η₂) with decimal efficiencies. Cost saved = kWh saved × unit price.",
    limits:
      "Same shaft duty, constant load, tariff and running hours for both motors. Excludes installation, demand charges, maintenance and drive losses.",
    sources: [energyRef],
  },
];
