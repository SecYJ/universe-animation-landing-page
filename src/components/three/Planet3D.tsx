import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { planetVertex, planetFragment } from "./shaders/planet.glsl";

export interface Planet3DProps {
  position: [number, number, number];
  radius?: number;
  colorA: string;
  colorB: string;
  atmo: string;
  rotationSpeed?: number;
  hoverRef?: { current: number }; // 0..1
}

export default function Planet3D({
  position,
  radius = 1.4,
  colorA,
  colorB,
  atmo,
  rotationSpeed = 0.06,
  hoverRef,
}: Planet3DProps) {
  const meshRef = useRef<THREE.Mesh>(null);

  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: planetVertex,
        fragmentShader: planetFragment,
        uniforms: {
          uTime: { value: 0 },
          uColorA: { value: new THREE.Color(colorA) },
          uColorB: { value: new THREE.Color(colorB) },
          uAtmo: { value: new THREE.Color(atmo) },
          uSunDir: { value: new THREE.Vector3(1, 0.4, 0.6).normalize() },
          uCameraPos: { value: new THREE.Vector3() },
          uHoverIntensity: { value: 0 },
        },
      }),
    [colorA, colorB, atmo],
  );

  useEffect(() => () => material.dispose(), [material]);

  useFrame((state, dt) => {
    const u = material.uniforms;
    u.uTime.value += dt;
    u.uCameraPos.value.copy(state.camera.position);
    if (hoverRef) {
      // Ease toward hoverRef
      u.uHoverIntensity.value += (hoverRef.current - u.uHoverIntensity.value) * 0.1;
    }
    if (meshRef.current) {
      meshRef.current.rotation.y += rotationSpeed * dt;
    }
  });

  return (
    <mesh ref={meshRef} position={position}>
      <sphereGeometry args={[radius, 64, 64]} />
      <primitive object={material} attach="material" />
    </mesh>
  );
}
