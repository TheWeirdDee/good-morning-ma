import { at, oval, sparkle, TAU, wave } from "./art.js";
import { many, type Random } from "./random.js";
import { CARD_HEIGHT as H, CARD_WIDTH as W, type Overlay } from "./spec.js";
import type { Motion } from "./styles/style.js";

const party = ["#FF1744", "#FFD600", "#00E676", "#2979FF", "#D500F9", "#FF9100"] as const;
const pick = (random: Random) => party[Math.floor(random() * party.length)] ?? party[0];

function balloons(random: Random): Motion {
  const all = many(9, (i) => ({ x: i % 2 ? 70 + random() * 190 : W - 70 - random() * 190, y: i / 9, r: 52 + random() * 26, p: random(), colour: pick(random) }));
  const confetti = many(70, () => ({ x: random() * W, y: random(), p: random(), n: 1 + Math.floor(random() * 2), colour: pick(random) }));
  return (ctx, u) => {
    for (const c of confetti) {
      at(ctx, c.x + wave(u, 1, c.p) * 24, ((c.y + u * c.n) % 1) * (H + 40) - 20, (u * c.n + c.p) * TAU, 1, () => {
        ctx.fillStyle = c.colour;
        const flat = Math.abs(wave(u, 2, c.p)) * 14 + 3;
        ctx.fillRect(-9, -flat / 2, 18, flat);
      });
    }
    for (const b of all) {
      const x = b.x + wave(u, 1, b.p) * 18;
      const y = H + 160 - ((b.y + u) % 1) * (H + 420);
      ctx.strokeStyle = "rgba(255,255,255,0.8)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x, y + b.r * 1.2);
      ctx.quadraticCurveTo(x + wave(u, 1, b.p) * 24, y + b.r * 2, x, y + b.r * 2.9);
      ctx.stroke();
      const g = ctx.createRadialGradient(x - b.r * 0.35, y - b.r * 0.45, b.r * 0.08, x, y, b.r * 1.25);
      g.addColorStop(0, "#FFFFFF");
      g.addColorStop(0.28, b.colour);
      g.addColorStop(1, b.colour);
      ctx.fillStyle = g;
      oval(ctx, x, y, b.r, b.r * 1.18);
      ctx.fillStyle = b.colour;
      ctx.beginPath();
      ctx.moveTo(x, y + b.r * 1.14);
      ctx.lineTo(x - 10, y + b.r * 1.36);
      ctx.lineTo(x + 10, y + b.r * 1.36);
      ctx.fill();
    }
  };
}

function fireworks(random: Random): Motion {
  const bursts = many(7, (i) => ({ x: 110 + random() * (W - 220), y: 90 + random() * 900, r: 150 + random() * 130, p: i / 7, arms: 16 + Math.floor(random() * 8) }));
  return (ctx, u) => {
    for (const b of bursts) {
      const life = (u * 2 + b.p) % 1;
      const reach = b.r * (1 - (1 - life) ** 3);
      ctx.globalAlpha = (1 - life) ** 0.8;
      ctx.lineCap = "round";
      for (let i = 0; i < b.arms; i++) {
        const a = (i / b.arms) * TAU + b.p * 5;
        const far = reach * (i % 2 ? 1 : 0.72);
        const drop = life * life * 40;
        const x = b.x + Math.cos(a) * far;
        const y = b.y + Math.sin(a) * far + drop;
        ctx.strokeStyle = i % 2 ? "#FFD700" : "#FFF3B0";
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(b.x + Math.cos(a) * far * 0.55, b.y + Math.sin(a) * far * 0.55 + drop * 0.5);
        ctx.lineTo(x, y);
        ctx.stroke();
        ctx.fillStyle = "#FFFFFF";
        sparkle(ctx, x, y, 17);
      }
    }
    ctx.globalAlpha = 1;
  };
}

export function overlayMotion(overlay: Overlay, random: Random): Motion | null {
  if (overlay === "balloons") return balloons(random);
  if (overlay === "fireworks") return fireworks(random);
  return null;
}
