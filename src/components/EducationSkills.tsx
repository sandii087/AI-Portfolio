import { education, skillGroups } from "@/content/site";
import SectionHeading from "@/components/SectionHeading";

export default function EducationSkills() {
  return (
    <section id="skills" className="container-wide py-24 sm:py-32">
      <SectionHeading
        eyebrow="06 / Education & skills"
        title="Credentials and verified capability"
        description="Skills are grouped by where evidence exists in evaluation work, project code, or original documents. A dependency entry alone is never treated as expertise."
      />

      <div className="mt-14 grid gap-6 lg:grid-cols-[0.8fr_1.2fr]">
        <div className="glass rounded-3xl p-7 sm:p-9">
          <p className="eyebrow">Education</p>
          <h3 className="mt-5 font-display text-2xl font-semibold text-white">{education.degree}</h3>
          <p className="mt-3 text-sm leading-7 text-emerald-50/75">{education.school}</p>
          <div className="mt-7 flex flex-wrap gap-3">
            <span className="tag">{education.period}</span>
            <span className="tag">{education.score}</span>
          </div>
          <div className="hairline my-8" />
          <p className="text-[12px] leading-6 text-emerald-100/75">
            Secondary-school details are intentionally omitted.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          {skillGroups.map((group, i) => (
            <div key={group.title} className="glass-soft rounded-2xl p-5">
              <div className="flex items-center justify-between">
                <h4 className="font-display text-sm font-semibold text-white">{group.title}</h4>
                <span className="font-mono text-[10px] text-emerald-400/85">
                  {String(i + 1).padStart(2, "0")}
                </span>
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                {group.items.map((item) => (
                  <span key={item} className="tag !text-[10px]">
                    {item}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
