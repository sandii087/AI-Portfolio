"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { onPortfolioAction } from "@/lib/portfolio-controller";

/* ---------- geometry helpers ---------- */

function fibonacciSphere(count: number, radius: number): THREE.Vector3[] {
  const points: THREE.Vector3[] = [];
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < count; i++) {
    const y = 1 - (i / (count - 1)) * 2;
    const r = Math.sqrt(1 - y * y);
    const theta = golden * i;
    points.push(new THREE.Vector3(Math.cos(theta) * r, y, Math.sin(theta) * r).multiplyScalar(radius));
  }
  return points;
}

/* ---------- allowlisted scene control ---------- */

export type SceneHighlight = "emerald" | "teal" | "amber" | "sky";

type SceneControlState = {
  paused: boolean;
  speed: number;
  highlight: SceneHighlight;
  impulseX: number;
  impulseY: number;
  revision: number;
};

const DEFAULT_SCENE_STATE: SceneControlState = {
  paused: false,
  speed: 1,
  highlight: "emerald",
  impulseX: 0,
  impulseY: 0,
  revision: 0,
};

const PALETTE: Record<
  SceneHighlight,
  { solid: string; line: string; point: string; dust: string; light: string }
> = {
  emerald: {
    solid: "#34d399",
    line: "#5eead4",
    point: "#a7f3d0",
    dust: "#99f6e4",
    light: "#6ee7b7",
  },
  teal: {
    solid: "#2dd4bf",
    line: "#5eead4",
    point: "#ccfbf1",
    dust: "#99f6e4",
    light: "#2dd4bf",
  },
  amber: {
    solid: "#f59e0b",
    line: "#fcd34d",
    point: "#fef3c7",
    dust: "#fde68a",
    light: "#fbbf24",
  },
  sky: {
    solid: "#38bdf8",
    line: "#7dd3fc",
    point: "#e0f2fe",
    dust: "#bae6fd",
    light: "#60a5fa",
  },
};

/* ---------- the network sphere ---------- */

