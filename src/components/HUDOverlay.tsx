import { useEffect, useRef, useState } from "react";
import { scrollState } from "../lib/scrollProgress";

interface Section {
  id: string;
  label: string;
  target: string;
  distance: string;
}

const SECTIONS: Section[] = [
  { id: "hero",       label: "01 · ORIGIN",     target: "EARTH",         distance: "0 AU" },
  { id: "mission",    label: "02 · MISSION",    target: "SOL · ORBITAL", distance: "1 AU" },
  { id: "worlds",     label: "03 · WORLDS",     target: "KEPLER-186F",   distance: "582 LY" },
  { id: "telemetry",  label: "04 · TELEMETRY",  target: "DEEP ARCHIVE",  distance: "13.8 GLY" },
  { id: "chronicle",  label: "05 · CHRONICLE",  target: "EARTH RECORD",  distance: "Y-1957" },
  { id: "launch",     label: "06 · LAUNCH",     target: "CYCLE XII",     distance: "T-00:00" },
];

export default function HUDOverlay() {
  const [section, setSection] = useState<Section>(SECTIONS[0]);
  const [tick, setTick] = useState(0);
  const [timerText, setTimerText] = useState("T+00:00:00");
  const labelRef = useRef<HTMLSpanElement>(null);
  const timer = useRef(0);
  const flickerTimeouts = useRef<number[]>([]);

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const update = () => {
      const p = scrollState.progress;
      const idx = Math.min(SECTIONS.length - 1, Math.floor(p * SECTIONS.length));
      setSection((prev) => {
        if (prev.id !== SECTIONS[idx].id && labelRef.current) {
          // Flicker on change — cancel any pending flicker first
          flickerTimeouts.current.forEach((id) => window.clearTimeout(id));
          flickerTimeouts.current = [];

          if (!reduced) {
            // Flicker on change
            const el = labelRef.current;
            el.style.opacity = "0.15";
            flickerTimeouts.current.push(window.setTimeout(() => { el.style.opacity = "1"; }, 80));
            flickerTimeouts.current.push(window.setTimeout(() => { el.style.opacity = "0.4"; }, 160));
            flickerTimeouts.current.push(window.setTimeout(() => { el.style.opacity = "1"; }, 240));
          }
        }
        return SECTIONS[idx];
      });
    };
    update();
    const id = window.setInterval(update, 200);

    // Idle ticker
    const idleTicker = window.setInterval(() => {
      setTick((n) => n + 1);
    }, 4000);

    // Mission timer
    const t0 = Date.now();
    timer.current = window.setInterval(() => {
      const sec = Math.floor((Date.now() - t0) / 1000);
      const mm = String(Math.floor(sec / 60)).padStart(2, "0");
      const ss = String(sec % 60).padStart(2, "0");
      setTimerText(`T+00:${mm}:${ss}`);
    }, 1000);

    return () => {
      window.clearInterval(id);
      window.clearInterval(idleTicker);
      window.clearInterval(timer.current);
      flickerTimeouts.current.forEach((fid) => window.clearTimeout(fid));
      flickerTimeouts.current = [];
    };
  }, []);

  // Tiny per-tick random jitter on Δv
  const dv = (7.83 + (tick % 7) * 0.01).toFixed(2);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-40 font-body text-[10px] uppercase tracking-[0.32em] text-neon-blue/80"
    >
      <div className="absolute left-6 top-24 sm:left-10">
        <p className="text-star-dim">SCENE</p>
        <p className="mt-1 text-star-white" style={{ transition: "opacity 0.08s" }}>
          <span ref={labelRef}>{section.label}</span>
        </p>
      </div>

      <div className="absolute right-6 top-24 text-right sm:right-10">
        <p className="text-star-dim">TARGET</p>
        <p className="mt-1 text-star-white">{section.target}</p>
        <p className="mt-3 text-star-dim">DIST</p>
        <p className="mt-1 text-star-white">{section.distance}</p>
      </div>

      <div className="absolute bottom-6 left-6 sm:left-10">
        <p className="text-star-dim">MISSION CLOCK</p>
        <p className="mt-1 text-star-white">{timerText}</p>
      </div>

      <div className="absolute bottom-6 right-6 text-right sm:right-10">
        <p className="text-star-dim">Δv</p>
        <p className="mt-1 text-star-white">{dv} km·s⁻¹</p>
      </div>
    </div>
  );
}
