import type { Metadata } from "next";
import Link from "next/link";

import Footer from "@/components/ui/Footer";
import Navbar from "@/components/ui/Navbar";
import ProjectCard from "@/components/ui/ProjectCard";
import { disciplineLabels, projects, type DisciplineSlug } from "@/data/projects";

export const metadata: Metadata = {
  title: "Engineering Projects",
  description: "Evidence-led engineering case studies showing drawings and models, process choices, prototyping, testing and verification.",
  alternates: { canonical: "/projects" },
};

const groups: { slug: DisciplineSlug; description: string }[] = [
  { slug: "reliability", description: "Maintenance evidence, life data, condition information and equipment strategy." },
  { slug: "mechanical", description: "Design, calculations, field verification, plant interfaces and controlled delivery." },
  { slug: "mechatronics", description: "PLC sequencing, embedded control, instrumentation and multidisciplinary integration." },
];

const engineeringLoop = [
  { number: "01", title: "Define", detail: "Requirements, interfaces and constraints" },
  { number: "02", title: "Draw & model", detail: "Geometry, load paths and system behaviour" },
  { number: "03", title: "Choose", detail: "Materials, hardware and practical processes" },
  { number: "04", title: "Build", detail: "Prototype, integrate and make observable" },
  { number: "05", title: "Test & iterate", detail: "Compare evidence with expected behaviour" },
];

const thinkingPillars = [
  {
    number: "01",
    title: "Technical drawings & models",
    description: "Use CAD, P&IDs, system architecture and simulation to make interfaces, assumptions and load paths inspectable.",
    proof: [
      "Translate field or functional constraints into controlled geometry.",
      "Pair a drawing or model with the calculation and interface context behind it.",
    ],
    projects: [
      { href: "/projects/mechanical-modifications-field-verification", label: "Field-to-CAD modifications" },
      { href: "/projects/terminal-brownfield-modifications", label: "Brownfield P&ID logic" },
      { href: "/projects/stress-analysis-hand-fea", label: "Hand calculations vs FEA" },
    ],
  },
  {
    number: "02",
    title: "Material & process choices",
    description: "Explain why the geometry, joining, routing or fabrication approach fits the load, environment, access and maintenance constraints.",
    proof: [
      "Consider stiffness, access, fabrication and installation together.",
      "State material or joining choices only when the authored evidence supports them.",
    ],
    projects: [
      { href: "/projects/mechanical-modifications-field-verification", label: "Guards, fixtures & weld checks" },
      { href: "/projects/terminal-brownfield-modifications", label: "Routing, isolation & commissioning" },
    ],
  },
  {
    number: "03",
    title: "Prototyping & integration",
    description: "Move from subsystem logic to physical hardware, with enough instrumentation and visibility to separate mechanical, electrical and control faults.",
    proof: [
      "Integrate sensing, actuation, power and communication in stages.",
      "Use the prototype to expose interface problems before claiming performance.",
    ],
    projects: [
      { href: "/projects/tracked-vehicle-dual-mcu-control", label: "Dual-MCU tracked vehicle" },
      { href: "/projects/wire-winder-digital-twin", label: "Wire-winder prototype" },
      { href: "/projects/robotino-autonomous-route-following", label: "Robotino route system" },
    ],
  },
  {
    number: "04",
    title: "Testing & iteration",
    description: "Define what would count as evidence, compare expected and measured behaviour, then keep limitations visible when the test is qualitative.",
    proof: [
      "Use calculations, encoder data, state feedback or physical demonstrations.",
      "Separate proof of operation from calibrated accuracy or validated performance.",
    ],
    projects: [
      { href: "/projects/tracked-vehicle-dual-mcu-control", label: "Encoder calibration test" },
      { href: "/projects/stress-analysis-hand-fea", label: "Analytical/FEA comparison" },
      { href: "/projects/modular-production-cell-automation", label: "PLC station validation" },
    ],
  },
];

const selectedSlugs = ["maintenance-item-life-data-pipeline", "cbm-pm-route-improvement", "modular-production-cell-automation"];

