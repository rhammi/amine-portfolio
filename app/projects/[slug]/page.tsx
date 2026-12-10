import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import Footer from "@/components/ui/Footer";
import Navbar from "@/components/ui/Navbar";
import { disciplineLabels, projects } from "@/data/projects";
import ProjectInsights from "@/components/ui/ProjectInsights";
import VisualCredit from "@/components/ui/VisualCredit";
import ReliabilityCasework from "@/components/ui/ReliabilityCasework";
import { projectReading } from "@/data/project-reading";
import MaintenanceLifePipeline from "@/components/ui/MaintenanceLifePipeline";
import ResultEvidence from "@/components/ui/ResultEvidence";

type PageProps = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return projects.map((project) => ({ slug: project.slug }));
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const project = projects.find((item) => item.slug === slug);
  if (!project) return { title: "Project not found" };
  return {
    title: project.title,
    description: project.summary,
    alternates: { canonical: `/projects/${project.slug}` },
  };
}

export default async function ProjectDetailPage({ params }: PageProps) {
  const { slug } = await params;
  const project = projects.find((item) => item.slug === slug);
  if (!project && slug === "stm32-interrupt-control")
    redirect("/projects/tracked-vehicle-dual-mcu-control");
  if (!project) notFound();
  const reading = projectReading[project.slug];
  const stage = reading?.stage ?? project.status;

  const galleryOffset = project.gallery?.length ? 1 : 0;
  const methodNumber = formatSectionNumber(4 + galleryOffset);
  const judgementNumber = formatSectionNumber(5 + galleryOffset);
  const verificationNumber = formatSectionNumber(6 + galleryOffset);
  const videoNumber = formatSectionNumber(7 + galleryOffset);
  const outcomeNumber = formatSectionNumber(
    7 + galleryOffset + (project.video ? 1 : 0),
  );

  return (
    <main id="main-content" className="min-h-screen">
      <Navbar />
      <header className="bg-slate-950 text-white">
        <div className="mx-auto grid max-w-7xl gap-10 px-5 py-14 sm:px-8 sm:py-20 lg:grid-cols-[1fr_.85fr] lg:items-center">
          <div>
            <Link
              href="/projects"
              className="text-sm font-bold text-slate-300 hover:text-white"
            >
              ← All projects
            </Link>
            <div className="mt-8 flex flex-wrap gap-2 text-xs font-extrabold uppercase tracking-wide text-orange-400">
              <span>{project.source}</span>
              <span aria-hidden="true">·</span>
              <span>{project.organisation}</span>
              <span aria-hidden="true">·</span>
              <span>{project.period}</span>
            </div>
            <h1 className="mt-4 text-4xl font-black tracking-[-0.035em] sm:text-5xl lg:text-6xl">
              {project.title}
            </h1>
            <p className="mt-6 max-w-3xl text-lg leading-relaxed text-slate-300">
              {project.summary}
            </p>
            <div className="mt-7 flex flex-wrap gap-2">
              <span
                className={
                  project.status === "In progress"
                    ? "rounded-full bg-orange-700 px-3 py-1 text-sm font-bold text-white"
                    : "rounded-full bg-emerald-500/20 px-3 py-1 text-sm font-bold text-emerald-200"
                }
              >
                {stage}
              </span>
              {project.disciplines.map((discipline) => (
                <Link
                  key={discipline}
                  href={`/disciplines/${discipline}`}
                  className="rounded-full border border-white/20 px-3 py-1 text-sm font-semibold text-slate-200 hover:bg-white/10"
                >
                  {disciplineLabels[discipline]}
                </Link>
              ))}
            </div>
          </div>
          <figure className="overflow-hidden rounded-3xl border border-white/15 bg-white">
            <div className="group relative aspect-[16/9]">
              <Image
                src={project.visual}
                alt={project.visualAlt}
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 45vw"
                style={{ objectPosition: project.visualPosition }}
                className={project.visual.endsWith(".svg") ? "object-contain p-4" : "object-cover"}
              />
              {project.video ? (
                <a
                  href="#demonstration"
                  className="absolute inset-x-4 bottom-4 flex items-center justify-between gap-4 rounded-2xl border border-white/30 bg-slate-950/85 px-4 py-3 text-left text-sm font-extrabold text-white shadow-xl backdrop-blur transition hover:bg-slate-950"
                >
                  <span>Watch the physical demonstration</span>
                  <span className="font-mono text-xs text-orange-300">
                    {project.video.duration} ↓
                  </span>
                </a>
              ) : null}
            </div>
            <figcaption className="border-t border-slate-200 px-4 py-3 text-xs leading-relaxed text-slate-600">
              {project.visualCaption}
              {project.visualCredit ? <span className="mt-2 block"><VisualCredit project={project} /></span> : null}
            </figcaption>
          </figure>
        </div>
      </header>

      <div className="mx-auto grid max-w-7xl gap-10 px-5 py-14 sm:px-8 sm:py-20 lg:grid-cols-[1fr_18rem]">
        <article className="min-w-0 space-y-12">
          <section
            id="project-overview"
            className="rounded-xl border border-slate-300 bg-white p-6 sm:p-8"
            aria-labelledby="quick-read-title"
          >
            <p className="journal-label">
              Two-minute overview / {stage}
            </p>
            <h2
              id="quick-read-title"
              className="mt-3 text-2xl font-bold text-slate-950"
            >
              The engineering in brief.
            </h2>
            <dl className="mt-5 divide-y divide-slate-200 text-sm leading-relaxed">
              <div className="py-4">
                <dt className="font-bold text-slate-950">My contribution</dt>
                <dd className="mt-2 text-slate-700">{project.ownership}</dd>
              </div>
              <div className="py-4">
                <dt className="font-bold text-slate-950">{reading?.decisionTitle ?? "The key decision"}</dt>
                <dd className="mt-2 text-slate-700">{project.judgement}</dd>
              </div>
              <div className="py-4">
                <dt className="font-bold text-slate-950">
                  {reading?.outcomeTitle ?? "What the work supports"}
                </dt>
                <dd className="mt-2 text-slate-700">{project.outcome[0]}</dd>
              </div>
            </dl>
            {project.confidentiality ? (
              <p className="mt-4 border-t border-slate-200 pt-4 text-xs leading-relaxed text-slate-500">
                {project.confidentiality}
              </p>
            ) : null}
          </section>
          {project.slug === "maintenance-item-life-data-pipeline" ? <MaintenanceLifePipeline /> : null}
          <ReliabilityCasework slug={project.slug} />
          {project.slug === "maintenance-item-life-data-pipeline" ? <ResultEvidence ids={["repeat-failures", "pm-changes", "annual-efficiency"]} roleLevel /> : null}
          {project.slug === "cbm-pm-route-improvement" ? <ResultEvidence ids={["overdue-actions"]} /> : null}
          {project.slug === "dozer-fleet-rcm" ? <p className="text-sm leading-relaxed text-slate-600">The broader placement results in the CV have a separate <Link href="/projects/maintenance-item-life-data-pipeline#reported-results" className="font-semibold text-orange-800 underline underline-offset-4">scope and measurement note</Link>. They are not presented as outcomes of the 36-dozer study alone.</p> : null}
          <ProjectInsights slug={project.slug} />
          {project.gallery?.length ? (
            <section aria-labelledby="visual-evidence-title">
              <p className="journal-label">See the engineering</p>
              <h2 id="visual-evidence-title" className="mt-3 text-2xl font-bold">A closer look at the evidence.</h2>
              <div className="mt-6 grid gap-6 sm:grid-cols-2">
                {[...project.gallery].sort((a, b) => Number(a.src.endsWith(".svg")) - Number(b.src.endsWith(".svg"))).slice(0, 2).map((item) => (
                  <figure key={item.src} className="min-w-0 overflow-hidden rounded-xl border border-slate-200 bg-white">
                    <a href={item.src} target="_blank" rel="noreferrer" aria-label={`Inspect full-size figure: ${item.title}`} className="relative block aspect-[4/3] border-b border-slate-200">
                      <Image src={item.src} alt={item.alt} fill sizes="(max-width: 640px) 90vw, 400px" className={item.fit === "cover" ? "object-cover object-[center_65%]" : "object-contain p-4"} />
                      <span aria-hidden="true" className="absolute bottom-3 right-3 rounded bg-slate-950 px-2 py-1 text-xs text-white">Inspect ↗</span>
                    </a>
                    <figcaption className="p-5">
                      <p className="journal-label">{item.eyebrow}</p>
                      <h3 className="mt-2 font-bold">{item.title}</h3>
                      <p className="mt-3 text-xs leading-relaxed text-slate-600">{item.caption}</p>
                    </figcaption>
                  </figure>
                ))}
              </div>
            </section>
          ) : null}
          <details
            id="technical-investigation"
            className="group rounded-xl border border-slate-300 bg-white p-5 sm:p-8"
          >
            <summary className="cursor-pointer text-xl font-bold text-slate-950">
              <span className="ml-1">
                Read the full engineering investigation
              </span>
              <span className="mt-2 block text-sm font-normal text-slate-600">
                {project.source === "Professional" ? "Study context, reported methods, checks and limitations" : "Requirements, original evidence, method, verification and limitations"}
              </span>
            </summary>
            <div className="mt-8 space-y-12">
              <CaseSection number="01" title="Context & problem">
                <p>{project.context}</p>
                <p className="mt-4 font-semibold text-slate-900">
                  {project.challenge}
                </p>
                {project.highlights ? (
                  <dl className="mt-7 grid gap-px overflow-hidden rounded-2xl border border-slate-200 bg-slate-200 sm:grid-cols-2">
                    {project.highlights.map((item) => (
                      <div key={item.label} className="bg-white p-5">
                        <dt className="text-xs font-extrabold uppercase tracking-[0.14em] text-orange-700">
                          {item.label}
                        </dt>
                        <dd className="mt-2 text-sm font-semibold leading-relaxed text-slate-900">
                          {item.value}
                        </dd>
                      </div>
                    ))}
                  </dl>
                ) : null}
              </CaseSection>

              <CaseSection number="02" title="My role & ownership">
                <p>{project.ownership}</p>
              </CaseSection>

              <CaseSection number="03" title="Constraints">
                <BulletList items={project.constraints} />
              </CaseSection>

              {project.gallery?.length ? (
                <CaseSection
                  id="engineering-evidence"
                  number="04"
                  title="Engineering evidence, decoded"
                >
                  <p className="max-w-3xl text-base leading-relaxed text-slate-600">
                    Original project artefacts and physical evidence are paired
                    with an English engineering explanation of what each visual
                    establishes.
                  </p>
                  <div className="mt-8 space-y-8">
                    {project.gallery.map((item, index) => (
                      <figure
                        key={item.src}
                        className="grid overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm lg:grid-cols-[1.08fr_.92fr] lg:items-stretch"
                      >
                        <div
                          className={`${index % 2 ? "lg:order-2" : ""} border-b border-slate-200 bg-slate-50 p-3 lg:border-b-0 ${index % 2 ? "lg:border-l" : "lg:border-r"}`}
                        >
                          <div
                            className={`relative overflow-hidden rounded-2xl bg-white ${galleryAspectClasses[item.aspect ?? "wide"]}`}
                          >
                            <a
                              href={item.src}
                              target="_blank"
                              rel="noreferrer"
                              className="absolute inset-0"
                              aria-label={`Open full-size visual: ${item.title}`}
                            >
                              <Image
                                src={item.src}
                                alt={item.alt}
                                fill
                                sizes="(max-width: 1024px) 100vw, 52vw"
                                className={
                                  item.fit === "cover"
                                    ? "object-cover transition duration-500 hover:scale-[1.02]"
                                    : "object-contain p-3 transition duration-500 hover:scale-[1.02] sm:p-5"
                                }
                              />
                            </a>
                          </div>
                        </div>
                        <figcaption
                          className={`${index % 2 ? "lg:order-1" : ""} flex flex-col justify-center p-6 sm:p-8`}
                        >
                          <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-orange-700">
                            {item.eyebrow}
                          </p>
                          <h3 className="mt-3 text-2xl font-black tracking-tight text-slate-950">
                            {item.title}
                          </h3>
                          <p className="mt-4 text-sm leading-relaxed text-slate-700">
                            {item.description}
                          </p>
                          {item.details?.length ? (
                            <BulletList items={item.details} compact />
                          ) : null}
                          <p className="mt-6 border-t border-slate-200 pt-4 text-xs leading-relaxed text-slate-500">
                            {item.caption}{" "}
                            <a
                              href={item.src}
                              target="_blank"
                              rel="noreferrer"
                              className="ml-1 font-extrabold text-slate-700 underline decoration-slate-300 underline-offset-4 hover:text-orange-700"
                            >
                              Open full size ↗
                            </a>
                          </p>
                        </figcaption>
                      </figure>
                    ))}
                  </div>
                </CaseSection>
              ) : null}

              <CaseSection number={methodNumber} title="Method">
                <ol className="mt-6 grid gap-4 sm:grid-cols-2">
                  {project.method.map((item, index) => (
                    <li
                      key={item}
                      className="rounded-2xl border border-slate-200 bg-white p-5"
                    >
                      <span className="font-mono text-xs font-bold text-orange-700">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                      <p className="mt-3 text-sm leading-relaxed text-slate-700">
                        {item}
                      </p>
                    </li>
                  ))}
                </ol>
              </CaseSection>

              <CaseSection
                number={judgementNumber}
                title={reading?.decisionTitle ?? "Engineering judgement"}
              >
                <blockquote className="border-l-4 border-orange-500 bg-orange-50 px-5 py-4 text-lg font-semibold leading-relaxed text-slate-900">
                  {project.judgement}
                </blockquote>
              </CaseSection>

              <CaseSection number={verificationNumber} title={reading?.validationTitle ?? (project.source === "Professional" ? "Checks reported in the study" : "Verification")}>
                <BulletList items={project.verification} />
              </CaseSection>

              {project.video ? (
                <CaseSection
                  id="demonstration"
                  number={videoNumber}
                  title="Physical demonstration"
                >
                  <div
                    className={`grid gap-7 overflow-hidden rounded-3xl bg-slate-950 p-4 text-white sm:p-6 lg:items-center ${project.video.aspect === "landscape" ? "lg:grid-cols-[minmax(25rem,1.15fr)_.85fr]" : "lg:grid-cols-[minmax(17rem,.72fr)_1fr]"}`}
                  >
                    <div className="overflow-hidden rounded-2xl border border-white/15 bg-black shadow-2xl">
                      <video
                        controls
                        playsInline
                        preload="metadata"
                        poster={project.video.poster}
                        aria-label={project.video.title}
                        aria-describedby="project-video-description"
                        className={
                          project.video.aspect === "landscape"
                            ? "mx-auto aspect-video max-h-[32rem] w-full object-contain"
                            : "mx-auto aspect-[9/16] max-h-[42rem] w-full object-contain"
                        }
                      >
                        <source src={project.video.src} type="video/mp4" />
                        <a href={project.video.src}>
                          Open the project demonstration video
                        </a>
                      </video>
                    </div>
                    <div className="p-2 sm:p-4">
                      <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-orange-400">
                        Laboratory evidence · {project.video.duration}
                      </p>
                      <h3 className="mt-3 text-2xl font-black tracking-tight">
                        {project.video.title}
                      </h3>
                      <p
                        id="project-video-description"
                        className="mt-4 leading-relaxed text-slate-300"
                      >
                        {project.video.description}
                      </p>
                      <p className="mt-6 text-sm font-extrabold text-white">
                        What this footage shows
                      </p>
                      <ul className="mt-3 space-y-3 text-sm leading-relaxed text-slate-300">
                        {project.video.watchFor.map((item) => (
                          <li key={item} className="flex gap-3">
                            <span
                              aria-hidden="true"
                              className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-orange-400"
                            />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                      <p className="mt-6 border-t border-white/15 pt-4 text-xs leading-relaxed text-slate-400">
                        {project.video.caption}
                      </p>
                    </div>
                  </div>
                </CaseSection>
              ) : null}

              <CaseSection number={outcomeNumber} title="Outcome & limits">
                <BulletList items={project.outcome} />
                <p className="mt-6 rounded-2xl bg-slate-100 p-5 text-sm leading-relaxed text-slate-700">
                  <strong className="text-slate-950">Learning:</strong>{" "}
                  {project.learning}
                </p>
              </CaseSection>

            </div>
          </details>
          <section className="border-t border-slate-300 pt-6">
            <p className="journal-label">Technical discussion</p>
            <h2 className="mt-3 text-2xl font-bold text-slate-950">
              {reading?.discussionTitle ?? "What would you challenge first?"}
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-700">
              {reading?.discussion ?? "Which assumption would you verify on the physical system? What evidence would change the selected approach? I would be happy to discuss the reasoning and my contribution in an interview."}
            </p>
            <a
              href={`mailto:aminecana@hotmail.com?subject=${encodeURIComponent("Engineering discussion: " + project.title)}`}
              className="journal-button journal-button-accent mt-5"
            >
              Discuss this project ↗
            </a>
          </section>
        </article>

        <aside className="lg:sticky lg:top-28 lg:self-start">
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-orange-700">
              Tools & methods
            </p>
            <nav
              aria-label="Case study reading options"
              className="my-5 flex flex-col gap-3 text-sm font-bold text-slate-700"
            >
              <a href="#project-overview" className="hover:text-orange-800">
                Two-minute overview ↓
              </a>
              <a
                href="#technical-investigation"
                className="hover:text-orange-800"
              >
                Engineering investigation ↓
              </a>
              {project.video ? (
                <a href="#demonstration" className="hover:text-orange-800">
                  Physical demonstration ↓
                </a>
              ) : null}
            </nav>
            <ul className="mt-5 flex flex-wrap gap-2">
              {project.skills.map((skill) => (
                <li
                  key={skill}
                  className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700"
                >
                  {skill}
                </li>
              ))}
            </ul>
            <Link
              href="/projects"
              className="mt-7 inline-flex text-sm font-extrabold text-slate-950 hover:text-orange-700"
            >
              Browse all projects{" "}
              <span className="ml-1" aria-hidden="true">
                →
              </span>
            </Link>
          </div>
        </aside>
      </div>
      <Footer />
    </main>
  );
}

function CaseSection({
  number,
  title,
  children,
  id,
}: {
  number: string;
  title: string;
  children: React.ReactNode;
  id?: string;
}) {
  return (
    <section id={id} className="scroll-mt-28 border-t border-slate-300 pt-6">
      <p className="font-mono text-xs font-bold text-orange-700">{number}</p>
      <h2 className="mt-2 text-3xl font-black tracking-tight text-slate-950">
        {title}
      </h2>
      <div className="mt-5 leading-relaxed text-slate-700">{children}</div>
    </section>
  );
}

const galleryAspectClasses = {
  wide: "aspect-[16/10]",
  standard: "aspect-[4/3]",
  portrait: "aspect-[4/5]",
};

function formatSectionNumber(value: number) {
  return String(value).padStart(2, "0");
}

function BulletList({
  items,
  compact = false,
}: {
  items: string[];
  compact?: boolean;
}) {
  return (
    <ul className={`${compact ? "mt-5 space-y-2 text-sm" : "mt-5 space-y-3"}`}>
      {items.map((item) => (
        <li key={item} className="flex gap-3">
          <span
            aria-hidden="true"
            className={`${compact ? "mt-2 h-1.5 w-1.5" : "mt-2 h-2 w-2"} shrink-0 rounded-full bg-orange-700`}
          />
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}
