import { cloud, glow, goldFrame, oval, TAU, vertical, wave } from "../art.js";
import { many } from "../random.js";
import { CARD_HEIGHT as H, CARD_WIDTH as W } from "../spec.js";
import type { Style } from "./style.js";

const SEA = 1175;
const SUN = { x: 330, y: SEA - 38, r: 135 };
const RAYS = 18;

export const goldenSunrise: Style = {
  id: "golden-sunrise",
  script: "Pacifico",
  headlineRoom: 912,
  headline: { fill: ["#FFFFFF", "#FFFDF0", "#FFF3C4"], outline: "#D84300", shadow: "rgba(120,40,0,0.6)" },
  greeting: { text: "#FFFFFF", plate: "rgba(112,34,0,0.8)" },
  ribbon: { body: ["#A63A00", "#C24A00", "#A63A00"], tail: "#6E2400", edge: "#FFE082", text: "#FFFFFF" },
  panel: { fill: "rgba(255,250,232,0.93)", edge: "#FF8F00", text: "#4E2200", reference: "#A63A00" },
  signOff: { text: "#FFFFFF", plate: "rgba(110,36,0,0.85)" },
  verseSize: 36,
  sparkle: "#FFFFFF",
  still(ctx) {
    ctx.fillStyle = vertical(ctx, ["#FF6F00", "#FF9E1F", "#FFD54F", "#FFF8E1"], SEA + 20);
    ctx.fillRect(0, 0, W, H);
    cloud(ctx, 190, 500, 95, 0.4);
    cloud(ctx, 900, 590, 115, 0.35);
    cloud(ctx, 860, 150, 80, 0.28);
  },
  motion(random) {
    const birds = many(3, (i) => ({ x: i * 0.13, y: 400 + i * 40 + random() * 24, s: 50 - i * 8, p: random() }));
    const shimmer = many(46, () => {
      const depth = random();
      return { x: SUN.x + (random() - 0.4) * (300 + depth * 1200), y: SEA + 14 + depth * 165, w: 30 + depth * 110, p: random() };
    });
    return (ctx, u) => {
      ctx.save();
      ctx.translate(SUN.x, SUN.y);
      ctx.rotate((u / RAYS) * TAU);
      const ray = ctx.createRadialGradient(0, 0, SUN.r, 0, 0, 1250);
      ray.addColorStop(0, "rgba(255,250,200,0.8)");
      ray.addColorStop(1, "rgba(255,250,200,0)");
      ctx.fillStyle = ray;
      for (let i = 0; i < RAYS; i++) {
        ctx.rotate(TAU / RAYS);
        ctx.beginPath();
        ctx.moveTo(-22, -SUN.r + 10);
        ctx.lineTo(-108, -1250);
        ctx.lineTo(108, -1250);
        ctx.lineTo(22, -SUN.r + 10);
        ctx.fill();
      }
      ctx.restore();
      glow(ctx, SUN.x, SUN.y, SUN.r * 1.7, "rgba(255,170,30,0.95)", "rgba(255,190,60,0)");
      ctx.fillStyle = "#FFE14D";
      oval(ctx, SUN.x, SUN.y, SUN.r, SUN.r);
      ctx.fillStyle = "#FF9800";
      oval(ctx, SUN.x, SUN.y, SUN.r * 0.88, SUN.r * 0.88);
      const sea = ctx.createLinearGradient(0, SEA, 0, H);
      sea.addColorStop(0, "#FFA726");
      sea.addColorStop(0.35, "#F4711F");
      sea.addColorStop(1, "#8E2A00");
      ctx.fillStyle = sea;
      ctx.fillRect(0, SEA, W, H - SEA);
      for (const s of shimmer) {
        ctx.globalAlpha = 0.25 + 0.6 * Math.max(0, wave(u, 2, s.p));
        ctx.fillStyle = "#FFF9C4";
        oval(ctx, s.x + wave(u, 1, s.p) * 16, s.y, s.w, 4);
      }
      ctx.globalAlpha = 1;
      ctx.strokeStyle = "#5D1F00";
      ctx.lineCap = "round";
      for (const b of birds) {
        const x = ((u + b.x) % 1) * (W + 200) - 100;
        const flap = wave(u, 4, b.p) * 0.45;
        ctx.lineWidth = b.s * 0.16;
        ctx.beginPath();
        ctx.moveTo(x - b.s, b.y - b.s * (0.35 + flap));
        ctx.quadraticCurveTo(x - b.s * 0.4, b.y - b.s * (0.55 + flap * 0.4), x, b.y);
        ctx.quadraticCurveTo(x + b.s * 0.4, b.y - b.s * (0.55 + flap * 0.4), x + b.s, b.y - b.s * (0.35 + flap));
        ctx.stroke();
      }
      goldFrame(ctx, W, H, 32, 9);
    };
  },
};
