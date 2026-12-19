import { currentWork } from "@/content/site";
import SectionHeading from "@/components/SectionHeading";

export default function CurrentWork() {
  const columns = [
    { title: "Active projects", items: currentWork.active, dot: "bg-emerald-400" },
    { title: "Engineering focus", items: currentWork.focus, dot: "bg-teal-300" },
    { title: "Recent milestones", items: currentWork.milestones, dot: "bg-amber-300" },
    { title: "Planned — not done", items: currentWork.planned, dot: "bg-sky-300" },
  ];

  return (
    <section id="work" className="container-wide py-24 sm:py-32">
      <SectionHeading
        eyebrow="04 / Currently working on"
        title="What is real, what is next"
        description={currentWork.intro}
      />
      <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {columns.map((column) => (
          <div key={column.title} className="glass rounded-2xl p-6">
            <div className="flex items-center gap-2">
              <span className={`h-2 w-2 rounded-full ${column.dot}`} />
              <h3 className="font-display text-sm font-semibold tracking-wide text-white">
                {column.title}
              </h3>
            </div>
            <ul className="mt-5 space-y-4">
              {column.items.map((item) => (
                <li key={item} className="flex gap-3 text-[13px] leading-6 text-emerald-50/75">
                  <span className="mt-2 h-px w-3 shrink-0 bg-emerald-300/30" />
                  {item}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}
