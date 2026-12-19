import Image from "next/image";
import { portfolio } from "@/content/portfolio";
import SectionHeading from "@/components/SectionHeading";

export default function About() {
  return (
    <section id="about" className="container-wide scroll-mt-28 py-20 sm:py-28">
      <SectionHeading
        eyebrow="About"
        title="Evaluation is an engineering discipline"
        description="A short introduction, then the work that supports it."
      />
      <div className="mt-12 grid items-center gap-10 lg:grid-cols-[0.42fr_0.58fr] lg:gap-16">
        <figure className="glass overflow-hidden rounded-3xl">
          <div className="relative aspect-[4/5] w-full bg-[#0d1213]">
            <Image
              src="/portrait/sandeep-yadav.webp"
              alt="Sandeep Yadav in a dark professional jacket, glasses, natural features preserved"
              fill
              sizes="(max-width: 1024px) 100vw, 38vw"
              className="object-cover object-top"
              // Remove exif metadata in production via next/image optimization
            />
          </div>
          <figcaption className="px-5 py-4 text-xs text-white/70">
            {portfolio.name} · {portfolio.location}
          </figcaption>
        </figure>

        <div>
          <p className="text-lg leading-9 text-white/75">{portfolio.lead}</p>
          <p className="mt-6 text-sm leading-8 text-white/70">{portfolio.summary}</p>
          <div className="mt-8 grid gap-4 sm:grid-cols-2">
            <div className="glass-soft rounded-2xl p-5">
              <p className="eyebrow">Approach</p>
              <p className="mt-3 text-sm leading-7 text-white/70">
                Start with the evidence, separate what happened from what was claimed, and make the
                result reproducible.
              </p>
            </div>
            <div className="glass-soft rounded-2xl p-5">
              <p className="eyebrow">Current focus</p>
              <p className="mt-3 text-sm leading-7 text-white/70">
                Tool boundaries, deterministic verdicts and turning review findings into tests.
              </p>
            </div>
          </div>
          <div className="mt-7 flex flex-wrap gap-3">
            <a href="#work" className="btn-ghost !py-2.5">
              See evaluation work
            </a>
            <a href={portfolio.resumePdf} download className="btn-ghost !py-2.5">
              Download résumé
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
