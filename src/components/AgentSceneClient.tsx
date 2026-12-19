"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { traceStages, type TraceStage } from "@/content/trace";

const AgentScene = dynamic(() => import("@/components/AgentScene"), {
  ssr: false,
  loading: () => <div className="h-full w-full" />,
});

const COLORS = ["#a7f3d0", "#6ee7b7", "#fcd34d", "#fda4af"];

export default function AgentSceneClient({
  active,
  onSelect,
  paused,
}: {
  active: TraceStage["id"];
  onSelect: (id: TraceStage["id"]) => void;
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

  if (webgl === null) return <div className="h-full w-full" />;

  if (!webgl) {
    return (
      <div className="grid h-full w-full place-items-center px-5">
        <div className="relative h-52 w-52 rounded-full border border-white/10">
          <div className="absolute inset-8 rounded-full border border-emerald-200/10" />
          {traceStages.map((stage, index) => (
            <button
              key={stage.id}
              type="button"
              onClick={() => onSelect(stage.id)}
              className={`absolute h-11 w-11 rounded-full text-[10px] font-semibold ${
                active === stage.id ? "scale-110 text-[#07100c]" : "bg-[#0d1213] text-white/70"
              }`}
              style={{
                backgroundColor: active === stage.id ? COLORS[index] : undefined,
                left: `calc(50% + ${Math.cos((index / 4) * Math.PI * 2) * 92}px - 22px)`,
                top: `calc(50% + ${Math.sin((index / 4) * Math.PI * 2) * 92}px - 22px)`,
              }}
            >
              {stage.label.slice(0, 4)}
            </button>
          ))}
        </div>
      </div>
    );
  }

  return <AgentScene active={active} onSelect={onSelect} paused={paused} />;
}
