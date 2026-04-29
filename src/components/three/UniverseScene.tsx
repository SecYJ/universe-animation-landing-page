import { useEffect, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { EffectComposer, Bloom } from "@react-three/postprocessing";
import Starfield3D from "./Starfield3D";
import Nebula from "./Nebula";
import { initScrollState, scrollState } from "../../lib/scrollProgress";
import { applyScrollCamera } from "../../lib/sceneCamera";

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
