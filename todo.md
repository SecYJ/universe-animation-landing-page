# ÆTHER · Resume Handoff

> Last updated: 2026-04-30, end of Pass 2 review cycle.
> Status: Pass 2 implementation + reviews APPROVED. Awaiting your visual checkpoint, then Passes 3–6.

---

## Where we are

| Pass | Scope | Status |
|------|-------|--------|
| 1 | WebGL core: 3D starfield + nebula + bloom + scroll camera | ✅ Done · visual checkpoint passed |
| 2 | Hero choreography: boot + warp + scanline letter reveal + recede | ✅ Done · **visual checkpoint pending** (run `bun run dev`, verify hero animation) |
| 3 | 3D planets in Worlds section | ⏳ Next |
| 4 | Stats + Timeline cinematics | ⏳ |
| 5 | 3D rocket + Launch finale | ⏳ |
| 6 | Spine + ambient (HUD overlay, cursor comet, flight ribbon, reduced-motion gates) | ⏳ |

Latest commit: `bb4895b` (Pass 2 quality fix). Tree is clean.

---

## How to resume

### Step 0 — Verify Pass 2 visually first

```bash
cd /home/sentiments/web-projects/universe
bun run dev
```

Open the page. Confirm Pass 2 hero animation (boot flicker → warp burst → scanline letter reveal → recede on scroll). If issues, file them before continuing.

### Step 1 — Tell the AI to resume

A clean prompt to give Claude when you reopen the project:

> Resume the ÆTHER cinematic animation upgrade. Read `todo.md` at the project root for current state. We're using subagent-driven development per `superpowers:subagent-driven-development`. Pass 1 and Pass 2 are complete (latest commit `bb4895b`). Next is Pass 3 (3D planets). Use the same per-pass dispatch pattern: one implementer subagent → one spec-compliance reviewer → one code-quality reviewer → fix loop if needed → my visual checkpoint → next pass.

---

## Source of truth (do not duplicate — read these)

- **Plan:** `docs/superpowers/plans/2026-04-30-aether-cinematic-animations.md`
  Tasks 3.1 through 6.5 with exact code for every step.
- **Spec:** `docs/superpowers/specs/2026-04-30-aether-cinematic-animations-design.md`
  Background context + design rationale.

---

## Project context (for cold-start AI)

- **Root:** `/home/sentiments/web-projects/universe`
- **Stack:** Astro 6 · React 19 · TypeScript (strict) · Tailwind 4 (via `@tailwindcss/vite`) · GSAP 3 + ScrollTrigger · Three.js · `@react-three/fiber` · `@react-three/drei` · `@react-three/postprocessing`
- **Package manager:** `bun` (NOT npm). Use `bun add`, `bun run build`, `bun run dev`.
- **Dev server:** `bun run dev` → http://127.0.0.1:4321/
- **Build verify:** `bun run build 2>&1 | tail -10` should end with `Complete!`

---

## Execution protocol (per pass)

1. **Mark task in_progress** in TaskList (one item per pass).
2. **Dispatch implementer subagent** (`general-purpose`, model `sonnet`):
   - Project root, stack, package manager, plan & spec paths
   - Scope: which task numbers to execute (skip the trailing visual-checkpoint task — that's the user's job)
   - Rules: use exact code from plan, commit per task, run build verify, no scope creep
   - Report format: DONE / DONE_WITH_CONCERNS / NEEDS_CONTEXT / BLOCKED + commit SHAs
3. **Dispatch spec compliance reviewer** (`general-purpose`, `sonnet`):
   - Verify each task in the pass: file existed, code matches plan, commit message matches
   - Output: APPROVED or CHANGES REQUESTED with specific gaps
4. **If changes requested:** dispatch fix subagent, then re-dispatch reviewer. Loop until APPROVED.
5. **Dispatch code quality reviewer** (`general-purpose`, `sonnet`):
   - Look for: SSR safety, memory leaks (Three.js dispose), per-frame allocations, race conditions, type safety, edge cases
   - Output: APPROVED or CHANGES REQUESTED (CRITICAL / IMPORTANT / MINOR)
