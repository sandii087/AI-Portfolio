import Link from "next/link";
import { portfolio } from "@/content/portfolio";

export default function Footer() {
  return (
    <footer className="border-t border-white/[0.07] bg-[#070a0b]">
      <div className="container-wide flex flex-col gap-5 py-9 text-xs text-white/70 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p>
            © {new Date().getFullYear()} {portfolio.name}. {portfolio.headline}.
          </p>
          <p className="mt-2">
            {portfolio.email} · {portfolio.phone} · {portfolio.location}
          </p>
        </div>
        <div className="flex flex-wrap gap-5">
          <a href={portfolio.github} target="_blank" rel="noopener noreferrer" className="hover:text-emerald-100">
            GitHub
          </a>
          <a href={portfolio.linkedin} target="_blank" rel="noopener noreferrer" className="hover:text-emerald-100">
            LinkedIn
          </a>
          <Link href="/#top" className="hover:text-emerald-100">
            Back to top ↑
          </Link>
        </div>
      </div>
    </footer>
  );
}
