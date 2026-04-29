# ÆTHER · Cinematic Animation Upgrade — Design Spec

**Date:** 2026-04-30
**Direction:** Scene + Spine, with Three.js (R3F) where it earns its weight.
**Goal:** Make the landing page feel like a cinematic flight through space — anticipation, payoff, narrative continuity, ambient life — so users keep scrolling to see what happens next.

---

## 1. Narrative arc

> *"The page boots up. I'm pulled into the dark. Stars warp around me as I lock onto a planet. I land on its data. I trace humanity's history of leaving the ground. I become the launch."*

Six sections become six scenes of one continuous flight, threaded by a persistent HUD spine and shared visual handoffs at each section boundary.

---

## 2. Architecture

**`<UniverseScene client:load />`** — a single fixed-position React Three Fiber canvas covering the viewport (`z-index: -1`, behind content, above the page background). Lifetime = full page. Contents:

- 3D volumetric starfield (~6,000 stars desktop / ~2,000 mobile)
- Shader-driven volumetric nebula plane behind starfield
- 4 planet meshes (`SphereGeometry` + custom shader) positioned in 3D space such that scroll-camera animation reveals them aligned with the Worlds section cards
- Low-poly 3D rocket mesh in the Launch section's world position
- A camera that animates along a scroll-bound path (driven by ScrollTrigger setting a single shared "scroll progress" ref read inside `useFrame`)
- Postprocessing bloom (desktop only)

**DOM** (Astro page + React components) overlays the canvas with all interface chrome, headings, body copy, telemetry, timelines, and HUD. **Split rule:** WebGL = the universe. DOM = the cockpit interface looking out at it.

**Single source of truth for scroll:** one `scrollProgressRef` updated by GSAP `ScrollTrigger.create({ scrub })`. Both DOM animations and the R3F scene read from it. No separate scroll listeners.

---

## 3. The Spine (always-on, page-wide)

### 3.1 Persistent HUD overlay
A fixed layer in viewport corners and edges. Updates as you scroll *and* on idle ticks:
- Top-left: scene label (`SCENE 02 · MISSION`), scene number flickers when crossing a section boundary
- Top-right: live target (`TARGET · KEPLER-186F`), distance, Δv
- Bottom-left: mission timer (`T-00:14:32`) ticking up at 1 Hz
- Bottom-right: tiny radar disc with rotating sweep
- All values flicker briefly when a value changes

### 3.2 Scroll-velocity-aware starfield (Three.js)
Stars stretch into streaks proportional to instantaneous scroll velocity. Implementation: per-star instanced-attribute "velocity scale" passed to a custom vertex shader that elongates the point in the camera-relative scroll direction. When scrolling stops, scale eases back to 1.

### 3.3 Flight ribbon (SVG, fixed-position)
A single thin glowing path that runs the full document height, drawn progressively by scroll (`stroke-dashoffset` scrub). Bends through one meaningful point per section: orbits the sun in Mission, threads the planet cards in Worlds, becomes the timeline center line in Chronicle, becomes the rocket trail in Launch. This is the literal "spine."

---

## 4. Scene choreography

Each scene = three beats: **anticipation → payoff → handoff to next scene.**

### Scene 01 · Hero
- **Boot (~0.6s on load)**: black void; pinpoint star pulses center; mono text flickers `ÆTHER MISSION CONTROL · BOOT`.
- **Warp**: pinpoint bursts outward; stars streak from center then settle. Headline letters revealed by a horizontal scanline sweeping top→bottom — each letter "develops" (blurry → sharp + glow) as the line crosses it.
- **Recede on scroll**: Hero copy scales down + fades; WebGL camera dollies forward (zoom into screen). A tracking reticle materializes around a distant star → that star *becomes* the Mission sun (geometric continuity into Scene 02).

### Scene 02 · Mission
- **Target lock**: the star expands into the orbital sun (zoom-in scrub). Orbital rings draw in one by one (`stroke-dashoffset`), each snap accompanied by a small concentric ring pulse.
- **Data assembles**: left-column body text types in line by line as if printed by the HUD. Bullet items stagger in — dot ignites first, content slides outward from the dot.
- **Lock & dispatch**: a tracking square forms over one orbiting planet, locks (corner brackets snap together with a flash). Flight ribbon dashes outward toward Worlds.

### Scene 03 · Worlds (PlanetCards)
- Replace current flip-in. The 4 planets are real 3D spheres (Three.js) whose screen positions align with the DOM card frames.
- **Reveal**: each planet emerges from black as the flight ribbon passes — terminator line sweeps across the surface, atmospheric Fresnel rim glow blooms in.
- **Card frames** stagger in horizontally (offscreen-right at slightly different scroll offsets — fly-by feel).
- **Continuous rotation**: planets always rotate slowly on axis (ambient).
- **Hover**: planet tilt + bump toward camera; atmosphere thickens (Fresnel intensity ↑); signal bar redraws; "ACTIVE" → "TRACKING."
- **Handoff**: at the end of the row, ribbon dives into the frontmost card; that card's planet color tints the Telemetry section's nebula behind.

