import { site } from "@/content/site";
import SectionHeading from "@/components/SectionHeading";

const channels = [
  { label: "Email", value: site.email, href: `mailto:${site.email}` },
  { label: "GitHub", value: "github.com/sandii087", href: site.github },
  { label: "LinkedIn", value: "in/sandeep-yadav-321414229", href: site.linkedin },
  { label: "Portfolio", value: "sandii087.github.io/developer-portfolio", href: site.portfolioUrl },
];

export default function Contact() {
  return (
    <section id="contact" className="container-wide py-24 sm:py-32">
      <div className="radial-glow pointer-events-none absolute inset-x-0" />
      <SectionHeading
        eyebrow="08 / Contact"
        title="Let's talk about evaluation quality"
        description="Every button below opens a working link or starts an email. The résumé and certificate download locally."
        align="center"
      />

      <div className="mx-auto mt-14 max-w-3xl">
        <div className="glass rounded-3xl p-7 sm:p-10">
          <div className="grid gap-px overflow-hidden rounded-2xl border border-emerald-300/10 bg-emerald-300/10 sm:grid-cols-2">
            {channels.map((channel) => (
              <a
                key={channel.label}
                href={channel.href}
                target={channel.href.startsWith("mailto:") ? undefined : "_blank"}
                rel={channel.href.startsWith("mailto:") ? undefined : "noopener noreferrer"}
                className="group bg-ink-950/85 p-5 transition-colors hover:bg-emerald-400/[0.06]"
              >
                <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-emerald-400/85">
                  {channel.label}
                </p>
                <p className="mt-2 break-all text-sm font-medium text-emerald-50/80 group-hover:text-white">
                  {channel.value}
                </p>
              </a>
            ))}
          </div>

          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <a href={`mailto:${site.email}`} className="btn-primary">
              Contact Me ↗
            </a>
            <a href={site.resumePdf} download className="btn-ghost">
              Download PDF résumé
            </a>
            <a href={site.resumeDocx} download className="btn-ghost">
              Download DOCX résumé
            </a>
          </div>

          <p className="mt-7 text-center text-xs text-emerald-100/75">
            {site.location} · {site.phone}
          </p>
        </div>
      </div>
    </section>
  );
}
