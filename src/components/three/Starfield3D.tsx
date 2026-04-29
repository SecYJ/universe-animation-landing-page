import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { starVertex, starFragment } from "./shaders/star.glsl";
import { scrollState } from "../../lib/scrollProgress";

interface Starfield3DProps {
  count?: number;
  radius?: number;
  depth?: number;
}

export default function Starfield3D({
  count = 6000,
  radius = 90,
  depth = 220,
}: Starfield3DProps) {
  const ref = useRef<THREE.Points>(null);
  const { camera } = useThree();

  const geometry = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const positions = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const twinkles = new Float32Array(count);
    const colors = new Float32Array(count * 3);

    const palette = [
      new THREE.Color("#e8e8ff"),
      new THREE.Color("#a8d6ff"),
      new THREE.Color("#ffd6a8"),
      new THREE.Color("#c2b8ff"),
    ];

    for (let i = 0; i < count; i++) {
      // Distribute in a thick spherical shell around origin
      const u = Math.random();
      const v = Math.random();
      const theta = u * Math.PI * 2;
      const phi = Math.acos(2 * v - 1);
      const r = radius + Math.random() * depth;
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
      positions[i * 3 + 2] = r * Math.cos(phi);

      sizes[i] = 0.4 + Math.random() * 1.6;
      twinkles[i] = Math.random();

      const c = palette[Math.floor(Math.random() * palette.length)];
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }

    g.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    g.setAttribute("aSize", new THREE.BufferAttribute(sizes, 1));
    g.setAttribute("aTwinkle", new THREE.BufferAttribute(twinkles, 1));
    g.setAttribute("aColor", new THREE.BufferAttribute(colors, 3));
    return g;
  }, [count, radius, depth]);

  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: starVertex,
        fragmentShader: starFragment,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: {
          uTime: { value: 0 },
          uWarp: { value: 0 },
          uCameraForward: { value: new THREE.Vector3(0, 0, -1) },
        },
      }),
    [],
  );

  useEffect(() => {
    return () => {
      geometry.dispose();
      material.dispose();
    };
  }, [geometry, material]);

  useFrame((_, dt) => {
    const u = material.uniforms;
    u.uTime.value += Math.min(0.05, dt);
    u.uWarp.value = scrollState.warp;
    camera.getWorldDirection(u.uCameraForward.value);
  });

  return <points ref={ref} geometry={geometry} material={material} />;
}