### Scene 04 · Telemetry (Stats)
- **Numbers tune in, not count up**: digits flicker through random values for ~1.2s, then *lock* with a tiny ping (concentric ring on the digit). Stagger across the four stats so each locks sequentially.
- **Progress bars** fill with a comet head — bright leading dot pulling a glowing trail; trail evaporates behind it.
- **Background**: a slow radar sweep arc rotates across the section, briefly highlighting whichever stat it currently passes.
- **Anchor**: when all four lock, `TRANSMISSION · COMPLETE` writes itself across the bottom edge from left → right then dissolves.
- **Handoff**: the radar arc completes a final sweep that becomes the comet that draws the timeline below.

### Scene 05 · Chronicle (Timeline)
- The center line is now drawn by a **visible bright comet head** at the leading edge. Position scrub-tied to scroll. Comet leaves a glowing wake.
- As the comet passes each year-node, the node **ignites** — radial flare blooms, then settles to a slow pulse. Year number does a focus-pull (blur → sharp).
- Cards alternate-slide in from their respective sides with a slight rotation (page-turn feel).
- Subtle drifting nebula gradient tinted by scroll velocity in the background.
- **Handoff**: comet exits the bottom of the timeline, wake continues straight down, ignites the rocket below.

### Scene 06 · Launch
- **Pre-launch**: rocket sits on faint launchpad silhouette. Telemetry flips to a scroll-driven countdown (`T-00:10 → T-00:00`). Ground vibrates (small y-shake, scrub).
- **Ignition (at T-0)**: GPU exhaust particles erupt; smoke plume blooms; ~80ms screen white-flash.
- **Lift-off**: rocket climbs (3D model, perspective shrinking it as altitude increases). Camera shake (small random offsets gated to scroll velocity).
- **Atmosphere break (~70% of section)**: shake softens; particles thin; sky color crosses to magenta dawn (existing scrub). You're in space.
- **Final beat**: rocket exits top of viewport. CTA copy emerges from where the rocket was — next mission rising from the launchpad.

---

## 5. Three.js scope

Four specific WebGL upgrades; everything else stays Tailwind/CSS/SVG/GSAP.

### 5.1 3D starfield (Pass 1)
- Volumetric distribution (cylindrical or spherical shell) around camera
- Custom vertex shader: stretches points along the scroll direction proportional to velocity
- Subtle color variance (warm/cool/white)
- ~6,000 desktop / ~2,000 mobile

### 5.2 3D planets (Pass 3)
- 4 `SphereGeometry` meshes (radius ~1, segments 64)
- Custom ShaderMaterial per planet:
  - Procedural surface (FBM noise + cloud bands), color palette per target
  - Day/night terminator from virtual sun direction
  - Atmospheric Fresnel rim glow (color matches target)
- Continuous rotation
- Position synced so screen-space center matches the DOM card center (computed once on layout, on resize)

### 5.3 3D rocket (Pass 5)
- **Stylized low-poly:** cone (nose) + cylinder (body) + cylinder (engine) + 4 fins
- `MeshStandardMaterial` with neon-purple/magenta accents matching the design system
- GPU exhaust: `Points` mesh with custom vertex/fragment shaders; particles spawn at engine bell, fade with age
- Camera tracks rocket with parallax offset on scroll

### 5.4 Volumetric nebula + bloom (Pass 1, with starfield)
- Single shader plane behind starfield in scene
- Animated FBM noise → 2-color gradient (per-section tint)
- Scrolls slowly (parallax from camera motion)
- `@react-three/postprocessing` `<EffectComposer><Bloom/></EffectComposer>` (desktop only)

---

## 6. Ambient life (no scroll required)

So the page never dies between scrolls:
- HUD ticker: corner readouts update random telemetry every 3–6s with brief flicker (`Δv 7.83 → 7.84 km·s⁻¹`)
- Cursor comet: cursor leaves a 4-particle dim blue trail that fades in 0.4s
- Section labels (`// SECTION 0X · NAME`): the slash characters blink subtly
- Mid-screen scan sweep: every 12s a faint horizontal scan line crosses the viewport
- Rings/orbits: continuous rotation (already in)
- Idle starfield: occasional shooting stars (already in) — keep
- Planet cards: continuous slow self-rotation (3D, ambient)
- Radar disc in Telemetry: continuous sweep

---

## 7. Performance plan

- **DPR clamp**: `Math.min(window.devicePixelRatio, 1.5)`
- **Frame budget**: 60 fps target desktop; 30 fps acceptable mobile
- **Star count**: 6,000 desktop / 2,000 mobile via `gsap.matchMedia`
- **Postprocessing bloom**: desktop only
- **`useFrame` discipline**: delta-clamp at 1/30s; pause render loop when `document.hidden`
- **Lazy loading**: `<UniverseScene>` is the only consumer of Three.js; route-level loaded with `client:load`
- **Tree-shaking**: import only what's used from `@react-three/drei`
- **Scroll**: single `ScrollTrigger.create({ scrub })` updates a shared progress ref. No multiple scroll listeners.
- **Resize**: debounced 100ms; recompute planet world positions from DOM card rects.