function NetworkSphere({
  reducedMotion,
  control,
  onManualOverride,
}: {
  reducedMotion: boolean;
  control: React.MutableRefObject<SceneControlState>;
  onManualOverride: () => void;
}) {
  const group = useRef<THREE.Group>(null);
  const light = useRef<THREE.PointLight>(null);
  const solidMaterial = useRef<THREE.MeshBasicMaterial>(null);
  const innerWireMaterial = useRef<THREE.MeshBasicMaterial>(null);
  const coreMaterial = useRef<THREE.MeshBasicMaterial>(null);
  const shellMaterial = useRef<THREE.MeshBasicMaterial>(null);
  const pointsMaterial = useRef<THREE.PointsMaterial>(null);
  const linesMaterial = useRef<THREE.LineBasicMaterial>(null);
  const dustMaterial = useRef<THREE.PointsMaterial>(null);
  const pointer = useRef({ x: 0, y: 0 });
  const target = useRef({ x: 0, y: 0 });
  const dragging = useRef(false);
  const last = useRef({ x: 0, y: 0 });
  const velocity = useRef({ x: 0, y: 0 });
  const { gl } = useThree();

  useEffect(() => {
    const el = gl.domElement;
    const onMove = (event: PointerEvent) => {
      const rect = el.getBoundingClientRect();
      target.current.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      target.current.y = ((event.clientY - rect.top) / rect.height) * 2 - 1;
    };
    const onPointerDown = (event: PointerEvent) => {
      dragging.current = true;
      last.current = { x: event.clientX, y: event.clientY };
      // Manual interaction always wins over an AI-issued scene command.
      onManualOverride();
    };
    const onPointerMove = (event: PointerEvent) => {
      if (!dragging.current || !group.current) return;
      const dx = event.clientX - last.current.x;
      const dy = event.clientY - last.current.y;
      velocity.current.x = dx * 0.002;
      velocity.current.y = dy * 0.002;
      group.current.rotation.y += dx * 0.005;
      group.current.rotation.x += dy * 0.005;
      last.current = { x: event.clientX, y: event.clientY };
    };
    const onPointerUp = () => {
      dragging.current = false;
    };

    window.addEventListener("pointermove", onMove);
    el.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointerleave", onPointerUp);
    return () => {
      window.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointerleave", onPointerUp);
    };
  }, [gl, onManualOverride]);

  useFrame((state, delta) => {
    const sceneControl = control.current;
    const palette = PALETTE[sceneControl.highlight];

    pointer.current.x = THREE.MathUtils.damp(pointer.current.x, target.current.x, 2.2, delta);
    pointer.current.y = THREE.MathUtils.damp(pointer.current.y, target.current.y, 2.2, delta);

    if (group.current) {
      // Allowlisted rotation impulse (from the assistant / controller bus).
      if (sceneControl.impulseX !== 0 || sceneControl.impulseY !== 0) {
        group.current.rotation.y += sceneControl.impulseX;
        group.current.rotation.x += sceneControl.impulseY;
        sceneControl.impulseX = 0;
        sceneControl.impulseY = 0;
      }

      // Inertia after drag
      group.current.rotation.y += velocity.current.x;
      group.current.rotation.x += velocity.current.y;
      velocity.current.x *= 0.94;
      velocity.current.y *= 0.94;

      if (!sceneControl.paused) {
        // Pointer-driven tilt + idle rotation, scaled by the allowlisted speed.
        const idle = reducedMotion ? 0.05 : 0.12;
        group.current.rotation.y += delta * idle * sceneControl.speed;
      }
      group.current.rotation.x = THREE.MathUtils.damp(
        group.current.rotation.x,
        pointer.current.y * 0.5,
        1.6,
        delta
      );
      group.current.rotation.z = THREE.MathUtils.damp(
        group.current.rotation.z,
        -pointer.current.x * 0.3,
        1.6,
        delta
      );
    }

    if (light.current) {
      light.current.position.x = THREE.MathUtils.damp(light.current.position.x, pointer.current.x * 5, 4, delta);
      light.current.position.y = THREE.MathUtils.damp(light.current.position.y, -pointer.current.y * 4, 4, delta);
      light.current.color.set(palette.light);
    }
    solidMaterial.current?.color.set(palette.solid);
    innerWireMaterial.current?.color.set(palette.point);
    coreMaterial.current?.color.set(palette.solid);
    shellMaterial.current?.color.set(palette.point);
    pointsMaterial.current?.color.set(palette.point);
    linesMaterial.current?.color.set(palette.line);
    dustMaterial.current?.color.set(palette.dust);

    state.camera.position.x = THREE.MathUtils.damp(state.camera.position.x, pointer.current.x * 0.6, 2, delta);
    state.camera.position.y = THREE.MathUtils.damp(state.camera.position.y, -pointer.current.y * 0.45, 2, delta);
    state.camera.lookAt(0, 0, 0);
  });

  const { points, lines } = useMemo(() => {
    const pts = fibonacciSphere(140, 2.05);
    const linePositions: number[] = [];
    pts.forEach((p, i) => {
      const nearest: { d: number; j: number }[] = [];
      pts.forEach((q, j) => {
        if (i === j) return;
        nearest.push({ d: p.distanceTo(q), j });
      });
      nearest.sort((a, b) => a.d - b.d);
      for (const n of nearest.slice(0, 2)) {
        const q = pts[n.j];
        linePositions.push(p.x, p.y, p.z, q.x, q.y, q.z);
      }
    });
    return { points: pts, lines: new Float32Array(linePositions) };
  }, []);

  const pointGeometry = useMemo(() => {
    const geometry = new THREE.BufferGeometry();
    const arr = new Float32Array(points.length * 3);
    points.forEach((p, i) => {
      arr[i * 3] = p.x;
      arr[i * 3 + 1] = p.y;
      arr[i * 3 + 2] = p.z;
    });
    geometry.setAttribute("position", new THREE.BufferAttribute(arr, 3));
    return geometry;
  }, [points]);

  const lineGeometry = useMemo(() => {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(lines, 3));
    return geometry;
  }, [lines]);

  const dustPositions = useMemo(
    () => new Float32Array(Array.from({ length: 220 * 3 }, () => (Math.random() - 0.5) * 9)),
    []
  );

  useEffect(() => {
    return () => {
      pointGeometry.dispose();
      lineGeometry.dispose();
    };
  }, [pointGeometry, lineGeometry]);

  return (
    <>
      <pointLight ref={light} position={[0, 0, 4]} intensity={30} color={PALETTE.emerald.light} distance={12} decay={2} />
      <ambientLight intensity={0.4} />
      <group ref={group}>
        {/* Wireframe solids */}
        <mesh>
          <icosahedronGeometry args={[1.55, 1]} />
          <meshBasicMaterial ref={solidMaterial} color={PALETTE.emerald.solid} wireframe transparent opacity={0.14} />
        </mesh>
        <mesh rotation={[0.4, 0.7, 0.1]}>
          <icosahedronGeometry args={[1.15, 0]} />
          <meshBasicMaterial ref={innerWireMaterial} color={PALETTE.emerald.point} wireframe transparent opacity={0.2} />
        </mesh>
        <mesh>
          <icosahedronGeometry args={[0.5, 1]} />
          <meshBasicMaterial ref={coreMaterial} color={PALETTE.emerald.solid} wireframe transparent opacity={0.5} />
        </mesh>
        <mesh>
          <sphereGeometry args={[0.3, 20, 20]} />
          <meshBasicMaterial ref={shellMaterial} color={PALETTE.emerald.point} transparent opacity={0.12} />
        </mesh>

        {/* Particle network */}
        <points geometry={pointGeometry}>
          <pointsMaterial
            ref={pointsMaterial}
            size={0.028}
            color={PALETTE.emerald.point}
            transparent
            opacity={0.85}
            sizeAttenuation
          />
        </points>
        <lineSegments geometry={lineGeometry}>
          <lineBasicMaterial ref={linesMaterial} color={PALETTE.emerald.line} transparent opacity={0.14} />
        </lineSegments>

        {/* Surrounding dust field */}
        <points>
          <bufferGeometry>
            <bufferAttribute attach="attributes-position" args={[dustPositions, 3]} />
          </bufferGeometry>
          <pointsMaterial ref={dustMaterial} size={0.012} color={PALETTE.emerald.dust} transparent opacity={0.35} />
        </points>
      </group>
    </>
  );
}

