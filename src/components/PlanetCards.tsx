import { useEffect, useRef, type CSSProperties } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { hoverRefs } from "../lib/planetHover";

gsap.registerPlugin(ScrollTrigger);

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

export default function PlanetCards() {
  const sectionRef = useRef<HTMLDivElement | null>(null);
  const cardsRef = useRef<Array<HTMLDivElement | null>>([]);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      // Show all animated content immediately, skip motion
      if (section) {
        section.querySelectorAll<HTMLElement>("[data-planet-slot], [data-tilt]")
          .forEach((el) => {
            el.style.opacity = "1";
            el.style.transform = "none";
            el.style.filter = "none";
          });
        cardsRef.current.forEach((card) => {
          if (!card) return;
          card.style.opacity = "1";
          card.style.transform = "none";
        });
      }
      return;
    }

    const ctx = gsap.context(() => {
      cardsRef.current.forEach((card, i) => {
        if (!card) return;
        gsap.set(card, {
          rotateY: 90,
          scale: 0.82,
          opacity: 0,
          transformPerspective: 1200,
          transformOrigin: "50% 50%",
        });
        gsap.to(card, {
          rotateY: 0,
          scale: 1,
          opacity: 1,
          duration: 1.05,
          ease: "power3.out",
          delay: i * 0.08,
          scrollTrigger: {
            trigger: card,
            start: "top 82%",
            toggleActions: "play none none reverse",
          },
        });
      });
    }, section);

    return () => ctx.revert();
  }, []);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const card = e.currentTarget;
    const inner = card.querySelector<HTMLDivElement>("[data-tilt]");
    if (!inner) return;
    const rect = card.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    const rotY = (px - 0.5) * 18;
    const rotX = (0.5 - py) * 14;
    gsap.to(inner, {
      rotateX: rotX,
      rotateY: rotY,
      duration: 0.4,
      ease: "power2.out",
      transformPerspective: 1200,
    });
    // inside handleMouseMove, after existing tilt logic:
    const slot = e.currentTarget.querySelector<HTMLElement>("[data-planet-slot]");
    const cat = slot?.getAttribute("data-planet-slot");
    if (cat && hoverRefs[cat]) hoverRefs[cat].current = 1;
  };

  const handleMouseLeave = (e: React.MouseEvent<HTMLDivElement>) => {
    const card = e.currentTarget;
    const inner = card.querySelector<HTMLDivElement>("[data-tilt]");
    if (inner) {
      gsap.to(inner, { rotateX: 0, rotateY: 0, duration: 0.7, ease: "elastic.out(1, 0.6)" });
    }
    // inside handleMouseLeave, after existing reset:
    const slot = e.currentTarget.querySelector<HTMLElement>("[data-planet-slot]");
    const cat = slot?.getAttribute("data-planet-slot");
    if (cat && hoverRefs[cat]) hoverRefs[cat].current = 0;
  };

  return (
    <div
      ref={sectionRef}
      className="grid grid-cols-1 gap-7 md:grid-cols-2 lg:grid-cols-4"
      style={{ perspective: "1500px" }}
    >
      {PLANETS.map((p, i) => {
        const cardStyle: CSSProperties = {
          transformStyle: "preserve-3d",
        };

        return (
          <div
            key={p.catalog}
            ref={(el) => {
              cardsRef.current[i] = el;
            }}
            onMouseMove={handleMouseMove}
            onMouseLeave={handleMouseLeave}
            className="group relative h-full will-change-transform"
            style={{ transformStyle: "preserve-3d" }}
          >
            <div
              data-tilt
              className="relative flex h-full flex-col overflow-hidden rounded-2xl border border-neon-blue/20 bg-gradient-to-br from-space-deep/85 via-space-dark/70 to-space-void/90 p-6 backdrop-blur-sm transition-colors duration-300 group-hover:border-neon-blue/60"
              style={cardStyle}
            >
              <span className="corner-bracket tl" />
              <span className="corner-bracket tr" />
              <span className="corner-bracket bl" />
              <span className="corner-bracket br" />

              {/* Top meta row */}
              <div className="flex items-center justify-between font-body text-[10px] uppercase tracking-[0.3em] text-star-dim">
                <span className="text-neon-blue/80">{p.catalog}</span>
                <span className="flex items-center gap-1.5">
                  <span className="hud-blink h-1.5 w-1.5 rounded-full bg-neon-blue shadow-[0_0_8px_var(--color-neon-blue)]" />
                  ACTIVE
                </span>
              </div>

              {/* Planet visual */}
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

              {/* Name + class */}
              <div>
                <p className="font-body text-[11px] uppercase tracking-[0.32em] text-star-dim">
                  Catalog Entry
                </p>
                <h3 className="mt-1 font-heading text-xl font-bold tracking-wider text-star-white">
                  {p.name}
                </h3>
                <p className="mt-1 font-body text-xs text-neon-blue/80">{p.classification}</p>
              </div>

              {/* Stats */}
              <dl className="mt-5 grid grid-cols-3 gap-3 border-t border-neon-blue/10 pt-4 font-body text-[11px]">
                <div>
                  <dt className="text-[9px] uppercase tracking-[0.25em] text-star-dim">Dist</dt>
                  <dd className="mt-0.5 text-star-white">{p.distance}</dd>
                </div>
                <div>
                  <dt className="text-[9px] uppercase tracking-[0.25em] text-star-dim">Radius</dt>
                  <dd className="mt-0.5 text-star-white">{p.radius}</dd>
                </div>
                <div>
                  <dt className="text-[9px] uppercase tracking-[0.25em] text-star-dim">Orbit</dt>
                  <dd className="mt-0.5 text-star-white">{p.orbit}</dd>
                </div>
              </dl>

              {/* Signal bar */}
              <div className="mt-5">
                <div className="flex items-center justify-between font-body text-[10px] uppercase tracking-[0.3em] text-star-dim">
                  <span>Signal</span>
                  <span className="text-neon-blue">{Math.round(p.signal * 100)}%</span>
                </div>
                <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-neon-blue/10">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-neon-blue via-neon-cyan to-neon-purple"
                    style={{ width: `${p.signal * 100}%` }}
                  />
                </div>
              </div>

              <button
                type="button"
                className="mt-6 inline-flex items-center justify-between rounded-md border border-neon-blue/30 px-4 py-2 font-heading text-[10px] uppercase tracking-[0.32em] text-star-white transition-all duration-300 hover:border-neon-blue hover:bg-neon-blue/10 hover:text-neon-cyan"
              >
                Open Briefing
                <span aria-hidden="true">↗</span>
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