---

## 8. Accessibility

- `prefers-reduced-motion`:
  - Render a single static frame in WebGL (no animation, no warp, no rotation, no nebula motion)
  - Disable cursor comet, camera shake, warp pulse, scanline reveals
  - Keep all reveals as simple opacity fades (no motion)
- Decorative WebGL canvas: `aria-hidden="true"`, no focus
- All meaningful content is in DOM (text, headings, links, buttons) — fully accessible without WebGL
- WebGL fallback: if `WebGLRenderingContext` is unavailable, hide the canvas; existing CSS-gradient page still works (must remain non-broken without WebGL)

---

## 9. Tech additions

```
three                          (~150kb gz)
@react-three/fiber             (~50kb gz)
@react-three/drei              (tree-shaken, ~5–15kb gz used)
@react-three/postprocessing    (~30kb gz, desktop bundle only)
```

Total expected page-load JS delta: ~230–250 kb gzipped on desktop, ~200 kb on mobile (no postprocessing). Acceptable for a hero landing page.

---

## 10. Implementation order (passes)

Each pass leaves the site shippable. Stop at any pass and the site is still cohesive.

| Pass | Scope | Visible win |
|------|-------|-------------|
| 1 | WebGL core: install deps, `<UniverseScene>`, 3D starfield with scroll warp camera, nebula, bloom | Biggest single "whoa" — flying through space |
| 2 | Hero choreography upgrade: boot beat, warp burst, scanline letter reveal, recede-on-scroll handoff to Mission sun | Hero feels intentional, not generic |
| 3 | 3D planets in Worlds: shader spheres aligned to cards, terminator + Fresnel + rotation, hover wake-up | Worlds becomes the visual centerpiece |
| 4 | Stats & Timeline cinematics: tune-in numbers, comet-headed progress bars, comet-drawn timeline with ignition flares | Mid-page payoffs |
| 5 | Launch finale: 3D rocket, GPU exhaust, camera shake, atmosphere-break threshold | Climactic ending |
| 6 | Spine + ambient: HUD ticker, cursor comet, scene-label updates, mid-screen scan sweep, transition handoffs (reticle, ribbon dive, color tinting) | Ambient liveness, narrative thread complete |

---

## 11. Out of scope

- Audio / sound design (would need consent gating, scope creep)
- Loading screen / preloader
- Section-pinning the entire page (only Hero pins briefly during boot beat — others scroll naturally with scrub triggers)
- Real assets (.glb models, HDRI environments) — using procedural geometry + shaders only
- `ScrollSmoother` (paid GSAP plugin)
- Audio-reactive effects
- Multi-page navigation (this is a single landing page)

---

## 12. Files affected

**New:**
- `src/components/three/UniverseScene.tsx` — main R3F canvas + scene
- `src/components/three/Starfield3D.tsx` — instanced star points + warp shader
- `src/components/three/Nebula.tsx` — shader plane
- `src/components/three/Planet3D.tsx` — shader sphere component, props for palette/seed
- `src/components/three/Rocket3D.tsx` — low-poly rocket + exhaust system
- `src/components/three/sceneCamera.ts` — camera path, scroll → camera position mapping
- `src/components/three/shaders/` — GLSL chunks (star vertex, nebula, planet surface, fresnel, particle exhaust)
- `src/components/HUDOverlay.tsx` — persistent corner HUD with scene labels + tickers
- `src/components/CursorComet.tsx` — cursor trail
- `src/components/FlightRibbon.tsx` — full-page SVG path drawn by scroll
- `src/lib/scrollProgress.ts` — single shared scroll progress ref + ScrollTrigger setup

**Modified:**
- `src/pages/index.astro` — mount `<UniverseScene>`, `<HUDOverlay>`, `<CursorComet>`, `<FlightRibbon>`; add data attributes to anchor sections
- `src/components/StarField.tsx` — deleted (replaced by Starfield3D)
- `src/components/HeroText.tsx` — replace fade-in with scanline letter-reveal + recede animation
- `src/components/PlanetCards.tsx` — remove CSS gradient planet, leave a transparent slot the WebGL planet aligns to; upgrade hover/wake-up choreography
- `src/components/StatsCounter.tsx` — tune-in number flicker, comet-head progress bars, radar sweep BG
- `src/components/SpaceTimeline.tsx` — visible comet head drawing the line, node ignition flares, page-turn slide-in
- `src/components/RocketLaunch.tsx` — replace SVG rocket with `<Rocket3D>` mount point; keep DOM CTA copy + telemetry; add countdown scrub, white-flash, camera shake
- `src/styles/global.css` — utility classes for ignite flare, white-flash, scan sweep, focus-pull, etc.

---

## 13. Approval gate

Once this spec is approved, the next step is `superpowers:writing-plans` to break Pass 1–6 into a concrete step-by-step implementation plan with checkpoints.
