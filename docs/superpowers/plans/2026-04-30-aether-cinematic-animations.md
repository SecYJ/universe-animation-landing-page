# ÆTHER Cinematic Animations — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Upgrade the ÆTHER landing-page animations from generic fade-ins to a cinematic Scene + Spine experience: 3D starfield warp, 3D planets, 3D rocket, persistent HUD spine, and per-section choreography that earns every scroll.

**Architecture:** Single fixed-position React Three Fiber canvas (`<UniverseScene>`) renders the universe (stars, nebula, planets, rocket) behind the DOM. DOM (Astro + React + Tailwind) renders the cockpit HUD, headings, body, telemetry, timeline. A single shared `scrollState` ref is updated by one GSAP ScrollTrigger and read by both DOM-side animations and R3F's `useFrame`. Six implementation passes; each leaves the site shippable.

**Tech Stack:** Astro 6 · React 19 · TypeScript · Tailwind 4 · GSAP 3 (+ ScrollTrigger) · Three.js · @react-three/fiber · @react-three/drei · @react-three/postprocessing · bun (runtime + package manager)

**Spec:** `docs/superpowers/specs/2026-04-30-aether-cinematic-animations-design.md`

---

## File Structure (locked decisions)

**New (created across passes):**
- `src/lib/scrollProgress.ts` — single shared scroll state, ScrollTrigger setup, velocity easing
- `src/lib/sceneCamera.ts` — keyframed camera path, scroll → camera transform mapping
- `src/lib/dom.ts` — small helpers (DOM rect → world coords, debounced resize)
- `src/components/three/UniverseScene.tsx` — R3F `<Canvas>` shell + scene composition
- `src/components/three/Starfield3D.tsx` — instanced points + warp shader
- `src/components/three/Nebula.tsx` — fullscreen-ish shader plane
- `src/components/three/Planet3D.tsx` — sphere with surface + Fresnel shader
- `src/components/three/Rocket3D.tsx` — low-poly rocket mesh + GPU exhaust
- `src/components/three/shaders/star.glsl.ts` — vertex/fragment for warp stars
- `src/components/three/shaders/nebula.glsl.ts` — fragment for volumetric noise
- `src/components/three/shaders/planet.glsl.ts` — surface + Fresnel
- `src/components/three/shaders/exhaust.glsl.ts` — GPU particle vertex/fragment
- `src/components/HUDOverlay.tsx` — corner HUD with scene labels + tickers
- `src/components/CursorComet.tsx` — cursor trail
- `src/components/FlightRibbon.tsx` — full-page SVG path drawn by scroll

**Modified across passes:**
- `src/pages/index.astro` — mount `<UniverseScene>`, `<HUDOverlay>`, `<CursorComet>`, `<FlightRibbon>`; add data attributes to anchor sections
- `src/components/HeroText.tsx` — scanline letter reveal; recede animation
- `src/components/PlanetCards.tsx` — transparent slot for WebGL planet alignment; hover wake-up
- `src/components/StatsCounter.tsx` — tune-in flicker, comet-head bars, radar sweep
- `src/components/SpaceTimeline.tsx` — visible comet head, ignition flares, page-turn slide
- `src/components/RocketLaunch.tsx` — replace SVG rocket with `<Rocket3D>` mount; countdown scrub; white-flash; camera shake
- `src/styles/global.css` — utilities: ignite flare, white-flash, scan sweep, focus-pull
- `src/components/StarField.tsx` — **deleted at end of Pass 1** (replaced by Starfield3D)

---

## Pass-Level Checkpoints

After each pass, a **Pass Checkpoint** task verifies build + smoke test + lists what should be visible in the browser. The user reviews, then we proceed to the next pass.

---

# PASS 1 — WebGL Core (3D Starfield + Nebula + Bloom + Camera)

**Outcome:** The page background becomes a real 3D star field. Stars warp toward you as you scroll. Volumetric nebula adds depth. Bloom makes neons glow.

---

### Task 1.1: Install dependencies

**Files:**
- Modify: `package.json` (via bun)

- [ ] **Step 1:** Run install

```bash
bun add three @react-three/fiber @react-three/drei @react-three/postprocessing
bun add -d @types/three
```

- [ ] **Step 2:** Verify in `package.json`

Run: `grep -E '"(three|@react-three)' package.json`
Expected: 4 lines listing `three`, `@react-three/fiber`, `@react-three/drei`, `@react-three/postprocessing`.

- [ ] **Step 3:** Commit

```bash
git add package.json bun.lock
git commit -m "chore: add three.js + r3f stack"
```

---

### Task 1.2: Shared scroll state module

**Files:**
- Create: `src/lib/scrollProgress.ts`

- [ ] **Step 1:** Write the file

```typescript
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

export interface ScrollState {
  /** 0..1 over full document scroll length */
  progress: number;
  /** Instantaneous scroll velocity in px/s, eased toward 0 when idle */
  velocity: number;
  /** Eased absolute velocity, normalized 0..1 (saturates ~3000 px/s) */
  warp: number;
}

export const scrollState: ScrollState = {
  progress: 0,
  velocity: 0,
  warp: 0,
};

let initialized = false;
let lastY = 0;
let lastT = 0;
let raf = 0;

export function initScrollState(): void {
  if (initialized || typeof window === "undefined") return;
  initialized = true;

  lastY = window.scrollY;
  lastT = performance.now();

  ScrollTrigger.create({
    trigger: document.body,
    start: "top top",
    end: "bottom bottom",
    onUpdate: (self) => {
      scrollState.progress = self.progress;
    },
  });

  // Velocity sampling — separate from ScrollTrigger to ensure smooth updates
  const tick = () => {
    const t = performance.now();
    const y = window.scrollY;
    const dt = Math.max(1, t - lastT);
    const instV = ((y - lastY) / dt) * 1000;

    // Ease velocity toward instantaneous; harder when accelerating, softer when decaying
    const k = 0.18;
    scrollState.velocity = scrollState.velocity + (instV - scrollState.velocity) * k;

    // Warp: normalized abs velocity with soft saturation
    const target = Math.min(1, Math.abs(scrollState.velocity) / 3000);
    const decayK = target > scrollState.warp ? 0.35 : 0.08;
    scrollState.warp = scrollState.warp + (target - scrollState.warp) * decayK;

    lastY = y;
    lastT = t;
    raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);
}

export function disposeScrollState(): void {
  if (raf) cancelAnimationFrame(raf);
  initialized = false;
}
```

- [ ] **Step 2:** Verify build

Run: `bun run build 2>&1 | tail -10`
Expected: `Complete!` line; no errors.

- [ ] **Step 3:** Commit

```bash
git add src/lib/scrollProgress.ts
git commit -m "feat: shared scroll state with eased velocity + warp"
```

---

### Task 1.3: Star vertex/fragment shaders

**Files:**
- Create: `src/components/three/shaders/star.glsl.ts`

- [ ] **Step 1:** Write file

```typescript
export const starVertex = /* glsl */ `
  attribute float aSize;
  attribute float aTwinkle;
  attribute vec3 aColor;
  uniform float uTime;
  uniform float uWarp;
  uniform vec3 uCameraForward;

  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);

    // Stretch streak: project camera-forward into view space, stretch point along it
    float streak = uWarp * 6.0;
    vec3 forwardView = normalize(vec3(modelViewMatrix * vec4(uCameraForward, 0.0)));
    mv.xyz -= forwardView * streak * (0.5 + aSize);

    gl_Position = projectionMatrix * mv;

    float dist = -mv.z;
    float baseSize = aSize * (180.0 / max(dist, 0.001));
    gl_PointSize = baseSize * (1.0 + uWarp * 1.4);

    float tw = 0.6 + 0.4 * sin(uTime * (0.6 + aTwinkle * 1.4) + aTwinkle * 6.28);
    vAlpha = clamp(tw, 0.25, 1.0);
    vColor = aColor;
  }
`;

export const starFragment = /* glsl */ `
  precision highp float;
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vec2 uv = gl_PointCoord - 0.5;
    float d = length(uv);
    float core = smoothstep(0.5, 0.0, d);
    float halo = smoothstep(0.5, 0.15, d) * 0.35;
    float a = (core + halo) * vAlpha;
    if (a < 0.01) discard;
    gl_FragColor = vec4(vColor, a);
  }
`;
```

- [ ] **Step 2:** Verify build

Run: `bun run build 2>&1 | tail -5`
Expected: `Complete!`; no errors.

- [ ] **Step 3:** Commit

```bash
git add src/components/three/shaders/star.glsl.ts
git commit -m "feat: star warp shader (velocity-stretched points)"
```

---

### Task 1.4: 3D Starfield component

**Files:**
- Create: `src/components/three/Starfield3D.tsx`

- [ ] **Step 1:** Write file

```typescript
import { useMemo, useRef } from "react";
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

  useFrame((_, dt) => {
    const u = material.uniforms;
    u.uTime.value += Math.min(0.05, dt);
    u.uWarp.value = scrollState.warp;
    const fwd = new THREE.Vector3();
    camera.getWorldDirection(fwd);
    u.uCameraForward.value.copy(fwd);
  });

  return <points ref={ref} geometry={geometry} material={material} />;
}
```

