import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import Navbar from "@/components/ui/Navbar";
import Footer from "@/components/ui/Footer";
import ProjectCard from "@/components/ui/ProjectCard";
import {
  recruiterPaths,
  recruiterPathBySlug,
  type RecruiterPath,
} from "@/data/recruiter-paths";
import { projects } from "@/data/projects";
import { pathwayVisuals } from "@/data/pathway-visuals";
import VisualCredit from "@/components/ui/VisualCredit";
import { reliabilityResults, type ReliabilityResultId } from "@/data/reliability-results";

type Props = { params: Promise<{ slug: string }> };
export function generateStaticParams() {
  return recruiterPaths.map((x) => ({ slug: x.slug }));
}
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const page = recruiterPathBySlug[slug as RecruiterPath["slug"]];
  if (!page) return { title: "Engineering evidence" };
  return {
    title: page.eyebrow + " | For Recruiters",
    description: page.proposition,
    alternates: { canonical: "/for/" + slug },
  };
}

export default async function RecruiterRolePage({ params }: Props) {
  const { slug } = await params;
  const path = recruiterPathBySlug[slug as RecruiterPath["slug"]];
  if (!path) notFound();
  const visual = pathwayVisuals[path.slug];
  const items = path.projectSlugs
    .map((id) => projects.find((x) => x.slug === id))
    .filter((x): x is NonNullable<typeof x> => Boolean(x));
  return (
    <main id="main-content" className="min-h-screen">
      <Navbar />
      <header className="bg-slate-950 text-white">
        <div className="mx-auto grid max-w-[1200px] items-center gap-8 px-5 py-8 sm:px-8 sm:py-12 lg:grid-cols-[1.15fr_.85fr]">
          <div>
          <Link
            href="/for"
            className="text-sm font-bold text-slate-300 hover:text-white"
          >
            ← Three engineering pathways
          </Link>
          <p className="mt-6 text-xs font-bold uppercase tracking-[0.2em] text-orange-400">
            {path.eyebrow}
          </p>
          <h1 className="page-title mt-4 max-w-5xl font-bold tracking-[-0.04em]">
            {path.title}
          </h1>
          <p className="mt-5 max-w-4xl text-base leading-relaxed text-slate-300">
            {path.proposition}
          </p>
          <p className="mt-5 text-sm font-semibold text-slate-100">
            Amine Rhammi · BEng Mechanical Engineering (Mechatronics) · Expected
            April 2027
          </p>
          {slug === "reliability" ? (
            <>
              <p className="mt-4 text-sm leading-relaxed text-slate-300">Open to opportunities in Canada and the UK.</p>
              <div className="journal-actions mt-6">
                <a href="#role-case-studies" className="journal-button journal-button-accent">Explore two case studies ↓</a>
                <a href="/resume.pdf" download="Amine_Rhammi_Engineering_CV.pdf" className="journal-button border border-white/40 hover:bg-white/10 journal-button-light">Download CV ↓</a>
                <a href="mailto:aminecana@hotmail.com?subject=Reliability%20engineering%20opportunity" className="journal-button border border-white/40 hover:bg-white/10 journal-button-light">Contact Amine ↗</a>
              </div>
            </>
          ) : null}
          </div>
          <figure className="hidden overflow-hidden rounded-xl border border-white/20 bg-[#14243a] md:block">
            <Link href={visual.href} className={`relative block aspect-[4/3] ${visual.diagram ? "bg-white" : ""}`} aria-label={visual.caption}>
              <Image src={visual.src} alt={visual.alt} fill priority sizes="(max-width: 1024px) 90vw, 520px" className={visual.diagram ? "object-contain p-4" : "object-cover"} />
              <span aria-hidden="true" className="absolute bottom-4 right-4 rounded-md bg-slate-950 px-3 py-2 text-sm font-bold text-white">Read case study ↗</span>
            </Link>
            <figcaption className="px-5 py-4 text-xs leading-relaxed text-slate-200">
              {visual.caption}
              {path.slug !== "mechatronics" ? <span className="mt-2 block text-xs text-slate-300"><VisualCredit project={projects.find((project) => project.slug === (path.slug === "reliability" ? "dozer-fleet-rcm" : "terminal-brownfield-modifications"))!} /></span> : null}
            </figcaption>
          </figure>
        </div>
      </header>
      <div className="mx-auto max-w-[1200px] px-5 py-14 sm:px-8 sm:py-20">
        <section id="role-case-studies" className="mb-12 scroll-mt-24 border-b border-slate-300 pb-10">
          <h2 className="section-title font-bold text-slate-950">
            {slug === "reliability" ? "Two case studies to start with." : "The work behind the methods"}
          </h2>
          <p className="mt-4 max-w-3xl text-slate-700">
            {slug === "reliability" ? "One follows SAP notification history into a life-data model; the other follows condition-monitoring findings into maintenance actions. Both distinguish candidate-reported work from illustrative public examples." : "Open a case study for context, role and ownership, methods, checks and results. Professional summaries and original academic team work are identified separately."}
          </p>
          <div className="mt-8 grid gap-5 md:grid-cols-2">
            {items.map((item) => (
              <ProjectCard key={item.slug} project={item} />
            ))}
          </div>
          {slug === "reliability" ? <div className="mt-7 border-t border-slate-200 pt-5"><h3 className="text-sm font-bold text-slate-950">More reliability work</h3><div className="mt-3 flex flex-wrap gap-x-6 gap-y-3 text-sm font-semibold text-orange-800"><Link href="/projects/dozer-fleet-rcm" className="underline underline-offset-4">Dozer RCM decision worksheet →</Link><Link href="/projects/component-life-economics" className="underline underline-offset-4">Component-life economics →</Link><Link href="/projects/maintenance-data-standardisation" className="underline underline-offset-4">Maintenance coding →</Link><Link href="/projects/oem-support-assessment" className="underline underline-offset-4">OEM support assessment →</Link></div></div> : null}
        </section>
        <section className="grid gap-6 lg:grid-cols-[.85fr_1.15fr]">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-orange-700">
              Engineering judgement
            </p>
            <h2 className="section-title mt-4 font-bold text-slate-950">
              {path.question}
            </h2>
          </div>
          <p className="max-w-3xl text-lg leading-relaxed text-slate-700">
            {path.answer}
          </p>
        </section>
        <section className="mt-14 grid gap-5 md:grid-cols-3">
          {path.strengths.map((s, i) => (
            <article
              key={s.label}
              className="rounded-xl border border-slate-200 bg-white p-6"
            >
              <p className="font-mono text-xs font-bold text-orange-700">
                0{i + 1}
              </p>
              <h3 className="mt-4 text-xl font-bold text-slate-950">
                {s.label}
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-slate-700">
                {s.detail}
              </p>
            </article>
          ))}
        </section>
        <section className="mt-20 border-t border-slate-300 pt-10">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-orange-700">
            Selected work history
          </p>
          <h2 className="section-title mt-3 font-bold text-slate-950">
            What I can speak to in an interview
          </h2>
          <ul className="mt-7 grid gap-4 lg:grid-cols-3">
            {path.evidence.map((item) => (
              <li
                key={item}
                className="rounded-xl bg-slate-100 p-6 text-sm leading-relaxed text-slate-800"
              >
                {item}
              </li>
            ))}
          </ul>
        </section>
        {slug === "reliability" ? (
          <section className="mt-16 border-t border-slate-300 pt-10" aria-labelledby="role-results-title">
            <p className="journal-label">CV-reported role results</p>
            <h2 id="role-results-title" className="section-title mt-3 font-bold text-slate-950">Results with their scope attached.</h2>
            <p className="mt-4 max-w-3xl text-sm leading-relaxed text-slate-700">Each figure links to its reported contribution, implementation status and measurement limitations. Fictional worked examples explain the arithmetic separately from company results.</p>
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              {(["repeat-failures", "pm-changes", "annual-efficiency", "overdue-actions"] as ReliabilityResultId[]).map((id) => {
                const result = reliabilityResults[id];
                const projectSlug = id === "overdue-actions" ? "cbm-pm-route-improvement" : "maintenance-item-life-data-pipeline";
                return <Link key={id} href={`/projects/${projectSlug}#result-${id}`} className="rounded-xl border border-slate-300 bg-white p-5 transition hover:border-orange-700"><span className="text-2xl font-bold text-orange-800">{result.value}</span><h3 className="mt-2 text-sm font-bold text-slate-950">{result.title}</h3><p className="mt-3 text-xs leading-relaxed text-slate-500">{id === "annual-efficiency" ? "Potential estimate · not realised savings" : id === "pm-changes" ? "Recommended changes · implementation tracked separately" : "Candidate-reported outcome · inspect measurement scope"}</p><span className="mt-4 inline-block text-sm font-bold text-slate-800">Read the scope note →</span></Link>;
              })}
            </div>
          </section>
        ) : null}

        {slug === "reliability" ? (
          <section className="mt-16 rounded-xl bg-slate-950 p-7 text-white sm:p-10">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-orange-400">
              Interactive engineering model
            </p>
            <h2 className="section-title mt-4 font-bold">
              Reliability Evidence Lab
            </h2>
            <p className="mt-4 max-w-3xl leading-relaxed text-slate-300">
              {path.closing}
            </p>
            <Link
              href="/lab/reliability"
              className="journal-button mt-6 inline-flex rounded-md bg-orange-700 px-5 py-3 text-sm font-bold text-white journal-button-accent"
            >
              Challenge the model →
            </Link>
          </section>
        ) : (
          <p className="mt-10 max-w-3xl text-sm leading-relaxed text-slate-600">
            {path.closing}
          </p>
        )}
        <Link className="mt-7 inline-block text-sm font-bold text-orange-800 underline underline-offset-4" href={slug === "mechatronics" ? "/lab/machinery#pid" : slug === "mechanical" ? "/lab/machinery#operating-point" : "/lab/machinery#clearance"}>
          {slug === "mechatronics" ? "Simulate a PID response" : slug === "mechanical" ? "Find a pump operating point" : "Explore a clearance wear trend"} in the Rotating Equipment Lab →
        </Link>
        <section className="mt-16 rounded-xl bg-orange-700 p-7 text-white sm:p-10">
          <h2 className="section-title font-bold">
            A useful conversation starts with a real engineering problem.
          </h2>
          <p className="mt-4 max-w-3xl text-orange-50">
            Open to graduate and early-career engineering opportunities in Canada
            and the UK. Contact me to discuss the equipment, maintenance problem
            or engineering work your team needs help with.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <a
              className="journal-button rounded-md bg-white px-5 py-3 text-sm font-bold text-slate-950 journal-button-outline"
              href={
                "mailto:aminecana@hotmail.com?subject=" +
                encodeURIComponent(path.eyebrow + " — engineering opportunity")
              }
            >
              Contact me
            </a>
            <a
              href="/resume.pdf" download="Amine_Rhammi_Engineering_CV.pdf"
              className="journal-button rounded-md border border-white/60 px-5 py-3 text-sm font-bold text-white journal-button-light"
            >
              Download CV
            </a>
          </div>
        </section>
      </div>
      <Footer />
    </main>
  );
}
