import type { Metadata } from "next";
import Image from "next/image";
import ExxonMobilTraining from "@/components/ui/ExxonMobilTraining";
import ExperienceTimeline from "@/components/ui/ExperienceTimeline";
import Footer from "@/components/ui/Footer";
import Navbar from "@/components/ui/Navbar";

export const metadata: Metadata = {
  title: "Engineering Experience",
  description: "Six industrial placements across mining, oil and gas, pulp and paper, metallurgy and manufacturing.",
  alternates: { canonical: "/experience" },
};

export default function ExperiencePage() {
  return (
    <main id="main-content" className="min-h-screen">
      <Navbar />
      <header className="journal-hero text-white">
        <div className="mx-auto grid max-w-[1200px] items-center gap-7 px-5 py-8 sm:px-8 sm:py-12 md:grid-cols-[1.4fr_.6fr] md:gap-12">
          <div>
            <p className="journal-label journal-label-light">Six industrial placements</p>
            <h1 className="page-title mt-4">Engineering experience.</h1>
            <p className="mt-5 max-w-2xl text-base leading-relaxed text-slate-200">
              Field investigation, maintenance analysis and mechanical design
              across mining, refining, pulp and paper, metallurgy and manufacturing.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-4">
              <a href="#industrial-placements" className="journal-button journal-button-accent">Explore the placements <span aria-hidden="true">↓</span></a>
              <a href="#exxonmobil-training" className="text-sm font-semibold text-slate-200 underline underline-offset-4 hover:text-orange-200">ExxonMobil training</a>
            </div>
          </div>
          <figure>
            <div className="relative h-36 overflow-hidden rounded-xl border border-white/20 md:h-56">
              <Image src="/profile/amine-industrial-field.jpg" alt="Amine wearing protective equipment at an industrial site" fill priority sizes="(max-width: 768px) 90vw, 320px" className="object-cover object-[50%_25%]" />
            </div>
            <figcaption className="journal-caption mt-2 text-slate-300">Personal field photograph · Imperial Oil</figcaption>
          </figure>
        </div>
      </header>
      <div className="mx-auto max-w-[1200px] px-5 py-10 sm:px-8 sm:py-14">
        <section id="industrial-placements" aria-labelledby="placements-title">
          <div className="mb-7 flex flex-wrap items-end justify-between gap-3">
            <h2 id="placements-title" className="section-title">Industrial placements</h2>
            <p className="text-sm text-slate-600">2021–present · During university studies</p>
          </div>
          <ExperienceTimeline />
        </section>
        <ExxonMobilTraining />
      </div>
      <Footer />
    </main>
  );
}