- [ ] **Step 2:** Verify build

Run: `bun run build 2>&1 | tail -5`
Expected: `Complete!`; no errors.

- [ ] **Step 3:** Commit

```bash
git add src/components/three/Starfield3D.tsx
git commit -m "feat: 3D starfield with velocity-stretched warp"
```

---

### Task 1.5: Camera path module

**Files:**
- Create: `src/lib/sceneCamera.ts`

- [ ] **Step 1:** Write file

```typescript
import * as THREE from "three";

interface Keyframe {
  /** Scroll progress 0..1 */
  t: number;
  pos: [number, number, number];
  lookAt: [number, number, number];
}

const KEYFRAMES: Keyframe[] = [
  { t: 0.00, pos: [0, 0, 0],       lookAt: [0, 0, -10] }, // Hero
  { t: 0.18, pos: [0, 0, -30],     lookAt: [0, 0, -50] }, // Mission entry
  { t: 0.36, pos: [4, -2, -70],    lookAt: [4, -2, -90] }, // Worlds approach
  { t: 0.55, pos: [-2, -3, -120],  lookAt: [-2, -3, -140] }, // Telemetry
  { t: 0.75, pos: [0, -4, -170],   lookAt: [0, -4, -190] }, // Chronicle
  { t: 1.00, pos: [0, -6, -240],   lookAt: [0, 6, -260] },  // Launch (looking up)
];

const tmpA = new THREE.Vector3();
const tmpB = new THREE.Vector3();
const tmpLookA = new THREE.Vector3();
const tmpLookB = new THREE.Vector3();

export function applyScrollCamera(camera: THREE.Camera, progress: number): void {
  // Find surrounding keyframes
  let i = 0;
  for (; i < KEYFRAMES.length - 1; i++) {
    if (progress < KEYFRAMES[i + 1].t) break;
  }
  const a = KEYFRAMES[Math.min(i, KEYFRAMES.length - 1)];
  const b = KEYFRAMES[Math.min(i + 1, KEYFRAMES.length - 1)];
  const span = Math.max(0.0001, b.t - a.t);
  const lt = THREE.MathUtils.clamp((progress - a.t) / span, 0, 1);
  // Smooth-step easing for cinematic feel
  const e = lt * lt * (3 - 2 * lt);

  tmpA.fromArray(a.pos);
  tmpB.fromArray(b.pos);
  camera.position.lerpVectors(tmpA, tmpB, e);

  tmpLookA.fromArray(a.lookAt);
  tmpLookB.fromArray(b.lookAt);
  const look = tmpLookA.lerp(tmpLookB, e);
  camera.lookAt(look);
}
```

- [ ] **Step 2:** Verify build

Run: `bun run build 2>&1 | tail -5`
Expected: `Complete!`.

- [ ] **Step 3:** Commit

```bash
git add src/lib/sceneCamera.ts
git commit -m "feat: scroll-driven camera keyframe path"
```

---

### Task 1.6: Nebula shader + component

**Files:**
- Create: `src/components/three/shaders/nebula.glsl.ts`
- Create: `src/components/three/Nebula.tsx`

- [ ] **Step 1:** Write nebula shader

```typescript
// src/components/three/shaders/nebula.glsl.ts
export const nebulaVertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const nebulaFragment = /* glsl */ `
  precision highp float;
  varying vec2 vUv;
  uniform float uTime;
  uniform vec3 uColorA;
  uniform vec3 uColorB;

  // Simple hash + value-noise FBM
  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }
  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i), hash(i + vec2(1, 0)), u.x),
      mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x),
      u.y
    );
  }
  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    for (int k = 0; k < 5; k++) {
      v += a * noise(p);
      p *= 2.05;
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec2 uv = vUv * 3.0;
    float n1 = fbm(uv + vec2(uTime * 0.012, uTime * 0.008));
    float n2 = fbm(uv * 1.7 - vec2(uTime * 0.006, 0.0));
    float n = smoothstep(0.35, 0.95, n1 * 0.6 + n2 * 0.4);

    vec3 col = mix(uColorA, uColorB, n);

    // Edge fade (vignette so plane edges aren't hard)
    vec2 c = vUv - 0.5;
    float vig = smoothstep(0.6, 0.15, length(c));

    gl_FragColor = vec4(col * vig, n * 0.55 * vig);
  }
`;
```

- [ ] **Step 2:** Write Nebula component

```typescript
// src/components/three/Nebula.tsx
import { useMemo, useRef } from "react";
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
```

- [ ] **Step 3:** Build

Run: `bun run build 2>&1 | tail -5`
Expected: `Complete!`.

- [ ] **Step 4:** Commit

```bash
git add src/components/three/shaders/nebula.glsl.ts src/components/three/Nebula.tsx
git commit -m "feat: shader nebula with animated FBM noise"
```

---

### Task 1.7: UniverseScene shell

**Files:**
- Create: `src/components/three/UniverseScene.tsx`

- [ ] **Step 1:** Write file

```typescript
import { useEffect } from "react";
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
  useEffect(() => {
    initScrollState();
  }, []);

  const mobile = typeof window !== "undefined" && isMobile();
  const reduced =
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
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
```

- [ ] **Step 2:** Build

Run: `bun run build 2>&1 | tail -10`
Expected: `Complete!`.

- [ ] **Step 3:** Commit

```bash
git add src/components/three/UniverseScene.tsx
git commit -m "feat: UniverseScene R3F shell + camera rig + bloom"
```

---

### Task 1.8: Mount UniverseScene in index.astro, remove old StarField

**Files:**
- Modify: `src/pages/index.astro`
- Delete: `src/components/StarField.tsx`

- [ ] **Step 1:** Edit index.astro — replace StarField import + mount

Replace:
```astro
import StarField from "../components/StarField";
```
With:
```astro
import UniverseScene from "../components/three/UniverseScene";
```

Replace:
```astro
<StarField client:load />
```
With:
```astro
<UniverseScene client:load />
```

- [ ] **Step 2:** Delete StarField.tsx

Run: `rm src/components/StarField.tsx`

- [ ] **Step 3:** Build

Run: `bun run build 2>&1 | tail -10`
Expected: `Complete!` and no missing-import errors.

- [ ] **Step 4:** Smoke-test dev server

Run:
```bash
bun run dev --port 4329 > /tmp/dev.log 2>&1 &
DEV_PID=$!
until grep -qE "Local|error" /tmp/dev.log; do sleep 1; done
PORT=$(grep -oE "127.0.0.1:[0-9]+" /tmp/dev.log | head -1 | cut -d: -f2)
curl -sS -o /tmp/index.html -w "HTTP %{http_code}\n" "http://127.0.0.1:${PORT}/"
grep -c "UniverseScene" /tmp/index.html
kill $DEV_PID
```
Expected: `HTTP 200`; `UniverseScene` count ≥ 1.

- [ ] **Step 5:** Commit

```bash
git add src/pages/index.astro
git rm src/components/StarField.tsx
git commit -m "feat: mount UniverseScene; remove legacy 2D starfield"
```

---

### Task 1.9: Pass 1 Checkpoint — Visual Verification

- [ ] **Step 1:** User runs dev server and inspects browser

```bash
bun run dev
```

Open http://127.0.0.1:4321/ and verify all of:

- [ ] Background is a 3D star field (stars at varying depths, parallax obvious when you scroll)
- [ ] Scrolling fast → stars stretch into streaks (warp effect visible)
- [ ] Scrolling stops → stars settle back to dots
- [ ] Subtle nebula colors (purple/blue) visible behind stars
- [ ] Bloom: any neon UI elements (e.g., neon-blue text) glow softly
- [ ] No console errors
- [ ] No layout regressions: existing DOM sections still render correctly above the canvas

- [ ] **Step 2:** If anything fails, file follow-up tasks. If all green, mark Pass 1 complete and proceed.

---

# PASS 2 — Hero Choreography

**Outcome:** Hero feels intentional and cinematic — boot beat, warp burst, scanline letter reveal, recede-on-scroll handoff to Mission.

---

### Task 2.1: Add hero CSS utilities

**Files:**
- Modify: `src/styles/global.css`

- [ ] **Step 1:** Append to `global.css`

```css
@keyframes scanline-sweep {
  0%   { transform: translateY(-105%); opacity: 0; }
  10%  { opacity: 0.85; }
  90%  { opacity: 0.85; }
  100% { transform: translateY(105%); opacity: 0; }
}

@keyframes white-flash {
  0%   { opacity: 0; }
  20%  { opacity: 1; }
  100% { opacity: 0; }
}

@keyframes ignite-flare {
  0%   { transform: scale(0.4); opacity: 0; }
  30%  { opacity: 1; }
  100% { transform: scale(2.4); opacity: 0; }
}

.scanline-sweep { animation: scanline-sweep 1.4s cubic-bezier(.7,0,.3,1) forwards; }
.white-flash    { animation: white-flash 0.32s ease-out forwards; }
.ignite-flare   { animation: ignite-flare 0.9s ease-out forwards; }

.letter-pre {
  filter: blur(14px);
  opacity: 0;
  transform: translateY(8px);
}
.letter-lit {
  filter: blur(0);
  opacity: 1;
  transform: translateY(0);
  transition: filter 0.45s ease-out, opacity 0.4s ease-out, transform 0.5s ease-out;
}
```

