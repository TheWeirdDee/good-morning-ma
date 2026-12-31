import { goldCorners, goldFrame, leaf, oval, rose, sparkle, vertical, wave, at, glow } from "../art.js";
import { many } from "../random.js";
import { CARD_HEIGHT as H, CARD_WIDTH as W } from "../spec.js";
import type { Style } from "./style.js";

const roses = [
  [110, 1210, 150], [290, 1270, 118], [60, 1040, 92], [420, 1310, 78],
  [970, 1210, 150], [790, 1270, 118], [1022, 1040, 92], [660, 1310, 78],
] as const;

export const roseGarden: Style = {
  id: "rose-garden",
  script: "Great Vibes",
  headlineRoom: 912,
  headline: { fill: ["#FFF9C4", "#FFD700", "#FFB300"], outline: "#4A0010", shadow: "rgba(30,0,8,0.75)" },
  greeting: { text: "#FFFFFF", plate: "rgba(74,0,16,0.62)" },
  ribbon: { body: ["#8E0A2A", "#B3123B", "#8E0A2A"], tail: "#5C0018", edge: "#FFD700", text: "#FFF8E7" },
  panel: { fill: "rgba(255,243,236,0.93)", edge: "#D4A017", text: "#4A0A1C", reference: "#8E0A2A" },
  signOff: { text: "#FFE680", plate: "rgba(58,0,14,0.82)" },
  verseSize: 36,
  sparkle: "#FFFDE7",
  still(ctx, random) {
    ctx.fillStyle = vertical(ctx, ["#7A0019", "#A80F3C", "#D81B60"], H);
    ctx.fillRect(0, 0, W, H);
    glow(ctx, W / 2, 260, 620, "rgba(255,120,150,0.45)", "rgba(255,120,150,0)");
    for (let i = 0; i < 26; i++) {
      const s = 24 + random() * 60;
      ctx.fillStyle = `rgba(255,190,205,${0.05 + random() * 0.09})`;
      oval(ctx, random() * W, random() * H, s, s);
    }
    goldFrame(ctx, W, H, 32, 9);
    goldCorners(ctx, W, H, 50, 150, 7);
    for (const [x, y, r] of roses) {
      for (const a of [-2.6, -1.9, -1.1, -0.4]) leaf(ctx, x, y, r * 1.45, a);
    }
    for (const [x, y, r] of [...roses].reverse()) rose(ctx, x, y, r, "#FF4D73", "#76001C", x / 90);
  },
  motion(random) {
    const petals = many(20, () => ({ x: random() * W, y: random(), r: 13 + random() * 15, p: random(), sway: 25 + random() * 45 }));
    const dew = roses.flatMap(([x, y, r]) => many(3, () => {
      const a = random() * 6.28;
      return { x: x + Math.cos(a) * r * 0.62, y: y + Math.sin(a) * r * 0.62, p: random() };
    }));
    return (ctx, u) => {
      for (const p of petals) {
        at(ctx, p.x + wave(u, 1, p.p) * p.sway, ((p.y + u) % 1) * (H + 80) - 40, wave(u, 1, p.p + 0.2) * 1.6, p.r, () => {
          ctx.fillStyle = "rgba(255,138,165,0.9)";
          ctx.beginPath();
          ctx.moveTo(0, -1);
          ctx.bezierCurveTo(1.1, -0.7, 0.8, 0.8, 0, 1);
          ctx.bezierCurveTo(-0.8, 0.8, -1.1, -0.7, 0, -1);
          ctx.fill();
        });
      }
      for (const d of dew) {
        ctx.fillStyle = "rgba(255,255,255,0.75)";
        oval(ctx, d.x, d.y, 6, 7.5);
        const shine = Math.max(0, wave(u, 1, d.p)) ** 6;
        ctx.globalAlpha = shine;
        ctx.fillStyle = "#FFFFFF";
        sparkle(ctx, d.x, d.y, 34);
        ctx.globalAlpha = 1;
      }
    };
  },
};
