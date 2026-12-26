import type { Case } from "@/lib/machinery/workbench";
import { format, show, sample } from "@/lib/machinery/workbench";
import type { Tool } from "@/lib/machinery/types";

// Original dimensionless sections for the lab. Only the chart axes are to scale.
const amber = "#b84b18",
  blue = "#244964",
  cyan = "#126c71",
  thin = "#86a1b3";
const ticks = Array.from({ length: 36 }, (_, i) => i);
export function ShaftDrawing() {
  return (
    <svg
      viewBox="0 0 460 185"
      className="ml-shaft"
      aria-hidden="true"
      fill="none"
      stroke="#90b5d3"
      strokeWidth="1"
    >
      <defs>
        <pattern id="diag" width="6" height="6" patternUnits="userSpaceOnUse">
          <path d="M0 6 6 0" opacity=".58" />
        </pattern>
        <pattern id="dots" width="14" height="14" patternUnits="userSpaceOnUse">
          <circle cx="7" cy="7" r=".65" fill="#849eb6" stroke="none" />
        </pattern>
      </defs>
      <rect
        width="460"
        height="185"
        fill="url(#dots)"
        opacity=".6"
        stroke="none"
      />
      <g transform="translate(0 92)">
        {[1, -1].map((side) => (
          <g key={side} transform={`scale(1 ${side})`}>
            <path d="M15 12H56V18H91V24H168V29H277V25H320V19H383V14H445 M56 18V0M91 24V0M168 29V0M277 25V0M320 19V0M383 14V0" />
            <path
              fill="url(#diag)"
              d="M78 52H100V59H135V54H234V49H294V44H321V32H352V65H328V58H269V62H191V69H120V75H78Z"
            />
            <path d="M78 75H64V22H78ZM66 28H77M66 31H77M101 57V24H132V57ZM104 29H129M104 50H129M103 32H131V47H103ZM296 43V26H318V43ZM352 63V21H367V63ZM370 22H399V25H370Z" />
            <path d="M136 25V48H159V27M135 37H161M142 27V48M149 27V48M182 29V40H168V52H182V47H204V29M208 30V50H227V29M236 29V37H264V29" />
            <path
              stroke="#f8a673"
              d="M213 43H222V31H213ZM184 49V32H194V49ZM101 40h31"
            />
            <path d="M75 82H369M75 79V85M369 79V85M36 17V60H57V17M40 43H55M42 40H53M263 48V66H283V60" />
          </g>
        ))}
        <path d="M0 0H455" strokeDasharray="18 3 2 3" stroke="#fdba74" />
        <g transform="translate(381 -4)" stroke="#b3c9dc">
          <circle r="74" fill="#14243a" />
          <circle r="68" />
          <circle r="51" />
          <circle r="48" />
          <circle r="28" />
          <circle r="22" />
          <circle r="12" stroke="#fdba74" />
          {ticks
            .filter((i) => i % 3 === 0)
            .map((i) => (
              <g key={i} transform={`rotate(${i * 10})`}>
                <circle cy="-60" r="3.6" />
                <path d="M-5 -48Q-9 -32 4 -28" stroke="#fdba74" />
              </g>
            ))}
          <path d="M-81 0H81M0 -81V81" strokeDasharray="8 3 1 3" />
        </g>
      </g>
    </svg>
  );
}

