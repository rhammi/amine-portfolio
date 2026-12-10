import Link from "next/link";
import { bestAge, costRate, fitWeibull, observations, reactiveRate } from "@/lib/reliability";

const rcmRows = [
  ["Equipment function", "Provide controlled tractive effort and support the machine through its undercarriage.", "Define the required duty, operating limits and system boundary with operations."],
  ["Functional failure", "The track system cannot deliver the required traction or retain correct track guidance.", "Separate loss of function from a wear observation or a high-cost work order."],
  ["Possible failure mechanism", "Progressive track-chain or roller wear, with misalignment as a possible contributor.", "Confirm the mechanism through inspection and component history; this is a hypothesis in this example."],
  ["Consequence", "An unplanned stoppage and possible secondary component damage; safety consequences need a separate site review.", "Assess consequences and exposure before using repair cost to rank the response."],
  ["Candidate maintenance task", "A condition-directed wear and alignment assessment using the applicable OEM criteria.", "Check that deterioration is detectable and that the proposed task addresses the confirmed mechanism."],
  ["Task justification", "Consider a condition-directed task where degradation can be detected early enough to plan an intervention.", "Establish a usable detection-to-failure interval and practical access; cost concentration alone does not justify an inspection frequency."],
  ["Implementation status", "Illustrative task-selection worksheet. No employer approval, task frequency or field implementation is claimed.", "A real task requires responsible-engineer review, an approved job plan, an owner and follow-up measurement."],
];

