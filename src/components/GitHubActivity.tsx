"use client";

import { useEffect, useState } from "react";
import SectionHeading from "@/components/SectionHeading";

type PublicRepo = {
  name: string;
  url: string;
  description: string;
  language: string | null;
  stars: number;
  forks: number;
  archived: boolean;
  updatedAt: string;
  note: string | null;
};

type GitHubResponse = {
  available: boolean;
  username: string;
  profileUrl: string;
  source: "live" | "cache" | "stale-cache" | "unavailable";
  stale: boolean;
  rateLimited: boolean;
  fetchedAt: string | null;
  reason: string | null;
  repos: PublicRepo[];
};

function formatDate(value: string): string {
  if (!value) return "date unavailable";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value.slice(0, 20);
  return date.toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric", timeZone: "UTC" });
}

export default function GitHubActivity() {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<GitHubResponse | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/github?limit=6", { signal: controller.signal })
      .then(async (response) => {
        const payload = (await response.json().catch(() => null)) as GitHubResponse | null;
        if (!response.ok || !payload) throw new Error("GitHub metadata request failed.");
        setData(payload);
        setError("");
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setError(err instanceof Error ? err.message : "GitHub metadata is unavailable right now.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, []);

  const profileUrl = data?.profileUrl ?? "https://github.com/sandii087";
  const available = Boolean(data?.available && data.repos.length > 0);

  return (
    <section id="github" className="container-wide scroll-mt-28 py-20 sm:py-28">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <SectionHeading
          eyebrow="Public GitHub"
          title="Public repository activity."
          description="Public metadata for github.com/sandii087, fetched by the server from GitHub's public API with in-memory caching and graceful fallback when GitHub is rate-limited or unreachable."
        />
        <a
          href={profileUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="btn-ghost !py-2.5"
        >
          github.com/sandii087 ↗
        </a>
      </div>

      <div className="mt-10">
        {loading && (
          <p role="status" className="glass-soft rounded-2xl p-5 font-mono text-xs text-white/55">
            Loading public repository metadata…
          </p>
        )}

        {!loading && error && !data && (
          <div className="rounded-2xl border border-amber-200/20 bg-amber-200/[0.05] p-5 text-sm leading-7 text-amber-50/80">
            Public GitHub metadata could not be loaded right now. The portfolio itself uses no
            private repository data; you can still browse the public profile at{" "}
            <a href={profileUrl} target="_blank" rel="noopener noreferrer" className="text-emerald-200 underline underline-offset-2">
              github.com/sandii087
            </a>
            .
          </div>
        )}

        {!loading && data && !available && (
          <div className="rounded-2xl border border-amber-200/20 bg-amber-200/[0.05] p-5 text-sm leading-7 text-amber-50/80">
            <p className="font-semibold text-amber-100">
              {data.rateLimited ? "GitHub rate limit reached" : "GitHub metadata unavailable"}
            </p>
            <p className="mt-1 text-xs leading-6">
              {data.reason ?? "Public repository metadata is temporarily unavailable."} Only public
              repository metadata is fetched; no private repository or account data is accessed.
            </p>
          </div>
        )}

        {!loading && data && available && (
          <>
            <div className="mb-5 flex flex-wrap items-center gap-2 font-mono text-[10px] text-white/60">
              <span className="rounded-full border border-emerald-300/25 bg-emerald-300/[0.06] px-2.5 py-1 uppercase tracking-widest text-emerald-200/80">
                {data.source === "live"
                  ? "Live public API"
                  : data.source === "cache"
                    ? "Cached in memory"
                    : "Stale cache fallback"}
              </span>
              {data.fetchedAt && <span>fetched {formatDate(data.fetchedAt)}</span>}
              <span>public repositories only</span>
            </div>
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {data.repos.map((repo) => (
                <article key={repo.name} className="glass-soft flex h-full flex-col rounded-2xl p-5">
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="break-words font-display text-base font-semibold text-white">
                      {repo.name}
                    </h3>
                    {repo.archived && (
                      <span className="shrink-0 rounded-full border border-white/15 px-2 py-0.5 font-mono text-[9px] uppercase tracking-wider text-white/65">
                        archived
                      </span>
                    )}
                  </div>
                  <p className="mt-2 flex-1 text-xs leading-6 text-white/65">{repo.description}</p>
                  {repo.note && (
                    <p className="mt-3 rounded-xl border border-emerald-300/10 bg-emerald-300/[0.04] px-3 py-2 text-[11px] leading-5 text-emerald-50/70">
                      {repo.note}
                    </p>
                  )}
                  <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[10px] text-white/60">
                    {repo.language && <span className="text-emerald-200/80">{repo.language}</span>}
                    <span>★ {repo.stars}</span>
                    <span>⑂ {repo.forks}</span>
                    <span>updated {formatDate(repo.updatedAt)}</span>
                  </div>
                  <a
                    href={repo.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-4 inline-flex text-xs font-semibold text-emerald-200 underline-offset-4 hover:underline"
                  >
                    View public repository on GitHub ↗
                  </a>
                </article>
              ))}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