- [ ] **Step 2:** Build

Run: `bun run build 2>&1 | tail -5`
Expected: `Complete!`.

- [ ] **Step 3:** Commit

```bash
git add src/styles/global.css
git commit -m "feat: hero scanline + flash + flare + letter-reveal utils"
```

---

### Task 2.2: Replace HeroText animation

**Files:**
- Modify: `src/components/HeroText.tsx` (full rewrite of useEffect timeline)

- [ ] **Step 1:** Replace contents of `useEffect` and the headline render with the boot + scanline + recede sequence

New `HeroText.tsx` (full file):

```typescript
import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

interface HeroTextProps {
  headline?: string;
  subline?: string;
}

export default function HeroText({
  headline = "EXPLORE THE COSMOS",
  subline = "Charting the dark cartography between stars — one transmission at a time.",
}: HeroTextProps) {
  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const ctx = gsap.context(() => {
      const boot = root.querySelector<HTMLElement>("[data-boot]");
      const burst = root.querySelector<HTMLElement>("[data-burst]");
      const eyebrow = root.querySelector<HTMLElement>("[data-eyebrow]");
      const letters = root.querySelectorAll<HTMLSpanElement>("[data-letter]");
      const scanner = root.querySelector<HTMLElement>("[data-scanner]");
      const subtitle = root.querySelector<HTMLElement>("[data-sub]");
      const meta = root.querySelectorAll<HTMLElement>("[data-meta]");
      const ring = root.querySelector<HTMLElement>("[data-ring]");

      // Initial states
      gsap.set([letters, subtitle, meta], { opacity: 0 });
      gsap.set(letters, { y: 12, filter: "blur(14px)" });
      gsap.set(scanner, { yPercent: -110, opacity: 0 });
      gsap.set(burst, { opacity: 0, scale: 0.05 });
      gsap.set(eyebrow, { opacity: 0, y: -10 });

      const tl = gsap.timeline({ defaults: { ease: "power3.out" } });

      // Beat 1: boot
      tl.to(boot, { opacity: 1, duration: 0.05 })
        .to(boot, { opacity: 0.25, duration: 0.1 }, "+=0.15")
        .to(boot, { opacity: 1, duration: 0.05 })
        .to(boot, { opacity: 0, duration: 0.25 }, "+=0.25");

      // Beat 2: warp burst from center
      tl.to(burst, { opacity: 1, scale: 1, duration: 0.45, ease: "power2.out" }, "<0.05")
        .to(burst, { opacity: 0, scale: 4, duration: 0.7, ease: "power2.in" }, ">-0.1");

      // Eyebrow + ring fade in alongside burst
      tl.to(eyebrow, { opacity: 1, y: 0, duration: 0.6 }, "<")
        .from(ring, { opacity: 0, scale: 0.6, duration: 1.0, ease: "power2.out" }, "<");

      // Beat 3: scanner sweeps top → bottom while letters develop
      tl.to(scanner, { opacity: 0.85, duration: 0.05 }, ">-0.15")
        .to(scanner, { yPercent: 110, duration: 1.2, ease: "power2.inOut" }, "<");

      // Letters: stagger reveal anchored to scanner progress
      tl.to(
        letters,
        {
          opacity: 1,
          y: 0,
          filter: "blur(0px)",
          duration: 0.5,
          stagger: { each: 0.04, from: "start" },
          ease: "power2.out",
        },
        "<0.05",
      );

      tl.to(scanner, { opacity: 0, duration: 0.2 }, ">-0.05");

      // Glow pulse
      tl.to(
        letters,
        {
          keyframes: {
            textShadow: [
              "0 0 0 rgba(0,212,255,0)",
              "0 0 32px rgba(0,212,255,0.85), 0 0 78px rgba(123,47,247,0.55)",
              "0 0 14px rgba(0,212,255,0.5), 0 0 36px rgba(123,47,247,0.3)",
            ],
          },
          duration: 1.4,
          ease: "sine.inOut",
        },
        ">-0.2",
      );

      // Subtitle + meta
      tl.to(subtitle, { opacity: 1, y: 0, duration: 0.8 }, "<0.1");
      gsap.set(subtitle, { y: 30 });
      tl.to(meta, { opacity: 1, y: 0, duration: 0.5, stagger: 0.08 }, "<0.2");
      gsap.set(meta, { y: 12 });

      // Recede on scroll
      ScrollTrigger.create({
        trigger: root,
        start: "top top",
        end: "bottom 30%",
        scrub: true,
        animation: gsap
          .timeline()
          .to(root, { scale: 0.85, opacity: 0, ease: "none" }),
      });
    }, root);

    return () => ctx.revert();
  }, []);

  const chars = Array.from(headline);

  return (
    <div ref={rootRef} className="relative flex flex-col items-center text-center">
      {/* Decorative ring */}
      <div
        data-ring
        aria-hidden="true"
        className="pointer-events-none absolute -top-32 left-1/2 -z-10 h-[520px] w-[520px] -translate-x-1/2 sm:h-[680px] sm:w-[680px]"
      >
        <div className="absolute inset-0 rounded-full border border-neon-blue/20 orbit-spin" />
        <div className="absolute inset-6 rounded-full border border-dashed border-neon-purple/30 orbit-spin-rev" />
        <div className="absolute inset-20 rounded-full border border-neon-blue/15" />
        <div className="absolute left-1/2 top-0 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-neon-blue shadow-[0_0_24px_var(--color-neon-blue)]" />
        <div className="absolute right-0 top-1/2 h-2 w-2 -translate-y-1/2 translate-x-1/2 rounded-full bg-neon-purple shadow-[0_0_18px_var(--color-neon-purple)]" />
      </div>

      {/* Boot text */}
      <div
        data-boot
        className="pointer-events-none absolute -top-16 left-1/2 -translate-x-1/2 font-body text-[10px] uppercase tracking-[0.5em] text-neon-blue"
        style={{ opacity: 0 }}
      >
        ÆTHER · MISSION CONTROL · BOOT
      </div>

      {/* Warp burst */}
      <div
        data-burst
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/2 -z-10 h-[60vw] w-[60vw] -translate-x-1/2 -translate-y-1/2 rounded-full"
        style={{
          background:
            "radial-gradient(circle, rgba(0,212,255,0.85) 0%, rgba(123,47,247,0.6) 35%, rgba(255,47,224,0) 70%)",
          filter: "blur(8px)",
          mixBlendMode: "screen",
        }}
      />

      <div
        data-eyebrow
        className="mb-8 inline-flex items-center gap-3 rounded-full border border-neon-blue/30 bg-space-deep/60 px-4 py-1.5 font-body text-[10px] uppercase tracking-[0.4em] text-neon-blue/90 backdrop-blur"
      >
        <span className="hud-blink h-1.5 w-1.5 rounded-full bg-neon-blue shadow-[0_0_10px_var(--color-neon-blue)]" />
        Mission Control · Online
        <span className="text-star-dim">//</span>
        <span>T-00:00:01</span>
      </div>

      {/* Scanner line + headline */}
      <div className="relative">
        <div
          data-scanner
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-[-12%] top-0 h-[120%]"
          style={{
            background:
              "linear-gradient(180deg, transparent 0%, rgba(0,212,255,0.3) 45%, rgba(0,212,255,0.85) 50%, rgba(0,212,255,0.3) 55%, transparent 100%)",
            filter: "blur(6px)",
            mixBlendMode: "screen",
          }}
        />
        <h1
          aria-label={headline}
          className="font-heading text-[clamp(2.4rem,9vw,7.5rem)] font-black leading-[0.95] tracking-[0.04em] text-star-white"
        >
          {chars.map((c, i) => (
            <span
              key={i}
              data-letter
              className="inline-block will-change-transform"
              style={{ display: c === " " ? "inline" : "inline-block" }}
            >
              {c === " " ? " " : c}
            </span>
          ))}
        </h1>
      </div>

      <p
        data-sub
        className="mx-auto mt-8 max-w-xl font-body text-sm leading-relaxed text-star-dim sm:text-base"
      >
        {subline}
      </p>

      <div className="mt-12 flex flex-wrap items-center justify-center gap-x-10 gap-y-3 font-body text-[10px] uppercase tracking-[0.3em] text-star-dim">
        <span data-meta className="flex items-center gap-2">
          <span className="h-px w-6 bg-neon-blue/60" />
          Coord 17h 45m / -29°00′
        </span>
        <span data-meta className="flex items-center gap-2">
          <span className="h-1 w-1 rounded-full bg-neon-blue" />
          Spectrum H-α / O-III
        </span>
        <span data-meta className="flex items-center gap-2">
          <span className="h-px w-6 bg-neon-purple/60" />
          Drift 3.42 km·s⁻¹
        </span>
      </div>

      <a
        data-meta
        href="#mission"
        className="group mt-16 inline-flex items-center gap-3 rounded-full border border-neon-blue/40 bg-space-dark/40 px-7 py-3 font-heading text-xs uppercase tracking-[0.32em] text-star-white transition-all duration-300 hover:border-neon-blue hover:bg-neon-blue/10 hover:shadow-[0_0_30px_-5px_var(--color-neon-blue)]"
      >
        <span>Begin Briefing</span>
        <span
          aria-hidden="true"
          className="inline-block translate-y-px transition-transform duration-300 group-hover:translate-x-1"
        >
          →
        </span>
      </a>
    </div>
  );
}
```

