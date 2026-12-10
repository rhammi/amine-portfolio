import Link from "next/link";
import Image from "next/image";

export default function HeroHeader() {
  return (
    <header className="journal-hero text-white">
      <div className="mx-auto grid max-w-[1200px] items-center gap-7 px-5 py-8 sm:px-8 sm:py-12 lg:grid-cols-[1.35fr_.75fr] lg:gap-12">
        <div>
          <p className="journal-label journal-label-light">Final year · BEng expected April 2027</p>
          <h1 className="page-title home-title mt-4">
            <span className="role-line">Mechanical engineering</span>
            student.
            <span className="focus-line mt-2 block text-orange-200">Reliability &amp; maintenance.</span>
          </h1>
          <p className="mt-5 max-w-[55ch] text-base leading-relaxed text-slate-200">
            Six industrial placements connecting equipment behaviour,
            maintenance records and practical engineering decisions.
          </p>
          <div className="journal-actions mt-6">
            <Link href="/for/reliability" className="journal-button journal-button-accent">
              View reliability work <span aria-hidden="true">→</span>
            </Link>
            <a href="/resume.pdf" download="Amine_Rhammi_Engineering_CV.pdf" className="journal-button journal-button-light">
              Download CV <span aria-hidden="true">↓</span>
            </a>
            <a href="mailto:aminecana@hotmail.com?subject=Graduate%20reliability%20opportunity" className="journal-button journal-button-light">
              Contact Amine <span aria-hidden="true">↗</span>
            </a>
          </div>
        </div>
        <figure className="mx-auto w-full max-w-lg lg:max-w-none">
          <Link href="/experience" className="group relative block aspect-[2/1] overflow-hidden rounded-xl border border-white/20 lg:aspect-square">
            <Image src="/profile/amine-industrial-field.jpg" alt="Amine in Imperial Oil protective equipment beside heavy industrial machinery" fill priority sizes="(max-width: 1024px) 90vw, 370px" className="object-cover object-[50%_25%] transition-transform duration-500 group-hover:scale-[1.025]" />
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/95 to-transparent px-5 pb-4 pt-12">
              <p className="text-sm font-semibold">In the field · Imperial Oil <span aria-hidden="true">↗</span></p>
            </div>
          </Link>
          <figcaption className="journal-caption mt-2 text-slate-300">Personal field photograph · Explore the placements</figcaption>
        </figure>
      </div>
    </header>
  );
}
