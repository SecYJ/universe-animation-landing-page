import { useEffect, useEffect as useEffectR, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { EffectComposer, Bloom } from "@react-three/postprocessing";
import * as THREE from "three";
import Starfield3D from "./Starfield3D";
import Nebula from "./Nebula";
import Planet3D from "./Planet3D";
import { initScrollState, scrollState } from "../../lib/scrollProgress";
import { applyScrollCamera } from "../../lib/sceneCamera";
import { rectCenterToWorld, debounce } from "../../lib/dom";
import { hoverRefs } from "../../lib/planetHover";

const PLANET_DEF = [
  { cat: "EX-001", colorA: "#ffd9a8", colorB: "#6b3010", atmo: "#ffb547" },
  { cat: "EX-014", colorA: "#b9e6ff", colorB: "#062b56", atmo: "#00d4ff" },
  { cat: "EX-039", colorA: "#f0c8ff", colorB: "#100333", atmo: "#7b2ff7" },
  { cat: "EX-077", colorA: "#ffbcd9", colorB: "#1a020c", atmo: "#ff2fe0" },
];

function PlanetsLayer() {
  const { camera, size } = useThree();
  const [positions, setPositions] = useState<Record<string, [number, number, number]>>({});

  useEffectR(() => {
    const recompute = () => {
      const out: Record<string, [number, number, number]> = {};
      PLANET_DEF.forEach((p) => {
        const el = document.querySelector<HTMLElement>(`[data-planet-slot="${p.cat}"]`);
        if (!el) return;
        const rect = el.getBoundingClientRect();
        const w = rectCenterToWorld(
          rect,
          camera as THREE.PerspectiveCamera,
          { width: size.width, height: size.height },
          18, // depth in front of camera
        );
        out[p.cat] = [w.x, w.y, w.z];
      });
      setPositions(out);
    };

    recompute();
    const debounced = debounce(recompute, 100);
    window.addEventListener("resize", debounced);
    window.addEventListener("scroll", debounced, { passive: true });
    return () => {
      window.removeEventListener("resize", debounced);
      window.removeEventListener("scroll", debounced);
    };
  }, [camera, size]);

  return (
    <>
      {PLANET_DEF.map((p) =>
        positions[p.cat] ? (
          <Planet3D
            key={p.cat}
            position={positions[p.cat]}
            radius={1.6}
            colorA={p.colorA}
            colorB={p.colorB}
            atmo={p.atmo}
            hoverRef={hoverRefs[p.cat]}
          />
        ) : null,
      )}
    </>
  );
}

function CameraRig() {
  const { camera } = useThree();
  useFrame(() => {
    applyScrollCamera(camera, scrollState.progress);
  });
  return null;
}

function isMobile() {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(max-width: 768px)").matches;
}

export default function UniverseScene() {
  const [mobile, setMobile] = useState(false);
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    initScrollState();
    setMobile(window.matchMedia("(max-width: 768px)").matches);
    setReduced(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, []);

  const dpr: [number, number] = [1, 1.5];

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0"
      style={{ zIndex: -1 }}
    >
      <Canvas
        gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
        dpr={dpr}
        camera={{ position: [0, 0, 0], fov: 60, near: 0.1, far: 1000 }}
        frameloop={reduced ? "demand" : "always"}
      >
        <color attach="background" args={["#02020e"]} />
        <fog attach="fog" args={["#02020e", 60, 320]} />
        <Nebula />
        <Starfield3D count={mobile ? 2000 : 6000} />
        <PlanetsLayer />
        {!reduced && <CameraRig />}
        {!mobile && !reduced && (
          <EffectComposer>
            <Bloom intensity={0.85} luminanceThreshold={0.35} luminanceSmoothing={0.18} mipmapBlur />
          </EffectComposer>
        )}
      </Canvas>
    </div>
  );
}