- [ ] **Step 2:** Build

Run: `bun run build 2>&1 | tail -10`
Expected: `Complete!`.

- [ ] **Step 3:** Commit

```bash
git add src/components/HeroText.tsx
git commit -m "feat: hero boot+warp+scanline letter reveal + recede on scroll"
```

---

### Task 2.3: Pass 2 Checkpoint — Visual Verification

- [ ] **Step 1:** User loads page, verifies:

- [ ] On initial load: tiny "ÆTHER · MISSION CONTROL · BOOT" flickers above center
- [ ] A radial blue/purple burst expands from center, then dissolves
- [ ] A vertical scanline sweeps top→bottom across the headline
- [ ] Each letter develops from blurry to sharp as the scanner passes it
- [ ] Glow pulse follows letter reveal
- [ ] Subtitle, meta lines, and CTA fade in after the headline
- [ ] As you scroll down, the entire hero scales down and fades out

If all green, proceed to Pass 3.

---

# PASS 3 — 3D Planets in Worlds Section

**Outcome:** The four planets in the Worlds section are real 3D shaded spheres with rotating surfaces, day/night terminator, and Fresnel atmospheric glow. Hover wakes the planet up.

---

### Task 3.1: Planet shader

**Files:**
- Create: `src/components/three/shaders/planet.glsl.ts`

- [ ] **Step 1:** Write file

```typescript
export const planetVertex = /* glsl */ `
  varying vec3 vNormalW;
  varying vec3 vPosW;
  varying vec2 vUv;

  void main() {
    vUv = uv;
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vPosW = worldPos.xyz;
    vNormalW = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

export const planetFragment = /* glsl */ `
  precision highp float;
  varying vec3 vNormalW;
  varying vec3 vPosW;
  varying vec2 vUv;

  uniform float uTime;
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform vec3 uAtmo;
  uniform vec3 uSunDir;
  uniform vec3 uCameraPos;
  uniform float uHoverIntensity;

  // FBM
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1,0)), u.x),
               mix(hash(i + vec2(0,1)), hash(i + vec2(1,1)), u.x), u.y);
  }
  float fbm(vec2 p) {
    float v = 0.0, a = 0.5;
    for (int k = 0; k < 5; k++) { v += a * noise(p); p *= 2.07; a *= 0.5; }
    return v;
  }

  void main() {
    // Surface UV with slow rotation
    vec2 uv = vec2(vUv.x + uTime * 0.012, vUv.y);
    float bands = sin(uv.y * 8.0) * 0.06;
    float surf = fbm(uv * 4.0 + bands);
    vec3 base = mix(uColorA, uColorB, smoothstep(0.35, 0.85, surf));

    // Day/night terminator
    float lambert = max(0.0, dot(vNormalW, normalize(uSunDir)));
    float lit = smoothstep(0.0, 0.2, lambert);
    vec3 dayCol = base * (0.55 + 0.9 * lit);
    vec3 nightCol = base * 0.06;
    vec3 col = mix(nightCol, dayCol, lit);

    // Fresnel atmospheric rim
    vec3 V = normalize(uCameraPos - vPosW);
    float fres = pow(1.0 - max(0.0, dot(V, vNormalW)), 2.4);
    vec3 atmo = uAtmo * fres * (0.7 + uHoverIntensity * 0.9);

    col += atmo;

    gl_FragColor = vec4(col, 1.0);
  }
`;
```

- [ ] **Step 2:** Build

Run: `bun run build 2>&1 | tail -5`
Expected: `Complete!`.

- [ ] **Step 3:** Commit

```bash
git add src/components/three/shaders/planet.glsl.ts
git commit -m "feat: planet shader (surface FBM + terminator + Fresnel)"
```

---

### Task 3.2: Planet3D component

**Files:**
- Create: `src/components/three/Planet3D.tsx`

- [ ] **Step 1:** Write file

```typescript
import { useMemo, useRef } from "react";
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
```

- [ ] **Step 2:** Build

Run: `bun run build 2>&1 | tail -5`
Expected: `Complete!`.

- [ ] **Step 3:** Commit

```bash
git add src/components/three/Planet3D.tsx
git commit -m "feat: Planet3D component with rotation + hover-driven atmosphere"
```

---

### Task 3.3: DOM-rect → world-position helper

**Files:**
- Create: `src/lib/dom.ts`

- [ ] **Step 1:** Write file

```typescript
import * as THREE from "three";

/**
 * Convert a DOM client rect's center to a world-space position
 * at a given depth from the camera.
 */
export function rectCenterToWorld(
  rect: DOMRect,
  camera: THREE.PerspectiveCamera,
  viewport: { width: number; height: number },
  depth: number,
): THREE.Vector3 {
  const ndcX = (rect.left + rect.width / 2) / viewport.width * 2 - 1;
  const ndcY = -((rect.top + rect.height / 2) / viewport.height * 2 - 1);
  const v = new THREE.Vector3(ndcX, ndcY, 0.5).unproject(camera);
  const dir = v.sub(camera.position).normalize();
  const distance = depth / dir.dot(new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion));
  return camera.position.clone().add(dir.multiplyScalar(distance));
}

export function debounce<T extends (...args: unknown[]) => void>(fn: T, ms: number): T {
  let timer: ReturnType<typeof setTimeout> | null = null;
  return ((...args: Parameters<T>) => {
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => fn(...args), ms);
  }) as T;
}
```

- [ ] **Step 2:** Build

Run: `bun run build 2>&1 | tail -5`
Expected: `Complete!`.

- [ ] **Step 3:** Commit

```bash
git add src/lib/dom.ts
git commit -m "feat: rect→world helper for aligning WebGL meshes to DOM"
```

---

### Task 3.4: Planets layer in UniverseScene aligned to PlanetCards

**Files:**
- Modify: `src/components/three/UniverseScene.tsx`
- Modify: `src/components/PlanetCards.tsx` (replace CSS-gradient circle with a transparent slot data-attribute)

- [ ] **Step 1:** Mark planet card slots in `PlanetCards.tsx`

Find the planet visual block in `PlanetCards.tsx`:
```tsx
<div className="relative mx-auto mt-6 mb-6 aspect-square w-full max-w-[180px]">
```

Add `data-planet-slot={p.catalog}` so we can find it from the WebGL side, AND remove the inline `<div data-planet>` background block (so the WebGL planet shows through):

Replace this entire `<div ...>` block (the planet visual block that contains the gradient div) with:

```tsx
<div
  className="relative mx-auto mt-6 mb-6 aspect-square w-full max-w-[180px]"
  data-planet-slot={p.catalog}
  data-planet-atmo={p.glow}
>
  <div className="absolute inset-0 rounded-full border border-dashed border-neon-blue/25 orbit-spin-rev" />
  {p.ring && (
    <div
      className="absolute left-1/2 top-1/2 -z-10 h-[55%] w-[155%] -translate-x-1/2 -translate-y-1/2 rounded-[100%] border-y-2 border-neon-purple/40"
      style={{ transform: "translate(-50%, -50%) rotate(-22deg)" }}
      aria-hidden="true"
    />
  )}
  {/* WebGL planet renders here, aligned by data-planet-slot */}
  <div
    className="pointer-events-none absolute inset-3 rounded-full"
    style={{
      background:
        "radial-gradient(circle at 30% 28%, rgba(255,255,255,0.20) 0%, rgba(255,255,255,0) 35%)",
    }}
  />
</div>
```

Remove these props from the `Planet` interface (no longer used): `surface`. Remove the `surface` field from each `PLANETS[]` entry. Remove the `data-planet` div from rendering. Remove `planetStyle` from the component entirely.

Add palette fields to the `Planet` interface and entries:
```tsx
interface Planet {
  catalog: string;
  name: string;
  classification: string;
  distance: string;
  radius: string;
  orbit: string;
  signal: number;
  colorA: string;
  colorB: string;
  atmo: string;
  ring?: boolean;
  glow: string;
}

