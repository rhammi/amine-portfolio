export type Values = Record<string, number>;
export type Field = {
  key: string;
  label: string;
  unit: string;
  initial: number;
  min?: number;
  max?: number;
  step?: number;
  hint?: string;
  options?: [number, string][];
  visible?: (v: Values) => boolean;
};
export type Metric = {
  label: string;
  value: number;
  unit: string;
  digits?: number;
};
export type Reading = {
  metrics: Metric[];
  note: string;
  caution?: boolean;
};
export type Tool = {
  id: string;
  name: string;
  group: string;
  description: string;
  fields: Field[];
  evaluate: (v: Values) => Reading;
  formula: string;
  limits: string;
  sources?: [string, string][];
};
