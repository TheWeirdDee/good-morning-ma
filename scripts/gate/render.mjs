// Gate check 3.11: can this machine paint one 4-second card fast enough?
// Usage: node scripts/gate/render.mjs, into sheet/
import { spawn } from "node:child_process";
import { once } from "node:events";
import { existsSync, mkdirSync, statSync, writeFileSync } from "node:fs";
import { performance } from "node:perf_hooks";
import { fileURLToPath } from "node:url";
import { createCanvas, GlobalFonts } from "@napi-rs/canvas";

const font = fileURLToPath(new URL("../../assets/fonts/GreatVibes.ttf", import.meta.url));
const out = "sheet";
const ffmpeg = existsSync("/usr/bin/ffmpeg") ? "/usr/bin/ffmpeg" : "ffmpeg";
const FPS = 24;
const W = 1080;
const H = (W * 1350) / 1080;
const FRAMES = FPS * 4;
const TAU = Math.PI * 2;
GlobalFonts.registerFromPath(font, "Script");
mkdirSync(out, { recursive: true });

let seed = 20261231;
const random = () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const stars = Array.from({ length: 60 }, () => ({ x: random() * 1080, y: random() * 1350, r: 8 + random() * 18, p: random(), n: 1 + Math.floor(random() * 3) }));
const petals = Array.from({ length: 24 }, () => ({ x: random() * 1080, y: random(), s: 12 + random() * 14, p: random() }));

const make = () => {
  const canvas = createCanvas(W, H);
  const ctx = canvas.getContext("2d");
  ctx.scale(W / 1080, W / 1080);
  return { canvas, ctx };
};

function rose(ctx, x, y, r) {
  for (let ring = 6; ring > 0; ring--) {
    for (let k = 0; k < 7; k++) {
      const a = (k / 7) * TAU + ring * 0.6;
      const d = (r * ring) / 9;
      const g = ctx.createRadialGradient(x + Math.cos(a) * d, y + Math.sin(a) * d, 2, x + Math.cos(a) * d, y + Math.sin(a) * d, r * 0.45);
      g.addColorStop(0, "#FF5A7E");
      g.addColorStop(1, "#8E0024");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(x + Math.cos(a) * d, y + Math.sin(a) * d, r * 0.42, r * 0.3, a, 0, TAU);
      ctx.fill();
    }
  }
}

const still = make();
{
  const { ctx } = still;
  const g = ctx.createLinearGradient(0, 0, 0, 1350);
  g.addColorStop(0, "#7A0019");
  g.addColorStop(1, "#D81B60");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 1080, 1350);
  for (const [x, y, r] of [[120, 1230, 130], [290, 1290, 100], [960, 1230, 130], [800, 1290, 100]]) rose(ctx, x, y, r);
  ctx.strokeStyle = "#FFD700";
  ctx.lineWidth = 8;
  ctx.strokeRect(32, 32, 1016, 1286);
  ctx.fillStyle = "rgba(255,248,231,0.94)";
  ctx.fillRect(64, 640, 952, 220);
  ctx.textAlign = "center";
  ctx.fillStyle = "#3B0A1A";
  ctx.font = "38px sans-serif";
  ["Thursday, 31 December 2026", "Ibadan today: 33° and light rain", "Gate check card"].forEach((line, i) => ctx.fillText(line, 540, 705 + i * 60));
}

const glint = make();
function headline(ctx, fill) {
  ctx.font = "150px Script";
  ctx.textAlign = "center";
  ctx.lineJoin = "round";
  ctx.fillStyle = fill;
  ctx.fillText("Good Morning", 540, 260);
  ctx.font = "84px Script";
  ctx.fillText("Mummy", 540, 370);
}
{
  const { ctx } = still;
  ctx.shadowColor = "rgba(0,0,0,0.5)";
  ctx.shadowBlur = 18;
  ctx.strokeStyle = "#5A0010";
  ctx.lineWidth = 12;
  ctx.lineJoin = "round";
  ctx.textAlign = "center";
  ctx.font = "150px Script";
  ctx.strokeText("Good Morning", 540, 260);
  ctx.shadowBlur = 0;
  headline(ctx, "#FFD54F");
}