const PLANETS: Planet[] = [
  {
    catalog: "EX-001", name: "KEPLER-186f", classification: "Terrestrial · Habitable Zone",
    distance: "582 ly", radius: "1.17 R⊕", orbit: "129.9 d", signal: 0.82,
    colorA: "#ffd9a8", colorB: "#6b3010", atmo: "#ffb547",
    glow: "0 0 90px -10px rgba(255, 181, 71, 0.55)",
  },
  {
    catalog: "EX-014", name: "PROXIMA-b", classification: "Rocky · Tidally Locked",
    distance: "4.24 ly", radius: "1.07 R⊕", orbit: "11.2 d", signal: 0.94,
    colorA: "#b9e6ff", colorB: "#062b56", atmo: "#00d4ff",
    glow: "0 0 90px -10px rgba(0, 212, 255, 0.6)",
  },
  {
    catalog: "EX-039", name: "TRAPPIST-1e", classification: "Terrestrial · Atmosphere TBD",
    distance: "40.66 ly", radius: "0.92 R⊕", orbit: "6.10 d", signal: 0.71,
    colorA: "#f0c8ff", colorB: "#100333", atmo: "#7b2ff7",
    glow: "0 0 90px -10px rgba(123, 47, 247, 0.6)", ring: true,
  },
  {
    catalog: "EX-077", name: "HD 209458 b", classification: "Hot Jupiter · Inflated",
    distance: "159 ly", radius: "1.36 R♃", orbit: "3.52 d", signal: 0.66,
    colorA: "#ffbcd9", colorB: "#1a020c", atmo: "#ff2fe0",
    glow: "0 0 90px -10px rgba(255, 47, 224, 0.55)",
  },
];
```

Add hover ref tracking — at top of component:
```tsx
import { hoverRefs } from "../lib/planetHover";
```

Update `handleMouseMove` to set hover intensity, `handleMouseLeave` to clear:
```tsx
// inside handleMouseMove, after existing tilt logic:
const slot = e.currentTarget.querySelector<HTMLElement>("[data-planet-slot]");
const cat = slot?.getAttribute("data-planet-slot");
if (cat && hoverRefs[cat]) hoverRefs[cat].current = 1;

// inside handleMouseLeave, after existing reset:
const slot = e.currentTarget.querySelector<HTMLElement>("[data-planet-slot]");
const cat = slot?.getAttribute("data-planet-slot");
if (cat && hoverRefs[cat]) hoverRefs[cat].current = 0;
```

- [ ] **Step 2:** Create `src/lib/planetHover.ts`

```typescript
export interface HoverRef { current: number }

export const hoverRefs: Record<string, HoverRef> = {
  "EX-001": { current: 0 },
  "EX-014": { current: 0 },
  "EX-039": { current: 0 },
  "EX-077": { current: 0 },
};
```

- [ ] **Step 3:** Add `Planets` component inside `UniverseScene.tsx`

Add new internal component above default export:

```typescript
import Planet3D from "./Planet3D";
import { rectCenterToWorld, debounce } from "../../lib/dom";
import { hoverRefs } from "../../lib/planetHover";
import { useEffect as useEffectR, useState } from "react";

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
```

In the JSX inside `<Canvas>`, add `<PlanetsLayer />` after `<Starfield3D />`:

```jsx
<Starfield3D count={mobile ? 2000 : 6000} />
<PlanetsLayer />
```

Also import `* as THREE` at top of UniverseScene.tsx if not already:
```typescript
import * as THREE from "three";
```

- [ ] **Step 4:** Build

Run: `bun run build 2>&1 | tail -10`
Expected: `Complete!`.

- [ ] **Step 5:** Commit

```bash
git add src/lib/planetHover.ts src/components/three/UniverseScene.tsx src/components/PlanetCards.tsx
git commit -m "feat: 3D shader planets aligned to DOM card slots; hover wake-up"
```

---

### Task 3.5: Pass 3 Checkpoint — Visual Verification

- [ ] **Step 1:** User loads page, scrolls to Worlds section, verifies:

- [ ] Each card now contains a real 3D shaded sphere
- [ ] Surfaces have noise + bands; clear day/night terminator visible
- [ ] Atmospheric rim glow in the planet's accent color
- [ ] Planets continuously rotate slowly
- [ ] Hovering a card visibly thickens the planet's atmosphere
- [ ] Resizing the window keeps planets aligned to their cards

If all green, proceed to Pass 4.

---

# PASS 4 — Stats & Timeline Cinematics

**Outcome:** Numbers tune in like a radio dial. Progress bars get comet heads. Timeline center line is drawn by a visible bright comet that ignites each year-node as it passes.

---

### Task 4.1: Stats counter — tune-in flicker

**Files:**
- Modify: `src/components/StatsCounter.tsx`

- [ ] **Step 1:** Replace the `gsap.to(obj, ...)` counter section (inside `useEffect`) with this two-phase animation:

Replace:
```typescript
gsap.to(obj, {
  v: target,
  duration: 2.4,
  ease: "power3.out",
  delay: i * 0.12,
  snap: isFloat ? { v: 0.1 } : { v: 1 },
  scrollTrigger: { trigger: item, start: "top 80%", toggleActions: "play none none reverse" },
  onUpdate: () => { counter.textContent = stat.display(obj.v); },
});
```

With:
```typescript
const phase = { jitter: 1, v: 0 };
gsap.timeline({
  scrollTrigger: { trigger: item, start: "top 80%", toggleActions: "play none none reverse" },
  delay: i * 0.18,
})
  // Phase 1: jitter — random digits for ~1.0s
  .to(phase, {
    jitter: 0,
    duration: 1.05,
    ease: "power2.in",
    onUpdate: () => {
      if (phase.jitter > 0.05) {
        const fake = Math.random() * target * 1.4;
        counter.textContent = stat.display(fake);
      }
    },
  })
  // Phase 2: lock-in — count from 0 → target
  .to(phase, {
    v: target,
    duration: 1.4,
    ease: "expo.out",
    snap: isFloat ? { v: 0.1 } : { v: 1 },
    onUpdate: () => {
      counter.textContent = stat.display(phase.v);
    },
    onComplete: () => {
      // Lock ping — small flash
      counter.classList.add("ignite-flare");
      setTimeout(() => counter.classList.remove("ignite-flare"), 900);
    },
  }, "<");
```

- [ ] **Step 2:** Build

Run: `bun run build 2>&1 | tail -5`
Expected: `Complete!`.

- [ ] **Step 3:** Commit

```bash
git add src/components/StatsCounter.tsx
git commit -m "feat: stats tune-in flicker → lock-in count"
```

---

### Task 4.2: Stats — comet head on progress bars

**Files:**
- Modify: `src/components/StatsCounter.tsx`

- [ ] **Step 1:** Update bar markup (inside the JSX render block) to include a comet head element:

Replace the bar block:
```tsx
<div className="mt-6 h-[3px] w-full overflow-hidden rounded-full bg-neon-blue/10">
  <div data-bar ... style={{ width: 0 }} />
</div>
```

With:
```tsx
<div className="relative mt-6 h-[3px] w-full overflow-visible rounded-full bg-neon-blue/10">
  <div
    data-bar
    className="absolute inset-y-0 left-0 origin-left rounded-full bg-gradient-to-r from-neon-blue via-neon-cyan to-neon-purple shadow-[0_0_18px_-2px_var(--color-neon-blue)]"
    style={{ width: 0 }}
  />
  <div
    data-comet
    aria-hidden="true"
    className="absolute -top-[4px] left-0 h-[11px] w-[11px] rounded-full"
    style={{
      background:
        "radial-gradient(circle, rgba(255,255,255,1) 0%, rgba(0,212,255,0.85) 50%, rgba(123,47,247,0) 80%)",
      filter: "blur(0.5px)",
      boxShadow: "0 0 18px rgba(0,212,255,0.9)",
      opacity: 0,
    }}
  />
</div>
```

- [ ] **Step 2:** Update bar tween to also animate comet position + opacity

In `useEffect`, replace the `gsap.fromTo(bar, ...)` block with:

```typescript
const comet = item.querySelector<HTMLElement>("[data-comet]");
if (!comet) return;

gsap.timeline({
  scrollTrigger: { trigger: item, start: "top 80%", toggleActions: "play none none reverse" },
  delay: i * 0.18,
})
  .set(comet, { left: "0%", opacity: 0 })
  .to(comet, { opacity: 1, duration: 0.2 }, 0)
  .fromTo(
    bar,
    { width: "0%" },
    { width: "100%", duration: 2.4, ease: "expo.out" },
    0,
  )
  .to(
    comet,
    { left: "100%", duration: 2.4, ease: "expo.out" },
    0,
  )
  .to(comet, { opacity: 0, duration: 0.4, ease: "power2.in" }, 2.0);
```

- [ ] **Step 3:** Build

Run: `bun run build 2>&1 | tail -5`
Expected: `Complete!`.

- [ ] **Step 4:** Commit

```bash
git add src/components/StatsCounter.tsx
git commit -m "feat: comet-head leading edge on stats progress bars"
```

---

### Task 4.3: Stats — radar sweep background

**Files:**
- Modify: `src/components/StatsCounter.tsx`

- [ ] **Step 1:** Add a CSS-only radar sweep behind the stats grid

In the JSX, wrap the grid with a relative parent + add a sweep element. Replace the outer `<div ref={rootRef} className="grid ...">` with:

```tsx
<div ref={rootRef} className="relative">
  <div
    aria-hidden="true"
    className="pointer-events-none absolute -inset-x-12 -inset-y-8 -z-10 overflow-hidden"
  >
    <div
      className="absolute left-1/2 top-1/2 h-[140%] w-[140%] -translate-x-1/2 -translate-y-1/2 origin-center"
      style={{
        background:
          "conic-gradient(from 0deg, rgba(0,212,255,0) 0deg, rgba(0,212,255,0.18) 25deg, rgba(0,212,255,0) 60deg, transparent 360deg)",
        animation: "orbit-spin 9s linear infinite",
        mixBlendMode: "screen",
        filter: "blur(8px)",
      }}
    />
  </div>
  <div className="grid grid-cols-2 gap-x-6 gap-y-10 lg:grid-cols-4">
    {/* existing items */}
  </div>
