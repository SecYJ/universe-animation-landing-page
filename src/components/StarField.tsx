import { useEffect, useRef } from "react";
import { gsap } from "gsap";

interface Star {
  x: number;
  y: number;
  z: number;
  r: number;
  baseAlpha: number;
  alpha: number;
  twinkleSpeed: number;
  twinklePhase: number;
  hue: number;
}

interface ShootingStar {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
}

const STAR_COUNT = 260;
const PARALLAX_STRENGTH = 36;

export default function StarField() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const targetRef = useRef({ x: 0, y: 0 });
  const offsetRef = useRef({ x: 0, y: 0 });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let width = window.innerWidth;
    let height = window.innerHeight;

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();

    const stars: Star[] = Array.from({ length: STAR_COUNT }, () => {
      const z = Math.random();
      return {
        x: Math.random() * width,
        y: Math.random() * height,
        z,
        r: 0.4 + (1 - z) * 1.6 + Math.random() * 0.6,
        baseAlpha: 0.3 + (1 - z) * 0.7,
        alpha: 0,
        twinkleSpeed: 0.6 + Math.random() * 1.8,
        twinklePhase: Math.random() * Math.PI * 2,
        hue: Math.random() < 0.18 ? 200 + Math.random() * 60 : 220,
      };
    });

    const shootingStars: ShootingStar[] = [];

    const quickX = gsap.quickTo(offsetRef.current, "x", { duration: 1.1, ease: "power3.out" });
    const quickY = gsap.quickTo(offsetRef.current, "y", { duration: 1.1, ease: "power3.out" });

    const onPointerMove = (e: PointerEvent) => {
      const nx = (e.clientX / width) * 2 - 1; // -1..1
      const ny = (e.clientY / height) * 2 - 1;
      targetRef.current.x = nx;
      targetRef.current.y = ny;
      quickX(nx);
      quickY(ny);
    };

    const onResize = () => resize();

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("resize", onResize);

    let raf = 0;
    let last = performance.now();

    const spawnShootingStar = () => {
      const startSide = Math.random() < 0.5 ? "top" : "left";
      const sx = startSide === "top" ? Math.random() * width : -40;
      const sy = startSide === "top" ? -40 : Math.random() * height * 0.5;
      const angle = (Math.PI / 4) + (Math.random() - 0.5) * 0.4;
      const speed = 14 + Math.random() * 10;
      shootingStars.push({
        x: sx,
        y: sy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 0,
        maxLife: 60 + Math.random() * 40,
      });
    };

    let shootingTimer = 4200;

    const draw = (t: number) => {
      const dt = Math.min(64, t - last);
      last = t;

      ctx.clearRect(0, 0, width, height);

      // Soft cosmic dust patches
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      const grad = ctx.createRadialGradient(
        width * 0.78,
        height * 0.18,
        0,
        width * 0.78,
        height * 0.18,
        Math.max(width, height) * 0.45,
      );
      grad.addColorStop(0, "rgba(123,47,247,0.10)");
      grad.addColorStop(1, "rgba(123,47,247,0)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);

      const grad2 = ctx.createRadialGradient(
        width * 0.18,
        height * 0.82,
        0,
        width * 0.18,
        height * 0.82,
        Math.max(width, height) * 0.4,
      );
      grad2.addColorStop(0, "rgba(0,212,255,0.07)");
      grad2.addColorStop(1, "rgba(0,212,255,0)");
      ctx.fillStyle = grad2;
      ctx.fillRect(0, 0, width, height);
      ctx.restore();

      // Stars
      const ox = offsetRef.current.x;
      const oy = offsetRef.current.y;
      for (let i = 0; i < stars.length; i++) {
        const s = stars[i];
        s.twinklePhase += (dt / 1000) * s.twinkleSpeed;
        const tw = 0.5 + 0.5 * Math.sin(s.twinklePhase);
        s.alpha = s.baseAlpha * (0.55 + 0.45 * tw);

        const depth = 1 - s.z; // larger -> closer
        const px = s.x - ox * PARALLAX_STRENGTH * depth;
        const py = s.y - oy * PARALLAX_STRENGTH * depth;

        // Wrap
        const wx = ((px % width) + width) % width;
        const wy = ((py % height) + height) % height;

        const color =
          s.hue === 220
            ? `rgba(232,232,255,${s.alpha})`
            : `rgba(${140 + Math.floor(Math.random() * 30)},${200},255,${s.alpha})`;

        ctx.beginPath();
        ctx.fillStyle = color;
        ctx.arc(wx, wy, s.r, 0, Math.PI * 2);
        ctx.fill();

        if (s.r > 1.4) {
          ctx.beginPath();
          ctx.fillStyle = `rgba(0,212,255,${s.alpha * 0.18})`;
          ctx.arc(wx, wy, s.r * 3.6, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Shooting stars
      shootingTimer -= dt;
      if (shootingTimer <= 0) {
        spawnShootingStar();
        shootingTimer = 3500 + Math.random() * 6000;
      }
      for (let i = shootingStars.length - 1; i >= 0; i--) {
        const ss = shootingStars[i];
        ss.life += dt / 16.6;
        ss.x += ss.vx;
        ss.y += ss.vy;
        const life = ss.life / ss.maxLife;
        if (life >= 1 || ss.x > width + 100 || ss.y > height + 100) {
          shootingStars.splice(i, 1);
          continue;
        }
        const a = Math.sin(life * Math.PI);
        const tailX = ss.x - ss.vx * 8;
        const tailY = ss.y - ss.vy * 8;
        const grd = ctx.createLinearGradient(tailX, tailY, ss.x, ss.y);
        grd.addColorStop(0, "rgba(0,212,255,0)");
        grd.addColorStop(1, `rgba(232,232,255,${a})`);
        ctx.strokeStyle = grd;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(tailX, tailY);
        ctx.lineTo(ss.x, ss.y);
        ctx.stroke();
        ctx.beginPath();
        ctx.fillStyle = `rgba(232,232,255,${a})`;
        ctx.arc(ss.x, ss.y, 1.4, 0, Math.PI * 2);
        ctx.fill();
      }

      raf = requestAnimationFrame(draw);
    };

    raf = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 -z-10 h-full w-full"
    />
  );
}