const { canvas, ctx } = make();
function draw(t) {
  ctx.drawImage(still.canvas, 0, 0, 1080, 1350);
  const g = glint.ctx;
  g.clearRect(0, 0, 1080, 1350);
  const x = -300 + t * 1680;
  const sweep = g.createLinearGradient(x - 120, 0, x + 120, 0);
  sweep.addColorStop(0, "rgba(255,255,255,0)");
  sweep.addColorStop(0.5, "rgba(255,255,255,0.95)");
  sweep.addColorStop(1, "rgba(255,255,255,0)");
  headline(g, sweep);
  ctx.drawImage(glint.canvas, 0, 0, 1080, 1350);
  ctx.fillStyle = "rgba(255,128,160,0.85)";
  for (const p of petals) {
    ctx.save();
    ctx.translate(p.x + Math.sin((t + p.p) * TAU) * 40, ((p.y + t) % 1) * 1430 - 40);
    ctx.rotate((t + p.p) * TAU);
    ctx.beginPath();
    ctx.ellipse(0, 0, p.s, p.s * 0.55, 0, 0, TAU);
    ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = "#FFFDE7";
  for (const s of stars) {
    const a = Math.max(0, Math.sin((t * s.n + s.p) * TAU));
    ctx.globalAlpha = a;
    const r = s.r * (0.6 + a * 0.6);
    ctx.beginPath();
    for (let k = 0; k < 8; k++) {
      const d = k % 2 ? r * 0.2 : r;
      ctx.lineTo(s.x + Math.cos((k * TAU) / 8) * d, s.y + Math.sin((k * TAU) / 8) * d);
    }
    ctx.closePath();
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

const run = (args, stdin) => {
  const child = spawn(ffmpeg, ["-y", "-loglevel", "error", ...args], { stdio: [stdin ? "pipe" : "ignore", "inherit", "inherit"] });
  return { child, done: once(child, "close").then(([code]) => { if (code !== 0) throw new Error(`ffmpeg exited ${code}`); }) };
};

const t0 = performance.now();
const mp4 = run(["-f", "rawvideo", "-pix_fmt", "rgba", "-s", `${W}x${H}`, "-r", String(FPS), "-i", "-", "-an", "-c:v", "libx264", "-preset", "veryfast", "-crf", "20", "-pix_fmt", "yuv420p", "-movflags", "+faststart", `${out}/card.mp4`], true);
let drawMs = 0;
for (let f = 0; f < FRAMES; f++) {
  const s = performance.now();
  draw(f / FRAMES);
  const pixels = Buffer.from(canvas.data());
  drawMs += performance.now() - s;
  if (!mp4.child.stdin.write(pixels)) await once(mp4.child.stdin, "drain");
}
mp4.child.stdin.end();
await mp4.done;
const t1 = performance.now();
draw(0.5);
writeFileSync(`${out}/card.png`, canvas.toBuffer("image/png"));
const t2 = performance.now();
await run(["-i", `${out}/card.mp4`, "-filter_complex", "fps=12,scale=540:675:flags=lanczos,split[a][b];[a]palettegen=max_colors=128[p];[b][p]paletteuse=dither=bayer:bayer_scale=4", `${out}/card.gif`], false).done;
const t3 = performance.now();
const size = (f) => statSync(`${out}/${f}`).size;
console.log(JSON.stringify({ node: process.version, width: W, height: H, fps: FPS, frames: FRAMES, drawMs: Math.round(drawMs), mp4Ms: Math.round(t1 - t0), pngMs: Math.round(t2 - t1), gifMs: Math.round(t3 - t2), bytes: { mp4: size("card.mp4"), png: size("card.png"), gif: size("card.gif") } }));
