"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { agentNodes } from "@/components/AgentScene";

const AgentScene = dynamic(() => import("@/components/AgentScene"), {
  ssr: false,
  loading: () => <ScenePlaceholder />,
});

function ScenePlaceholder() {
  return (
    <div className="grid h-full w-full place-items-center">
      <div className="h-24 w-24 animate-pulse rounded-full border border-emerald-300/30 bg-emerald-400/10 shadow-glow" />
    </div>
  );
}

function StaticScene({
  selected,
  onSelect,
}: {
  selected: string | null;
  onSelect: (id: string) => void;
}) {
  return (
    <div className="grid h-full w-full place-items-center p-6">
      <div className="relative grid h-56 w-56 place-items-center rounded-full border border-emerald-300/20 bg-emerald-400/[0.04] shadow-glow">
        <div className="h-16 w-16 rotate-45 rounded-2xl border border-emerald-300/40 bg-emerald-400/15" />
        {agentNodes.map((node, i) => {
          const angle = (i / agentNodes.length) * Math.PI * 2;
          return (
            <button
              key={node.id}
              type="button"
              onClick={() => onSelect(node.id)}
              className={`absolute flex h-12 w-12 items-center justify-center rounded-full text-[10px] font-semibold transition-all ${
                selected === node.id
                  ? "scale-110 bg-emerald-400 text-ink-950"
                  : "bg-ink-800/90 text-emerald-200/80 hover:bg-emerald-400/20"
              }`}
              style={{
                left: `calc(50% + ${Math.cos(angle) * 104}px - 24px)`,
                top: `calc(50% + ${Math.sin(angle) * 104}px - 24px)`,
              }}
            >
              {node.label.slice(0, 3)}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default function AgentSceneClient({
  selected,
  onSelect,
  paused,
}: {
  selected: string | null;
  onSelect: (id: string) => void;
  paused: boolean;
}) {
  const [webgl, setWebgl] = useState<boolean | null>(null);

  useEffect(() => {
    try {
      const canvas = document.createElement("canvas");
      setWebgl(Boolean(canvas.getContext("webgl2") || canvas.getContext("webgl")));
    } catch {
      setWebgl(false);
    }
  }, []);

  return (
    <div className="relative h-full w-full">
      {webgl === null ? (
        <ScenePlaceholder />
      ) : webgl ? (
        <AgentScene selected={selected} onSelect={onSelect} paused={paused} />
      ) : (
        <StaticScene selected={selected} onSelect={onSelect} />
      )}
      <motion.div
        aria-hidden
        className="pointer-events-none absolute inset-x-10 bottom-6 h-px bg-gradient-to-r from-transparent via-emerald-300/20 to-transparent"
      />
    </div>
  );
}