export default function ProjectsPage() {
  const selected = selectedSlugs.flatMap((slug) => projects.find((p) => p.slug === slug) ?? []);
  return (
    <main id="main-content" className="min-h-screen">
      <Navbar />
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-[1200px] px-5 py-10 sm:px-8 sm:py-12">
          <p className="journal-label">Project portfolio</p>
          <h1 className="page-title mt-4 max-w-[24ch]">Engineering work, made visible.</h1>
          <p className="mt-5 max-w-3xl text-base leading-relaxed text-slate-700">Field investigations, maintenance decisions, mechanical design and working prototypes. Start with three selected cases or explore a discipline.</p>
          <nav aria-label="Project disciplines" className="mt-6 flex flex-wrap items-center gap-3">
            {groups.map((group) => <a key={group.slug} href={"#" + group.slug} className="inline-flex min-h-11 items-center rounded-full border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-800 hover:border-orange-700 hover:text-orange-800">{group.slug.charAt(0).toUpperCase() + group.slug.slice(1)}</a>)}
            <Link href="/lab/machinery" className="inline-flex min-h-11 items-center text-sm font-semibold text-orange-800 underline underline-offset-4">Rotating Equipment Lab →</Link>
            <a href="#engineering-thinking" className="inline-flex min-h-11 items-center text-sm font-semibold text-orange-800 underline underline-offset-4">Method ↓</a>
          </nav>
        </div>
      </header>
      <div className="mx-auto max-w-[1200px] px-5 py-10 sm:px-8 sm:py-12">
        <section id="selected-work" aria-labelledby="selected-work-title">
          <p className="journal-label">Start here</p>
          <h2 id="selected-work-title" className="section-title mt-3">Three selected projects.</h2>
          <div className="mt-7 grid gap-x-7 gap-y-10 md:grid-cols-2 lg:grid-cols-3">
            {selected.map((project) => <ProjectCard key={project.slug} project={project} />)}
          </div>
        </section>
        <div className="mt-14 space-y-14 border-t border-slate-300 pt-10 sm:mt-16 sm:space-y-16">
          {groups.map((group) => {
            const items = projects.filter((project) => project.disciplines.includes(group.slug));
            return (
              <section id={group.slug} key={group.slug} className="scroll-mt-28">
                <div className="mb-7 flex flex-wrap items-end justify-between gap-5 border-t border-slate-300 pt-7">
                  <div>
                    <p className="journal-label">Explore the collection</p>
                    <h2 className="section-title mt-3 text-slate-950">{disciplineLabels[group.slug]}</h2>
                    <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-600">{group.description}</p>
                  </div>
                  <Link href={"/disciplines/" + group.slug} className="inline-flex min-h-11 items-center text-sm font-semibold text-orange-800 underline underline-offset-4">Skills and evidence <span className="ml-2" aria-hidden="true">→</span></Link>
                </div>
                <div className="grid gap-x-7 gap-y-10 md:grid-cols-2 lg:grid-cols-3">
                  {items.map((project) => <ProjectCard key={group.slug + "-" + project.slug} project={project} />)}
                </div>
              </section>
            );
          })}
        </div>
        <section id="engineering-thinking" aria-labelledby="engineering-thinking-title" className="mt-16 scroll-mt-24 border-t border-slate-300 pt-10">
          <p className="journal-label">Engineering method</p>
          <h2 id="engineering-thinking-title" className="section-title mt-3">How I work through a problem.</h2>
          <details className="journal-disclosure mt-6 rounded-xl border border-slate-300 bg-white">
            <summary className="flex items-center justify-between gap-4 px-5 py-4 text-base font-semibold text-slate-950 sm:px-7"><span>Explore the design and verification process</span></summary>
            <div className="border-t border-slate-200 p-5 sm:p-7">
              <p className="max-w-3xl text-base leading-relaxed text-slate-700">The reasoning chain connects the operating constraint, the drawing or model, the implementation choice and the check that follows.</p>
              <ol aria-label="Engineering design and verification loop" className="mt-7 grid divide-y divide-slate-200 rounded-xl border border-slate-200 sm:grid-cols-2 lg:grid-cols-5 lg:divide-x lg:divide-y-0">
                {engineeringLoop.map((step) => <li key={step.title} className="p-5"><p className="font-mono text-xs font-semibold text-orange-800">{step.number}</p><h3 className="mt-2 font-bold">{step.title}</h3><p className="mt-2 text-sm leading-relaxed text-slate-600">{step.detail}</p></li>)}
              </ol>
              <div className="mt-8 grid gap-x-8 gap-y-7 md:grid-cols-2">
                {thinkingPillars.map((pillar) => <article key={pillar.title} className="border-t border-slate-200 pt-5">
                  <h3 className="text-xl font-bold tracking-tight text-slate-950">{pillar.title}</h3>
                  <p className="mt-3 text-sm leading-relaxed text-slate-700">{pillar.description}</p>
                  <ul className="mt-4 list-disc space-y-2 pl-5 text-sm leading-relaxed text-slate-600">{pillar.proof.map((item) => <li key={item}>{item}</li>)}</ul>
                  <div className="mt-4 flex flex-wrap gap-x-5 gap-y-3">{pillar.projects.map((project) => <Link key={project.href} href={project.href} className="text-sm font-semibold text-orange-800 underline underline-offset-4">{project.label} →</Link>)}</div>
                </article>)}
              </div>
              <p className="mt-7 border-l-2 border-orange-700 pl-4 text-sm leading-relaxed text-slate-600"><strong className="text-slate-950">Source note:</strong> confidential employer drawings are replaced by labeled public-safe reconstructions. Academic team work is attributed at team level; physical demonstrations are distinguished from calibrated performance tests.</p>
            </div>
          </details>
        </section>
      </div>
      <Footer />
    </main>
  );
}
