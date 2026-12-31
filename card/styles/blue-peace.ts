import { cloud, dove, glow, goldFrame, leaf, lily, TAU, vertical, wave } from "../art.js";
import { many } from "../random.js";
import { CARD_HEIGHT as H, CARD_WIDTH as W } from "../spec.js";
import type { Style } from "./style.js";

const RAYS = 14;

export const bluePeace: Style = {
  id: "blue-peace",
  script: "Great Vibes",
  headlineRoom: 912,
  headline: { fill: ["#FFFFFF", "#FFFFFF", "#E1F5FE"], outline: "#01407A", shadow: "rgba(0,90,200,0.95)" },
  greeting: { text: "#FFFFFF", plate: "rgba(1,48,92,0.75)" },
  ribbon: { body: ["#01497C", "#015E9C", "#01497C"], tail: "#012A4A", edge: "#FFFFFF", text: "#FFFFFF" },
  panel: { fill: "rgba(250,253,255,0.93)", edge: "#4FC3F7", text: "#0B3558", reference: "#01497C" },
  signOff: { text: "#FFFFFF", plate: "rgba(1,42,74,0.85)" },
  verseSize: 36,
  sparkle: "#FFFFFF",
  still(ctx) {
    ctx.fillStyle = vertical(ctx, ["#0277BD", "#4FB3E8", "#B3E5FC"], H);
    ctx.fillRect(0, 0, W, H);
  },
  motion(random) {
    const clouds = many(5, (i) => ({ x: random(), y: 380 + i * 165 + random() * 40, r: 70 + random() * 55, a: 0.45 + random() * 0.3 }));
    return (ctx, u) => {
      ctx.save();
      ctx.translate(W / 2, -120);
      ctx.rotate((u / RAYS) * Math.PI);
      const ray = ctx.createRadialGradient(0, 0, 60, 0, 0, 1300);
      ray.addColorStop(0, "rgba(255,255,255,0.6)");
      ray.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = ray;
      for (let i = 0; i < RAYS * 2; i++) {
        ctx.rotate(TAU / (RAYS * 2));
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(-62, 1300);
        ctx.lineTo(62, 1300);
        ctx.fill();
      }
      ctx.restore();
      glow(ctx, W / 2, 0, 520, "rgba(255,255,255,0.55)", "rgba(255,255,255,0)");
      for (const c of clouds) cloud(ctx, ((c.x + u) % 1) * (W + 500) - 250, c.y, c.r, c.a);
      dove(ctx, 175, 370 + wave(u, 1) * 14, 92, wave(u, 3), 1);
      dove(ctx, 905, 370 + wave(u, 1, 0.5) * 14, 92, wave(u, 3, 0.3), -1);
      for (const [x, y, r, a] of [[130, 1190, 145, -0.3], [950, 1195, 145, 0.4], [310, 1275, 105, 0.2], [780, 1280, 105, -0.1], [50, 1040, 80, 0.6], [1030, 1045, 80, 0.1]] as const) {
        for (const lean of [-2.3, -0.8, 0.4, 2.7]) leaf(ctx, x, y, r * 1.25, lean);
        lily(ctx, x, y, r, a);
      }
      goldFrame(ctx, W, H, 32, 9);
    };
  },
};
