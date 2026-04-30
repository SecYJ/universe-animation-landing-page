import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

export const rocketState = {
  progress: { current: 0 },
  ignition: { current: 0 },
};

const FLAME_COUNT = 18;

export default function RocketLaunch() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const rocketRef = useRef<HTMLDivElement | null>(null);
  const skyRef = useRef<HTMLDivElement | null>(null);
  const flamesRef = useRef<Array<HTMLDivElement | null>>([]);
  const trailRef = useRef<HTMLDivElement | null>(null);
  const headlineRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const section = sectionRef.current;
    const rocket = rocketRef.current;
    const sky = skyRef.current;
    const trail = trailRef.current;
    const headline = headlineRef.current;
    if (!section || !rocket || !sky) return;

    const ctx = gsap.context(() => {
      // Background gradient scrub: deep space → magenta dawn
      gsap.fromTo(
        sky,
        {
          background:
            "linear-gradient(180deg, #02020e 0%, #050520 40%, #0a0a2e 100%)",
        },
        {
          background:
            "linear-gradient(180deg, #1a0533 0%, #4b1492 35%, #ff2fe0 100%)",
          ease: "none",
          scrollTrigger: {
            trigger: section,
            start: "top bottom",
            end: "bottom top",
            scrub: 0.8,
          },
        },
      );

      // Rocket flight path — bottom to top with slight rotation
      gsap.fromTo(
        rocket,
        { yPercent: 60, xPercent: -50, rotate: -3, scale: 0.9 },
        {
          yPercent: -120,
          rotate: 4,
          scale: 1.05,
          ease: "none",
          scrollTrigger: {
            trigger: section,
            start: "top bottom",
            end: "bottom top",
            scrub: 0.6,
          },
        },
      );

      // Trail intensity grows as rocket climbs
      if (trail) {
        gsap.fromTo(
          trail,
          { opacity: 0.2, scaleY: 0.6 },
          {
            opacity: 1,
            scaleY: 1.4,
            ease: "none",
            scrollTrigger: {
              trigger: section,
              start: "top bottom",
              end: "bottom 40%",
              scrub: true,
            },
          },
        );
      }

      // Animated flame plume — looping particles
      flamesRef.current.forEach((flame, i) => {
        if (!flame) return;
        const delay = (i / FLAME_COUNT) * 1.4;
        gsap.fromTo(
          flame,
          { opacity: 0.95, y: 0, scale: 1 },
          {
            opacity: 0,
            y: 130 + Math.random() * 70,
            scale: 0.2,
            duration: 1.1 + Math.random() * 0.7,
            ease: "power1.in",
            repeat: -1,
            delay,
          },
        );
      });

      // Headline reveal
      if (headline) {
        gsap.from(headline.querySelectorAll("[data-cta-line]"), {
          opacity: 0,
          y: 60,
          stagger: 0.18,
          duration: 1.0,
          ease: "power3.out",
          scrollTrigger: {
            trigger: section,
            start: "top 70%",
            toggleActions: "play none none reverse",
          },
        });
      }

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
    }, section);

    return () => ctx.revert();
  }, []);

  return (
    <section
      ref={sectionRef}
      className="relative isolate min-h-[140vh] w-full overflow-hidden"
    >
      {/* Sky background — gets scrubbed */}
      <div
        ref={skyRef}
        className="absolute inset-0 -z-20"
        aria-hidden="true"
        style={{
          background:
            "linear-gradient(180deg, #02020e 0%, #050520 40%, #0a0a2e 100%)",
        }}
      />

      <div
        data-flash
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-0 bg-white"
        style={{ opacity: 0 }}
      />

      {/* Atmosphere layers */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10"
        style={{
          background:
            "radial-gradient(ellipse 80% 60% at 50% 110%, rgba(255,47,224,0.35), transparent 60%), radial-gradient(ellipse 50% 40% at 50% 100%, rgba(0,212,255,0.25), transparent 60%)",
        }}
      />

      {/* Horizon glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-32 -z-10 bg-gradient-to-t from-neon-magenta/40 via-neon-purple/20 to-transparent blur-2xl"
      />

      {/* Decorative HUD frame */}
      <div className="pointer-events-none absolute inset-6 -z-0 hidden border border-neon-blue/15 sm:block">
        <span className="corner-bracket tl" />
        <span className="corner-bracket tr" />
        <span className="corner-bracket bl" />
        <span className="corner-bracket br" />
      </div>

      {/* Telemetry text */}
      <div className="absolute left-6 top-6 font-body text-[10px] uppercase tracking-[0.32em] text-neon-blue/70 sm:left-10 sm:top-10">
        <p>FLT/02 · LAUNCH WINDOW · <span data-countdown>T-00:10</span></p>
        <p className="mt-1 text-star-dim">Pad LC-39A · Range green · Wind 4.2 m·s⁻¹</p>
      </div>
      <div className="absolute right-6 top-6 text-right font-body text-[10px] uppercase tracking-[0.32em] text-neon-blue/70 sm:right-10 sm:top-10">
        <p>VELOCITY · ASCENT</p>
        <p className="mt-1 text-star-dim">Δv 7.83 km·s⁻¹</p>
      </div>

      {/* Rocket + trail anchored at center bottom */}
      <div className="absolute inset-x-0 bottom-0 top-0 mx-auto flex items-end justify-center">
        <div
          ref={rocketRef}
          className="relative left-1/2 bottom-0 will-change-transform"
          style={{ transformOrigin: "50% 80%" }}
        >
          {/* Trail glow */}
          <div
            ref={trailRef}
            aria-hidden="true"
            className="absolute left-1/2 top-full h-[80vh] w-[110px] -translate-x-1/2 origin-top will-change-transform"
            style={{
              background:
                "linear-gradient(to bottom, rgba(255,255,255,0.85), rgba(0,212,255,0.7) 12%, rgba(123,47,247,0.4) 40%, rgba(255,47,224,0.1) 80%, transparent)",
              filter: "blur(14px)",
              maskImage: "linear-gradient(to bottom, black, transparent)",
              WebkitMaskImage: "linear-gradient(to bottom, black, transparent)",
            }}
          />

          {/* Flame particles */}
          <div className="absolute left-1/2 top-full -translate-x-1/2">
            {Array.from({ length: FLAME_COUNT }).map((_, i) => {
              const left = (Math.random() - 0.5) * 26;
              const size = 6 + Math.random() * 10;
              const palette =
                i % 3 === 0 ? "#ffe9b8" : i % 3 === 1 ? "#00d4ff" : "#ff2fe0";
              return (
                <div
                  key={i}
                  ref={(el) => {
                    flamesRef.current[i] = el;
                  }}
                  className="absolute rounded-full will-change-transform"
                  style={{
                    left,
                    top: 0,
                    width: size,
                    height: size,
                    background: `radial-gradient(circle, ${palette} 0%, ${palette}55 60%, transparent 100%)`,
                    filter: "blur(1.2px)",
                    transform: "translate(-50%, 0)",
                  }}
                  aria-hidden="true"
                />
              );
            })}
          </div>

          {/* Rocket SVG */}
          <Rocket />
        </div>
      </div>

      {/* CTA copy */}
      <div
        ref={headlineRef}
        className="relative z-10 mx-auto flex min-h-[140vh] max-w-5xl flex-col items-center justify-center px-6 text-center"
      >
        <p
          data-cta-line
          className="font-body text-[10px] uppercase tracking-[0.5em] text-neon-blue/80"
        >
          // Application Window · Cycle XII
        </p>
        <h2
          data-cta-line
          className="mt-6 font-heading text-[clamp(2.4rem,8vw,6rem)] font-black uppercase leading-[0.95] tracking-tight text-star-white"
        >
          <span className="block">Join the next</span>
          <span className="block gradient-text">interstellar mission</span>
        </h2>
        <p
          data-cta-line
          className="mt-7 max-w-xl font-body text-sm leading-relaxed text-star-white/80 sm:text-base"
        >
          Engineers, mission specialists, telemetry analysts, deep-space
          medical officers — Cycle XII selection opens for the first crewed
          relay beyond the heliopause.
        </p>

        <div data-cta-line className="mt-12 flex flex-col items-center gap-6 sm:flex-row">
          <a
            href="#apply"
            className="group inline-flex items-center gap-3 rounded-full bg-star-white px-8 py-4 font-heading text-xs uppercase tracking-[0.32em] text-space-void transition-all duration-300 hover:bg-neon-cyan hover:shadow-[0_0_40px_-5px_var(--color-neon-cyan)]"
          >
            Apply for Cycle XII
            <span aria-hidden="true" className="transition-transform group-hover:translate-x-1">
              ↗
            </span>
          </a>
          <a
            href="#brief"
            className="inline-flex items-center gap-3 rounded-full border border-star-white/25 px-8 py-4 font-heading text-xs uppercase tracking-[0.32em] text-star-white transition-all duration-300 hover:border-star-white"
          >
            Mission Briefing
          </a>
        </div>

        <div data-cta-line className="mt-20 grid w-full max-w-3xl grid-cols-3 gap-6 font-body text-[10px] uppercase tracking-[0.3em] text-star-white/70">
          <div className="rounded-lg border border-star-white/15 bg-space-void/30 p-4 backdrop-blur">
            <p className="text-neon-cyan">Phase 01</p>
            <p className="mt-2 text-star-white/85">Selection</p>
          </div>
          <div className="rounded-lg border border-star-white/15 bg-space-void/30 p-4 backdrop-blur">
            <p className="text-neon-cyan">Phase 02</p>
            <p className="mt-2 text-star-white/85">Cislunar Sim</p>
          </div>
          <div className="rounded-lg border border-star-white/15 bg-space-void/30 p-4 backdrop-blur">
            <p className="text-neon-cyan">Phase 03</p>
            <p className="mt-2 text-star-white/85">Departure 2031</p>
          </div>
        </div>
      </div>
    </section>
  );
}

