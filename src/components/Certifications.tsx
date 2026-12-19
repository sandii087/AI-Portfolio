import Image from "next/image";
import { certifications } from "@/content/site";
import SectionHeading from "@/components/SectionHeading";

export default function Certifications() {
  const featured = certifications.find((c) => c.featured)!;
  const others = certifications.filter((c) => !c.featured);

  return (
    <section
      id="certifications"
      className="relative border-y border-emerald-300/[0.07] bg-ink-900/40 py-24 sm:py-32"
    >
      <div className="container-wide">
        <SectionHeading
          eyebrow="05 / Certifications"
          title="Verified learning, stated precisely"
          description="The exact course title is used. The certificate was independently verified online."
        />

        <div className="mt-14 grid gap-8 lg:grid-cols-[1.05fr_0.95fr] lg:items-start">
          <div className="glass overflow-hidden rounded-3xl">
            <a href={featured.image} target="_blank" rel="noopener noreferrer" className="block">
              <div className="relative aspect-[1418/878] w-full bg-white/5">
                <Image
                  src={featured.image}
                  alt={`Mercor Certificate of Recognition for ${featured.title}, awarded to Sandeep Yadav`}
                  fill
                  loading="eager"
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  className="object-contain"
                />
              </div>
            </a>
            <div className="p-6 sm:p-8">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="eyebrow">Featured · independently verified</p>
                  <h3 className="mt-3 font-display text-2xl font-semibold text-white">
                    {featured.title}
                  </h3>
                  <p className="mt-2 text-sm text-emerald-200/75">
                    {featured.type} · {featured.issuer}
                  </p>
                </div>
                <span className="rounded-full border border-emerald-300/30 bg-emerald-400/10 px-3 py-1.5 font-mono text-[10px] uppercase tracking-widest text-emerald-200">
                  Verified
                </span>
              </div>
              <dl className="mt-6 grid gap-4 sm:grid-cols-2">
                <div>
                  <dt className="font-mono text-[10px] uppercase tracking-widest text-emerald-100/75">
                    Completion date
                  </dt>
                  <dd className="mt-1 text-sm text-emerald-50/80">{featured.date}</dd>
                </div>
                <div>
                  <dt className="font-mono text-[10px] uppercase tracking-widest text-emerald-100/75">
                    Certificate number
                  </dt>
                  <dd className="mt-1 font-mono text-sm text-emerald-50/80">{featured.id}</dd>
                </div>
              </dl>
              <p className="muted mt-5">{featured.note}</p>
              <a
                href={featured.url}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-primary mt-6 !py-2.5"
              >
                Verify certificate ↗
              </a>
            </div>
          </div>

          <div className="space-y-3">
            <p className="eyebrow mb-4">Additional course completions</p>
            {others.map((cert) => (
              <div key={cert.title} className="glass-soft flex items-start justify-between gap-4 rounded-2xl p-5">
                <div>
                  <h4 className="text-sm font-semibold text-white">{cert.title}</h4>
                  <p className="mt-1 text-xs text-emerald-100/75">
                    {cert.issuer} · {cert.date}
                  </p>
                </div>
                {"url" in cert && cert.url ? (
                  <a
                    href={cert.url as string}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="shrink-0 text-xs text-emerald-300/85 underline-offset-4 hover:underline"
                  >
                    Credential ↗
                  </a>
                ) : (
                  <span className="shrink-0 font-mono text-[10px] text-emerald-100/75">
                    Listed on résumé
                  </span>
                )}
              </div>
            ))}
            <p className="mt-5 text-[11px] leading-5 text-emerald-100/75">
              Listing a course completion is not a claim of professional licensure or a held job title.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
