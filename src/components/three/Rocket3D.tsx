import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { exhaustVertex, exhaustFragment } from "./shaders/exhaust.glsl";

interface Rocket3DProps {
  /** 0..1 — rocket altitude in section */
  progress: { current: number };
  /** 0..1 — countdown that triggers ignition at >= 1 */
  ignition: { current: number };
}

const PARTICLE_COUNT = 600;

export default function Rocket3D({ progress, ignition }: Rocket3DProps) {
  const groupRef = useRef<THREE.Group>(null);
  const exhaustRef = useRef<THREE.Points>(null);

  const exhaustGeometry = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const pos = new Float32Array(PARTICLE_COUNT * 3);
    const off = new Float32Array(PARTICLE_COUNT);
    const spd = new Float32Array(PARTICLE_COUNT);
    const sz = new Float32Array(PARTICLE_COUNT);
    const hu = new Float32Array(PARTICLE_COUNT);
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      pos[i * 3] = 0;
      pos[i * 3 + 1] = 0;
      pos[i * 3 + 2] = 0;
      off[i] = Math.random() * 1.4;
      spd[i] = 0.7 + Math.random() * 0.7;
      sz[i] = 0.25 + Math.random() * 0.6;
      hu[i] = Math.random();
    }
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("aOffset", new THREE.BufferAttribute(off, 1));
    g.setAttribute("aSpeed", new THREE.BufferAttribute(spd, 1));
    g.setAttribute("aSize", new THREE.BufferAttribute(sz, 1));
    g.setAttribute("aHue", new THREE.BufferAttribute(hu, 1));
    return g;
  }, []);

  const exhaustMaterial = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: exhaustVertex,
        fragmentShader: exhaustFragment,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: { uTime: { value: 0 } },
      }),
    [],
  );

  useEffect(() => {
    return () => {
      exhaustGeometry.dispose();
      exhaustMaterial.dispose();
    };
  }, [exhaustGeometry, exhaustMaterial]);

  useFrame((_, dt) => {
    exhaustMaterial.uniforms.uTime.value += dt;
    if (groupRef.current) {
      // Rocket altitude — climb after ignition (progress > ignition threshold)
      const fired = ignition.current >= 0.99 ? 1 : 0;
      const climb = fired * progress.current;
      groupRef.current.position.y = -2.5 + climb * 14;
      // Slight rotation as it ascends
      groupRef.current.rotation.z = -0.04 + climb * 0.08;
    }
    if (exhaustRef.current) {
      // Hide exhaust until ignition
      const visible = ignition.current >= 0.99;
      exhaustRef.current.visible = visible;
    }
  });

  return (
    <group ref={groupRef} position={[0, -2.5, -10]}>
      {/* Rocket body — low-poly */}
      <mesh position={[0, 0.35, 0]}>
        <coneGeometry args={[0.35, 1.0, 16]} />
        <meshStandardMaterial color="#e8e8ff" emissive="#1a1a3a" metalness={0.5} roughness={0.4} />
      </mesh>
      <mesh position={[0, -0.65, 0]}>
        <cylinderGeometry args={[0.35, 0.35, 2.0, 16]} />
        <meshStandardMaterial color="#cfd0e8" emissive="#0a0a2e" metalness={0.6} roughness={0.35} />
      </mesh>
      {/* Window */}
      <mesh position={[0, 0.05, 0.34]}>
        <sphereGeometry args={[0.1, 16, 16]} />
        <meshBasicMaterial color="#4dffff" />
      </mesh>
      {/* Fins */}
      {[0, 90, 180, 270].map((deg) => (
        <mesh key={deg} position={[0, -1.5, 0]} rotation={[0, (deg * Math.PI) / 180, 0]}>
          <coneGeometry args={[0.15, 0.6, 4]} />
          <meshStandardMaterial color="#7b2ff7" emissive="#7b2ff7" emissiveIntensity={0.3} metalness={0.3} roughness={0.5} />
        </mesh>
      ))}
      {/* Engine bell */}
      <mesh position={[0, -1.85, 0]}>
        <cylinderGeometry args={[0.32, 0.4, 0.3, 16]} />
        <meshStandardMaterial color="#1c1d33" metalness={0.8} roughness={0.4} />
      </mesh>
      {/* Exhaust */}
      <points ref={exhaustRef} position={[0, -2.0, 0]} geometry={exhaustGeometry} material={exhaustMaterial} />
      {/* Lights */}
      <pointLight position={[2, 1, 1]} intensity={1.2} color="#7b2ff7" />
      <pointLight position={[-1, -2, 2]} intensity={0.8} color="#ff2fe0" />
    </group>
  );
}
