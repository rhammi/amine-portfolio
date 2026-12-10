import Link from "next/link";

const stages = [
  ["Standardise the maintenance language", "Use the maintenance-coding workstream to make symptoms and equipment groupings more consistent."],
  ["Prioritise the reliability drivers", "Identify recurring issues and high-MTTR downtime events, then select maintenance items for closer review."],
  ["Link SAP notifications to maintenance items", "Bring the notification history into the item-level review so each life record has an interpretable event context."],
  ["Apply defined F / S conditions", "Use the configured rules to classify failure (F) or suspension (S), then prepare the corresponding life histories."],
  ["Run Weibull maximum likelihood estimation", "Fit the failed and right-censored records to examine life behaviour and support maintenance review."],
];

const examples = [
  ["DEMO-F1", "Functional failure confirmed at the recorded operating age", "F · observed failure", "An event contributes a failure at its recorded life."],
  ["DEMO-S1", "Removed while still serviceable; age at removal is known", "S · right censored", "The component survived to that age; removal is not counted as failure."],
  ["DEMO-R1", "Equipment stopped; component failure and age are unclear", "Hold for review", "The example does not force an ambiguous notification into F or S."],
  ["DEMO-D1", "Two notifications refer to the same component episode", "Reconcile before fitting", "The example avoids counting one event twice."],
];

export default function MaintenanceLifePipeline() {
  return (
    <section id="life-data-pipeline" aria-labelledby="life-data-pipeline-title" className="scroll-mt-24 border-t border-slate-300 pt-9">
      <p className="journal-label">Candidate-described workflow</p>
      <h2 id="life-data-pipeline-title" className="mt-3 text-2xl font-bold text-slate-950">From mine maintenance coding to Weibull life data.</h2>
      <p className="mt-4 text-sm leading-relaxed text-slate-700">My work linked the maintenance-coding project to reliability-driver and high-MTTR analysis. I reviewed maintenance items and built a rule-based system that reads their SAP notifications, applies my defined failure or suspension conditions, and prepares the data for Weibull MLE.</p>
      <ol className="mt-6 divide-y divide-slate-200 rounded-xl border border-slate-300 bg-white px-5 sm:px-6">
        {stages.map(([label, text], index) => <li key={label} className="grid gap-2 py-5 sm:grid-cols-[2rem_1fr]"><span className="font-mono text-xs font-bold text-orange-700">{String(index + 1).padStart(2, "0")}</span><div><h3 className="text-sm font-bold text-slate-950">{label}</h3><p className="mt-2 text-sm leading-relaxed text-slate-700">{text}</p></div></li>)}
      </ol>
      <div className="mt-8 border-l-4 border-sky-700 bg-sky-50 p-5">
        <h3 className="font-bold text-slate-950">Illustrative classification examples</h3>
        <p className="mt-3 text-sm leading-relaxed text-slate-700">The fictional examples below explain the distinction between failure and suspension. They are not the actual notification text, production rules or output of the employer system. Review and reconciliation are shown as checks for the illustrative model; they are not evidence of a deployed validation control.</p>
      </div>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        {examples.map(([id, description, result, reason]) => <article key={id} className="rounded-xl border border-slate-300 bg-white p-5"><p className="font-mono text-xs text-slate-500">{id} · fictional</p><h4 className="mt-2 text-sm font-bold text-slate-950">{result}</h4><p className="mt-3 text-sm leading-relaxed text-slate-700">{description}</p><p className="mt-3 text-xs leading-relaxed text-slate-500">{reason}</p></article>)}
      </div>
      <p className="mt-5 text-sm"><a href="/evidence/illustrative-notification-classification.csv" download className="font-bold text-orange-800 underline underline-offset-4">Download fictional classification examples (CSV)</a></p>
      <details className="mt-6 rounded-xl border border-slate-300 bg-white p-5">
        <summary className="cursor-pointer text-sm font-bold text-slate-950">What must be checked before using the fitted model?</summary>
        <ul className="mt-4 list-disc space-y-3 pl-5 text-sm leading-relaxed text-slate-700">
          <li>F means a defined functional failure, not simply an open notification, a component change or high downtime.</li>
          <li>S requires a known surviving age. A preventive removal can still be informative censoring if the reason for removal is related to impending failure.</li>
          <li>Reconcile repeated notifications, installation dates, resets and maintenance-item identity before counting life episodes.</li>
          <li>Review classification against source evidence and assess whether operating duty, failure mechanisms or intervention policies create different populations.</li>
          <li>A Weibull fit describes the supplied life data. Task selection still needs the physical mechanism, consequences, practical detectability and an engineering review.</li>
        </ul>
      </details>
      <div className="mt-6 flex flex-wrap gap-x-6 gap-y-3 text-sm font-bold text-orange-800">
        <Link href="/projects/maintenance-data-standardisation" className="underline underline-offset-4">Related maintenance-coding work →</Link>
        <Link href="/lab/reliability" className="underline underline-offset-4">Test a separate synthetic Weibull model →</Link>
      </div>
    </section>
  );
}
