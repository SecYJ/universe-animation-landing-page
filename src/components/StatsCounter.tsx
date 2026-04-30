import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

interface Stat {
  value: number;
  display: (n: number) => string;
  label: string;
  unit: string;
  caption: string;
}

const STATS: Stat[] = [
  {
    value: 547,
    display: (n) => `${Math.round(n)}+`,
    label: "Active Missions",
    unit: "DEEP-SPACE PROBES",
    caption: "Telemetry sustained · 24h cycle",
  },
  {
    value: 8,
    display: (n) => Math.round(n).toString(),
    label: "Charted Planets",
    unit: "SOL SYSTEM",
    caption: "Heliopause to Oort cloud",
  },
  {
    value: 13.8,
    display: (n) => `${n.toFixed(1)}B`,
    label: "Years of Light",
    unit: "OBSERVABLE BACKWASH",
    caption: "Cosmic microwave horizon",
  },
  {
    value: 100,
    display: (n) => `${Math.round(n)}B`,
    label: "Catalogued Stars",
    unit: "GAIA · MILKY WAY",
    caption: "Within local arm survey",
  },
];

export default function StatsCounter() {
  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      // Show all animated content immediately, skip motion
      if (root) {
        root.querySelectorAll<HTMLElement>("[data-stat], [data-counter], [data-bar], [data-comet]")
          .forEach((el) => {
            el.style.opacity = "1";
            el.style.transform = "none";
            el.style.filter = "none";
          });
        root.querySelectorAll<HTMLElement>("[data-bar]").forEach((el) => {
          el.style.width = "100%";
        });
        root.querySelectorAll<HTMLElement>("[data-counter]").forEach((el, i) => {
          el.textContent = STATS[i] ? STATS[i].display(STATS[i].value) : el.textContent;
        });
      }
      return;
    }

    const ctx = gsap.context(() => {
      const items = root.querySelectorAll<HTMLDivElement>("[data-stat]");
      items.forEach((item, i) => {
        const target = Number(item.dataset.target);
        const isFloat = target % 1 !== 0;
        const counter = item.querySelector<HTMLElement>("[data-counter]");
        const bar = item.querySelector<HTMLElement>("[data-bar]");
        const stat = STATS[i];
        if (!counter || !bar) return;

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
          });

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
      });
    }, root);

    return () => ctx.revert();
  }, []);

  return (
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
        {STATS.map((s, i) => (
          <div
            key={s.label}
            data-stat
            data-target={s.value}
            className="relative flex flex-col"
          >
            <div className="flex items-center gap-3 font-body text-[10px] uppercase tracking-[0.3em] text-star-dim">
              <span className="text-neon-blue">0{i + 1}</span>
              <span className="h-px flex-1 bg-neon-blue/20" />
              <span>{s.unit}</span>
            </div>

            <div className="mt-5 flex items-end gap-2">
              <span
                data-counter
                className="font-heading text-5xl font-black leading-none tracking-tight text-star-white text-glow-blue sm:text-6xl"
              >
                0
              </span>
            </div>

            <p className="mt-3 font-heading text-sm uppercase tracking-[0.28em] text-star-white/90">
              {s.label}
            </p>
            <p className="mt-1 font-body text-xs text-star-dim">{s.caption}</p>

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
          </div>
        ))}
      </div>
    </div>
  );
}
