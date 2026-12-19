"use client";

import { useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";

export type AgentNode = {
  id: string;
  label: string;
  detail: string;
  color: string;
  radius: number;
};

export const agentNodes: AgentNode[] = [
  { id: "request", label: "Request", detail: "User intent enters the system", color: "#a7f3d0", radius: 3.0 },
  { id: "agent", label: "Agent", detail: "Plans a bounded response", color: "#34d399", radius: 3.0 },
  { id: "tool", label: "Tool", detail: "Allowlisted execution only", color: "#6ee7b7", radius: 3.0 },
  { id: "evidence", label: "Evidence", detail: "Result captured and inspected", color: "#fcd34d", radius: 3.0 },
  { id: "verdict", label: "Verdict", detail: "Deterministic, reproducible", color: "#fda4af", radius: 3.0 },
  { id: "review", label: "Review", detail: "Human check when uncertain", color: "#93c5fd", radius: 3.0 },
];

function Orb({
  node,
  index,
  selected,
  onSelect,
  paused,
}: {
  node: AgentNode;
  index: number;
  selected: string | null;
  onSelect: (id: string) => void;
  paused: boolean;
}) {
  const group = useRef<THREE.Group>(null);
  const mesh = useRef<THREE.Mesh>(null);
  const [hovered, setHovered] = useState(false);
  const angle = (index / agentNodes.length) * Math.PI * 2;

  useFrame((state, delta) => {
    if (!group.current || paused) return;
    const t = state.clock.elapsedTime;
    const a = angle + t * 0.18;
    group.current.position.set(
      Math.cos(a) * node.radius,
      Math.sin(a * 1.4 + index) * 0.85,
      Math.sin(a) * node.radius * 0.55
    );
    if (mesh.current) {
      mesh.current.rotation.y += delta * 0.5;
      const target = selected === node.id || hovered ? 1.45 : 1;
      const s = THREE.MathUtils.lerp(mesh.current.scale.x, target, 0.12);
      mesh.current.scale.setScalar(s);
    }
  });

  const isActive = selected === node.id || hovered;

  return (
    <group ref={group}>
      <mesh
        ref={mesh}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHovered(true);
          document.body.style.cursor = "pointer";
        }}
        onPointerOut={() => {
          setHovered(false);
          document.body.style.cursor = "auto";
        }}
        onClick={(e) => {
          e.stopPropagation();
          onSelect(node.id);
        }}
      >
        <icosahedronGeometry args={[0.42, isActive ? 2 : 1]} />
        <meshStandardMaterial
          color={node.color}
          emissive={node.color}
          emissiveIntensity={isActive ? 1.6 : 0.55}
          roughness={0.25}
          metalness={0.35}
          wireframe={isActive}
        />
      </mesh>
      {isActive && (
        <mesh>
          <sphereGeometry args={[0.72, 16, 16]} />
          <meshBasicMaterial color={node.color} transparent opacity={0.08} />
        </mesh>
      )}
    </group>
  );
}

function Core({ paused }: { paused: boolean }) {
  const outer = useRef<THREE.Mesh>(null);
  const inner = useRef<THREE.Mesh>(null);
  useFrame((_, delta) => {
    if (paused) return;
    if (outer.current) {
      outer.current.rotation.y += delta * 0.18;
      outer.current.rotation.x += delta * 0.06;
    }
    if (inner.current) inner.current.rotation.y -= delta * 0.35;
  });
  return (
    <group>
      <mesh ref={outer}>
        <icosahedronGeometry args={[1.25, 1]} />
        <meshStandardMaterial
          color="#059669"
          emissive="#10b981"
          emissiveIntensity={0.75}
          wireframe
          transparent
          opacity={0.55}
        />
      </mesh>
      <mesh ref={inner}>
        <octahedronGeometry args={[0.72, 0]} />
        <meshStandardMaterial
          color="#34d399"
          emissive="#34d399"
          emissiveIntensity={1.3}
          roughness={0.2}
          metalness={0.6}
        />
      </mesh>
      <mesh>
        <sphereGeometry args={[1.75, 32, 32]} />
        <meshBasicMaterial color="#10b981" transparent opacity={0.035} />
      </mesh>
    </group>
  );
}

function OrbitRings({ paused }: { paused: boolean }) {
  const group = useRef<THREE.Group>(null);
  useFrame((_, delta) => {
    if (group.current && !paused) group.current.rotation.z += delta * 0.05;
  });
  return (
    <group ref={group} rotation={[Math.PI / 2.6, 0, 0]}>
      {[2.1, 2.65, 3.2].map((r) => (
        <mesh key={r}>
          <torusGeometry args={[r, 0.006, 6, 96]} />
          <meshBasicMaterial color="#34d399" transparent opacity={0.22} />
        </mesh>
      ))}
    </group>
  );
}

export default function AgentScene({
  selected,
  onSelect,
  paused,
}: {
  selected: string | null;
  onSelect: (id: string) => void;
  paused: boolean;
}) {
  const dust = useMemo(() => {
    const positions = new Float32Array(220 * 3);
    for (let i = 0; i < 220; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 11;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 6;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 6;
    }
    return positions;
  }, []);

  return (
    <Canvas
      camera={{ position: [0, 0.4, 8.6], fov: 45 }}
      dpr={[1, 1.75]}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      role="img"
      aria-label="Interactive 3D visualisation of an AI evaluation pipeline"
    >
      <ambientLight intensity={1.1} />
      <pointLight position={[4, 5, 5]} intensity={45} color="#34d399" />
      <pointLight position={[-5, -3, 3]} intensity={22} color="#0ea5e9" />
      <OrbitRings paused={paused} />
      <Core paused={paused} />
      {agentNodes.map((node, index) => (
        <Orb
          key={node.id}
          node={node}
          index={index}
          selected={selected}
          onSelect={onSelect}
          paused={paused}
        />
      ))}
      <points>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[dust, 3]} />
        </bufferGeometry>
        <pointsMaterial color="#6ee7b7" size={0.018} transparent opacity={0.45} />
      </points>
    </Canvas>
  );
}
