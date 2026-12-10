import Link from "next/link";
import Image from "next/image";
import { experience } from "@/data/experience";

export default function ExperienceTimeline() {
  return (
    <ol className="relative space-y-5 before:absolute before:bottom-0 before:left-1.5 before:top-0 before:w-px before:bg-slate-300 sm:before:left-3">
      {experience.map((item) => {
        const [role, placement] = item.title.split(" · ");
        return (
          <li key={item.slug} className="relative pl-6 sm:pl-10">
            <span aria-hidden="true" className="absolute left-0.5 top-8 h-2 w-2 rounded-full bg-orange-700 ring-4 ring-[#f7f7f4] sm:left-2" />
            <article className="rounded-xl border border-slate-200 bg-white p-5 sm:p-7">
              <div className="grid grid-cols-[3rem_minmax(0,1fr)] items-start gap-x-4 gap-y-3 sm:grid-cols-[4rem_minmax(0,1fr)_auto]">
                <Link href={"/experience/" + item.slug} className="flex h-12 w-12 items-center justify-center rounded-lg border border-slate-200 bg-white p-1.5 sm:h-16 sm:w-16 sm:p-2" aria-label={"Open details for " + item.company}>
                  {item.logo ? <Image src={item.logo} alt={item.company + " logo"} width={80} height={80} className="h-full w-full object-contain" /> : <span className="text-center text-xs font-bold leading-tight text-slate-800">Imperial Oil</span>}
                </Link>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-600">{item.company}</p>
                  <h3 className="mt-1 text-lg font-bold leading-snug tracking-tight text-slate-950"><Link href={"/experience/" + item.slug} className="hover:text-orange-800">{role}</Link></h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">{item.location}</p>
                </div>
                <div className="col-span-2 text-sm leading-relaxed text-slate-600 sm:col-span-1 sm:text-right">
                  <p className="font-semibold text-slate-800">{item.dates}</p>
                  <p className="mt-1">{placement}</p>
                </div>
              </div>
              <p className="mt-5 text-xs font-semibold uppercase tracking-wide text-orange-800">{item.sector}</p>
              <p className="mt-3 max-w-4xl text-sm leading-relaxed text-slate-700">{item.summary}</p>
              <Link href={"/experience/" + item.slug} className="mt-4 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-orange-800 underline underline-offset-4">Explore this placement <span aria-hidden="true">→</span></Link>
            </article>
          </li>
        );
      })}
    </ol>
  );
}
