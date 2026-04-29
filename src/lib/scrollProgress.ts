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
let trigger: ScrollTrigger | null = null;

export function initScrollState(): void {
  if (initialized || typeof window === "undefined") return;
  initialized = true;

  lastY = window.scrollY;
  lastT = performance.now();

  trigger = ScrollTrigger.create({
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
  raf = 0;
  if (trigger) {
    trigger.kill();
    trigger = null;
  }
  scrollState.progress = 0;
  scrollState.velocity = 0;
  scrollState.warp = 0;
  lastY = 0;
  lastT = 0;
  initialized = false;
}
