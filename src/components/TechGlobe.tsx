"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { Environment, Lightformer } from "@react-three/drei";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";

export type GlobeRotation = { current: THREE.Quaternion };
type Quality = "high" | "low";

const GLOBE_RADIUS = 1.55;

/**
 * Fresnel rim: a thin, view-dependent highlight so the glass edge reads as a
 * physical surface without painting the whole sphere.
 */
function FresnelShell() {
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uColor: { value: new THREE.Color("#a7f3d0") },
          uPower: { value: 2.8 },
          uIntensity: { value: 0.36 },
        },
        vertexShader: /* glsl */ `
          varying vec3 vNormal;
          varying vec3 vView;
          void main() {
            vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
            vNormal = normalize(normalMatrix * normal);
            vView = normalize(-mvPosition.xyz);
            gl_Position = projectionMatrix * mvPosition;
          }
        `,
        fragmentShader: /* glsl */ `
          uniform vec3 uColor;
          uniform float uPower;
          uniform float uIntensity;
          varying vec3 vNormal;
          varying vec3 vView;
          void main() {
            float fresnel = pow(1.0 - clamp(dot(vNormal, vView), 0.0, 1.0), uPower);
            gl_FragColor = vec4(uColor, fresnel * uIntensity);
          }
        `,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    []
  );
  useEffect(() => () => material.dispose(), [material]);
  return (
    <mesh scale={1.004} renderOrder={3}>
      <sphereGeometry args={[GLOBE_RADIUS, 64, 64]} />
      <primitive object={material} attach="material" />
    </mesh>
  );
}

function GlassShell({ quality }: { quality: Quality }) {
  const segments = quality === "high" ? 64 : 40;
  const high = quality === "high";
  return (
    <group>
      {/* Transparent glass body with subtle emerald attenuation. */}
      <mesh renderOrder={2}>
        <sphereGeometry args={[GLOBE_RADIUS, segments, segments]} />
        <meshPhysicalMaterial
          color={high ? "#dcfbf1" : "#0c211b"}
          metalness={0}
          roughness={high ? 0.1 : 0.2}
          transmission={high ? 1 : 0}
          thickness={0.18}
          ior={1.35}
          clearcoat={high ? 0.3 : 0.15}
          clearcoatRoughness={0.06}
          envMapIntensity={0.55}
          attenuationColor="#7df0cb"
          attenuationDistance={6}
          transparent={!high}
          opacity={high ? 1 : 0.6}
          depthWrite={false}
        />
      </mesh>
      {/* Soft inner atmosphere. */}
      <mesh scale={1.01}>
        <sphereGeometry args={[GLOBE_RADIUS, 32, 32]} />
        <meshBasicMaterial
          color="#34d399"
          transparent
          opacity={0.022}
          side={THREE.BackSide}
          depthWrite={false}
        />
      </mesh>
      <FresnelShell />
    </group>
  );
}

/**
 * The faint internal structure gives the glass genuine depth. It rotates with
 * the globe quaternion so the object reads as one solid piece.
 */
function InnerStructure({ rotation }: { rotation: GlobeRotation }) {
  const group = useRef<THREE.Group>(null);
  useFrame(() => {
    if (group.current) group.current.quaternion.copy(rotation.current);
  });
  return (
    <group ref={group}>
      <mesh>
        <icosahedronGeometry args={[1.02, 0]} />
        <meshBasicMaterial color="#6ee7b7" wireframe transparent opacity={0.025} depthWrite={false} />
      </mesh>
      <mesh>
        <sphereGeometry args={[0.1, 24, 24]} />
        <meshBasicMaterial color="#d1fae5" transparent opacity={0.12} />
      </mesh>
    </group>
  );
}

export default function TechGlobe({
  rotation,
  quality,
  active,
  className = "",
}: {
  rotation: GlobeRotation;
  quality: Quality;
  active: boolean;
  className?: string;
}) {
  const high = quality === "high";
  return (
    <Canvas
      className={className}
      style={{ pointerEvents: "none" }}
      frameloop={active ? "always" : "never"}
      dpr={[1, high ? 1.5 : 1.2]}
      camera={{ position: [0, 0, 4.2], fov: 42, near: 0.1, far: 20 }}
      gl={{ antialias: !high, alpha: true, powerPreference: "high-performance" }}
    >
      <color attach="background" args={["#070a0b"]} />
      <Environment resolution={high ? 128 : 64} frames={1}>
        <Lightformer intensity={0.6} position={[0, 4, -2]} scale={[10, 3, 1]} color="#d8fff2" />
        <Lightformer intensity={0.7} position={[-4, -2, 2]} scale={[6, 6, 1]} color="#34d399" />
        <Lightformer intensity={0.4} position={[4, 1, 1]} scale={[4, 4, 1]} color="#67e8f9" />
        <Lightformer intensity={0.25} position={[0, 0, -6]} scale={[16, 16, 1]} color="#0f2e27" />
        <Lightformer intensity={0.3} position={[6, 0, 0]} rotation={[0, -Math.PI / 2, 0]} scale={[8, 8, 1]} color="#163a30" />
        <Lightformer intensity={0.3} position={[-6, 0, 0]} rotation={[0, Math.PI / 2, 0]} scale={[8, 8, 1]} color="#163a30" />
        <Lightformer intensity={0.22} position={[0, -6, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[8, 8, 1]} color="#0c241e" />
      </Environment>
      <ambientLight intensity={0.15} />
      <directionalLight position={[3, 4, 5]} intensity={0.7} color="#eafff7" />
      <directionalLight position={[-4, -1, 3]} intensity={0.35} color="#34d399" />
      <pointLight position={[0, 0, 2.4]} intensity={0.4} color="#6ee7b7" distance={7} />
      <GlassShell quality={quality} />
      <InnerStructure rotation={rotation} />
    </Canvas>
  );
}
