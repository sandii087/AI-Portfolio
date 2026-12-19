import { portfolio, uniqueCredentials, verifiedCredentialCount } from "@/content/portfolio";
import SectionHeading from "@/components/SectionHeading";

function formatDate(value: string) {
  return new Date(`${value}T00:00:00Z`).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

export default function Certifications() {
  const credentials = uniqueCredentials();

  const featuredCredentials = credentials.filter((c) => c.featured);
  const additionalCredentials = credentials.filter((c) => !c.featured);

  // All 6 credential cards - featured first, then additional
  const allCards = [
    ...featuredCredentials.map((c) => ({
      ...c,
      style: "featured",
    })),
    ...additionalCredentials.map((c) => ({
      ...c,
      style: "additional",
    })),
  ];

  const credentialCard = (credential: typeof credentials[0]) => (
    <div
      key={`${credential.issuer}-${credential.credentialId}`}
      className="glass-soft rounded-2xl p-4 border border-white/[0.05] transition-colors hover:border-emerald-200/30"
    >
      <h3 className="font-display text-sm font-semibold text-white mb-1">
        {credential.title}
      </h3>
      <p className="text-xs text-white/70 mb-1">
        {credential.issuer} · {credential.type} · {formatDate(credential.date)}
      </p>
      <a
        href={credential.url}
        target="_blank"
        rel="noopener noreferrer"
        className="text-[10px] font-medium text-emerald-200 underline-offset-4 hover:underline"
      >
        View credential ↗
      </a>
    </div>
  );

  return (
    <section id="credentials" className="relative scroll-mt-28 border-y border-white/[0.06] bg-[#0a0e0f] py-20 sm:py-28">
      <div className="container-wide">
        <SectionHeading
          eyebrow="Credentials"
          title={`${verifiedCredentialCount} verified credentials`}
          description="Confirmed on the issuer's public page with Sandeep Yadav as recipient. Duplicate entries sharing an issuer and credential ID are counted once."
        />

        <div className="mt-12 grid gap-6 lg:grid-cols-2">
          {/* Featured credentials (first 4) */}
          <div>
            <p className="eyebrow text-[10px] uppercase tracking-wider text-emerald-100 mb-3">
              Featured credentials
            </p>
            {featuredCredentials.map(credentialCard)}
          </div>

          {/* Additional learning credentials (last 2) */}
          <div>
            <p className="eyebrow text-[10px] uppercase tracking-wider text-emerald-100 mb-3">
              Additional learning
            </p>
            {additionalCredentials.map(credentialCard)}
          </div>
        </div>
      </div>
    </section>
  );
}