import { reliabilityResults, type ReliabilityResultId } from "@/data/reliability-results";

export default function ResultEvidence({ ids, roleLevel = false }: { ids: ReliabilityResultId[]; roleLevel?: boolean }) {
  return (
    <section id="reported-results" aria-labelledby="reported-results-title" className="scroll-mt-24 border-t border-slate-300 pt-9">
      <p className="journal-label">Reported results & measurement scope</p>
      <h2 id="reported-results-title" className="mt-3 text-2xl font-bold text-slate-950">What the figures represent.</h2>
      <p className="mt-4 text-sm leading-relaxed text-slate-700">The figures below are candidate-reported in the <a href="/resume.pdf" download="Amine_Rhammi_Engineering_CV.pdf" className="font-semibold underline underline-offset-4">downloadable CV</a>. {roleLevel ? "They describe the broader Imperial Oil / ExxonMobil placement and are not attributed solely to this project. " : ""}The public summary identifies their scope and limitations. The fictional examples explain measurement and arithmetic; they are separate from the reported results and do not independently verify them.</p>
      <div className="mt-6 grid gap-5">
        {ids.map((id) => {
          const result = reliabilityResults[id];
          return (
            <article key={id} id={`result-${id}`} className="scroll-mt-24 rounded-xl border border-slate-300 bg-white p-5 sm:p-6">
              <p className="text-xs font-bold uppercase tracking-wide text-slate-500">CV-reported · {result.employer}</p>
              <h3 className="mt-3 text-xl font-bold text-slate-950"><span className="mr-2 text-orange-800">{result.value}</span>{result.title}</h3>
              <p className="mt-3 text-sm leading-relaxed text-slate-700">{result.status}</p>
              <details className="mt-5 border-t border-slate-200 pt-4">
                <summary className="cursor-pointer text-sm font-bold text-slate-950">Inspect scope, contribution and illustrative comparison</summary>
                <dl className="mt-4 divide-y divide-slate-200 text-sm leading-relaxed">
                  {[["Reported equipment / population", result.population], ["Measurement period", result.period], ["Published baseline and comparison", result.baseline], ["My reported contribution", result.contribution], ["Limitations", result.limitation]].map(([label, value]) => <div key={label} className="grid gap-2 py-3 sm:grid-cols-[11rem_1fr]"><dt className="font-semibold text-slate-950">{label}</dt><dd className="text-slate-700">{value}</dd></div>)}
                </dl>
                <div className="mt-5 border-l-4 border-sky-700 bg-sky-50 p-4 sm:p-5">
                  <h4 className="font-bold text-slate-950">Fictional worked example · not company evidence</h4>
                  <p className="mt-3 text-sm leading-relaxed text-slate-700">{result.example.scope}</p>
                  <p className="mt-3 text-sm leading-relaxed text-slate-700">{result.example.comparison}</p>
                  <p className="mt-3 text-sm font-bold leading-relaxed text-slate-950">{result.example.calculation}</p>
                  <p className="mt-3 text-xs leading-relaxed text-slate-600">{result.example.interpretation}</p>
                </div>
              </details>
            </article>
          );
        })}
      </div>
    </section>
  );
}
