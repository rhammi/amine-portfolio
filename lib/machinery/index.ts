import { fieldTools } from "./field";
import { rotorTools } from "./rotor";
import { pumpTools } from "./pumps";
import { thermoTools } from "./thermo";
import { motorTools } from "./motors";
import { auxiliaryTools } from "./auxiliary";
import { dynamicTools } from "./dynamics";
import { ramTools } from "./ram";
import { controlTools } from "./controls";
import { commissioningTools } from "./commissioning";

export const catalogue = [
  ...fieldTools,
  ...rotorTools,
  ...pumpTools,
  ...thermoTools,
  ...motorTools,
  ...auxiliaryTools,
  ...dynamicTools,
  ...controlTools,
  ...ramTools,
  ...commissioningTools,
];
export const families = Array.from(new Set(catalogue.map((t) => t.group)));
