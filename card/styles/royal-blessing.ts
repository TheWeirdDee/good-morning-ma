import { glow, goldCorners, goldFrame, oval, roundRect, sparkle, TAU, vertical, wave } from "../art.js";
import { many } from "../random.js";
import { CARD_HEIGHT as H, CARD_WIDTH as W } from "../spec.js";
import type { Style } from "./style.js";

export const royalBlessing: Style = {
  id: "royal-blessing",
  script: "Cinzel Decorative",
  headlineRoom: 800,
  headline: { fill: ["#FFF8D6", "#FFD700", "#C8910A"], outline: "#050A24", shadow: "rgba(255,200,40,0.55)" },
  greeting: { text: "#FFF3C4", plate: "rgba(5,10,36,0.72)" },
  ribbon: { body: ["#7A1020", "#9B1B30", "#7A1020"], tail: "#4A0711", edge: "#FFD700", text: "#FFF8E7" },
  panel: { fill: "rgba(255,247,220,0.94)", edge: "#C8910A", text: "#0D1B4C", reference: "#7A1020" },
  signOff: { text: "#FFE680", plate: "rgba(5,10,36,0.85)" },
  verseSize: 42,
  sparkle: "#FFE680",
  still(ctx) {
    ctx.fillStyle = vertical(ctx, ["#0D1B4C", "#1A2D7A", "#0A1338"], H);
    ctx.fillRect(0, 0, W, H);
    glow(ctx, W / 2, 330, 640, "rgba(90,120,255,0.4)", "rgba(90,120,255,0)");
    // Damask: a quiet grid of diamonds with a dot in each.
    ctx.strokeStyle = "rgba(255,215,0,0.13)";
    ctx.fillStyle = "rgba(255,215,0,0.16)";
    ctx.lineWidth = 2;
    for (let row = 0; row < 15; row++) {
      for (let col = 0; col < 11; col++) {
        const x = col * 108 + (row % 2 ? 54 : 0);
        const y = row * 96;
        ctx.beginPath();
        ctx.moveTo(x, y - 40);
        ctx.quadraticCurveTo(x + 8, y - 8, x + 40, y);
        ctx.quadraticCurveTo(x + 8, y + 8, x, y + 40);
        ctx.quadraticCurveTo(x - 8, y + 8, x - 40, y);
        ctx.quadraticCurveTo(x - 8, y - 8, x, y - 40);
        ctx.stroke();
        oval(ctx, x, y, 5, 5);
      }
    }
    goldFrame(ctx, W, H, 34, 26);
    goldCorners(ctx, W, H, 76, 140, 10);
    for (const [x, y] of [[W / 2, 42], [W / 2, H - 42], [42, H / 2], [W - 42, H / 2]] as const) {
      ctx.fillStyle = "#FFD700";
      oval(ctx, x, y, 34, 34);
      ctx.fillStyle = "#9B1B30";
      oval(ctx, x, y, 23, 23);
      ctx.fillStyle = "rgba(255,255,255,0.7)";
      oval(ctx, x - 7, y - 8, 7, 5);
    }
  },
  motion(random) {
    const rain = many(110, () => ({ x: random() * W, y: random(), r: 3 + random() * 7, n: 1 + Math.floor(random() * 2), p: random(), colour: random() < 0.6 ? "#FFD700" : "#FFF3B0" }));
    return (ctx, u) => {
      ctx.globalAlpha = 0.28 + 0.28 * wave(u);
      ctx.strokeStyle = "#FFE680";
      ctx.lineWidth = 16;
      roundRect(ctx, 47, 47, W - 94, H - 94, 24);
      ctx.stroke();
      for (const g of rain) {
        ctx.globalAlpha = 0.35 + 0.65 * Math.abs(wave(u, 2, g.p));
        ctx.fillStyle = g.colour;
        const y = ((g.y + u * g.n) % 1) * (H + 40) - 20;
        if (g.r > 7.5) sparkle(ctx, g.x, y, g.r * 2.4);
        else { ctx.beginPath(); ctx.ellipse(g.x, y, g.r, g.r * Math.abs(wave(u, 3, g.p)) + 0.6, g.p * TAU, 0, TAU); ctx.fill(); }
      }
      ctx.globalAlpha = 1;
    };
  },
};
