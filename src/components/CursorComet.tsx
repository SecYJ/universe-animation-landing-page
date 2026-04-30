import { useEffect, useRef } from "react";

const TRAIL_LEN = 8;

export default function CursorComet() {
  const dotsRef = useRef<HTMLDivElement[]>([]);
  const trailRef = useRef<{ x: number; y: number }[]>(
    Array.from({ length: TRAIL_LEN }, () => ({ x: -100, y: -100 })),
  );
  const targetRef = useRef({ x: -100, y: -100 });

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;

    const onMove = (e: PointerEvent) => {
      targetRef.current.x = e.clientX;
      targetRef.current.y = e.clientY;
    };
    window.addEventListener("pointermove", onMove, { passive: true });

    let raf = 0;
    const tick = () => {
      const trail = trailRef.current;
      // Lead point eases to mouse
      trail[0].x += (targetRef.current.x - trail[0].x) * 0.5;
      trail[0].y += (targetRef.current.y - trail[0].y) * 0.5;
      // Each subsequent point follows the previous
      for (let i = 1; i < TRAIL_LEN; i++) {
        trail[i].x += (trail[i - 1].x - trail[i].x) * 0.45;
        trail[i].y += (trail[i - 1].y - trail[i].y) * 0.45;
      }
      dotsRef.current.forEach((el, i) => {
        if (!el) return;
        el.style.transform = `translate(${trail[i].x - 4}px, ${trail[i].y - 4}px) scale(${1 - i / TRAIL_LEN})`;
        el.style.opacity = `${(1 - i / TRAIL_LEN) * 0.6}`;
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
    };
  }, []);

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-50">
      {Array.from({ length: TRAIL_LEN }).map((_, i) => (
        <div
          key={i}
          ref={(el) => {
            if (el) dotsRef.current[i] = el;
          }}
          className="absolute h-2 w-2 rounded-full"
          style={{
            background:
              "radial-gradient(circle, rgba(0,212,255,0.95) 0%, rgba(123,47,247,0.4) 60%, transparent 90%)",
            boxShadow: "0 0 10px rgba(0,212,255,0.6)",
            mixBlendMode: "screen",
          }}
        />
      ))}
    </div>
  );
}