export default function ReliabilityCasework({ slug }: { slug: string }) {
  if (slug === "dozer-fleet-rcm") {
    return (
      <section id="decision-worksheet" aria-labelledby="decision-worksheet-title" className="scroll-mt-24 border-t border-slate-300 pt-9">
        <p className="journal-label">Illustrative RCM worksheet</p>
        <h2 id="decision-worksheet-title" className="mt-3 text-2xl font-bold text-slate-950">From a cost signal to a maintenance decision.</h2>
        <p className="mt-4 text-sm leading-relaxed text-slate-700">The reported fleet study identifies where to investigate. The worked example below shows the additional reasoning needed to select a task. It is an educational reconstruction, not an employer record or a claim that this task was implemented.</p>
        <ol className="mt-6 divide-y divide-slate-200 rounded-xl border border-slate-300 bg-white px-5 sm:px-6">
          {rcmRows.map(([step, decision, check], index) => (
            <li key={step} className="grid gap-3 py-5 sm:grid-cols-[11rem_1fr]">
              <h3 className="text-sm font-bold text-slate-950"><span className="mr-2 font-mono text-xs text-orange-700">{String(index + 1).padStart(2, "0")}</span>{step}</h3>
              <div><p className="text-sm leading-relaxed text-slate-700">{decision}</p><p className="mt-2 text-xs leading-relaxed text-slate-500"><span className="font-semibold">Check before use:</span> {check}</p></div>
            </li>
          ))}
        </ol>
        <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-3 text-sm">
          <a href="/evidence/illustrative-dozer-rcm-worksheet.csv" download className="font-bold text-orange-800 underline underline-offset-4">Download illustrative worksheet (CSV)</a>
          <a href="https://www.nasa.gov/wp-content/uploads/2023/02/nasa_rcmguide.pdf" target="_blank" rel="noreferrer" className="text-slate-600 underline underline-offset-4">General method reference: NASA RCM Guide</a>
        </div>
      </section>
    );
  }

  if (slug === "cbm-pm-route-improvement") {
    const examples = [
      ["Bearing vibration trend", "Confirm the measurement and investigate possible wear or misalignment.", "Maintenance engineer + condition-monitoring technician", "Diagnostic review, assigned corrective work and follow-up condition check."],
      ["Repeated lubrication alert", "Check route coverage, lubricant selection and completion history.", "Lubrication technician + maintenance planner", "Reviewed task instructions, recorded execution and a subsequent condition review."],
      ["Overdue corrective action", "Review criticality, access and shutdown requirements before setting the next action.", "Planner + equipment owner", "An assigned owner, agreed due date and documented closure evidence."],
    ];
    return (
      <section id="action-tracker" aria-labelledby="action-tracker-title" className="scroll-mt-24 border-t border-slate-300 pt-9">
        <p className="journal-label">Illustrative action tracker</p>
        <h2 id="action-tracker-title" className="mt-3 text-2xl font-bold text-slate-950">An alert needs an owner and a closure test.</h2>
        <p className="mt-4 text-sm leading-relaxed text-slate-700">These fictional entries reconstruct the structure of a weekly maintenance review. They explain how an observation can become a trackable action; they are not Kruger findings, completed work orders or evidence for the reported percentage improvement.</p>
        <div className="mt-6 grid gap-4">
          {examples.map(([observation, action, owner, closure]) => (
            <article key={observation} className="rounded-xl border border-slate-300 bg-white p-5">
              <h3 className="font-bold text-slate-950">{observation}</h3>
              <dl className="mt-4 grid gap-4 text-sm leading-relaxed sm:grid-cols-2">
                <div><dt className="font-semibold text-slate-950">Proposed follow-up</dt><dd className="mt-1 text-slate-700">{action}</dd></div>
                <div><dt className="font-semibold text-slate-950">Illustrative ownership</dt><dd className="mt-1 text-slate-700">{owner}</dd></div>
                <div className="sm:col-span-2"><dt className="font-semibold text-slate-950">Evidence needed to close</dt><dd className="mt-1 text-slate-700">{closure}</dd></div>
              </dl>
            </article>
          ))}
        </div>
        <p className="mt-5 text-sm"><a href="/evidence/illustrative-cbm-action-tracker.csv" download className="font-bold text-orange-800 underline underline-offset-4">Download illustrative tracker (CSV)</a></p>
      </section>
    );
  }

  if (slug === "component-life-economics") {
    const fit = fitWeibull(observations);
    const planned = costRate(5250, 4000, 16000, fit);
    const reactive = reactiveRate(16000, fit);
    const optimum = bestAge(4000, 16000, fit);
    const gbp = (value: number) => new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP", maximumFractionDigits: 0 }).format(value);
    return (
      <section id="synthetic-calculation" aria-labelledby="synthetic-calculation-title" className="scroll-mt-24 border-t border-slate-300 pt-9">
        <p className="journal-label">Reproducible synthetic calculation</p>
        <h2 id="synthetic-calculation-title" className="mt-3 text-2xl font-bold text-slate-950">Compare cost per operating hour.</h2>
        <p className="mt-4 text-sm leading-relaxed text-slate-700">This separate example uses the 24 fictional histories from the Reliability Lab, a planned replacement cost of £4,000 and a corrective cost of £16,000. It illustrates a cost-rate comparison; it does not reproduce the industrial cooler model or substantiate its reported 26.9% estimate.</p>
        <dl className="mt-6 divide-y divide-slate-200 rounded-xl border border-slate-300 bg-white px-5 text-sm">
          {[["Run to failure", `${gbp(reactive)} per 1,000 operating hours`], ["Age replacement at 5,250 h", `${gbp(planned)} per 1,000 operating hours`], ["Lowest grid-tested age-policy rate", `${gbp(optimum.rate)} per 1,000 operating hours at ${optimum.age.toLocaleString("en-GB")} h`]].map(([label, value]) => <div key={label} className="grid gap-2 py-4 sm:grid-cols-2"><dt className="font-bold text-slate-950">{label}</dt><dd className="text-slate-700">{value}</dd></div>)}
        </dl>
        <p className="mt-4 text-xs leading-relaxed text-slate-500">Fictional costs in GBP. Assumes as-new replacement and omits downtime, production losses, safety consequences and imperfect repair. The tested grid is 500–15,000 h in 250 h steps.</p>
        <Link href="/lab/reliability" className="mt-5 inline-flex text-sm font-bold text-orange-800 underline underline-offset-4">Inspect the data, assumptions and reproduction script →</Link>
      </section>
    );
  }
  return null;
}
