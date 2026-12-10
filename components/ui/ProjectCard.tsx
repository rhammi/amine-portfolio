import Link from "next/link";
import Image from "next/image";
import type { Project } from "@/data/projects";
import VisualCredit from "@/components/ui/VisualCredit";

export type ProjectPreview = Pick<Project, "slug" | "title" | "organisation" | "period" | "source" | "disciplines" | "summary" | "visual" | "visualAlt" | "visualPosition" | "visualCredit" | "visualCaption"> & {
  video?: Project["video"];
  hasVideo?: boolean;
  status?: Project["status"];
};

export default function ProjectCard({ project }: { project: ProjectPreview }) {
  const hasVideo = project.hasVideo ?? Boolean(project.video);
  return (
    <article className="group flex h-full min-w-0 flex-col">
      <Link href={"/projects/" + project.slug} aria-label={"Read " + project.title} className="relative block aspect-[16/10] overflow-hidden rounded-xl border border-slate-200 bg-white transition-colors hover:border-orange-700">
        <Image src={project.visual} alt={project.visualAlt} fill sizes="(max-width: 768px) 90vw, (max-width: 1024px) 45vw, 360px" style={{ objectPosition: project.visualPosition }} className={(project.visual.endsWith(".svg") ? "object-contain" : "object-cover") + " transition-transform duration-300 group-hover:scale-[1.015]"} />
        {hasVideo ? <span className="absolute bottom-3 left-3 rounded-md bg-slate-950/95 px-3 py-2 text-xs font-semibold text-white">▶ Physical demonstration</span> : null}
      </Link>
      <div className="flex flex-1 flex-col pt-4">
        <p className="text-xs font-semibold leading-relaxed text-orange-800">{project.organisation} · {project.period}</p>
        <h3 className="mt-2 text-xl font-bold leading-snug tracking-tight text-slate-950">
          <Link href={"/projects/" + project.slug} className="hover:text-orange-800">{project.title} <span aria-hidden="true" className="text-orange-700">↗</span></Link>
        </h3>
        <p className="mt-3 flex-1 text-sm leading-relaxed text-slate-700">{project.summary}</p>
        <p className="journal-caption mt-4 border-t border-slate-200 pt-3 text-slate-600"><VisualCredit project={project} /></p>
        {project.status === "In progress" ? <p className="mt-3"><span className="inline-flex rounded-full bg-orange-100 px-3 py-1 text-xs font-semibold text-orange-800">In progress</span></p> : null}
        <Link href={"/projects/" + project.slug} className="mt-3 inline-flex min-h-11 items-center gap-2 self-start text-sm font-semibold text-orange-800 underline underline-offset-4">Read case study <span aria-hidden="true">→</span></Link>
      </div>
    </article>
  );
}
