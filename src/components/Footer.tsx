import { site } from "@/content/site";

export default function Footer() {
  return (
    <footer className="border-t border-emerald-300/10 bg-ink-950">
      <div className="container-wide flex flex-col gap-4 py-8 text-xs text-emerald-100/75 sm:flex-row sm:items-center sm:justify-between">
        <p>
          © {new Date().getFullYear()} {site.name}. Built locally with verified information only.
        </p>
        <div className="flex flex-wrap gap-5">
          <a href={site.github} target="_blank" rel="noopener noreferrer" className="hover:text-emerald-200">
            GitHub
          </a>
          <a href={site.linkedin} target="_blank" rel="noopener noreferrer" className="hover:text-emerald-200">
            LinkedIn
          </a>
          <a href={site.resumePdf} download className="hover:text-emerald-200">
            Résumé
          </a>
          <a href="#top" className="hover:text-emerald-200">
            Back to top ↑
          </a>
        </div>
      </div>
    </footer>
  );
}
