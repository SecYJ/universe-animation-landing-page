import { useEffect, useRef } from "react";
import { gsap } from "gsap";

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
      const letters = root.querySelectorAll<HTMLSpanElement>("[data-letter]");
      const subtitle = root.querySelector<HTMLElement>("[data-sub]");
      const eyebrow = root.querySelector<HTMLElement>("[data-eyebrow]");
      const meta = root.querySelectorAll<HTMLElement>("[data-meta]");
      const ring = root.querySelector<HTMLElement>("[data-ring]");

      const tl = gsap.timeline({ defaults: { ease: "power3.out" } });

      tl.from(eyebrow, {
        opacity: 0,
        y: -16,
        duration: 0.7,
      })
        .from(
          letters,
          {
            opacity: 0,
            y: () => gsap.utils.random(-90, 90),
            x: () => gsap.utils.random(-60, 60),
            rotateZ: () => gsap.utils.random(-25, 25),
            scale: 0.6,
            filter: "blur(14px)",
            stagger: { each: 0.05, from: "random" },
            duration: 0.9,
          },
          "<0.2",
        )
        .to(
          letters,
          {
            keyframes: {
              textShadow: [
                "0 0 0px rgba(0,212,255,0)",
                "0 0 28px rgba(0,212,255,0.85), 0 0 70px rgba(123,47,247,0.6)",
                "0 0 14px rgba(0,212,255,0.5), 0 0 36px rgba(123,47,247,0.3)",
              ],
            },
            duration: 1.3,
            ease: "sine.inOut",
          },
          ">-0.2",
        )
        .from(
          subtitle,
          {
            opacity: 0,
            y: 30,
            duration: 0.9,
          },
          "<0.1",
        )
        .from(
          meta,
          {
            opacity: 0,
            y: 12,
            stagger: 0.08,
            duration: 0.6,
          },
          "<0.2",
        )
        .from(
          ring,
          {
            opacity: 0,
            scale: 0.6,
            duration: 1.2,
          },
          0.3,
        );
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

      <div
        data-eyebrow
        className="mb-8 inline-flex items-center gap-3 rounded-full border border-neon-blue/30 bg-space-deep/60 px-4 py-1.5 font-body text-[10px] uppercase tracking-[0.4em] text-neon-blue/90 backdrop-blur"
      >
        <span className="hud-blink h-1.5 w-1.5 rounded-full bg-neon-blue shadow-[0_0_10px_var(--color-neon-blue)]" />
        Mission Control · Online
        <span className="text-star-dim">//</span>
        <span>T-00:00:01</span>
      </div>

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
            {c === " " ? " " : c}
          </span>
        ))}
      </h1>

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
