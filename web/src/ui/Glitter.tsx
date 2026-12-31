import { useEffect, useRef } from "react";
import { useStill } from "../hooks.js";

/** full: the house. calm: fewer. frozen: stopped where it is. falling: everything drops off the page. */
export type GlitterMode = "full" | "calm" | "frozen" | "falling";
interface Star { x: number; y: number; r: number; speed: number; phase: number; drift: number; colour: string; life: number }

const colours = ["#FFFFFF", "#FFF3B0", "#FFD700", "#FFC1E3"] as const;

export function Glitter({ mode }: { mode: GlitterMode }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const now = useRef(mode);
  const still = useStill();
  useEffect(() => { now.current = mode; }, [mode]);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx || still) return;
    let frame = 0;
    let before = 0;
    let fallen = 0;
    const wide = window.matchMedia("(min-width: 800px)").matches;
    const size = () => { canvas.width = window.innerWidth; canvas.height = window.innerHeight; };
    size();
    const star = (): Star => ({
      x: Math.random() * canvas.width, y: Math.random() * canvas.height, r: 4 + Math.random() * 11, speed: 12 + Math.random() * 34,
      phase: Math.random() * 6.28, drift: (Math.random() - 0.5) * 16, colour: colours[Math.floor(Math.random() * colours.length)] ?? "#FFFFFF", life: Infinity,
    });
    const stars = Array.from({ length: wide ? 160 : 80 }, star);
    const trail: Star[] = [];
    const follow = (event: PointerEvent) => {
      if (event.pointerType !== "mouse" || now.current !== "full" || trail.length > 50) return;
      trail.push({ ...star(), x: event.clientX + (Math.random() - 0.5) * 18, y: event.clientY + (Math.random() - 0.5) * 18, r: 5 + Math.random() * 9, speed: 60, life: 0.8 });
    };
    const shape = (s: Star, shine: number) => {
      const r = s.r * (0.5 + shine * 0.6);
      const w = r * 0.14;
      ctx.globalAlpha = shine;
      ctx.fillStyle = s.colour;
      ctx.beginPath();
      ctx.moveTo(s.x, s.y - r);
      ctx.quadraticCurveTo(s.x + w, s.y - w, s.x + r, s.y);
      ctx.quadraticCurveTo(s.x + w, s.y + w, s.x, s.y + r);
      ctx.quadraticCurveTo(s.x - w, s.y + w, s.x - r, s.y);
      ctx.quadraticCurveTo(s.x - w, s.y - w, s.x, s.y - r);
      ctx.fill();
    };
    const draw = (time: number) => {
      const gap = Math.min(0.05, (time - before) / 1000);
      before = time;
      const state = now.current;
      if (state !== "frozen") {
        if (state === "falling") fallen += gap;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        const shown = state === "calm" ? stars.length / 3 : stars.length;
        stars.slice(0, shown).forEach((s) => {
          s.phase += gap * 2.4;
          s.y += gap * (state === "falling" ? 600 + fallen * canvas.height * 8 : s.speed);
          s.x += gap * s.drift;
          if (s.y > canvas.height + 20 && state !== "falling") { s.y = -20; s.x = Math.random() * canvas.width; }
          shape(s, 0.25 + 0.75 * Math.abs(Math.sin(s.phase)));
        });
        for (let i = trail.length - 1; i >= 0; i--) {
          const s = trail[i];
          if (!s) continue;
          s.life -= gap;
          s.y += gap * s.speed;
          if (s.life <= 0) trail.splice(i, 1);
          else shape(s, Math.min(1, s.life * 1.6));
        }
      }
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame((time) => { before = time; draw(time); });
    window.addEventListener("resize", size);
    if (wide) window.addEventListener("pointermove", follow, { passive: true });
    return () => { cancelAnimationFrame(frame); window.removeEventListener("resize", size); window.removeEventListener("pointermove", follow); };
  }, [still]);

  return still ? null : <canvas ref={ref} className="glitter" aria-hidden="true" />;
}
