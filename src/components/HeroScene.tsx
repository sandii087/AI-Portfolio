"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";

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

/* ---------- the network sphere ---------- */

function NetworkSphere({ reducedMotion }: { reducedMotion: boolean }) {
  const group = useRef<THREE.Group>(null);
  const light = useRef<THREE.PointLight>(null);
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
    const down = () => (dragging.current = true);
    const move = (event: PointerEvent) => {
      if (!dragging.current || !group.current) return;
      const dx = event.clientX - last.current.x;
      const dy = event.clientY - last.current.y;
      velocity.current.x = dx * 0.002;
      velocity.current.y = dy * 0.002;
      group.current.rotation.y += dx * 0.005;
      group.current.rotation.x += dy * 0.005;
      last.current = { x: event.clientX, y: event.clientY };
    };
    const up = () => (dragging.current = false);

    window.addEventListener("pointermove", onMove);
    el.addEventListener("pointerdown", (e) => {
      dragging.current = true;
      last.current = { x: e.clientX, y: e.clientY };
      down();
    });
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointerleave", up);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointerleave", up);
    };
  }, [gl]);

  useFrame((state, delta) => {
    pointer.current.x = THREE.MathUtils.damp(pointer.current.x, target.current.x, 2.2, delta);
    pointer.current.y = THREE.MathUtils.damp(pointer.current.y, target.current.y, 2.2, delta);

    if (group.current) {
      // Inertia after drag
      group.current.rotation.y += velocity.current.x;
      group.current.rotation.x += velocity.current.y;
      velocity.current.x *= 0.94;
      velocity.current.y *= 0.94;

      // Pointer-driven tilt + idle rotation
      const idle = reducedMotion ? 0.05 : 0.12;
      group.current.rotation.y += delta * idle;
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
    }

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

  useEffect(() => {
    return () => {
      pointGeometry.dispose();
      lineGeometry.dispose();
    };
  }, [pointGeometry, lineGeometry]);

  return (
    <>
      <pointLight ref={light} position={[0, 0, 4]} intensity={30} color="#6ee7b7" distance={12} decay={2} />
      <ambientLight intensity={0.4} />
      <group ref={group}>
        {/* Wireframe solids */}
        <mesh>
          <icosahedronGeometry args={[1.55, 1]} />
          <meshBasicMaterial color="#2dd4bf" wireframe transparent opacity={0.14} />
        </mesh>
        <mesh rotation={[0.4, 0.7, 0.1]}>
          <icosahedronGeometry args={[1.15, 0]} />
          <meshBasicMaterial color="#a7f3d0" wireframe transparent opacity={0.2} />
        </mesh>
        <mesh>
          <icosahedronGeometry args={[0.5, 1]} />
          <meshBasicMaterial color="#34d399" wireframe transparent opacity={0.5} />
        </mesh>
        <mesh>
          <sphereGeometry args={[0.3, 20, 20]} />
          <meshBasicMaterial color="#a7f3d0" transparent opacity={0.12} />
        </mesh>

        {/* Particle network */}
        <points geometry={pointGeometry}>
          <pointsMaterial size={0.028} color="#a7f3d0" transparent opacity={0.85} sizeAttenuation />
        </points>
        <lineSegments geometry={lineGeometry}>
          <lineBasicMaterial color="#5eead4" transparent opacity={0.14} />
        </lineSegments>

        {/* Surrounding dust field */}
        <points>
          <bufferGeometry>
            <bufferAttribute
              attach="attributes-position"
              args={[
                new Float32Array(
                  Array.from({ length: 220 * 3 }, () => (Math.random() - 0.5) * 9)
                ),
                3,
              ]}
            />
          </bufferGeometry>
          <pointsMaterial size={0.012} color="#99f6e4" transparent opacity={0.35} />
        </points>
      </group>
    </>
  );
}

/* ---------- exported scene with graceful fallback ---------- */

export default function HeroScene() {
  const [webgl, setWebgl] = useState<boolean | null>(null);
  const [reducedMotion, setReducedMotion] = useState(false);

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

  if (webgl === null) return <div className="h-full w-full" aria-hidden />;

  if (!webgl) {
    return (
      <div className="grid h-full w-full place-items-center" aria-hidden>
        <div className="relative h-64 w-64 rounded-full border border-emerald-200/20">
          <div className="absolute inset-10 rounded-full border border-emerald-200/10" />
          <div className="absolute inset-20 rounded-full bg-emerald-300/10" />
        </div>
      </div>
    );
  }

  return (
    <div className="h-full w-full" role="img" aria-label="Interactive 3D particle network sphere">
      <Canvas camera={{ position: [0, 0, 5], fov: 45 }} dpr={[1, 1.75]} gl={{ antialias: true, alpha: true }}>
        <NetworkSphere reducedMotion={reducedMotion} />
      </Canvas>
    </div>
  );
}