/* ---------- exported scene with graceful fallback ---------- */

export default function HeroScene() {
  const [webgl, setWebgl] = useState<boolean | null>(null);
  const [reducedMotion, setReducedMotion] = useState(false);
  const controlRef = useRef<SceneControlState>({ ...DEFAULT_SCENE_STATE });
  const [sceneStatus, setSceneStatus] = useState({
    paused: false,
    speed: 1,
    highlight: "emerald" as SceneHighlight,
    revision: 0,
  });

  const publishStatus = useCallback(() => {
    const current = controlRef.current;
    setSceneStatus({
      paused: current.paused,
      speed: current.speed,
      highlight: current.highlight,
      revision: current.revision,
    });
  }, []);

  const handleManualOverride = useCallback(() => {
    const current = controlRef.current;
    current.paused = false;
    current.speed = 1;
    current.highlight = "emerald";
    current.impulseX = 0;
    current.impulseY = 0;
    current.revision += 1;
    publishStatus();
  }, [publishStatus]);

  useEffect(() => {
    try {
      const canvas = document.createElement("canvas");
      setWebgl(Boolean(canvas.getContext("webgl2") || canvas.getContext("webgl")));
    } catch {
      setWebgl(false);
    }
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(query.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    return onPortfolioAction((action) => {
      const current = controlRef.current;
      if (action.type === "control_3d_scene" && action.target !== "sphere") {
        if (action.command === "pause") current.paused = true;
        if (action.command === "resume") current.paused = false;
        if (action.command === "rotate") {
          current.paused = false;
          current.impulseX += 0.22;
        }
        if (action.command === "faster") current.speed = Math.min(3, Math.round(current.speed * 1.5 * 100) / 100);
        if (action.command === "slower") current.speed = Math.max(0.25, Math.round((current.speed / 1.5) * 100) / 100);
        if (action.command === "highlight") current.highlight = action.highlight ?? "emerald";
        current.revision += 1;
        publishStatus();
      } else if (action.type === "reset_3d_view") {
        current.paused = false;
        current.speed = 1;
        current.highlight = "emerald";
        current.impulseX = 0;
        current.impulseY = 0;
        current.revision += 1;
        publishStatus();
      }
    });
  }, [publishStatus]);

  if (webgl === null) return <div className="h-full w-full" aria-hidden />;

  if (!webgl) {
    return (
      <div
        className="grid h-full w-full place-items-center"
        role="img"
        aria-label="Interactive 3D particle network sphere (static fallback)"
        data-scene-paused={String(sceneStatus.paused)}
        data-scene-speed={String(sceneStatus.speed)}
        data-scene-highlight={sceneStatus.highlight}
        data-scene-revision={sceneStatus.revision}
      >
        <div className="relative h-64 w-64 rounded-full border border-emerald-200/20">
          <div className="absolute inset-10 rounded-full border border-emerald-200/10" />
          <div className="absolute inset-20 rounded-full bg-emerald-300/10" />
        </div>
      </div>
    );
  }

  return (
    <div
      className="h-full w-full"
      role="img"
      aria-label="Interactive 3D particle network sphere"
      data-scene-paused={String(sceneStatus.paused)}
      data-scene-speed={String(sceneStatus.speed)}
      data-scene-highlight={sceneStatus.highlight}
      data-scene-revision={sceneStatus.revision}
    >
      <Canvas camera={{ position: [0, 0, 5], fov: 45 }} dpr={[1, 1.75]} gl={{ antialias: true, alpha: true }}>
        <NetworkSphere
          reducedMotion={reducedMotion}
          control={controlRef}
          onManualOverride={handleManualOverride}
        />
      </Canvas>
    </div>
  );
}