6. **If changes requested:** dispatch fix subagent, then re-dispatch quality reviewer. Loop until APPROVED.
7. **Mark task completed**. Present visual checkpoint to user. Wait for `next` / `issue: ...` / `stop`.

---

## Per-pass scope (tasks for the implementer)

### Pass 3 — 3D Planets in Worlds Section

Implementer scope: **Tasks 3.1–3.4** (skip 3.5, the user visual checkpoint).

- **3.1** Create `src/components/three/shaders/planet.glsl.ts` — surface FBM + day/night terminator + Fresnel rim
- **3.2** Create `src/components/three/Planet3D.tsx` — sphere mesh + ShaderMaterial, hover-driven atmosphere intensity
- **3.3** Create `src/lib/dom.ts` — `rectCenterToWorld()` + `debounce()` helpers
- **3.4** Modify `src/components/three/UniverseScene.tsx` to mount a `<PlanetsLayer>` aligned to DOM card slots; modify `src/components/PlanetCards.tsx` to mark slots with `data-planet-slot` and remove the CSS-gradient planet div; create `src/lib/planetHover.ts` with shared hover refs

**Heads-up for the implementer:** Task 3.4 requires careful editing of `PlanetCards.tsx` — the plan shows the full block to replace. The implementer should re-read the current `PlanetCards.tsx` first to match the existing code before editing.

**Visual checkpoint criteria:**
- Each card now contains a real 3D shaded sphere (not CSS gradient)
- Surfaces have noise + bands; clear day/night terminator visible
- Atmospheric rim glow in the planet's accent color
- Planets continuously rotate slowly
- Hovering a card thickens the planet's atmosphere
- Resize keeps planets aligned to their cards

---

### Pass 4 — Stats + Timeline Cinematics

Implementer scope: **Tasks 4.1–4.4** (skip 4.5, user checkpoint).

- **4.1** Modify `src/components/StatsCounter.tsx` — replace single counter tween with two-phase jitter→lock-in
- **4.2** Add comet-head leading edge to progress bars in `StatsCounter.tsx`
- **4.3** Add radar sweep background behind stats grid
- **4.4** Modify `src/components/SpaceTimeline.tsx` — visible bright comet head drawing the line + per-node ignition flares

**Visual checkpoint criteria:**
- Stats numbers flicker through random values for ~1s before locking onto target
- Progress bars have a bright leading dot (comet) traveling with bar fill
- Conic-gradient sweep rotates behind the stats grid
- Small flare pings each number when it locks
- Timeline center line drawn by visible comet head as you scroll
- Each timeline node ignites with a brief radial flare when reached

---

### Pass 5 — 3D Rocket + Launch Finale

Implementer scope: **Tasks 5.1–5.4** (skip 5.5, user checkpoint).

- **5.1** Create `src/components/three/shaders/exhaust.glsl.ts` — GPU exhaust particle vertex/fragment shaders
- **5.2** Create `src/components/three/Rocket3D.tsx` — low-poly rocket mesh + GPU `Points` exhaust
- **5.3** Modify `src/components/RocketLaunch.tsx` — export `rocketState` module-level refs; add countdown scrub, white-flash on ignition, scroll-velocity-gated camera shake
- **5.4** Modify `src/components/three/UniverseScene.tsx` to mount `<RocketLayer>` aligned to launch section; remove the SVG rocket from `RocketLaunch.tsx`

**Visual checkpoint criteria:**
- Real 3D low-poly rocket sits in lower-third of launch section
- Countdown ticks T-00:10 → T-00:00 as you scroll into section
- White flash crosses the screen at ignition (~80ms)
- Particle exhaust erupts (orange/cyan/magenta) from engine bell
- Rocket climbs as you continue scrolling
- Subtle camera shake while ascending; dampens above ~70% of section

