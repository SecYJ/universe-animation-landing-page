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

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      // Show all animated content immediately, skip motion
      if (root) {
        root.querySelectorAll<HTMLElement>("[data-letter], [data-sub], [data-meta], [data-eyebrow], [data-ring]")
          .forEach((el) => {
            el.style.opacity = "1";
            el.style.transform = "none";
            el.style.filter = "none";
          });
      }
      return;
    }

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
      gsap.set(subtitle, { y: 30 });
      gsap.set(meta, { y: 12 });
      gsap.set(scanner, { yPercent: -110, opacity: 0 });
      gsap.set(burst, { opacity: 0, scale: 0.05 });
      gsap.set(ring, { opacity: 0, scale: 0.6 });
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
        .to(ring, { opacity: 1, scale: 1, duration: 1.0, ease: "power2.out" }, "<");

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
      tl.to(meta, { opacity: 1, y: 0, duration: 0.5, stagger: 0.08 }, "<0.2");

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
        style={{ opacity: 0 }}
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
        style={{ opacity: 0 }}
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
