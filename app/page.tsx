import Image from "next/image";
import Link from "next/link";
import CompanyLogoStrip from "@/components/ui/CompanyLogoStrip";
import EvidenceShelf, {
  type EvidenceCard,
} from "@/components/ui/EvidenceShelf";
import Footer from "@/components/ui/Footer";
import HeroHeader from "@/components/ui/HeroHeader";
import EngineeringPathways from "@/components/ui/EngineeringPathways";
import LabPreview from "@/components/ui/LabPreview";
import Navbar from "@/components/ui/Navbar";
import ArtefactStrip from "@/components/ui/ArtefactStrip";
import { projects } from "@/data/projects";
const featuredSlugs = [
  "maintenance-item-life-data-pipeline",
  "cbm-pm-route-improvement",
  "modular-production-cell-automation",
];
export default function Home() {
  const selected: EvidenceCard[] = featuredSlugs.flatMap((slug) => {
    const p = projects.find((item) => item.slug === slug);
    return p
      ? [
          {
            slug: p.slug,
            title: p.title,
            organisation: p.organisation,
            period: p.period,
            source: p.source,
            disciplines: p.disciplines,
            summary: p.summary,
            visual: p.visual,
            visualAlt: p.visualAlt,
            visualPosition: p.visualPosition,
            visualCredit: p.visualCredit,
            visualCaption: p.visualCaption,
            hasVideo: Boolean(p.video),
          },
        ]
      : [];
  });
  return (
    <main id="main-content" className="min-h-screen">
      <Navbar />
      <HeroHeader />
      <div className="mx-auto max-w-[1200px] px-5 sm:px-8">
        <section
          id="featured-evidence"
          className="scroll-mt-24 py-10 sm:py-12"
          aria-labelledby="featured-title"
        >
          <div className="flex flex-wrap items-end justify-between gap-5">
            <div>
              <p className="journal-label">
                01 / Featured engineering evidence
              </p>
              <h2
                id="featured-title"
                className="section-title mt-3 font-bold tracking-tight text-slate-950"
              >
                Selected engineering work.
              </h2>
            </div>
            <Link
              href="/projects"
              className="text-sm font-bold text-orange-800 underline underline-offset-4"
            >
              All case studies ↗
            </Link>
          </div>
          <EvidenceShelf projects={selected} />
        </section>
        <section className="mb-10 flex flex-wrap items-center justify-between gap-5 rounded-xl border border-slate-300 bg-white p-6 sm:p-8" aria-labelledby="machinery-title">
          <div>
            <p className="journal-label">Interactive calculations</p>
            <h2 className="section-title mt-2" id="machinery-title">Rotating Equipment Lab</h2>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-slate-600">
              Trace a change in clearance, check a seal pressure margin or compare
              two pump speeds. Each example shows the calculation and its limits.
            </p>
          </div>
          <div>
            <Link className="journal-button journal-button-accent" href="/lab/machinery">Explore the calculators →</Link>
            <div className="mt-3 flex flex-wrap gap-4 text-sm font-bold text-orange-800">
              <Link href="/lab/machinery#balance">Rotor balancing ↗</Link>
              <Link href="/lab/machinery#belt">Fin-fan belts ↗</Link>
            </div>
          </div>
        </section>
        <EngineeringPathways />
        <ArtefactStrip />
        <LabPreview />
        <CompanyLogoStrip />
        <section
          className="grid gap-10 border-y border-slate-300 py-12 sm:py-16 lg:grid-cols-[.8fr_1.2fr]"
          aria-labelledby="approach-title"
        >
          <div>
            <p className="journal-label">03 / How I work</p>
            <h2
              id="approach-title"
              className="section-title mt-3 font-bold tracking-tight"
            >
              Start with the machine.
              <br />
              Keep the reasoning visible.
            </h2>
            <p className="mt-5 text-base leading-relaxed text-slate-600">
              I enjoy the point where a drawing, a maintenance record or a
              sensor signal has to stand up to what the equipment actually does.
            </p>
            <Link
              href="/projects#engineering-thinking"
              className="mt-5 inline-block text-sm font-bold text-orange-800 underline underline-offset-4"
            >
              Drawings, choices, prototypes and tests ↗
            </Link>
          </div>
          <ol className="divide-y divide-slate-300 border-y border-slate-300">
            {[
              [
                "Understand the operating problem",
                "Check the equipment, the interfaces and the people who operate and maintain it.",
              ],
              [
                "Compare the engineering options",
                "Connect the calculation, design choice or control sequence to a physical constraint.",
              ],
              [
                "Test what the evidence supports",
                "Show the result, the individual contribution and the questions still open.",
              ],
            ].map(([title, body], index) => (
              <li key={title} className="grid grid-cols-[2rem_1fr] gap-3 py-6">
                <span className="font-mono text-xs text-orange-800">
                  0{index + 1}
                </span>
                <div>
                  <h3 className="font-bold text-slate-950">{title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">
                    {body}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </section>
        <section
          className="grid gap-8 py-12 sm:py-16 md:grid-cols-[22rem_1fr] md:items-center"
          aria-labelledby="person-title"
        >
          <div className="grid max-w-[22rem] grid-cols-2 gap-3">
            <Link
              href="/experience"
              className="relative aspect-[3/4] overflow-hidden rounded-lg"
            >
              <Image
                src="/profile/amine-industrial-field.jpg"
                alt="Amine wearing protective equipment at an industrial site"
                fill
                sizes="(max-width: 768px) 42vw, 170px"
                className="object-cover object-[center_25%]"
              />
            </Link>
            <Link
              href="/lifesaving"
              className="relative mt-5 aspect-[3/4] overflow-hidden rounded-lg"
            >
              <Image
                src="/profile/amine-lifesaving.png"
                alt="Amine with rescue equipment beside the water"
                fill
                sizes="(max-width: 768px) 42vw, 170px"
                className="object-cover"
              />
            </Link>
          </div>
          <div>
            <p className="journal-label">04 / The person behind the work</p>
            <h2
              id="person-title"
              className="section-title mt-3 font-bold tracking-tight"
            >
              An industrial placement. A laboratory. A team to lead.
            </h2>
            <p className="mt-4 max-w-3xl leading-relaxed text-slate-600">
              My experience spans Imperial Oil, Valero, Kruger, Rio Tinto and
              Soucy, alongside hands-on university projects and years of aquatic
              safety and lifeguard instruction. Each asks for clear
              communication, practical judgement and responsibility for the next
              step.
            </p>
            <div className="mt-5 flex flex-wrap gap-x-6 gap-y-3 text-sm font-bold text-orange-800">
              <Link href="/experience">Six industrial placements ↗</Link>
              <Link href="/lifesaving">Leadership & lifesaving ↗</Link>
              <Link href="/education">Education ↗</Link>
            </div>
          </div>
        </section>
        <section
          className="mb-14 rounded-xl bg-[#14243a] p-7 text-white sm:p-10"
          aria-labelledby="contact-title"
        >
          <p className="font-mono text-xs uppercase tracking-[.14em] text-orange-200">
            Expected graduation / April 2027
          </p>
          <h2
            id="contact-title"
            className="section-title mt-4 max-w-3xl font-bold tracking-tight"
          >
            Let’s talk about the engineering your team needs.
          </h2>
          <p className="mt-4 max-w-3xl leading-relaxed text-slate-300">
            Open to graduate and early-career engineering opportunities in Canada
            and the UK. Let’s discuss the equipment and maintenance problems your
            team is working on.
          </p>
          <div className="journal-actions mt-6">
            <a
              href="mailto:aminecana@hotmail.com"
              className="journal-button journal-button-accent"
            >
              Email Amine ↗
            </a>
            <Link
              href="/about#contact"
              className="journal-button border border-white/40 hover:bg-white/10 journal-button-light"
            >
              Contact details
            </Link>
            <a
              href="/resume.pdf" download="Amine_Rhammi_Engineering_CV.pdf"
              className="journal-button border border-white/40 hover:bg-white/10 journal-button-light"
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
