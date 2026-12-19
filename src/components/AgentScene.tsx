"use client";

import { useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { traceStages, type TraceStage } from "@/content/trace";

const COLORS = ["#a7f3d0", "#6ee7b7", "#fcd34d", "#fda4af"];

function StageOrb({
  stage,
  index,
  active,
  onSelect,
  paused,
}: {
  stage: TraceStage;
  index: number;
  active: boolean;
  onSelect: (id: TraceStage["id"]) => void;
  paused: boolean;
}) {
  const group = useRef<THREE.Group>(null);
  const mesh = useRef<THREE.Mesh>(null);
  const [hovered, setHovered] = useState(false);
  const angle = (index / traceStages.length) * Math.PI * 2;

  useFrame((state) => {
    if (!group.current || paused) return;
    const t = state.clock.elapsedTime;
    group.current.position.set(
      Math.cos(angle + t * 0.15) * 2.7,
      Math.sin(angle + t * 0.15) * 0.9,
      Math.sin(angle + t * 0.15) * 1.2
    );
    if (mesh.current) mesh.current.rotation.y += 0.006;
  });

  const emphasised = active || hovered;
  return (
    <group ref={group}>
      <mesh
        ref={mesh}
        onPointerOver={(event) => {
          event.stopPropagation();
          setHovered(true);
          document.body.style.cursor = "pointer";
        }}
        onPointerOut={() => {
          setHovered(false);
          document.body.style.cursor = "auto";
        }}
        onClick={(event) => {
          event.stopPropagation();
          onSelect(stage.id);
        }}
      >
        <icosahedronGeometry args={[emphasised ? 0.52 : 0.4, emphasised ? 2 : 1]} />
        <meshStandardMaterial
          color={COLORS[index]}
          emissive={COLORS[index]}
          emissiveIntensity={emphasised ? 1.5 : 0.45}
          roughness={0.3}
          metalness={0.4}
          wireframe={emphasised}
        />
      </mesh>
    </group>
  );
}

function Core({ paused }: { paused: boolean }) {
  const mesh = useRef<THREE.Mesh>(null);
  useFrame(() => {
    if (mesh.current && !paused) mesh.current.rotation.y += 0.004;
  });
  return (
    <mesh ref={mesh}>
      <octahedronGeometry args={[0.85, 0]} />
      <meshStandardMaterial
        color="#34d399"
        emissive="#10b981"
        emissiveIntensity={0.9}
        roughness={0.25}
        metalness={0.5}
        wireframe
      />
    </mesh>
  );
}

export default function AgentScene({
  active,
  onSelect,
  paused,
}: {
  active: TraceStage["id"];
  onSelect: (id: TraceStage["id"]) => void;
  paused: boolean;
}) {
  const dust = useMemo(() => {
    const positions = new Float32Array(160 * 3);
    for (let i = 0; i < 160; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 8;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 4;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 4;
    }
    return positions;
  }, []);

  return (
    <Canvas
      camera={{ position: [0, 0, 7], fov: 48 }}
      dpr={[1, 1.6]}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      role="img"
      aria-label="Four-stage trace: request, action, evidence and verdict"
    >
      <ambientLight intensity={1.2} />
      <pointLight position={[3, 4, 5]} intensity={35} color="#6ee7b7" />
      <Core paused={paused} />
      {traceStages.map((stage, index) => (
        <StageOrb
          key={stage.id}
          stage={stage}
          index={index}
          active={active === stage.id}
          onSelect={onSelect}
          paused={paused}
        />
      ))}
      <points>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[dust, 3]} />
        </bufferGeometry>
        <pointsMaterial color="#a7f3d0" size={0.016} transparent opacity={0.4} />
      </points>
    </Canvas>
  );
}
