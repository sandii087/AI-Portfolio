import { portfolio } from "@/content/portfolio";
import SectionHeading from "@/components/SectionHeading";

export default function EducationSkills() {
  const { education, skillGroups } = portfolio;
  return (
    <section id="skills" className="container-wide scroll-mt-28 py-20 sm:py-28">
      <SectionHeading
        eyebrow="Education & skills"
        title="Background and where it was used"
        description="Each skill group links to the section or case study that supports it."
      />

      <div className="mt-12 grid gap-6 lg:grid-cols-[0.8fr_1.2fr]">
        <div className="glass rounded-3xl p-7 sm:p-9">
          <p className="eyebrow">Education</p>
          <h3 className="mt-5 font-display text-2xl font-semibold text-white">{education.degree}</h3>
          <p className="mt-3 text-sm leading-7 text-white/70">{education.school}</p>
          <div className="mt-7 flex flex-wrap gap-3">
            <span className="tag">{education.period}</span>
            <span className="tag">{education.score}</span>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          {skillGroups.map((group, index) => (
            <div key={group.title} className="glass-soft rounded-2xl p-5">
              <div className="flex items-center justify-between gap-3">
                <h4 className="font-display text-sm font-semibold text-white">{group.title}</h4>
                <span className="font-mono text-[10px] text-emerald-200/75">
                  {String(index + 1).padStart(2, "0")}
                </span>
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                {group.items.map((item) => (
                  <span key={item} className="tag !text-[10px]">
                    {item}
                  </span>
                ))}
              </div>
              <a
                href={group.source}
                className="mt-4 inline-block text-[11px] font-medium text-emerald-200/80 underline-offset-4 hover:underline"
              >
                Where this was used →
              </a>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
