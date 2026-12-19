import { portfolio } from "@/content/portfolio";
import SectionHeading from "@/components/SectionHeading";

export default function CurrentWork() {
  const { currentWork } = portfolio;
  const columns = [
    { title: "Active", items: currentWork.active, dot: "bg-emerald-300" },
    { title: "Focus", items: currentWork.focus, dot: "bg-teal-200" },
    { title: "Recent milestones", items: currentWork.milestones, dot: "bg-amber-200" },
    { title: "Planned", items: currentWork.planned, dot: "bg-sky-200" },
  ];

  return (
    <section id="current" className="container-wide scroll-mt-28 py-20 sm:py-28">
      <SectionHeading
        eyebrow={`${currentWork.label} · ${currentWork.date}`}
        title="Where the work stands"
        description={currentWork.intro}
      />
      <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {columns.map((column) => (
          <div key={column.title} className="glass rounded-2xl p-6">
            <div className="flex items-center gap-2">
              <span className={`h-2 w-2 rounded-full ${column.dot}`} />
              <h3 className="font-display text-sm font-semibold text-white">{column.title}</h3>
            </div>
            <ul className="mt-5 space-y-4">
              {column.items.map((item) => (
                <li key={item} className="flex gap-3 text-[13px] leading-6 text-white/70">
                  <span className="mt-2 h-px w-3 shrink-0 bg-emerald-200/30" />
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