function Rocket() {
  return (
    <svg
      width="84"
      height="220"
      viewBox="0 0 84 220"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="drop-shadow-[0_0_30px_rgba(0,212,255,0.5)]"
    >
      <defs>
        <linearGradient id="bodyGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#f6f6ff" />
          <stop offset="55%" stopColor="#cfd0e8" />
          <stop offset="100%" stopColor="#7c7eaf" />
        </linearGradient>
        <linearGradient id="windowGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#4dffff" />
          <stop offset="100%" stopColor="#00d4ff" />
        </linearGradient>
        <linearGradient id="finGrad" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#7b2ff7" />
          <stop offset="100%" stopColor="#ff2fe0" />
        </linearGradient>
      </defs>
      {/* Nose cone */}
      <path
        d="M42 0 C 32 22, 22 50, 22 78 H 62 C 62 50, 52 22, 42 0 Z"
        fill="url(#bodyGrad)"
        stroke="#0a0a2e"
        strokeWidth="0.8"
      />
      {/* Body */}
      <rect
        x="22"
        y="78"
        width="40"
        height="100"
        fill="url(#bodyGrad)"
        stroke="#0a0a2e"
        strokeWidth="0.8"
      />
      {/* Window */}
      <circle cx="42" cy="100" r="8" fill="url(#windowGrad)" stroke="#0a0a2e" strokeWidth="0.8" />
      <circle cx="39" cy="97" r="2.4" fill="#e8e8ff" opacity="0.85" />
      {/* Body details */}
      <rect x="22" y="120" width="40" height="3" fill="#0a0a2e" opacity="0.5" />
      <rect x="22" y="148" width="40" height="2" fill="#0a0a2e" opacity="0.4" />
      <rect x="32" y="156" width="20" height="14" fill="#0a0a2e" opacity="0.55" rx="1" />
      <text
        x="42"
        y="166"
        textAnchor="middle"
        fontFamily="Orbitron, Arial, sans-serif"
        fontSize="6.5"
        fill="#00d4ff"
        fontWeight="700"
        letterSpacing="0.5"
      >
        ÆTHER
      </text>
      {/* Fins */}
      <path d="M22 150 L 6 200 L 22 200 Z" fill="url(#finGrad)" stroke="#0a0a2e" strokeWidth="0.8" />
      <path d="M62 150 L 78 200 L 62 200 Z" fill="url(#finGrad)" stroke="#0a0a2e" strokeWidth="0.8" />
      {/* Engine */}
      <rect x="28" y="178" width="28" height="14" fill="#1c1d33" stroke="#0a0a2e" strokeWidth="0.8" />
      <rect x="30" y="192" width="24" height="8" fill="#3a3b59" stroke="#0a0a2e" strokeWidth="0.8" />
    </svg>
  );
}
