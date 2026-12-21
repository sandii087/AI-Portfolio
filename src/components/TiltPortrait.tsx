"use client";

import Image from "next/image";
import { useRef, useState } from "react";

export default function TiltPortrait({ caption }: { caption: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [style, setStyle] = useState<React.CSSProperties>({});
  const [glare, setGlare] = useState<{ x: number; y: number; active: boolean }>({
    x: 50,
    y: 50,
    active: false,
  });

  function onMove(event: React.PointerEvent<HTMLDivElement>) {
    const el = ref.current;
    if (!el || event.pointerType === "touch") return;
    const rect = el.getBoundingClientRect();
    const px = (event.clientX - rect.left) / rect.width;
    const py = (event.clientY - rect.top) / rect.height;
    const rotateY = (px - 0.5) * 16; // tilt left/right
    const rotateX = -(py - 0.5) * 14; // tilt up/down
    setStyle({
      transform: `perspective(900px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) translateZ(6px)`,
      borderColor: `rgba(167, 243, 208, ${0.15 + Math.max(0, 1 - Math.hypot(px - 0.5, py - 0.5)) * 0.45})`,
      boxShadow: `0 30px 80px -40px rgba(0,0,0,0.95), ${(px - 0.5) * 30}px ${(py - 0.5) * 30}px 60px -30px rgba(45,212,191,0.25)`,
    });
    setGlare({ x: px * 100, y: py * 100, active: true });
  }

  function onLeave() {
    setStyle({
      transform: "perspective(900px) rotateX(0deg) rotateY(0deg) translateZ(0)",
      transition: "transform 600ms cubic-bezier(.2,.8,.2,1), border-color 600ms, box-shadow 600ms",
    });
    setGlare((g) => ({ ...g, active: false }));
  }

  return (
    <figure className="mx-auto w-full max-w-[300px]">
      <div
        ref={ref}
        onPointerMove={onMove}
        onPointerLeave={onLeave}
        className="glass relative overflow-hidden rounded-3xl will-change-transform"
        style={{
          transform: "perspective(900px)",
          transition: "transform 160ms ease-out, border-color 300ms, box-shadow 300ms",
          ...style,
        }}
      >
        <div className="relative aspect-[4/5] w-full overflow-hidden bg-[#0d1213]">
          <Image
            src="/images/sandeep-portrait.webp"
            alt="Sandeep Yadav, professional portrait"
            fill
            sizes="300px"
            className="object-cover object-top"
          />
          {/* moving glass reflection */}
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 transition-opacity duration-300"
            style={{
              opacity: glare.active ? 1 : 0,
              background: `radial-gradient(circle at ${glare.x}% ${glare.y}%, rgba(255,255,255,0.16), transparent 55%)`,
            }}
          />
          <div
            aria-hidden
            className="pointer-events-none absolute -inset-x-10 top-0 h-24 -rotate-12 bg-gradient-to-b from-white/[0.07] to-transparent"
          />
        </div>
      </div>
      <figcaption className="mt-3 text-center font-mono text-[10px] uppercase tracking-[0.16em] text-white/60">
        {caption}
      </figcaption>
    </figure>
  );
}