</div>
```

- [ ] **Step 2:** Build

Run: `bun run build 2>&1 | tail -5`
Expected: `Complete!`.

- [ ] **Step 3:** Commit

```bash
git add src/components/StatsCounter.tsx
git commit -m "feat: rotating radar sweep behind stats grid"
```

---

### Task 4.4: Timeline — visible comet head + ignition flares

**Files:**
- Modify: `src/components/SpaceTimeline.tsx`

- [ ] **Step 1:** Add a comet element bound to the path; wire ignition flares to per-event scrub triggers

In the existing JSX, add a `data-comet` element absolutely positioned over the SVG. Find:
```tsx
<svg aria-hidden="true" className="pointer-events-none absolute left-1/2 top-0 h-full -translate-x-1/2" ...>
```

Wrap the SVG in a relative container and add a comet sibling:
```tsx
<div className="pointer-events-none absolute left-1/2 top-0 h-full -translate-x-1/2">
  <svg ... className="h-full" ...>
    {/* existing svg contents unchanged */}
  </svg>
  <div
    data-comet-head
    aria-hidden="true"
    className="absolute left-1/2 top-0 h-4 w-4 -translate-x-1/2 rounded-full"
    style={{
      background:
        "radial-gradient(circle, rgba(255,255,255,1) 0%, rgba(0,212,255,0.85) 45%, rgba(123,47,247,0) 80%)",
      filter: "blur(1px)",
      boxShadow: "0 0 22px rgba(0,212,255,0.9)",
      opacity: 0,
    }}
  />
</div>
```

In `useEffect`, after the existing `gsap.to(path, {...})` block, add:

```typescript
const comet = root.querySelector<HTMLElement>("[data-comet-head]");
if (comet) {
  gsap.fromTo(
    comet,
    { top: "0%", opacity: 0 },
    {
      top: "100%",
      opacity: 1,
      ease: "none",
      scrollTrigger: {
        trigger: root,
        start: "top 70%",
        end: "bottom 80%",
        scrub: 0.6,
      },
    },
  );
}

// Per-event ignition flare
items.forEach((item) => {
  const node = item.querySelector<HTMLElement>("[data-node]");
  if (!node) return;
  ScrollTrigger.create({
    trigger: item,
    start: "top 60%",
    onEnter: () => {
      const flare = document.createElement("span");
      flare.className =
        "ignite-flare pointer-events-none absolute inset-[-200%] rounded-full";
      flare.style.background =
        "radial-gradient(circle, rgba(0,212,255,0.7) 0%, rgba(123,47,247,0.3) 40%, transparent 70%)";
      node.appendChild(flare);
      setTimeout(() => flare.remove(), 1000);
    },
  });
});
```

- [ ] **Step 2:** Build

Run: `bun run build 2>&1 | tail -5`
Expected: `Complete!`.

- [ ] **Step 3:** Commit

```bash
git add src/components/SpaceTimeline.tsx
git commit -m "feat: timeline comet head + per-node ignition flare"
```

---

### Task 4.5: Pass 4 Checkpoint — Visual Verification

- [ ] **Step 1:** User loads page, scrolls to Telemetry + Chronicle sections, verifies:

- [ ] Stats: numbers flicker through random values for ~1s before locking onto target
- [ ] Stats: progress bars have a bright leading dot (comet) that travels with the bar fill
- [ ] Stats: subtle conic-gradient sweep rotates behind the grid
- [ ] Stats: small flare on each number when it locks
- [ ] Timeline: a bright comet head visibly travels down the center line as you scroll
- [ ] Timeline: each node ignites with a brief radial flare when reached

If all green, proceed to Pass 5.

---

# PASS 5 — 3D Rocket + Launch Finale

**Outcome:** The launch section gets a real 3D rocket model, GPU exhaust particles, scroll-velocity camera shake, scroll-driven countdown, white-flash ignition, atmosphere-break threshold.

---

### Task 5.1: Exhaust shader

**Files:**
- Create: `src/components/three/shaders/exhaust.glsl.ts`

- [ ] **Step 1:** Write file

```typescript
export const exhaustVertex = /* glsl */ `
  attribute float aOffset;
  attribute float aSpeed;
  attribute float aSize;
  attribute float aHue;
  uniform float uTime;

  varying float vAge;
  varying float vHue;

  void main() {
    float lifespan = 1.4;
    float t = mod(uTime * aSpeed + aOffset, lifespan);
    vAge = t / lifespan;
    vHue = aHue;

    // Spawn at origin, descend along -Y, with slight outward fan
    float fan = (aHue - 0.5) * 0.6;
    vec3 p = vec3(fan * vAge * 1.2, -vAge * 4.0, fan * 0.4);

    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;

    float size = aSize * (1.0 - vAge * 0.6) * 80.0;
    gl_PointSize = max(2.0, size / max(0.001, -mv.z));
  }
`;

export const exhaustFragment = /* glsl */ `
  precision highp float;
  varying float vAge;
  varying float vHue;
  void main() {
    vec2 uv = gl_PointCoord - 0.5;
    float d = length(uv);
    float core = smoothstep(0.5, 0.0, d);
    vec3 hot = mix(vec3(1.0, 0.95, 0.65), vec3(1.0, 0.45, 0.85), vHue);
    vec3 cool = mix(vec3(0.2, 0.7, 1.0), vec3(0.6, 0.2, 1.0), vHue);
    vec3 col = mix(hot, cool, vAge);
    float a = core * (1.0 - vAge);
    if (a < 0.02) discard;
    gl_FragColor = vec4(col, a);
  }
`;
```

- [ ] **Step 2:** Build, commit

```bash
bun run build 2>&1 | tail -5
git add src/components/three/shaders/exhaust.glsl.ts
git commit -m "feat: GPU exhaust particle shader"
```

---

### Task 5.2: Rocket3D component

**Files:**
- Create: `src/components/three/Rocket3D.tsx`

- [ ] **Step 1:** Write file

```typescript
import { useMemo, useRef } from "react";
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
```

- [ ] **Step 2:** Build, commit

```bash
bun run build 2>&1 | tail -5
git add src/components/three/Rocket3D.tsx
git commit -m "feat: 3D low-poly rocket + GPU exhaust"
```

---

### Task 5.3: RocketLaunch — section progress + ignition refs

**Files:**
- Modify: `src/components/RocketLaunch.tsx`

- [ ] **Step 1:** Add module-level refs that the WebGL rocket will read

At the top of the file (above component):

```typescript
export const rocketState = {
  progress: { current: 0 },
  ignition: { current: 0 },
};
```

- [ ] **Step 2:** Drive these from ScrollTrigger inside the existing `useEffect`

Add this block at the end of the `gsap.context(() => { ... })`:

```typescript
ScrollTrigger.create({
  trigger: section,
  start: "top bottom",
  end: "bottom top",
  scrub: true,
  onUpdate: (self) => {
    rocketState.progress.current = self.progress;
    // Ignition: 0..1 over the first 25% of the section
    rocketState.ignition.current = Math.min(1, self.progress / 0.25);
  },
});
```

- [ ] **Step 3:** Add countdown DOM element + scrub

In the JSX, add a countdown readout in the bottom-left telemetry block:

Replace:
```tsx
<p>FLT/02 · LAUNCH WINDOW · T-00:00</p>
<p class="mt-1 text-star-dim">Pad LC-39A · Range green · Wind 4.2 m·s⁻¹</p>
```

With:
```tsx
<p>FLT/02 · LAUNCH WINDOW · <span data-countdown>T-00:10</span></p>
<p className="mt-1 text-star-dim">Pad LC-39A · Range green · Wind 4.2 m·s⁻¹</p>
```

In the `useEffect`, after the existing scrub block, add:

```typescript
const countdown = section.querySelector<HTMLElement>("[data-countdown]");
if (countdown) {
  ScrollTrigger.create({
    trigger: section,
    start: "top bottom",
    end: "+=25%",
    scrub: true,
    onUpdate: (self) => {
      const t = Math.max(0, Math.round(10 * (1 - self.progress)));
      countdown.textContent = `T-00:${t.toString().padStart(2, "0")}`;
    },
  });
}
```

- [ ] **Step 4:** Add white-flash element + reveal at ignition

Inside the section JSX, near the top, add:

```tsx
<div
  data-flash
  aria-hidden="true"
  className="pointer-events-none absolute inset-0 -z-0 bg-white"
  style={{ opacity: 0 }}
/>
```

In `useEffect`:
```typescript
const flash = section.querySelector<HTMLElement>("[data-flash]");
if (flash) {
  ScrollTrigger.create({
    trigger: section,
    start: "top 50%",
    onEnter: () => {
      flash.classList.add("white-flash");
      setTimeout(() => flash.classList.remove("white-flash"), 320);
    },
  });
}
```

- [ ] **Step 5:** Camera shake (subtle) on the section element

In `useEffect` add:

```typescript
const shakeTl = gsap.to(section, {
  x: () => gsap.utils.random(-3, 3),
  y: () => gsap.utils.random(-2, 2),
  duration: 0.04,
  repeat: -1,
  paused: true,
});

