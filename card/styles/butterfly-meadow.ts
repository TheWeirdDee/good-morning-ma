import { butterfly, daisy, glow, goldFrame, leaf, oval, sunflower, TAU, vertical, wave } from "../art.js";
import { many } from "../random.js";
import { CARD_HEIGHT as H, CARD_WIDTH as W } from "../spec.js";
import type { Style } from "./style.js";

const flowers = [
  { x: 120, y: 1120, r: 125, kind: sunflower }, { x: 970, y: 1105, r: 132, kind: sunflower },
  { x: 330, y: 1225, r: 92, kind: sunflower }, { x: 770, y: 1230, r: 96, kind: sunflower },
  { x: 235, y: 1060, r: 48, kind: daisy }, { x: 865, y: 1035, r: 50, kind: daisy },
  { x: 480, y: 1265, r: 58, kind: daisy }, { x: 625, y: 1260, r: 62, kind: daisy },
  { x: 60, y: 1275, r: 60, kind: daisy }, { x: 1010, y: 1285, r: 64, kind: daisy },
] as const;

export const butterflyMeadow: Style = {
  id: "butterfly-meadow",
  script: "Lobster",
  headlineRoom: 912,
  headline: { fill: ["#FFFDE7", "#FFEB3B", "#FFC400"], outline: "#0B3D10", shadow: "rgba(0,40,8,0.7)" },
  greeting: { text: "#FFFFFF", plate: "rgba(11,61,16,0.75)" },
  ribbon: { body: ["#8A1052", "#A8186A", "#8A1052"], tail: "#560A33", edge: "#FFEB3B", text: "#FFFFFF" },
  panel: { fill: "rgba(255,255,236,0.94)", edge: "#F9A825", text: "#17381A", reference: "#8A1052" },
  signOff: { text: "#FFF59D", plate: "rgba(11,61,16,0.88)" },
  verseSize: 36,
  sparkle: "#FFFFFF",
  still(ctx, random) {
    ctx.fillStyle = vertical(ctx, ["#1B5E20", "#43A047", "#AEEA00"], H);
    ctx.fillRect(0, 0, W, H);
    glow(ctx, 860, 160, 560, "rgba(255,255,150,0.6)", "rgba(255,255,150,0)");
    for (let i = 0; i < 30; i++) {
      const s = 14 + random() * 46;
      ctx.fillStyle = `rgba(240,255,170,${0.06 + random() * 0.12})`;
      oval(ctx, random() * W, random() * 1000, s, s);
    }
    ctx.lineCap = "round";
    for (let i = 0; i < 130; i++) {
      const x = random() * W;
      const tall = 90 + random() * 190;
      ctx.strokeStyle = random() < 0.5 ? "#2E7D32" : "#1B5E20";
      ctx.lineWidth = 5 + random() * 6;
      ctx.beginPath();
      ctx.moveTo(x, H);
      ctx.quadraticCurveTo(x + (random() - 0.5) * 30, H - tall * 0.6, x + (random() - 0.5) * 90, H - tall);
      ctx.stroke();
    }
  },
  motion(random) {
    const flies = [
      { x: 165, y: 385, r: 64, c: ["#D500F9", "#FFE57F"] as const }, { x: 915, y: 385, r: 74, c: ["#FF3D00", "#FFF176"] as const },
      { x: 640, y: 1075, r: 54, c: ["#2979FF", "#E1F5FE"] as const }, { x: 400, y: 1050, r: 58, c: ["#FF4081", "#FFECB3"] as const },
    ].map((f) => ({ ...f, p: random() }));
    const sway = flowers.map(() => random());
    const pollen = many(18, () => ({ x: random() * W, y: random(), p: random() }));
    return (ctx, u) => {
      flowers.forEach((f, i) => {
        const lean = wave(u, 1, sway[i] ?? 0);
        const x = f.x + lean * 12;
        ctx.strokeStyle = "#1B5E20";
        ctx.lineWidth = f.r * 0.14;
        ctx.beginPath();
        ctx.moveTo(f.x, H + 20);
        ctx.quadraticCurveTo(f.x, f.y + f.r, x, f.y);
        ctx.stroke();
        leaf(ctx, f.x, f.y + f.r * 1.25, f.r * 0.9, -0.5 + lean * 0.05);
        leaf(ctx, f.x, f.y + f.r * 1.35, f.r * 0.9, -2.6 + lean * 0.05);
        f.kind(ctx, x, f.y, f.r, lean * 0.07);
      });
      ctx.fillStyle = "rgba(255,249,196,0.85)";
      for (const s of pollen) oval(ctx, s.x + wave(u, 1, s.p) * 30, H - ((s.y + u) % 1) * H, 4, 4);
      for (const f of flies) {
        const a = (u + f.p) * TAU;
        butterfly(ctx, f.x + Math.sin(a) * 74, f.y + Math.sin(a * 2) * 34, f.r, Math.cos(a) * 0.45, Math.abs(wave(u, 5, f.p)), f.c);
      }
      goldFrame(ctx, W, H, 32, 9);
    };
  },
};
