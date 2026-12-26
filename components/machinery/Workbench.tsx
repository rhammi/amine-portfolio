"use client";
import { useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import {
  ArrowDownToLine,
  ArrowLeftRight,
  ArrowUpRight,
  Bookmark,
  BookmarkCheck,
  ChartNoAxesCombined,
  ChevronDown,
  ArrowDown,
  ArrowUp,
  ChevronRight,
  CircleAlert,
  FileDown,
  FileUp,
  FolderOpen,
  Info,
  ListFilter,
  Pin,
  Printer,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Star,
  Unplug,
  X,
} from "lucide-react";
import { catalogue, families } from "@/lib/machinery";
import {
  asNumbers,
  check,
  convert,
  conversions,
  example,
  format,
  readCase,
  report,
  show,
  slider,
  visible,
  labelOf,
  type Case,
  type Draft,
} from "@/lib/machinery/workbench";
import type { Tool } from "@/lib/machinery/types";
import { Diagram, Plot } from "./Drawings";

const names: Record<string, string> = {
  clearance: "Clearance wear",
  seal: "Seal chamber",
  balance: "Rotor balancing",
  belt: "Fin-fan belts",
};
const synonyms: Record<string, string> = {
  clearance:
    "as found compressor overhaul monitoring OEM wear rate reciprocating",
  seal: "mechanical seal flush buffer 682 52 53A 53B 53C 54",
  balance: "weight mass imbalance vibration",
  belt: "fin fan frequency tension belt",
  affinity: "centrifugal",
  npsh: "cavitation",
  mtbf: "mean time between failures",
  power: "centrifugal brake horsepower",
  runout: "TIR shaft",
  scaling: "4-20",
};
const getHash = () => window.location.hash.slice(1);
const subscribe = (update: () => void) => {
  window.addEventListener("hashchange", update);
  return () => window.removeEventListener("hashchange", update);
};
function download(content: string, type: string, name: string) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
function Converter() {
  const [unit, setUnit] = useState("mm"),
    [inverse, setInverse] = useState(false),
    [raw, setRaw] = useState("25.4");
  const other = conversions[unit][0];
  const n = convert(unit, Number(raw), inverse);
  const valid = raw.trim() !== "" && Number.isFinite(n);
  return (
    <div className="ml-convert">
      <label>
        Quantity
        <select
          value={unit}
          onChange={(e) => {
            setUnit(e.target.value);
            setInverse(false);
          }}
        >
          {Object.entries(conversions).map(([u, [us]]) => (
            <option key={u} value={u}>
              {u} ⇄ {us}
            </option>
          ))}
        </select>
      </label>
      <label>
        {inverse ? other : unit}
        <input
          aria-label="Value to convert"
          type="number"
          step="any"
          value={raw}
          onChange={(e) => setRaw(e.target.value)}
        />
      </label>
      <button
        className="ml-action"
        aria-label="Reverse conversion"
        onClick={() => {
          if (valid) setRaw(String(+n.toPrecision(12)));
          setInverse(!inverse);
        }}
      >
        <ArrowLeftRight />
      </button>
      <output aria-live="polite">
        {valid ? format(n, 7) : "—"} {inverse ? unit : other}
      </output>
    </div>
  );
}
function normal(s: string) {
  return s
    .toLowerCase()
    .replace(/[-–&/]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}
function Directory({
  tool,
  stars,
  close,
}: {
  tool: Tool;
  stars: string[];
  close: () => void;
}) {
  const [query, setQuery] = useState("");
  const [favourites, setFavourites] = useState(false);
  const [manualGroup, setExpanded] = useState<{ id: string; value: string }>();
  const expanded =
    manualGroup?.id === tool.id
      ? manualGroup.value
      : tool.group === "Field checks"
        ? "Pumps"
        : tool.group;
  const matches = catalogue.filter((t) => {
    const text = normal(
      [
        t.name,
        t.group,
        t.id,
        t.description,
        synonyms[t.id] ?? "",
        ...t.fields.map((f) => f.label),
      ].join(" "),
    );
    return (
      (!favourites || stars.includes(t.id)) &&
      normal(query)
        .split(" ")
        .every((part) => text.includes(part))
    );
  });
  const search = normal(query) !== "" || favourites;
  return (
    <>
      <div className="ml-find">
        <h2>
          Calculators <span>{matches.length}</span>
        </h2>
        <div className="ml-search">
          <Search />
          <input
            type="search"
            aria-label="Search calculators"
            value={query}
            placeholder="Find a tool"
            onChange={(e) => setQuery(e.target.value)}
          />
          <button
            aria-pressed={favourites}
            aria-label="Show favourites"
            title="Show favourites"
            onClick={() => setFavourites(!favourites)}
          >
            <Star fill={favourites ? "currentColor" : "none"} />
          </button>
        </div>
      </div>
      <div className="ml-list">
        {families.map((g) => {
          const tools = matches.filter((t) => t.group === g);
          if (!tools.length) return null;
          const field = g === "Field checks";
          const open = field || search || expanded === g;
          return (
            <div className="ml-group" key={g}>
              {search || field ? (
                <h3>{g}</h3>
              ) : (
                <button
                  aria-expanded={open}
                  onClick={() =>
                    setExpanded({ id: tool.id, value: open ? "" : g })
                  }
                  className="ml-group-btn"
                >
                  {g}
                  <span>
                    {tools.length}
                    {open ? <ChevronDown /> : <ChevronRight />}
                  </span>
                </button>
              )}
              {open &&
                tools.map((t, i) => (
                  <a
                    key={t.id}
                    href={"#" + t.id}
                    aria-current={tool.id === t.id ? "true" : undefined}
                    onClick={close}
                  >
                    {field && (
                      <small>
                        0{search ? catalogue.indexOf(t) + 1 : i + 1}
                      </small>
                    )}
                    {names[t.id] ?? t.name}
                    {stars.includes(t.id) && (
                      <Star size={13} fill="currentColor" />
                    )}
                  </a>
                ))}
            </div>
          );
        })}
        {matches.length === 0 && (
          <div className="ml-none">
            {favourites
              ? "No matching favourites. Use the star beside a calculator’s name to save it here."
              : "No match. Try “pump”, “belt” or “PID”."}
            <button
              className="ml-action"
              onClick={() => {
                setQuery("");
                setFavourites(false);
              }}
            >
              Show all tools
            </button>
          </div>
        )}
      </div>
    </>
  );
}
function WorkArea({
  tool,
  draft,
  setDraft,
  starred,
  star,
  pinned,
  pin,
}: {
  tool: Tool;
  draft: Draft;
  setDraft: (d: Draft) => void;
  starred: boolean;
  star: () => void;
  pinned?: Case;
  pin: (v?: Case) => void;
}) {
  const [view, setView] = useState(
    tool.group === "Field checks" ? "drawing" : "plot",
  );
  const [status, setStatus] = useState("");
  const inputFile = useRef<HTMLInputElement>(null);
  const values = asNumbers(draft);
  const result = check(tool, values);
  const fields = visible(tool, values);
  const data = "data" in result ? result.data : undefined;
  const primary = tool.fields[0];
  const range = slider(tool, values[primary.key]);
  const update = (key: string, value: string) => {
    setStatus("");
    setDraft({ ...draft, [key]: value });
  };
  const edited = tool.fields.some((f) => f.initial !== values[f.key]);
  const compare = pinned && data;
  const firstMetric = data?.reading.metrics[0];
  const resultRef = useRef<HTMLElement>(null);
  const inputRef = useRef<HTMLElement>(null);
  const scrollTo = (section: HTMLElement | null) => {
    section?.focus({ preventScroll: true });
    section?.scrollIntoView({ block: "start" });
  };
  const displayRows = (data?.reading.metrics ?? []).concat(
    pinned?.reading.metrics.filter(
      (m) =>
        !data?.reading.metrics.some(
          (k) => k.label === m.label && k.unit === m.unit,
        ),
    ) ?? [],
  );
  async function restore(file?: File) {
    if (!file) return;
    try {
      if (file.size > 50000)
        throw new Error("Choose a saved case under 50 KB.");
      const loaded = readCase(tool, JSON.parse(await file.text()));
      setDraft(loaded);
      setStatus("Loaded saved inputs. Results recalculated.");
    } catch (e) {
      setStatus(
        e instanceof Error && !(e instanceof SyntaxError)
          ? e.message
          : "Choose a valid JSON case saved from this calculator.",
      );
    }
  }
  const exportFigure = () => {
    const svg = document.querySelector<SVGSVGElement>(
      ".ml-view svg.ml-drawing",
    );
    if (!svg) return;
    const copy = svg.cloneNode(true) as SVGSVGElement;
    copy.setAttribute("xmlns", "http://www.w3.org/2000/svg");
    copy.setAttribute("width", "900");
    copy.setAttribute("height", "452");
    copy.style.background = "#f2f7fa";
    copy
      .querySelectorAll(".ml-big")
      .forEach((n) => n.setAttribute("font-size", "20"));
    download(copy.outerHTML, "image/svg+xml", tool.id + "-" + view + ".svg");
  };
  return (
    <div className="ml-work">
      <div className="ml-head">
        <div>
          <p className="journal-label">{tool.group}</p>
          <h2>{tool.name}</h2>
          <p>{tool.description}</p>
        </div>
        <div className="ml-actions">
          <button
            className="ml-action"
            aria-label="Add to favourites"
            title="Favourite this tool"
            onClick={star}
            aria-pressed={starred}
          >
            <Star fill={starred ? "currentColor" : "none"} />
          </button>
          <button
            className="ml-action"
            onClick={() => {
              setDraft(example(tool));
              setStatus("Example restored.");
            }}
          >
            <RotateCcw /> Reset
          </button>
        </div>
      </div>
      <div className="ml-grid">
        <section className="ml-inputs" ref={inputRef} tabIndex={-1}>
          <button
            className="ml-mobile-output"
            onClick={() => scrollTo(resultRef.current)}
            disabled={!firstMetric}
          >
            {firstMetric ? (
              <>
                <span>
                  {firstMetric.label}
                  <strong>
                    {show(firstMetric)} {firstMetric.unit}
                  </strong>
                </span>
                <span>
                  {data?.reading.caution ? "Review" : "Results"} <ArrowDown />
                </span>
              </>
            ) : (
              <span>Check your inputs</span>
            )}
          </button>
          <h3 className="ml-section">
            <SlidersHorizontal /> Inputs{" "}
            <small>{edited ? "Edited case" : "Example"}</small>
          </h3>
          <div className="ml-input-grid">
            {fields.map((f, i) => {
              const id = "value-" + f.key;
              const invalid = "error" in result && result.key === f.key;
              return (
                <div
                  key={f.key}
                  className={
                    i === 0
                      ? "ml-primary"
                      : f.options && f.options.length > 3
                        ? "ml-span"
                        : ""
                  }
                >
                  <label htmlFor={id}>{f.label}</label>
                  {f.options ? (
                    <select
                      id={id}
                      value={draft[f.key]}
                      onChange={(e) => update(f.key, e.target.value)}
                    >
                      {f.options.map(([key, label]) => (
                        <option value={key} key={key}>
                          {label}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <div className="ml-field">
                      <input
                        id={id}
                        type="number"
                        step="any"
                        min={f.min}
                        max={f.max}
                        value={draft[f.key]}
                        aria-invalid={invalid}
                        aria-describedby={
                          invalid
                            ? "ml-error"
                            : f.hint
                              ? id + "-hint"
                              : undefined
                        }
                        onChange={(e) => update(f.key, e.target.value)}
                      />
                      <span>{f.unit}</span>
                    </div>
                  )}
                  {i === 0 && (
                    <>
                      <input
                        aria-label={"Vary " + f.label}
                        type="range"
                        min={range.min}
                        max={range.max}
                        step="any"
                        value={range.value}
                        aria-valuetext={range.value + " " + f.unit}
                        onKeyDown={(e) => {
                          if (
                            ![
                              "ArrowUp",
                              "ArrowRight",
                              "ArrowDown",
                              "ArrowLeft",
                            ].includes(e.key)
                          )
                            return;
                          e.preventDefault();
                          const delta = ["ArrowUp", "ArrowRight"].includes(
                            e.key,
                          )
                            ? range.step
                            : -range.step;
                          update(
                            f.key,
                            String(
                              +Math.max(
                                range.min,
                                Math.min(range.max, range.value + delta),
                              ).toPrecision(10),
                            ),
                          );
                        }}
                        onChange={(e) => {
                          const n = Number(e.target.value),
                            step = range.step;
                          update(
                            f.key,
                            String(
                              +Math.max(
                                range.min,
                                Math.min(
                                  range.max,
                                  Math.round(n / step) * step,
                                ),
                              ).toPrecision(10),
                            ),
                          );
                        }}
                      />
                      <div className="ml-extents">
                        <span>{range.min}</span>
                        <span>
                          {range.max} {f.unit}
                        </span>
                      </div>
                    </>
                  )}
                  {f.hint && <p id={id + "-hint"}>{f.hint}</p>}
                </div>
              );
            })}
          </div>
          {"error" in result && (
            <p className="ml-warning" id="ml-error" role="alert">
              <CircleAlert />
              {result.error}
            </p>
          )}
          <p className="ml-disclaimer">
            <Info />
            Illustrative inputs. Use consistent units and verified limits from
            the equipment supplier.
          </p>
        </section>
        <section className="ml-results" ref={resultRef} tabIndex={-1}>
          <div className="ml-section">
            <h3>Results</h3>
            <button
              className="ml-action ml-pin"
              onClick={() => pin(pinned ? undefined : data)}
              disabled={!data && !pinned}
            >
              {pinned ? <BookmarkCheck /> : <Pin />}
              {pinned ? "Clear comparison" : "Pin to compare"}
            </button>
          </div>
          {data ? (
            <>
              <div className="ml-metrics" aria-live="polite">
                {data.reading.metrics.map((m, i) => {
                  const other = pinned?.reading.metrics.find(
                    (k) => k.label === m.label && k.unit === m.unit,
                  );
                  return (
                    <div
                      key={m.label}
                      className={i === 0 ? "ml-main-metric" : ""}
                    >
                      <span>{m.label}</span>
                      <strong>
                        {show(m)} <small>{m.unit}</small>
                      </strong>
                      {other && (
                        <p>
                          Pinned {show(other)} {other.unit}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
              <div className="ml-view">
                <div className="ml-views">
                  {tool.group === "Field checks" && (
                    <button
                      aria-pressed={view === "drawing"}
                      onClick={() => setView("drawing")}
                    >
                      Diagram
                    </button>
                  )}
                  <button
                    aria-pressed={view === "plot"}
                    onClick={() => setView("plot")}
                  >
                    <ChartNoAxesCombined /> Trend
                  </button>
                  <button
                    aria-pressed={view === "table"}
                    onClick={() => setView("table")}
                  >
                    Data
                  </button>
                  {view !== "table" && (
                    <button
                      aria-label="Download figure as SVG"
                      title="Download SVG"
                      onClick={exportFigure}
                    >
                      <ArrowDownToLine />
                    </button>
                  )}
                </div>
                {view === "drawing" ? (
                  <Diagram tool={tool} data={data} />
                ) : view === "plot" ? (
                  <Plot
                    tool={tool}
                    data={data}
                    change={(s) => update(primary.key, s)}
                  />
                ) : (
                  <div className="ml-table">
                    <table>
                      <thead>
                        <tr>
                          <th>Quantity</th>
                          <th>Current</th>
                          {compare && <th>Pinned</th>}
                        </tr>
                      </thead>
                      <tbody>
                        {tool.fields
                          .filter(
                            (f) =>
                              f.key in data.inputs ||
                              (pinned && f.key in pinned.inputs),
                          )
                          .map((f) => (
                            <tr key={f.key}>
                              <th>
                                {f.label} {f.unit}
                              </th>
                              <td>
                                {f.key in data.inputs
                                  ? labelOf(f, data.inputs[f.key])
                                  : "—"}
                              </td>
                              {pinned && (
                                <td>
                                  {f.key in pinned.inputs
                                    ? labelOf(f, pinned.inputs[f.key])
                                    : "—"}
                                </td>
                              )}
                            </tr>
                          ))}
                        {displayRows.map((m) => {
                          const current = data.reading.metrics.includes(m);
                          const prev = pinned?.reading.metrics.find(
                            (k) => k.label === m.label && k.unit === m.unit,
                          );
                          return (
                            <tr key={m.label}>
                              <th>
                                {m.label} {m.unit}
                              </th>
                              <td>{current ? show(m) : "—"}</td>
                              {pinned && <td>{prev ? show(prev) : "—"}</td>}
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
                {view !== "table" && (
                  <p>
                    {view === "plot"
                      ? "Select a point or move the slider. Other inputs stay fixed."
                      : tool.id === "clearance"
                        ? "Illustrative section. Markers stop at the entered limits."
                        : tool.id === "balance"
                          ? "Angle convention shown for clockwise shaft rotation."
                          : tool.id === "seal"
                            ? "The dashed line marks chamber pressure."
                            : "Illustrative section, not to scale."}
                  </p>
                )}
              </div>
              <div
                className={"ml-read" + (data.reading.caution ? " warn" : "")}
              >
                <h4>
                  {data.reading.caution ? <CircleAlert /> : <Info />}
                  {data.reading.caution ? "Review this case" : "Interpretation"}
                </h4>
                <p>{data.reading.note}</p>
              </div>
            </>
          ) : (
            <p className="ml-empty">
              <Unplug />
              Complete the inputs to see updated results.
            </p>
          )}
          <button
            className="ml-return"
            onClick={() => scrollTo(inputRef.current)}
          >
            Back to inputs <ArrowUp />
          </button>
        </section>
      </div>
      <div className="ml-bottom">
        <details className="ml-method">
          <summary>
            <FolderOpen />{" "}
            {tool.sources?.length
              ? "Method, limits & references"
              : "Method & limits"}
            <ChevronDown />
          </summary>
          <div>
            <h4>Calculation</h4>
            <p>{tool.formula}</p>
            <h4>Assumptions and limits</h4>
            <p>{tool.limits}</p>
            {tool.sources?.map(([label, url]) => (
              <a href={url} key={url} target="_blank" rel="noreferrer">
                {label} <ArrowUpRight />
              </a>
            ))}
          </div>
        </details>
        <details>
          <summary>
            <ArrowLeftRight /> Unit converter
            <ChevronDown />
          </summary>
          <Converter />
        </details>
        <div className="ml-files">
          <button
            className="ml-action"
            disabled={!data}
            onClick={() =>
              data &&
              download(
                report(tool, data, pinned),
                "text/csv;charset=utf-8",
                tool.id + "-report.csv",
              )
            }
          >
            <FileDown /> CSV report
          </button>
          <button
            className="ml-action"
            disabled={!data}
            onClick={() =>
              data &&
              download(
                JSON.stringify(
                  { version: 1, id: tool.id, inputs: data.inputs },
                  null,
                  2,
                ),
                "application/json",
                tool.id + ".json",
              )
            }
          >
            <Bookmark /> Save case
          </button>
          <button
            className="ml-action"
            onClick={() => inputFile.current?.click()}
          >
            <FileUp /> Load case
          </button>
          <input
            type="file"
            accept=".json,application/json"
            hidden
            ref={inputFile}
            aria-label="Load saved JSON"
            onChange={(e) => {
              restore(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
          <button
            className="ml-action"
            disabled={!data}
            onClick={() => window.print()}
          >
            <Printer /> Print
          </button>
        </div>
        <p role="status">
          {status ||
            "Cases stay in this tab unless you save a file. Loading a case recalculates its results locally."}
        </p>
      </div>
    </div>
  );
}

export default function Workbench() {
  const slug = useSyncExternalStore(subscribe, getHash, () => "");
  const tool = catalogue.find((t) => t.id === slug) ?? catalogue[0];
  const [drafts, setDrafts] = useState<Record<string, Draft>>({});
  const [pins, setPins] = useState<Record<string, Case | undefined>>({});
  const [stars, setStars] = useState<string[]>([]);
  const menu = useRef<HTMLDialogElement>(null);
  const anchor = useRef<HTMLDivElement>(null);
  const select = () => {
    menu.current?.close();
    if (anchor.current && anchor.current.getBoundingClientRect().top < 60)
      anchor.current.scrollIntoView({ block: "start" });
  };
  return (
    <div className="ml-console" ref={anchor}>
      <aside className="ml-dir" aria-label="Machinery calculators">
        <Directory tool={tool} stars={stars} close={select} />
        <Link href="/lab/reliability">
          Weibull Evidence Lab <ArrowUpRight />
        </Link>
      </aside>
      <div className="ml-mobile">
        <button onClick={() => menu.current?.showModal()}>
          <ListFilter /> Browse {catalogue.length} tools <ChevronDown />
        </button>
        <select
          value={tool.id}
          aria-label="Quick calculator selection"
          onChange={(e) => {
            window.location.hash = e.target.value;
            select();
          }}
        >
          {families.map((g) => (
            <optgroup key={g} label={g}>
              {catalogue
                .filter((t) => t.group === g)
                .map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
            </optgroup>
          ))}
        </select>
      </div>
      <dialog className="ml-dialog" ref={menu} aria-label="Browse calculators">
        <button
          className="ml-close"
          aria-label="Close directory"
          onClick={() => menu.current?.close()}
        >
          <X />
        </button>
        <Directory tool={tool} stars={stars} close={select} />
      </dialog>
      <WorkArea
        key={tool.id}
        tool={tool}
        draft={drafts[tool.id] ?? example(tool)}
        setDraft={(d) => setDrafts((old) => ({ ...old, [tool.id]: d }))}
        starred={stars.includes(tool.id)}
        star={() =>
          setStars((prev) =>
            prev.includes(tool.id)
              ? prev.filter((id) => id !== tool.id)
              : [...prev, tool.id],
          )
        }
        pinned={pins[tool.id]}
        pin={(v) => setPins((old) => ({ ...old, [tool.id]: v }))}
      />
    </div>
  );
}
