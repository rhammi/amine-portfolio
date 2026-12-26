import type { Metadata } from "next";
import Link from "next/link";
import Navbar from "@/components/ui/Navbar";
import Footer from "@/components/ui/Footer";
import Workbench from "@/components/machinery/Workbench";
import { ShaftDrawing } from "@/components/machinery/Drawings";
import { catalogue, families } from "@/lib/machinery";
import "./lab.css";

export const metadata: Metadata = {
  title: "Rotating Equipment Lab",
  description:
    "Explore pump duty, seal pressures, clearances, vibration and equipment reliability with interactive engineering calculations and worked examples.",
  alternates: { canonical: "/lab/machinery" },
  openGraph: {
    title: "Rotating Equipment Lab | Amine Rhammi",
    description:
      "Interactive mechanical engineering calculations with transparent methods and assumptions.",
    url: "/lab/machinery",
    type: "website",
  },
};

export default function MachineryLab() {
  return (
    <main className="ml-page" id="main-content">
      <Navbar />
      <div className="ml-hero">
        <div className="ml-wrap">
          <div>
            <p className="journal-label journal-label-light">
              Engineering lab &nbsp; / &nbsp; {catalogue.length} calculators
            </p>
            <h1>Rotating Equipment Lab</h1>
            <p>
              Change an input, trace the result and compare two operating cases.
            </p>
          </div>
          <ShaftDrawing />
        </div>
      </div>
      <div className="ml-wrap">
        <Workbench />
        <div className="ml-about">
          <div>
            <p className="journal-label">About this lab</p>
            <p>
              These {families.length} groups of worked examples use fictional
              data. Each calculation shows its method and limitations. Verify
              equipment data, applicable standards and site procedures with a
              competent engineer before making decisions.
            </p>
            <p>
              Inspired by{" "}
              <a
                href="https://pixel-to-calculator-playbook.lovable.app/"
                target="_blank"
                rel="noreferrer"
              >
                Rotating Insights
              </a>{" "}
              by Sadiq Ibrahim Almogargesh. The calculations and drawings here
              are an independent implementation.
            </p>
          </div>
          <div>
            <p className="journal-label">Related work</p>
            <Link href="/lab/reliability">
              Explore the Weibull reliability study →
            </Link>
            <Link href="/projects/cbm-pm-route-improvement">
              Condition monitoring and maintenance routes →
            </Link>
            <Link href="/projects">All engineering projects →</Link>
          </div>
        </div>
      </div>
      <Footer />
    </main>
  );
}
