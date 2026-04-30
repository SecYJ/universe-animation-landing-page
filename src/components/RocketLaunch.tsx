import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

export const rocketState = {
  progress: { current: 0 },
  ignition: { current: 0 },
};

export default function RocketLaunch() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const skyRef = useRef<HTMLDivElement | null>(null);
  const headlineRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const section = sectionRef.current;
    const sky = skyRef.current;
    const headline = headlineRef.current;
    if (!section || !sky) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      // Show all animated content immediately, skip motion
      if (section) {
        section.querySelectorAll<HTMLElement>("[data-cta-line], [data-flash], [data-countdown]")
          .forEach((el) => {
            el.style.opacity = "1";
            el.style.transform = "none";
            el.style.filter = "none";
          });
      }
      return;
    }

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
          once: true,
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
