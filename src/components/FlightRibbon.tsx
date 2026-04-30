import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

export default function FlightRibbon() {
  const pathRef = useRef<SVGPathElement | null>(null);

  useEffect(() => {
    const path = pathRef.current;
    if (!path) return;

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      gsap.set(path, { strokeDashoffset: 0 });
      return;
    }

    const ctx = gsap.context(() => {
      const total = path.getTotalLength();
      gsap.set(path, { strokeDasharray: total, strokeDashoffset: total });
      gsap.to(path, {
        strokeDashoffset: 0,
        ease: "none",
        scrollTrigger: {
          trigger: document.body,
          start: "top top",
          end: "bottom bottom",
          scrub: 0.6,
        },
      });
    });

    return () => ctx.revert();
  }, []);

  return (
    <svg
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-30 h-screen w-screen"
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      fill="none"
    >
      <defs>
        <linearGradient id="ribbonGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#00d4ff" stopOpacity="0.2" />
          <stop offset="40%" stopColor="#00d4ff" stopOpacity="0.7" />
          <stop offset="80%" stopColor="#7b2ff7" stopOpacity="0.7" />
          <stop offset="100%" stopColor="#ff2fe0" stopOpacity="0.4" />
        </linearGradient>
      </defs>
      <path
        ref={pathRef}
        d="M 50 -2 Q 30 25 60 50 Q 90 75 50 102"
        stroke="url(#ribbonGrad)"
        strokeWidth="0.18"
        strokeLinecap="round"
        style={{ filter: "drop-shadow(0 0 1.4px rgba(0,212,255,0.6))" }}
      />
    </svg>
  );
}
