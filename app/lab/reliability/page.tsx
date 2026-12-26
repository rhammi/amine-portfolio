import type { Metadata } from "next";
import Link from "next/link";
import Navbar from "@/components/ui/Navbar";
import Footer from "@/components/ui/Footer";
import ReliabilityLab from "@/components/ui/ReliabilityLab";

export const metadata: Metadata = {
  title: "Reliability Lab | Weibull Analysis and Maintenance Strategy",
  description: "A transparent educational reliability investigation: right-censored Weibull fitting, replacement age, cost assumptions and expected replacement-cost rate using fictional data.",
  openGraph: {
    title: "Reliability Lab | Amine Rhammi",
    description: "Explore how Weibull analysis and maintenance costs affect replacement timing using fictional component histories.",
    type: "website",
    url: "/lab/reliability",
    images: [{ url: "/og-card.png", width: 1200, height: 630, alt: "Amine Rhammi mechanical engineering portfolio" }],
  },
  alternates: { canonical: "/lab/reliability" },
};

export default function ReliabilityLabPage() {
  return <main id="main-content" className="min-h-screen">
    <Navbar />
    <header className="bg-slate-950 text-white">
      <div className="mx-auto max-w-[1200px] px-5 py-14 sm:px-8 sm:py-20">
        <Link href="/for/reliability" className="text-sm font-bold text-slate-300 hover:text-white">← Reliability engineering entry point</Link>
        <Link href="/lab/machinery" className="ml-0 mt-4 block text-sm font-bold text-orange-200 hover:text-white sm:ml-6 sm:mt-0 sm:inline-block">Rotating Equipment Lab →</Link>
        <p className="mt-9 text-xs font-bold uppercase tracking-[0.18em] text-orange-400">A technical demonstration, not an employer case study</p>
        <h1 className="page-title mt-4 max-w-5xl font-bold tracking-[-0.04em]">Reliability Lab</h1>
        <p className="mt-6 max-w-4xl text-xl leading-relaxed text-slate-300">When does replacing a component before failure make engineering and economic sense? Inspect fictional failure histories, review a right-censored Weibull model and change the maintenance-cost assumptions yourself.</p>
        <p className="mt-5 max-w-3xl text-sm leading-relaxed text-slate-400">Developed as a public demonstration of my reliability engineering approach. All histories and costs are synthetic and are not drawn from any employer.</p>
      </div>
    </header>
    <div className="mx-auto max-w-6xl px-5 py-12 sm:px-8 sm:py-20"><ReliabilityLab /></div>
    <Footer />
  </main>;
}
