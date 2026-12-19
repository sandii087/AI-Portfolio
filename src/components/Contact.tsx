import { portfolio } from "@/content/portfolio";
import SectionHeading from "@/components/SectionHeading";

const host = (url: string) => url.replace(/^https?:\/\//, "").replace(/\/$/, "");

const channels = [
  { label: "Email", value: portfolio.email, href: `mailto:${portfolio.email}` },
  { label: "GitHub", value: host(portfolio.github), href: portfolio.github },
  { label: "LinkedIn", value: host(portfolio.linkedin), href: portfolio.linkedin },
  { label: "Portfolio", value: host(portfolio.portfolioUrl), href: portfolio.portfolioUrl },
];

export default function Contact() {
  return (
    <section id="contact" className="container-wide scroll-mt-28 py-20 sm:py-28">
      <SectionHeading
        eyebrow="Contact"
        title="Get in touch"
        description="Working links only. The résumé download is the same PDF used in the top navigation."
        align="center"
      />

      <div className="mx-auto mt-12 max-w-3xl">
        <div className="glass rounded-3xl p-7 sm:p-10">
          <div className="grid gap-px overflow-hidden rounded-2xl border border-white/[0.08] bg-white/[0.08] sm:grid-cols-2">
            {channels.map((channel) => (
              <a
                key={channel.label}
                href={channel.href}
                target={channel.href.startsWith("mailto:") ? undefined : "_blank"}
                rel={channel.href.startsWith("mailto:") ? undefined : "noopener noreferrer"}
                className="group bg-[#090d0e] p-5 transition-colors hover:bg-emerald-200/[0.06]"
              >
                <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-emerald-200/75">
                  {channel.label}
                </p>
                <p className="mt-2 break-all text-sm font-medium text-white/75 group-hover:text-white">
                  {channel.value}
                </p>
              </a>
            ))}
          </div>

          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <a href={`mailto:${portfolio.email}`} className="btn-primary">
              Contact me ↗
            </a>
            <a href={portfolio.resumePdf} download className="btn-ghost">
              Download Résumé
            </a>
          </div>

          <p className="mt-7 text-center text-xs text-white/70">
            {portfolio.location} · {portfolio.phone}
          </p>
        </div>
      </div>
    </section>
  );
}
