"use client";

import React from "react";

/**
 * Minimal, safe Markdown renderer for assistant responses.
 * It never uses dangerouslySetInnerHTML: links are allowlisted to http(s),
 * root-relative paths or fragments, and everything else renders as text.
 */

function safeHref(raw: string): string | null {
  const href = raw.trim();
  if (/^https?:\/\//i.test(href)) return href;
  if (/^\/(?!\/)/.test(href)) return href;
  if (href.startsWith("#")) return href;
  return null;
}

function renderInline(text: string, keyPrefix: string): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  const pattern = /(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\([^)\s]+\)|https?:\/\/[^\s<>()]+)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let index = 0;
  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    const key = `${keyPrefix}-${index++}`;
    if (token.startsWith("**") && token.endsWith("**")) {
      nodes.push(
        <strong key={key} className="font-semibold text-white">
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith("`") && token.endsWith("`")) {
      nodes.push(
        <code key={key} className="rounded bg-white/[0.07] px-1 py-0.5 font-mono text-[11px] text-emerald-100">
          {token.slice(1, -1)}
        </code>
      );
    } else if (token.startsWith("[")) {
      const linkMatch = /^\[([^\]]+)\]\(([^)\s]+)\)$/.exec(token);
      const href = linkMatch ? safeHref(linkMatch[2]) : null;
      if (linkMatch && href) {
        nodes.push(
          <a
            key={key}
            href={href}
            target={href.startsWith("http") ? "_blank" : undefined}
            rel={href.startsWith("http") ? "noopener noreferrer" : undefined}
            className="text-emerald-200 underline underline-offset-2 hover:text-emerald-100"
          >
            {linkMatch[1]}
          </a>
        );
      } else {
        nodes.push(token);
      }
    } else {
      const href = safeHref(token);
      if (href) {
        nodes.push(
          <a
            key={key}
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className="break-all text-emerald-200 underline underline-offset-2 hover:text-emerald-100"
          >
            {token}
          </a>
        );
      } else {
        nodes.push(token);
      }
    }
    lastIndex = match.index + token.length;
  }
  if (lastIndex < text.length) nodes.push(text.slice(lastIndex));
  return nodes;
}

export default function SafeMarkdown({ text }: { text: string }) {
  const blocks = text.split(/```/);
  return (
    <div className="space-y-2">
      {blocks.map((block, blockIndex) => {
        if (blockIndex % 2 === 1) {
          const newline = block.indexOf("\n");
          const language = newline >= 0 ? block.slice(0, newline).trim() : "";
          const code = newline >= 0 ? block.slice(newline + 1) : block;
          return (
            <pre
              key={`code-${blockIndex}`}
              className="overflow-x-auto rounded-xl border border-white/10 bg-[#060909] p-3 font-mono text-[11px] leading-5 text-emerald-100/90"
            >
              {language && (
                <span className="mb-1 block font-mono text-[9px] uppercase tracking-widest text-white/50">
                  {language.slice(0, 20)}
                </span>
              )}
              <code>{code.replace(/\n$/, "")}</code>
            </pre>
          );
        }
        const lines = block.split(/\r?\n/);
        return (
          <div key={`text-${blockIndex}`} className="space-y-1.5">
            {lines.map((line, lineIndex) => {
              const trimmed = line.trim();
              if (!trimmed) return null;
              if (/^#{1,3}\s+/.test(trimmed)) {
                return (
                  <p key={lineIndex} className="font-display text-sm font-semibold text-white">
                    {renderInline(trimmed.replace(/^#{1,3}\s+/, ""), `h-${blockIndex}-${lineIndex}`)}
                  </p>
                );
              }
              const bullet = /^[-*]\s+/.test(trimmed);
              const numbered = /^\d+\.\s+/.test(trimmed);
              if (bullet || numbered) {
                return (
                  <p key={lineIndex} className="flex gap-2 pl-1">
                    <span aria-hidden className="mt-[2px] text-emerald-200/70">
                      {bullet ? "•" : trimmed.match(/^\d+\./)?.[0]}
                    </span>
                    <span>{renderInline(trimmed.replace(/^([-*]|\d+\.)\s+/, ""), `li-${blockIndex}-${lineIndex}`)}</span>
                  </p>
                );
              }
              return (
                <p key={lineIndex}>{renderInline(line, `p-${blockIndex}-${lineIndex}`)}</p>
              );
            })}
          </div>
        );
      })}
    </div>
  );
}
