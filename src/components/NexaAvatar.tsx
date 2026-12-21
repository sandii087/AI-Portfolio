"use client";

import { useId } from "react";

/**
 * Original NEXA avatar: a futuristic neural core with emerald illumination
 * and subtle cyan accents. Pure inline SVG + CSS, no external or paid assets.
 * Decorative by design; the agent's name is announced by surrounding text.
 */
export default function NexaAvatar({
  processing = false,
  className = "",
}: {
  processing?: boolean;
  className?: string;
}) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const core = `nexa-core-${uid}`;
  const halo = `nexa-halo-${uid}`;
  const ring = `nexa-ring-${uid}`;

  return (
    <span
      data-nexa-avatar
      data-processing={processing ? "true" : "false"}
      aria-hidden="true"
      className={`nexa-avatar relative inline-grid shrink-0 place-items-center overflow-hidden rounded-full border border-emerald-200/30 bg-[#06100c] ${
        processing ? "nexa-avatar--processing" : ""
      } ${className}`}
    >
      <svg viewBox="0 0 64 64" fill="none" className="h-full w-full">
        <defs>
          <radialGradient id={core} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#f0fff9" />
            <stop offset="34%" stopColor="#6ee7b7" />
            <stop offset="72%" stopColor="#10b981" stopOpacity="0.5" />
            <stop offset="100%" stopColor="#059669" stopOpacity="0" />
          </radialGradient>
          <radialGradient id={halo} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#34d399" stopOpacity="0.55" />
            <stop offset="60%" stopColor="#10b981" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#10b981" stopOpacity="0" />
          </radialGradient>
          <linearGradient id={ring} x1="10" y1="10" x2="54" y2="54" gradientUnits="userSpaceOnUse">
            <stop stopColor="#6ee7b7" stopOpacity="0.8" />
            <stop offset="0.55" stopColor="#34d399" stopOpacity="0.3" />
            <stop offset="1" stopColor="#67e8f9" stopOpacity="0.75" />
          </linearGradient>
        </defs>

        <circle cx="32" cy="32" r="31" fill="#07110d" />
        <circle cx="32" cy="32" r="30" stroke={`url(#${ring})`} strokeOpacity="0.55" strokeWidth="0.8" />
        <circle cx="32" cy="32" r="25.5" stroke="#6ee7b7" strokeOpacity="0.12" strokeWidth="0.6" />

        <g className="nexa-avatar__orbit">
          <ellipse
            cx="32"
            cy="32"
            rx="24"
            ry="9.5"
            stroke="#6ee7b7"
            strokeOpacity="0.35"
            strokeWidth="0.8"
            transform="rotate(-24 32 32)"
          />
          <circle className="nexa-avatar__node" cx="51" cy="20" r="1.7" fill="#a7f3d0" />
          <circle className="nexa-avatar__node" cx="13" cy="44" r="1.2" fill="#67e8f9" />
        </g>

        <g className="nexa-avatar__orbit nexa-avatar__orbit--reverse">
          <ellipse
            cx="32"
            cy="32"
            rx="9.5"
            ry="24"
            stroke="#67e8f9"
            strokeOpacity="0.3"
            strokeWidth="0.8"
            transform="rotate(-24 32 32)"
          />
          <circle className="nexa-avatar__node" cx="20" cy="15" r="1.2" fill="#a5f3fc" />
          <circle className="nexa-avatar__node" cx="44" cy="49" r="1.7" fill="#6ee7b7" />
        </g>

        <g stroke="#6ee7b7" strokeOpacity="0.42" strokeWidth="0.7">
          <path d="M32 19.5 42.8 25.7v12.6L32 44.5 21.2 38.3V25.7Z" />
          <path d="M32 32 32 19.5M32 32 42.8 25.7M32 32 42.8 38.3M32 32 32 44.5M32 32 21.2 38.3M32 32 21.2 25.7" />
        </g>
        <circle cx="32" cy="19.5" r="1.3" fill="#a7f3d0" fillOpacity="0.9" />
        <circle cx="42.8" cy="25.7" r="1.1" fill="#67e8f9" fillOpacity="0.85" />
        <circle cx="42.8" cy="38.3" r="1.3" fill="#6ee7b7" fillOpacity="0.9" />
        <circle cx="32" cy="44.5" r="1.1" fill="#67e8f9" fillOpacity="0.85" />
        <circle cx="21.2" cy="38.3" r="1.3" fill="#a7f3d0" fillOpacity="0.9" />
        <circle cx="21.2" cy="25.7" r="1.1" fill="#6ee7b7" fillOpacity="0.85" />

        <circle className="nexa-avatar__halo" cx="32" cy="32" r="13" fill={`url(#${halo})`} />
        <circle className="nexa-avatar__core" cx="32" cy="32" r="5.2" fill={`url(#${core})`} />
        <circle cx="32" cy="32" r="2.1" fill="#f0fff9" />
        <circle className="nexa-avatar__pulse-ring" cx="32" cy="32" r="15" stroke="#6ee7b7" strokeOpacity="0.5" strokeWidth="0.8" />
      </svg>
    </span>
  );
}