ScrollTrigger.create({
  trigger: section,
  start: "top 50%",
  end: "top -20%",
  onUpdate: (self) => {
    if (self.progress > 0 && self.progress < 0.7) {
      if (!shakeTl.isActive()) shakeTl.play();
    } else {
      shakeTl.pause();
      gsap.to(section, { x: 0, y: 0, duration: 0.2 });
    }
  },
});
```

- [ ] **Step 6:** Build

Run: `bun run build 2>&1 | tail -10`
Expected: `Complete!`.

- [ ] **Step 7:** Commit

```bash
git add src/components/RocketLaunch.tsx
git commit -m "feat: launch countdown scrub + white-flash ignition + shake"
```

---

### Task 5.4: Mount Rocket3D in UniverseScene

**Files:**
- Modify: `src/components/three/UniverseScene.tsx`

- [ ] **Step 1:** Add a `RocketLayer` that aligns the rocket world position to the launch section's screen position

At the top of UniverseScene.tsx, add imports:
```typescript
import Rocket3D from "./Rocket3D";
import { rocketState } from "../RocketLaunch";
```

Add a new internal component:

```typescript
function RocketLayer() {
  const { camera, size } = useThree();
  const [pos, setPos] = useState<[number, number, number] | null>(null);

  useEffectR(() => {
    const recompute = () => {
      const el = document.getElementById("launch");
      if (!el) return;
      const rect = el.getBoundingClientRect();
      // Anchor at horizontal center, lower-third
      const fakeRect = {
        left: rect.left + rect.width * 0.5 - 60,
        top: rect.top + rect.height * 0.7 - 60,
        width: 120,
        height: 120,
      } as DOMRect;
      const w = rectCenterToWorld(
        fakeRect,
        camera as THREE.PerspectiveCamera,
        { width: size.width, height: size.height },
        18,
      );
      setPos([w.x, w.y, w.z]);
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

  if (!pos) return null;
  return (
    <group position={pos}>
      <Rocket3D progress={rocketState.progress} ignition={rocketState.ignition} />
    </group>
  );
}
```

In the `<Canvas>` body, add `<RocketLayer />` after `<PlanetsLayer />`:

```jsx
<PlanetsLayer />
<RocketLayer />
```

- [ ] **Step 2:** Hide the existing SVG rocket and trail in `RocketLaunch.tsx` (replaced by 3D)

In `RocketLaunch.tsx`, remove the entire `<div ref={rocketRef} ...>...<Rocket /></div>` block AND the `<Rocket />` function definition (or leave the function for fallback but don't render it). Specifically delete:
- The `rocketRef`, `flamesRef`, `trailRef` refs
- The `<div ref={rocketRef}>` rendering block
- The `function Rocket()` component definition
- The first two `gsap.fromTo(rocket, ...)` and `gsap.fromTo(trail, ...)` blocks plus the FLAME_COUNT loop

Keep: `skyRef`, `headlineRef`, sky background scrub, headline reveal, the new ScrollTriggers from Task 5.3.

- [ ] **Step 3:** Build

Run: `bun run build 2>&1 | tail -10`
Expected: `Complete!`.

- [ ] **Step 4:** Commit

```bash
git add src/components/three/UniverseScene.tsx src/components/RocketLaunch.tsx
git commit -m "feat: mount 3D rocket in UniverseScene; remove SVG rocket"
```

---

### Task 5.5: Pass 5 Checkpoint — Visual Verification

- [ ] **Step 1:** User loads page, scrolls to Launch section, verifies:

- [ ] A 3D low-poly rocket sits in lower-third of the section
- [ ] As you start scrolling into the section, the countdown ticks T-00:10 → T-00:00
- [ ] At ignition: a white flash crosses the screen (~80ms)
- [ ] Particle exhaust erupts from the engine bell (orange/cyan/magenta)
- [ ] Rocket climbs as you continue scrolling
- [ ] Subtle camera shake while ascending
- [ ] Above ~70% of section, shake dampens (atmosphere break feel)

If all green, proceed to Pass 6.

---

# PASS 6 — Spine + Ambient Layer

**Outcome:** A persistent HUD overlay updates as you scroll. Cursor leaves a comet trail. Flight ribbon SVG threads the page. Section labels swap with flicker on transitions. Mid-screen scan sweep adds ambient life. `prefers-reduced-motion` honored throughout.

---

### Task 6.1: HUDOverlay component

**Files:**
- Create: `src/components/HUDOverlay.tsx`

- [ ] **Step 1:** Write file

```typescript
import { useEffect, useRef, useState } from "react";
import { scrollState } from "../lib/scrollProgress";

interface Section {
  id: string;
  label: string;
  target: string;
  distance: string;
}

const SECTIONS: Section[] = [
  { id: "hero",       label: "01 · ORIGIN",     target: "EARTH",         distance: "0 AU" },
  { id: "mission",    label: "02 · MISSION",    target: "SOL · ORBITAL", distance: "1 AU" },
  { id: "worlds",     label: "03 · WORLDS",     target: "KEPLER-186F",   distance: "582 LY" },
  { id: "telemetry",  label: "04 · TELEMETRY",  target: "DEEP ARCHIVE",  distance: "13.8 GLY" },
  { id: "chronicle",  label: "05 · CHRONICLE",  target: "EARTH RECORD",  distance: "Y-1957" },
  { id: "launch",     label: "06 · LAUNCH",     target: "CYCLE XII",     distance: "T-00:00" },
];

export default function HUDOverlay() {
  const [section, setSection] = useState<Section>(SECTIONS[0]);
  const [tick, setTick] = useState(0);
  const labelRef = useRef<HTMLSpanElement>(null);
  const timer = useRef(0);

  useEffect(() => {
    const update = () => {
      const p = scrollState.progress;
      const idx = Math.min(SECTIONS.length - 1, Math.floor(p * SECTIONS.length));
      setSection((prev) => {
        if (prev.id !== SECTIONS[idx].id && labelRef.current) {
          // Flicker on change
          const el = labelRef.current;
          el.style.opacity = "0.15";
          setTimeout(() => { el.style.opacity = "1"; }, 80);
          setTimeout(() => { el.style.opacity = "0.4"; }, 160);
          setTimeout(() => { el.style.opacity = "1"; }, 240);
        }
        return SECTIONS[idx];
      });
    };
    update();
    const id = window.setInterval(update, 200);

    // Idle ticker
    const tick = window.setInterval(() => {
      setTick((n) => n + 1);
    }, 4000);

    // Mission timer
    const t0 = Date.now();
    timer.current = window.setInterval(() => {
      const sec = Math.floor((Date.now() - t0) / 1000);
      const mm = String(Math.floor(sec / 60)).padStart(2, "0");
      const ss = String(sec % 60).padStart(2, "0");
      const el = document.getElementById("hud-timer");
      if (el) el.textContent = `T+00:${mm}:${ss}`;
    }, 1000);

    return () => {
      window.clearInterval(id);
      window.clearInterval(tick);
      window.clearInterval(timer.current);
    };
  }, []);

  // Tiny per-tick random jitter on Δv
  const dv = (7.83 + (tick % 7) * 0.01).toFixed(2);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-40 font-body text-[10px] uppercase tracking-[0.32em] text-neon-blue/80"
    >
      <div className="absolute left-6 top-24 sm:left-10">
        <p className="text-star-dim">SCENE</p>
        <p className="mt-1 text-star-white" style={{ transition: "opacity 0.08s" }}>
          <span ref={labelRef}>{section.label}</span>
        </p>
      </div>

      <div className="absolute right-6 top-24 text-right sm:right-10">
        <p className="text-star-dim">TARGET</p>
        <p className="mt-1 text-star-white">{section.target}</p>
        <p className="mt-3 text-star-dim">DIST</p>
        <p className="mt-1 text-star-white">{section.distance}</p>
      </div>

      <div className="absolute bottom-6 left-6 sm:left-10">
        <p className="text-star-dim">MISSION CLOCK</p>
        <p id="hud-timer" className="mt-1 text-star-white">T+00:00:00</p>
      </div>

      <div className="absolute bottom-6 right-6 text-right sm:right-10">
        <p className="text-star-dim">Δv</p>
        <p className="mt-1 text-star-white">{dv} km·s⁻¹</p>
      </div>
    </div>
  );
}
```

- [ ] **Step 2:** Mount in `index.astro`

In the head of the body content (just after `<UniverseScene />`):

```astro
import HUDOverlay from "../components/HUDOverlay";
...
<UniverseScene client:load />
<HUDOverlay client:load />
```

- [ ] **Step 3:** Build

Run: `bun run build 2>&1 | tail -5`
Expected: `Complete!`.

- [ ] **Step 4:** Commit

```bash
git add src/components/HUDOverlay.tsx src/pages/index.astro
git commit -m "feat: persistent HUD overlay with scene/target/timer/Δv"
```

---

### Task 6.2: CursorComet component

**Files:**
- Create: `src/components/CursorComet.tsx`

- [ ] **Step 1:** Write file

```typescript
import { useEffect, useRef } from "react";

const TRAIL_LEN = 8;

export default function CursorComet() {
  const dotsRef = useRef<HTMLDivElement[]>([]);
  const trailRef = useRef<{ x: number; y: number }[]>(
    Array.from({ length: TRAIL_LEN }, () => ({ x: -100, y: -100 })),
  );
  const targetRef = useRef({ x: -100, y: -100 });

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;

    const onMove = (e: PointerEvent) => {
      targetRef.current.x = e.clientX;
      targetRef.current.y = e.clientY;
    };
    window.addEventListener("pointermove", onMove, { passive: true });

    let raf = 0;
    const tick = () => {
      const trail = trailRef.current;
      // Lead point eases to mouse
      trail[0].x += (targetRef.current.x - trail[0].x) * 0.5;
      trail[0].y += (targetRef.current.y - trail[0].y) * 0.5;
      // Each subsequent point follows the previous
      for (let i = 1; i < TRAIL_LEN; i++) {
        trail[i].x += (trail[i - 1].x - trail[i].x) * 0.45;
        trail[i].y += (trail[i - 1].y - trail[i].y) * 0.45;
      }
      dotsRef.current.forEach((el, i) => {
        if (!el) return;
        el.style.transform = `translate(${trail[i].x - 4}px, ${trail[i].y - 4}px) scale(${1 - i / TRAIL_LEN})`;
        el.style.opacity = `${(1 - i / TRAIL_LEN) * 0.6}`;
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
    };
  }, []);

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-50">
      {Array.from({ length: TRAIL_LEN }).map((_, i) => (
        <div
          key={i}
          ref={(el) => {
            if (el) dotsRef.current[i] = el;
          }}
          className="absolute h-2 w-2 rounded-full"
          style={{
            background:
              "radial-gradient(circle, rgba(0,212,255,0.95) 0%, rgba(123,47,247,0.4) 60%, transparent 90%)",
            boxShadow: "0 0 10px rgba(0,212,255,0.6)",
            mixBlendMode: "screen",
          }}
        />
      ))}
    </div>
  );
}
```

- [ ] **Step 2:** Mount in `index.astro`

```astro
import CursorComet from "../components/CursorComet";
...
<HUDOverlay client:load />
<CursorComet client:idle />
```

- [ ] **Step 3:** Build, commit

```bash
bun run build 2>&1 | tail -5
git add src/components/CursorComet.tsx src/pages/index.astro
git commit -m "feat: cursor comet trail"
```

---

### Task 6.3: FlightRibbon component

**Files:**
- Create: `src/components/FlightRibbon.tsx`

- [ ] **Step 1:** Write file

```typescript
import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

export default function FlightRibbon() {
  const pathRef = useRef<SVGPathElement | null>(null);

  useEffect(() => {
    const path = pathRef.current;
    if (!path) return;

    const ctx = gsap.context(() => {
      const total = path.getTotalLength();
      gsap.set(path, { strokeDasharray: total, strokeDashoffset: total });
      gsap.to(path, {
        strokeDashoffset: 0,
        ease: "none",
        scrollTrigger: {
          trigger: document.body,
          start: "top top",
          end: "bottom bottom",
          scrub: 0.6,
        },
      });
    });

    return () => ctx.revert();
  }, []);

  return (
    <svg
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-30 h-screen w-screen"
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      fill="none"
    >
      <defs>
        <linearGradient id="ribbonGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#00d4ff" stopOpacity="0.2" />
          <stop offset="40%" stopColor="#00d4ff" stopOpacity="0.7" />
          <stop offset="80%" stopColor="#7b2ff7" stopOpacity="0.7" />
          <stop offset="100%" stopColor="#ff2fe0" stopOpacity="0.4" />
        </linearGradient>
      </defs>
      <path
        ref={pathRef}
        d="M 50 -2 Q 30 25 60 50 Q 90 75 50 102"
        stroke="url(#ribbonGrad)"
        strokeWidth="0.18"
        strokeLinecap="round"
        style={{ filter: "drop-shadow(0 0 1.4px rgba(0,212,255,0.6))" }}
      />
    </svg>
  );
}
```

- [ ] **Step 2:** Mount in index.astro

```astro
import FlightRibbon from "../components/FlightRibbon";
...
<CursorComet client:idle />
<FlightRibbon client:visible />
```

- [ ] **Step 3:** Build, commit

```bash
bun run build 2>&1 | tail -5
git add src/components/FlightRibbon.tsx src/pages/index.astro
git commit -m "feat: full-page flight ribbon SVG drawn by scroll"
```

---

### Task 6.4: prefers-reduced-motion gates

**Files:**
- Modify: `src/components/HeroText.tsx`
- Modify: `src/components/PlanetCards.tsx`
- Modify: `src/components/StatsCounter.tsx`
- Modify: `src/components/SpaceTimeline.tsx`
- Modify: `src/components/RocketLaunch.tsx`

- [ ] **Step 1:** In each file's `useEffect`, gate the animation timeline behind reduced-motion check

At the top of each `useEffect` body (right after the early-return guard), add:

```typescript
const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
if (reduced) {
  // Show all animated content immediately, skip motion
  const root = rootRef.current;
  if (root) {
    root.querySelectorAll<HTMLElement>("[data-letter], [data-sub], [data-meta], [data-eyebrow], [data-stat], [data-event], [data-card], [data-cta-line]")
      .forEach((el) => {
        el.style.opacity = "1";
        el.style.transform = "none";
        el.style.filter = "none";
      });
  }
  return;
}
```

(Adjust the selector list per component to cover its animated elements.)

- [ ] **Step 2:** Build

Run: `bun run build 2>&1 | tail -10`
Expected: `Complete!`.

- [ ] **Step 3:** Commit

```bash
git add src/components/
git commit -m "feat: respect prefers-reduced-motion across animated components"
```

---

### Task 6.5: Pass 6 Checkpoint — Visual Verification

- [ ] **Step 1:** Final smoke test

Run:
```bash
bun run build 2>&1 | tail -5
```
Expected: `Complete!`.

```bash
bun run dev --port 4399 > /tmp/dev.log 2>&1 &
DEV_PID=$!
until grep -qE "Local|error" /tmp/dev.log; do sleep 1; done
PORT=$(grep -oE "127.0.0.1:[0-9]+" /tmp/dev.log | head -1 | cut -d: -f2)
curl -sS -o /tmp/index.html -w "HTTP %{http_code}\n" "http://127.0.0.1:${PORT}/"
grep -oE 'component-export="[^"]+"' /tmp/index.html | head -10
kill $DEV_PID
```
Expected: `HTTP 200`; islands list includes `UniverseScene`, `HUDOverlay`, `CursorComet`, `FlightRibbon`, `HeroText`, `PlanetCards`, `StatsCounter`, `SpaceTimeline`, `RocketLaunch`.

- [ ] **Step 2:** User loads page and verifies the full experience:

- [ ] HUD overlay always visible — scene label changes with flicker as you scroll
- [ ] Cursor leaves a faint blue trail
- [ ] Flight ribbon (thin glowing line) is visible threading down the page; draws progressively as you scroll
- [ ] Mission clock ticks up
- [ ] Δv jitters slightly every few seconds
- [ ] All Pass 1–5 effects still working
- [ ] System-level reduced-motion setting → page still renders, no broken layout, animations skipped

If all green, the implementation is **complete**.

---

# Self-Review Coverage Map

| Spec section | Plan task(s) |
|---|---|
| §1 Narrative arc | (Implicit across all passes) |
| §2 Architecture | Tasks 1.2 (scrollState), 1.7 (UniverseScene), 6.1 (HUD) |
| §3.1 HUD spine | 6.1 |
| §3.2 Scroll-velocity starfield | 1.2, 1.3, 1.4 |
| §3.3 Flight ribbon | 6.3 |
| §4 Scene 01 Hero | 2.1, 2.2 |
| §4 Scene 02 Mission | (Existing CSS schematic kept; ribbon handoff in 6.3) |
| §4 Scene 03 Worlds | 3.1–3.4 |
| §4 Scene 04 Telemetry | 4.1, 4.2, 4.3 |
| §4 Scene 05 Chronicle | 4.4 |
| §4 Scene 06 Launch | 5.1–5.4 |
| §5.1 3D starfield | 1.3, 1.4 |
| §5.2 3D planets | 3.1–3.4 |
| §5.3 3D rocket | 5.1, 5.2, 5.4 |
| §5.4 Nebula + bloom | 1.6, 1.7 |
| §6 Ambient life | 6.1 (HUD ticker), 6.2 (cursor comet), CSS sweeps from existing global.css |
| §7 Performance plan | DPR clamp + counts in 1.7; client:idle in 6.2; useFrame discipline in 1.4, 3.2, 5.2 |
| §8 Accessibility | 6.4 (reduced-motion), aria-hidden on decorative canvas in 1.7 |
| §9 Tech additions | 1.1 |
| §10 Implementation order | 6 passes structured here |
| §11 Out of scope | (Not implemented — by design) |
| §12 Files affected | Header File Structure section |
