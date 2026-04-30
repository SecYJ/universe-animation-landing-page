import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

interface Event {
  year: string;
  title: string;
  agency: string;
  detail: string;
  tag: string;
}

const EVENTS: Event[] = [
  {
    year: "1957",
    title: "Sputnik 1",
    agency: "USSR · OKB-1",
    detail:
      "First artificial satellite. A 58-cm aluminium sphere broadcast a heartbeat across the planet — and a new century opened above us.",
    tag: "ORBITAL · LEO",
  },
  {
    year: "1961",
    title: "Vostok 1",
    agency: "USSR · Y. Gagarin",
    detail:
      "First crewed orbit. 108 minutes that redrew the boundary between earth and elsewhere.",
    tag: "CREWED · 1.0G",
  },
  {
    year: "1969",
    title: "Apollo 11",
    agency: "NASA · Saturn V",
    detail:
      "Tranquility Base. The first footprints in lunar regolith. Twenty-one hours, thirty-six minutes — bootprints that will outlast every monument on earth.",
    tag: "LUNAR · SURFACE",
  },
  {
    year: "1990",
    title: "Hubble Deployed",
    agency: "NASA · ESA · STS-31",
    detail:
      "An orbital telescope places the universe within reach of human sight. The Deep Field changes the resolution of our cosmology.",
    tag: "OBSERVATORY",
  },
  {
    year: "2012",
    title: "Curiosity Lands",
    agency: "JPL · MSL",
    detail:
      "Seven minutes of terror. A nuclear rover lowered onto Gale Crater by sky crane — Mars becomes a working laboratory.",
    tag: "MARTIAN · ROVER",
  },
  {
    year: "2024",
    title: "Artemis II",
    agency: "NASA · CSA · Orion",
    detail:
      "First crewed return to lunar orbit in fifty-two years. The opening chapter of a permanent cislunar presence.",
    tag: "CISLUNAR · CREW",
  },
];

export default function SpaceTimeline() {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const pathRef = useRef<SVGPathElement | null>(null);

  useEffect(() => {
    const root = rootRef.current;
    const path = pathRef.current;
    if (!root || !path) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      // Show all animated content immediately, skip motion
      if (root) {
        root.querySelectorAll<HTMLElement>("[data-comet-head], [data-card], [data-node]")
          .forEach((el) => {
            el.style.opacity = "1";
            el.style.transform = "none";
            el.style.filter = "none";
          });
        // Show the full path immediately
        path.style.strokeDasharray = "none";
        path.style.strokeDashoffset = "0";
      }
      return;
    }

    const ctx = gsap.context(() => {
      const total = path.getTotalLength();
      gsap.set(path, { strokeDasharray: total, strokeDashoffset: total });

      gsap.to(path, {
        strokeDashoffset: 0,
        ease: "none",
        scrollTrigger: {
          trigger: root,
          start: "top 70%",
          end: "bottom 80%",
          scrub: 0.6,
        },
      });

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

      const items = root.querySelectorAll<HTMLDivElement>("[data-event]");
      items.forEach((item) => {
        const card = item.querySelector("[data-card]");
        const node = item.querySelector("[data-node]");
        gsap.from(card, {
          opacity: 0,
          y: 40,
          scale: 0.9,
          duration: 0.9,
          ease: "power3.out",
          scrollTrigger: {
            trigger: item,
            start: "top 78%",
            toggleActions: "play none none reverse",
          },
        });
        gsap.from(node, {
          opacity: 0,
          scale: 0,
          duration: 0.7,
          ease: "back.out(2)",
          scrollTrigger: {
            trigger: item,
            start: "top 78%",
            toggleActions: "play none none reverse",
          },
        });
      });

      // Per-event ignition flare
      items.forEach((item) => {
        const node = item.querySelector<HTMLElement>("[data-node]");
        if (!node) return;
        ScrollTrigger.create({
          trigger: item,
          start: "top 60%",
          once: true,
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
    }, root);

    return () => ctx.revert();
  }, []);

  return (
    <div ref={rootRef} className="relative mx-auto max-w-5xl">
      {/* SVG center path */}
      <div className="pointer-events-none absolute left-1/2 top-0 h-full -translate-x-1/2">
        <svg
          aria-hidden="true"
          className="h-full"
          width="6"
          viewBox="0 0 6 1000"
          preserveAspectRatio="none"
          fill="none"
        >
          <defs>
            <linearGradient id="timelineGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#00d4ff" />
              <stop offset="50%" stopColor="#7b2ff7" />
              <stop offset="100%" stopColor="#ff2fe0" />
            </linearGradient>
          </defs>
          <line x1="3" y1="0" x2="3" y2="1000" stroke="rgba(0,212,255,0.10)" strokeWidth="2" />
          <path
            ref={pathRef}
            d="M3 0 L3 1000"
            stroke="url(#timelineGrad)"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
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

      <ol className="relative space-y-16 sm:space-y-20">
        {EVENTS.map((e, i) => {
          const right = i % 2 === 1;
          return (
            <li
              key={e.year}
              data-event
              className={`flex flex-col items-center gap-5 sm:flex-row sm:gap-0 ${
                right ? "sm:flex-row-reverse" : ""
              }`}
            >
              <div className={`flex w-full sm:w-1/2 ${right ? "sm:pl-12" : "sm:pr-12"}`}>
                <div
                  data-card
                  className={`group relative w-full rounded-2xl border border-neon-blue/15 bg-gradient-to-br from-space-deep/85 to-space-dark/60 p-6 backdrop-blur-sm transition-colors duration-300 hover:border-neon-blue/50 ${
                    right ? "sm:text-left" : "sm:text-right"
                  }`}
                >
                  <span className="corner-bracket tl" />
                  <span className="corner-bracket tr" />
                  <span className="corner-bracket bl" />
                  <span className="corner-bracket br" />

                  <div
                    className={`flex items-center gap-3 font-body text-[10px] uppercase tracking-[0.3em] text-star-dim ${
                      right ? "" : "sm:flex-row-reverse"
                    }`}
                  >
                    <span className="text-neon-blue/90">{e.tag}</span>
                    <span className="h-px flex-1 bg-neon-blue/20" />
                  </div>

                  <h3 className="mt-3 font-heading text-3xl font-black tracking-wider text-star-white">
                    {e.title}
                  </h3>
                  <p className="mt-1 font-body text-xs uppercase tracking-[0.3em] text-neon-blue/80">
                    {e.agency}
                  </p>
                  <p className="mt-4 font-body text-sm leading-relaxed text-star-dim">
                    {e.detail}
                  </p>
                </div>
              </div>

              {/* Center node */}
              <div className="relative z-10 flex items-center justify-center">
                <div
                  data-node
                  className="relative flex h-14 w-14 items-center justify-center rounded-full bg-space-void"
                >
                  <span className="absolute inset-0 rounded-full border border-neon-blue/40" />
                  <span className="absolute inset-1 rounded-full border border-neon-purple/40" />
                  <span className="h-3 w-3 rounded-full bg-neon-blue shadow-[0_0_18px_var(--color-neon-blue)]" />
                </div>
              </div>

              <div
                className={`flex w-full sm:w-1/2 ${
                  right ? "sm:justify-end sm:pr-12" : "sm:pl-12"
                }`}
              >
                <div
                  className={`font-heading ${right ? "text-right" : "text-left"}`}
                >
                  <p className="font-body text-[10px] uppercase tracking-[0.4em] text-star-dim">
                    Mission · Y{e.year}
                  </p>
                  <p className="mt-1 text-6xl font-black leading-none gradient-text sm:text-7xl">
                    {e.year}
                  </p>
                </div>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
