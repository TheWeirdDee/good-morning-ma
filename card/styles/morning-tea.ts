import { glow, heart, leaf, oval, pansy, roundRect, TAU, vertical, wave } from "../art.js";
import { many } from "../random.js";
import { CARD_HEIGHT as H, CARD_WIDTH as W } from "../spec.js";
import type { Style } from "./style.js";

const CUP = { x: 330, y: 1155 };

export const morningTea: Style = {
  id: "morning-tea",
  script: "Dancing Script",
  headlineRoom: 912,
  headline: { fill: ["#FFFFFF", "#FFF8E1", "#FFE0B2"], outline: "#38006B", shadow: "rgba(40,0,70,0.7)" },
  greeting: { text: "#FFF8E1", plate: "rgba(56,0,107,0.7)" },
  ribbon: { body: ["#6A1B9A", "#7B1FA2", "#6A1B9A"], tail: "#38006B", edge: "#FFE0F0", text: "#FFFFFF" },
  panel: { fill: "rgba(255,248,252,0.93)", edge: "#AB47BC", text: "#38104A", reference: "#6A1B9A" },
  signOff: { text: "#FFF8E1", plate: "rgba(56,0,107,0.85)" },
  verseSize: 36,
  sparkle: "#FFFFFF",
  still(ctx, random) {
    ctx.fillStyle = vertical(ctx, ["#6A1B9A", "#9C4DCC", "#CE93D8"], H);
    ctx.fillRect(0, 0, W, H);
    glow(ctx, CUP.x, CUP.y - 120, 520, "rgba(255,235,250,0.6)", "rgba(255,235,250,0)");
    for (let i = 0; i < 40; i++) {
      ctx.fillStyle = "rgba(255,255,255,0.10)";
      heart(ctx, random() * W, random() * H, 10 + random() * 14);
    }
    // Lace: scallops with a hole in each.
    ctx.fillStyle = "#FFF7FC";
    const step = 54;
    const edge = (x: number, y: number) => { oval(ctx, x, y, 33, 33); };
    for (let x = 0; x <= W; x += step) { edge(x, 6); edge(x, H - 6); }
    for (let y = 0; y <= H; y += step) { edge(6, y); edge(W - 6, y); }
    ctx.fillStyle = "#9C4DCC";
    const hole = (x: number, y: number) => { oval(ctx, x, y, 8, 8); };
    for (let x = 0; x <= W; x += step) { hole(x, 20); hole(x, H - 20); }
    for (let y = step; y < H - step; y += step) { hole(20, y); hole(W - 20, y); }
    ctx.strokeStyle = "#FFE0F0";
    ctx.lineWidth = 4;
    roundRect(ctx, 52, 52, W - 104, H - 104, 24);
    ctx.stroke();

    for (const [x, y, r, a] of [[930, 1180, 96, 0.2], [800, 1250, 78, -0.3], [985, 1040, 66, 0.5], [110, 1250, 74, -0.2], [655, 1275, 52, 0.1], [90, 985, 52, 0.3]] as const) {
      leaf(ctx, x, y, r * 1.6, 2.7);
      leaf(ctx, x, y, r * 1.6, 0.5);
      pansy(ctx, x, y, r, a);
    }
    const { x, y } = CUP;
    ctx.fillStyle = "rgba(40,0,70,0.3)";
    oval(ctx, x, y + 128, 250, 30);
    const plate = ctx.createLinearGradient(x - 240, 0, x + 240, 0);
    plate.addColorStop(0, "#E3D3EC"); plate.addColorStop(0.45, "#FFFFFF"); plate.addColorStop(1, "#D3BCE0");
    ctx.fillStyle = plate;
    oval(ctx, x, y + 108, 235, 34);
    ctx.strokeStyle = "#D4A017";
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.ellipse(x, y + 108, 228, 30, 0, 0, TAU); ctx.stroke();
    ctx.lineWidth = 22;
    ctx.strokeStyle = "#EFE2F5";
    ctx.beginPath(); ctx.ellipse(x + 160, y + 5, 52, 46, 0.2, -1.8, 1.9); ctx.stroke();
    ctx.fillStyle = plate;
    ctx.beginPath();
    ctx.moveTo(x - 165, y - 70);
    ctx.bezierCurveTo(x - 160, y + 70, x - 90, y + 108, x - 60, y + 110);
    ctx.lineTo(x + 60, y + 110);
    ctx.bezierCurveTo(x + 90, y + 108, x + 160, y + 70, x + 165, y - 70);
    ctx.closePath();
    ctx.fill();
    oval(ctx, x, y - 70, 165, 30);
    ctx.fillStyle = "#8D4B1F";
    oval(ctx, x, y - 66, 148, 22);
    ctx.fillStyle = "rgba(255,210,150,0.55)";
    oval(ctx, x - 45, y - 70, 55, 7);
    ctx.strokeStyle = "#D4A017";
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.ellipse(x, y - 70, 165, 30, 0, 0, TAU); ctx.stroke();
    pansy(ctx, x - 20, y + 25, 42);
    leaf(ctx, x + 28, y + 35, 50, 0.3);
    leaf(ctx, x - 68, y + 35, 50, 2.8);
  },
  motion(random) {
    const hearts = many(14, () => ({ x: 80 + random() * (W - 160), y: random(), r: 14 + random() * 16, p: random(), hue: random() < 0.5 ? "#FF80AB" : "#FFD1E3" }));
    return (ctx, u) => {
      ctx.lineCap = "round";
      for (let i = 0; i < 3; i++) {
        const base = CUP.x - 70 + i * 70;
        for (let k = 0; k < 16; k++) {
          const rise = (k / 16 + u) % 1;
          ctx.globalAlpha = 0.5 * Math.sin(rise * Math.PI);
          ctx.fillStyle = "#FFFFFF";
          const size = 12 + rise * 26;
          oval(ctx, base + Math.sin(rise * 7 + i * 2) * (12 + rise * 34), CUP.y - 90 - rise * 300, size, size * 1.2);
        }
      }
      for (const h of hearts) {
        const rise = (h.y + u) % 1;
        ctx.globalAlpha = 0.9 * Math.sin(rise * Math.PI);
        ctx.fillStyle = h.hue;
        heart(ctx, h.x + wave(u, 1, h.p) * 26, H - rise * H, h.r);
      }
      ctx.globalAlpha = 1;
    };
  },
};