function Clearance({ inputs: v }: Case) {
  const gap = Math.min(34, Math.max(1, (19 * v.found) / v.upper)),
    r = 64 - gap;
  const last = 64 - Math.min(34, Math.max(1, (19 * v.previous) / v.upper));
  const x = 110;
  return (
    <>
      <circle
        cx={x}
        cy="112"
        r="84"
        fill="url(#steel)"
        stroke={blue}
        strokeWidth="1.7"
      />
      <circle
        cx={x}
        cy="112"
        r="64"
        fill="#f3be8a"
        fillOpacity=".42"
        stroke={amber}
        strokeWidth="1.5"
      />
      <circle
        cx={x}
        cy="112"
        r={r}
        fill="#e0eaf0"
        stroke={blue}
        strokeWidth="1.7"
      />
      <circle
        cx={x}
        cy="112"
        r={last}
        fill="none"
        stroke={cyan}
        strokeWidth="1.5"
        strokeDasharray="4 3"
      />
      <circle cx={x} cy="112" r="20" fill="#f8fafc" stroke={blue} />
      <path d="M102 93V85H118V93" stroke={blue} fill="#f8fafc" />
      <path stroke={thin} strokeDasharray="9 3 1 3" d="M9 112H210M110 12V212" />
      <path
        stroke={amber}
        strokeWidth="1.4"
        d={`M${174 - gap / 2} 108V74L217 32H257`}
        fill="none"
      />
      <circle cx={174 - gap / 2} cy={108} r="3" fill={amber} />
      <text x="266" y="36" fill={amber}>
        Gap · {format(v.found, 4)} mm
      </text>
      <text x="232" y="84" fill={blue}>
        OEM range / mm
      </text>
      <rect x="232" y="106" width="187" height="12" rx="2" fill="#d0dfdf" />
      <path stroke={cyan} d="M232 100V123M419 100V123" />
      {[v.previous, v.found].map((n, i) => (
        <g
          key={i}
          transform={`translate(${232 + 187 * Math.min(1, Math.max(0, (n - v.lower) / (v.upper - v.lower)))},112)`}
        >
          <path
            d={i ? "M-6 -19H6L0 -9Z" : "M-5 18H5L0 8Z"}
            fill={i ? amber : cyan}
          />
          <path d="M0 -7V7" stroke={i ? amber : cyan} strokeWidth="2" />
        </g>
      ))}
      <text x="232" y="149">
        {format(v.lower, 4)}
      </text>
      <text x="419" y="149" textAnchor="end">
        {format(v.upper, 4)}
      </text>
      <path
        d="M233 182H252"
        stroke={cyan}
        strokeDasharray="4 3"
        strokeWidth="2"
      />
      <text x="261" y="187" fill={cyan}>
        Previous · {format(v.previous, 4)}
      </text>
    </>
  );
}
function Seal({ inputs: v }: Case) {
  const rows: [[string, number, string], ...[string, number, string][]] = [
    ["Chamber", v.chamber, amber],
    ["Vapour", v.vapour, blue],
    [
      v.flush === 13 ? "Suction" : v.flush === 11 ? "Discharge" : "External",
      v.source,
      cyan,
    ],
  ];
  if (v.plan !== 1)
    rows.push([v.plan === 52 ? "Buffer" : "Barrier", v.support, cyan]);
  const max = Math.max(...rows.map((r) => r[1]));
  return (
    <>
      <text x="18" y="20">
        Pressure at each point · bar(a)
      </text>
      {rows.map(([name, value, col], i) => (
        <g key={name} transform={`translate(0,${47 + i * 43})`}>
          <text x="18" y="6">
            {name}
          </text>
          <rect x="128" y="-6" width="228" height="12" rx="3" fill="#dfebef" />
          <rect
            x="128"
            y="-6"
            width={(228 * value) / max}
            height="12"
            rx="3"
            fill={col}
          />
          <text x="434" y="5" textAnchor="end">
            {format(value, 3)}
          </text>
        </g>
      ))}
      <path
        d={`M${128 + (228 * v.chamber) / max} 32v${rows.length * 43 - 11}`}
        stroke={amber}
        strokeWidth="1.5"
        strokeDasharray="3 3"
      />
    </>
  );
}
function Balance({ inputs: v, reading }: Case) {
  const markers = [v.trialAngle, reading.metrics[1].value];
  return (
    <>
      <g transform="translate(116,112)">
        <circle r="87" stroke={blue} strokeWidth="1.5" fill="#e8f0f3" />
        <circle r="61" stroke={thin} strokeDasharray="3 3" fill="none" />
        <circle r="20" stroke={blue} fill="url(#steel)" />
        {ticks.map((i) => (
          <path
            key={i}
            stroke={blue}
            d={i % 3 ? "M79 0h8" : "M73 0h14"}
            transform={`rotate(${i * 10})`}
          />
        ))}
        <path stroke={thin} d="M-98 0H97M0 -98V98" strokeDasharray="9 3 1 3" />
        {markers.map((a, i) => (
          <g transform={`rotate(${-a})`} key={i}>
            <line
              x2={i ? 70 : 54}
              stroke={i ? amber : cyan}
              strokeWidth="2.5"
            />
            <circle
              cx={i ? 70 : 54}
              r="6"
              fill={i ? amber : cyan}
              stroke="white"
              strokeWidth="1.5"
            />
          </g>
        ))}
      </g>
      <text x="214" y="117">
        0°
      </text>
      <text x="248" y="45" fill={cyan}>
        Trial position
      </text>
      <text x="248" y="70" className="ml-big">
        {format(v.trialAngle, 1)}°
      </text>
      <text x="248" y="110" fill={amber}>
        Correction
      </text>
      <text x="248" y="136" className="ml-big">
        {show(reading.metrics[1])}°
      </text>
      <text x="248" y="178">
        Angles increase
      </text>
      <text x="248" y="198">
        anticlockwise here
      </text>
    </>
  );
}
function Belt({ inputs: v }: Case) {
  return (
    <>
      {[88, 363].map((x) => (
        <g key={x} transform={`translate(${x},118)`}>
          <circle r="56" fill="url(#steel)" stroke={blue} />
          <circle r="38" fill="#e6eef2" stroke={blue} />
          <circle r="11" fill="white" stroke={blue} />
          {ticks
            .filter((i) => i % 6 === 0)
            .map((i) => (
              <circle
                key={i}
                cx="25"
                r="6"
                fill="#f8fafc"
                stroke={thin}
                transform={`rotate(${i * 10})`}
              />
            ))}
        </g>
      ))}
      <path
        d="M88 62H363A56 56 0 0 1 363 174H88A56 56 0 0 1 88 62Z"
        stroke={blue}
        fill="none"
        strokeWidth="4"
      />
      <path
        d="M88 62Q225 12 363 62M88 62Q225 112 363 62"
        fill="none"
        stroke={amber}
        strokeWidth="2"
        strokeDasharray="5 3"
      />
      <path d="M88 49V16M363 49V16M88 23H363" stroke={thin} />
      <rect x="159" y="9" width="132" height="26" fill="#f2f7fa" />
      <text x="225" y="28" textAnchor="middle">
        {format(v.span, 2)} mm
      </text>
      <text x="225" y="124" textAnchor="middle" className="ml-big">
        {format(v.frequency, 2)} Hz
      </text>
      <text x="225" y="208" textAnchor="middle">
        Free span · fundamental mode
      </text>
    </>
  );
}
const drawings: Record<string, typeof Belt> = {
  clearance: Clearance,
  seal: Seal,
  balance: Balance,
  belt: Belt,
};
export function Diagram({ tool, data }: { tool: Tool; data: Case }) {
  const Draw = drawings[tool.id];
  return (
    <svg
      className="ml-drawing"
      viewBox="0 0 450 226"
      role="img"
      aria-label={
        tool.name +
        " schematic. " +
        data.reading.metrics
          .map((m) => m.label + " " + show(m) + " " + m.unit)
          .join(", ")
      }
      fill={blue}
      fontSize="15"
      fontFamily="Arial, sans-serif"
    >
      <defs>
        <pattern id="steel" width="6" height="6" patternUnits="userSpaceOnUse">
          <rect width="6" height="6" fill="#ecf1f5" />
          <path d="M0 6 6 0" stroke="#96adbd" strokeWidth="0.9" />
        </pattern>
      </defs>
      <Draw {...data} />
    </svg>
  );
}
export function Plot({
  tool,
  data,
  change,
}: {
  tool: Tool;
  data: Case;
  change: (n: string) => void;
}) {
  const f = tool.fields[0],
    metric = data.reading.metrics[0];
  const sweep = sample(tool, data.inputs);
  const ys = sweep.flatMap((p) => (p.y === null ? [] : [p.y]));
  const xmin = sweep[0].x,
    xmax = sweep[sweep.length - 1].x;
  const min = Math.min(...ys),
    max = Math.max(...ys);
  const dy =
    max === min ? Math.max(1, Math.abs(max) * 0.1) : (max - min) * 0.09;
  const x = (n: number) => 70 + (356 * (n - xmin)) / (xmax - xmin);
  const y = (n: number) =>
    180 - (140 * (n - (min - dy))) / (max - min + dy * 2);
  let line = "",
    gap = true;
  const discrete = ["deadband", "voting"].includes(tool.id);
  for (const p of sweep) {
    if (p.y === null) {
      gap = true;
      continue;
    }
    line +=
      (gap ? "M" : discrete ? "H" : "L") +
      x(p.x).toFixed(2) +
      (discrete && !gap ? "V" : " ") +
      y(p.y).toFixed(2);
    gap = false;
  }
  const selected = data.inputs[f.key];
  return (
    <svg
      className="ml-drawing ml-plot"
      viewBox="0 0 450 226"
      role="img"
      aria-label={`Sensitivity of ${metric.label} to ${f.label}. The selected point is ${show(metric)} ${metric.unit} at ${format(selected, 5)} ${f.unit}. Use the input slider to explore.`}
      fill={blue}
      fontSize="14"
      fontFamily="Arial, sans-serif"
      onClick={(e) => {
        const box = e.currentTarget.getBoundingClientRect();
        const fraction = Math.max(
          0,
          Math.min(1, (((e.clientX - box.left) * 450) / box.width - 70) / 356),
        );
        const nearest = sweep
          .filter((p) => p.y !== null)
          .reduce((a, p) =>
            Math.abs(p.x - (xmin + fraction * (xmax - xmin))) <
            Math.abs(a.x - (xmin + fraction * (xmax - xmin)))
              ? p
              : a,
          );
        change(String(Number(nearest.x.toPrecision(8))));
      }}
    >
      <text x="16" y="20">
        {metric.label} {metric.unit && "· " + metric.unit}
      </text>
      {[0, 0.5, 1].map((k) => {
        const n = min + k * (max - min);
        return min === max && k !== 0.5 ? null : (
          <g key={k}>
            <line x1="70" x2="426" y1={y(n)} y2={y(n)} stroke="#cfdce6" />
            <text x="62" y={y(n) + 5} textAnchor="end" fontSize="13">
              {Number(n.toPrecision(4)).toString().length > 7
                ? n.toExponential(1)
                : Number(n.toPrecision(4))}
            </text>
          </g>
        );
      })}
      <path
        d={line}
        stroke={cyan}
        fill="none"
        strokeWidth="2.8"
        strokeLinejoin="round"
      />
      <path
        d={`M${x(selected)} 38V180`}
        stroke={amber}
        strokeWidth="1.5"
        strokeDasharray="4 3"
      />
      <circle
        cx={x(selected)}
        cy={y(metric.value)}
        r="5.6"
        fill={amber}
        stroke="#fff"
        strokeWidth="2"
      />
      <text x="70" y="197">
        {Number(xmin.toPrecision(5))}
      </text>
      <text x="426" y="197" textAnchor="end">
        {Number(xmax.toPrecision(5))}
      </text>
      <text x="245" y="219" textAnchor="middle">
        {f.label} {f.unit && "· " + f.unit}
      </text>
    </svg>
  );
}
