import Link from "next/link";

const pathways = [
  { slug: "reliability", title: "Reliability", detail: "Failure histories, life data and maintenance decisions." },
  { slug: "mechanical", title: "Mechanical", detail: "Field constraints, calculations and practical design." },
  { slug: "mechatronics", title: "Mechatronics", detail: "Sensing, control and physical testing." },
];

export default function EngineeringPathways() {
  return (
    <nav aria-label="Select the engineering discipline" className="border-y border-slate-300 py-8 sm:py-10">
      <p className="journal-label">Explore by discipline</p>
      <div className="mt-4 grid divide-y divide-slate-300 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
        {pathways.map((path, index) => (
          <Link key={path.slug} href={"/for/" + path.slug} className="group py-5 sm:px-6 sm:first:pl-0 sm:last:pr-0">
            <span className="font-mono text-xs text-orange-800">0{index + 1}</span>
            <h2 className="mt-2 flex items-center justify-between gap-3 text-xl font-bold text-slate-950 group-hover:text-orange-800">
              {path.title}<span aria-hidden="true">↗</span>
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">{path.detail}</p>
          </Link>
        ))}
      </div>
    </nav>
  );
}
