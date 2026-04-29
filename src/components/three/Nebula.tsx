// src/components/three/Nebula.tsx
import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { nebulaVertex, nebulaFragment } from "./shaders/nebula.glsl";

export default function Nebula() {
  const matRef = useRef<THREE.ShaderMaterial>(null);

  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: nebulaVertex,
        fragmentShader: nebulaFragment,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: {
          uTime: { value: 0 },
          uColorA: { value: new THREE.Color("#7b2ff7") },
          uColorB: { value: new THREE.Color("#00d4ff") },
        },
      }),
    [],
  );

  useEffect(() => {
    return () => {
      material.dispose();
    };
  }, [material]);

  useFrame((_, dt) => {
    material.uniforms.uTime.value += Math.min(0.05, dt);
  });

  return (
    <mesh position={[0, 0, -200]} renderOrder={-1}>
      <planeGeometry args={[400, 260]} />
      <primitive ref={matRef} object={material} attach="material" />
    </mesh>
  );
}