---

### Pass 6 — Spine + Ambient

Implementer scope: **Tasks 6.1–6.4** (skip 6.5, final user checkpoint).

- **6.1** Create `src/components/HUDOverlay.tsx` — persistent corner HUD with scene labels, target, mission timer, Δv. Mount in `index.astro`.
- **6.2** Create `src/components/CursorComet.tsx` — cursor trail. Mount in `index.astro`.
- **6.3** Create `src/components/FlightRibbon.tsx` — full-page SVG path drawn by scroll. Mount in `index.astro`.
- **6.4** Add `prefers-reduced-motion` gates inside `useEffect` of: `HeroText`, `PlanetCards`, `StatsCounter`, `SpaceTimeline`, `RocketLaunch`. Pattern: early-return after setting all data-attributed elements to opacity:1, transform:none, filter:none.

**Final visual checkpoint criteria:**
- HUD overlay always visible — scene label changes with flicker as you scroll
- Cursor leaves a faint blue trail
- Flight ribbon (thin glowing line) threads down the page; draws progressively on scroll
- Mission clock ticks up in HUD
- Δv jitters slightly every few seconds
- All Pass 1–5 effects still work
- System reduced-motion → page renders, no broken layout, animations skipped

---

## Build state at last commit

```
$ bun run build
Complete!  (no errors, no warnings)
```

Bundle size and DPR are within plan budget; no follow-ups needed for performance at this point.

---

## Risks / things to watch tomorrow

1. **Pass 3 task 3.4** is the most error-prone task in the plan: it requires editing existing `PlanetCards.tsx` (currently uses CSS-gradient planet `<div data-planet>` with `planetStyle` prop). The implementer must surgically remove the gradient div, mark the slot with `data-planet-slot={p.catalog}`, remove `surface` field from the `Planet` interface, replace it with `colorA`/`colorB`/`atmo` fields, and add hover-ref tracking. Plan shows the full code — make sure the subagent uses `Read` first to get the current shape of the file.

2. **Pass 5 task 5.4** removes the SVG rocket from `RocketLaunch.tsx`. Make sure `rocketState` export is preserved when the implementer trims the file (`UniverseScene` imports it).

3. **Pass 6 task 6.4** adjusts five components. The plan provides a generic snippet; the implementer should adapt the selector list per component (e.g., HeroText uses `[data-letter], [data-sub], [data-meta], [data-eyebrow]`; PlanetCards uses `[data-planet-slot]`; etc.). Tell the subagent to inspect each component's data attributes before adding the gate.

4. **Mobile testing** — the plan claims 30 fps acceptable on mobile but no actual mobile checkpoint is in the plan. After Pass 6, consider opening the dev URL in your phone (same Wi-Fi) at `http://<your-machine-ip>:4321/` to spot-check.

---

## Useful commands cheat sheet

```bash
# verify clean tree
git status --short

# run build
bun run build 2>&1 | tail -10

# run dev (needs to be killed manually)
bun run dev

# view a commit
git show <sha>

# list everything since the spec was committed
git log --oneline e6c01ab..HEAD
```

---

## Files added in Passes 1–2 (for reference)

```
src/lib/scrollProgress.ts                       Pass 1
src/lib/sceneCamera.ts                          Pass 1
src/components/three/UniverseScene.tsx          Pass 1
src/components/three/Starfield3D.tsx            Pass 1
src/components/three/Nebula.tsx                 Pass 1
src/components/three/shaders/star.glsl.ts       Pass 1
src/components/three/shaders/nebula.glsl.ts     Pass 1

(modified)
src/components/HeroText.tsx                     Pass 2
src/styles/global.css                           Pass 2
src/pages/index.astro                           Pass 1
(deleted)
src/components/StarField.tsx                    Pass 1
```

End of handoff. Good luck tomorrow.
