"use client";
import Link from "next/link";
import { useState } from "react";
import ProjectCard, { type ProjectPreview } from "@/components/ui/ProjectCard";
import type { DisciplineSlug } from "@/data/projects";

export type EvidenceCard = ProjectPreview & { hasVideo: boolean };
const filters: { value: "all" | DisciplineSlug; label: string }[] = [
  { value: "all", label: "Selected work" },
  { value: "reliability", label: "Reliability" },
  { value: "mechanical", label: "Mechanical" },
  { value: "mechatronics", label: "Mechatronics" },
];

export default function EvidenceShelf({ projects }: { projects: EvidenceCard[] }) {
  const [filter, setFilter] = useState<"all" | DisciplineSlug>("all");
  const visible = projects.filter((project) => filter === "all" || project.disciplines.includes(filter));
  return (
    <>
      <div className="my-6 flex flex-wrap gap-2" role="group" aria-label="Filter featured projects">
        {filters.map((item) => (
          <button key={item.value} type="button" aria-pressed={filter === item.value} onClick={() => setFilter(item.value)} className={"min-h-11 rounded-full border px-4 py-2 text-xs font-semibold transition-colors " + (filter === item.value ? "border-slate-950 bg-slate-950 text-white" : "border-slate-300 bg-transparent text-slate-700 hover:border-orange-700")}>
            {item.label}
          </button>
        ))}
      </div>
      <p className="sr-only" role="status">{visible.length} featured projects shown</p>
      <div className="grid gap-x-7 gap-y-10 md:grid-cols-2 lg:grid-cols-3">
        {visible.map((project) => <ProjectCard key={project.slug} project={project} />)}
      </div>
      {filter !== "all" ? <Link href={"/for/" + filter} className="mt-6 inline-block text-sm font-semibold text-orange-800 underline underline-offset-4">Explore the full {filter} pathway ↗</Link> : null}
    </>
  );
}
