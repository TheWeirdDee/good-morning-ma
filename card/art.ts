import type { Ctx } from "./surface.js";

export const TAU = Math.PI * 2;

/** Whole turns of a loop only, so the last frame meets the first. */
export const wave = (u: number, turns = 1, phase = 0) => Math.sin((u * turns + phase) * TAU);

export function at(ctx: Ctx, x: number, y: number, angle: number, size: number, draw: () => void) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(size, size);
  draw();
  ctx.restore();
}

export function oval(ctx: Ctx, x: number, y: number, rx: number, ry: number, angle = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, angle, 0, TAU);
  ctx.fill();
}

export function vertical(ctx: Ctx, stops: readonly string[], height: number) {
  const g = ctx.createLinearGradient(0, 0, 0, height);
  stops.forEach((colour, i) => { g.addColorStop(i / (stops.length - 1), colour); });
  return g;
}

export function glow(ctx: Ctx, x: number, y: number, r: number, inner: string, outer: string) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, inner);
  g.addColorStop(1, outer);
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
}

export function roundRect(ctx: Ctx, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export function sparkle(ctx: Ctx, x: number, y: number, r: number) {
  const w = r * 0.13;
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.quadraticCurveTo(x + w, y - w, x + r, y);
  ctx.quadraticCurveTo(x + w, y + w, x, y + r);
  ctx.quadraticCurveTo(x - w, y + w, x - r, y);
  ctx.quadraticCurveTo(x - w, y - w, x, y - r);
  ctx.fill();
}

export function heart(ctx: Ctx, x: number, y: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x, y + r);
  ctx.bezierCurveTo(x - r * 1.9, y - r * 0.2, x - r * 0.9, y - r * 1.4, x, y - r * 0.4);
  ctx.bezierCurveTo(x + r * 0.9, y - r * 1.4, x + r * 1.9, y - r * 0.2, x, y + r);
  ctx.fill();
}

export function leaf(ctx: Ctx, x: number, y: number, length: number, angle: number, colour = "#1B7A33") {
  at(ctx, x, y, angle, length, () => {
    const g = ctx.createLinearGradient(0, -0.25, 0, 0.25);
    g.addColorStop(0, "#6FCF5B");
    g.addColorStop(0.5, colour);
    g.addColorStop(1, "#0B3D1A");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(0.45, -0.42, 1, 0);
    ctx.quadraticCurveTo(0.45, 0.42, 0, 0);
    ctx.fill();
    ctx.strokeStyle = "rgba(230,255,210,0.55)";
    ctx.lineWidth = 0.02;
    ctx.beginPath();
    ctx.moveTo(0.05, 0);
    ctx.lineTo(0.92, 0);
    ctx.stroke();
  });
}

export function rose(ctx: Ctx, x: number, y: number, r: number, light = "#FF5C7C", dark = "#7D0020", angle = 0) {
  at(ctx, x, y, angle, r, () => {
    const petal = (a: number, d: number, size: number) => {
      const px = Math.cos(a) * d;
      const py = Math.sin(a) * d;
      const g = ctx.createRadialGradient(px + Math.cos(a) * size * 0.5, py + Math.sin(a) * size * 0.5, 0, px, py, size * 1.05);
      g.addColorStop(0, light);
      g.addColorStop(0.55, light);
      g.addColorStop(1, dark);
      ctx.fillStyle = g;
      ctx.strokeStyle = dark;
      ctx.lineWidth = 0.018;
      ctx.beginPath();
      ctx.ellipse(px, py, size * 0.82, size, a, 0, TAU);
      ctx.fill();
      ctx.stroke();
    };
    for (let i = 0; i < 6; i++) petal((i / 6) * TAU, 0.56, 0.46);
    for (let i = 0; i < 5; i++) petal((i / 5) * TAU + 0.5, 0.38, 0.4);
    for (let i = 0; i < 4; i++) petal((i / 4) * TAU + 0.2, 0.22, 0.32);
    const heartOf = ctx.createRadialGradient(-0.05, -0.06, 0.02, 0, 0, 0.28);
    heartOf.addColorStop(0, light);
    heartOf.addColorStop(1, dark);
    ctx.fillStyle = heartOf;
    oval(ctx, 0, 0, 0.27, 0.27);
    ctx.strokeStyle = dark;
    ctx.lineWidth = 0.035;
    ctx.lineCap = "round";
    ctx.beginPath();
    for (let i = 0; i <= 36; i++) {
      const a = (i / 36) * TAU * 2.1;
      const d = 0.03 + (i / 36) * 0.2;
      if (i === 0) ctx.moveTo(Math.cos(a) * d, Math.sin(a) * d);
      else ctx.lineTo(Math.cos(a) * d, Math.sin(a) * d);
    }
    ctx.stroke();
  });
}

export function rayFlower(
  ctx: Ctx, x: number, y: number, r: number, angle: number,
  petals: number, petal: readonly [string, string], centre: readonly [string, string], centreSize: number,
) {
  at(ctx, x, y, angle, r, () => {
    const g = ctx.createRadialGradient(0, 0, centreSize, 0, 0, 1);
    g.addColorStop(0, petal[1]);
    g.addColorStop(1, petal[0]);
    ctx.fillStyle = g;
    ctx.strokeStyle = "rgba(90,50,0,0.25)";
    ctx.lineWidth = 0.012;
    for (let ring = 0; ring < 2; ring++) {
      for (let i = 0; i < petals; i++) {
        const a = ((i + ring * 0.5) / petals) * TAU;
        const long = 1 - ring * 0.14;
        ctx.beginPath();
        ctx.ellipse(Math.cos(a) * long * 0.62, Math.sin(a) * long * 0.62, long * 0.4, (2.3 / petals) * long, a, 0, TAU);
        ctx.fill();
        ctx.stroke();
      }
    }
    const c = ctx.createRadialGradient(-centreSize * 0.3, -centreSize * 0.3, 0, 0, 0, centreSize);
    c.addColorStop(0, centre[0]);
    c.addColorStop(1, centre[1]);
    ctx.fillStyle = c;
    oval(ctx, 0, 0, centreSize, centreSize);
  });
}

export const sunflower = (ctx: Ctx, x: number, y: number, r: number, angle = 0) => {
  rayFlower(ctx, x, y, r, angle, 16, ["#FFD600", "#FF8F00"], ["#8D5524", "#3E2009"], 0.36);
};
export const daisy = (ctx: Ctx, x: number, y: number, r: number, angle = 0) => {
  rayFlower(ctx, x, y, r, angle, 12, ["#FFFFFF", "#DDE7F5"], ["#FFE45C", "#F2A100"], 0.24);
};

export function pansy(ctx: Ctx, x: number, y: number, r: number, angle = 0) {
  at(ctx, x, y, angle, r, () => {
    const petal = (px: number, py: number, size: number, outer: string, inner: string) => {
      const g = ctx.createRadialGradient(0, 0.05, 0.05, px, py, size * 1.2);
      g.addColorStop(0, inner);
      g.addColorStop(1, outer);
      ctx.fillStyle = g;
      ctx.strokeStyle = "rgba(40,0,60,0.35)";
      ctx.lineWidth = 0.015;
      ctx.beginPath();
      ctx.ellipse(px, py, size, size * 0.92, 0, 0, TAU);
      ctx.fill();
      ctx.stroke();
    };
    petal(-0.36, -0.46, 0.5, "#4A148C", "#9C4DCC");
    petal(0.36, -0.46, 0.5, "#4A148C", "#9C4DCC");
    petal(-0.5, 0.08, 0.46, "#E1BEE7", "#3B0764");
    petal(0.5, 0.08, 0.46, "#E1BEE7", "#3B0764");
    petal(0, 0.42, 0.56, "#FFE57F", "#4A0E5C");
    ctx.fillStyle = "#FFC107";
    oval(ctx, 0, 0.06, 0.12, 0.1);
  });
}

export function lily(ctx: Ctx, x: number, y: number, r: number, angle = 0) {
  at(ctx, x, y, angle, r, () => {
    for (let i = 0; i < 6; i++) {
      ctx.save();
      ctx.rotate((i / 6) * TAU);
      const g = ctx.createLinearGradient(0, 0, 1, 0);
      g.addColorStop(0, "#C5E1A5");
      g.addColorStop(0.35, "#FFFFFF");
      g.addColorStop(1, "#E3F2FD");
      ctx.fillStyle = g;
      ctx.strokeStyle = "rgba(40,90,140,0.35)";
      ctx.lineWidth = 0.014;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(0.25, -0.42, 0.75, -0.3, 1, 0);
      ctx.bezierCurveTo(0.75, 0.3, 0.25, 0.42, 0, 0);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0.1, 0);
      ctx.lineTo(0.85, 0);
      ctx.stroke();
      ctx.restore();
    }
    ctx.lineWidth = 0.025;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU + 0.4;
      ctx.strokeStyle = "#8BC34A";
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * 0.34, Math.sin(a) * 0.34);
      ctx.stroke();
      ctx.fillStyle = "#E65100";
      oval(ctx, Math.cos(a) * 0.36, Math.sin(a) * 0.36, 0.06, 0.03, a + 1.5);
    }
  });
}

export function cloud(ctx: Ctx, x: number, y: number, r: number, alpha: number) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = "#FFFFFF";
  for (const [dx, dy, s] of [[-1.1, 0.15, 0.55], [-0.45, -0.2, 0.75], [0.35, -0.3, 0.85], [1.05, 0.1, 0.6], [0, 0.2, 0.8]] as const) {
    oval(ctx, x + dx * r, y + dy * r, s * r, s * r * 0.72);
  }
  ctx.restore();
}

/** `flap` runs from -1, wings down, to 1, wings up. */
export function dove(ctx: Ctx, x: number, y: number, r: number, flap: number, facing: 1 | -1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(r * facing, r);
  const wing = (back: boolean) => {
    const tip = -0.25 - flap * 0.85;
    ctx.fillStyle = back ? "#CFE3F5" : "#FFFFFF";
    ctx.strokeStyle = "rgba(60,100,150,0.4)";
    ctx.lineWidth = 0.02;
    ctx.beginPath();
    ctx.moveTo(back ? 0.2 : 0.1, -0.05);
    ctx.bezierCurveTo(0, tip * 0.6, -0.35, tip, -0.8, tip * 1.15);
    ctx.bezierCurveTo(-0.7, tip * 0.6, -0.75, tip * 0.4, -0.55, 0.05);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  };
  wing(true);
  ctx.fillStyle = "#FFFFFF";
  ctx.strokeStyle = "rgba(60,100,150,0.4)";
  ctx.lineWidth = 0.02;
  ctx.beginPath();
  ctx.moveTo(1, -0.18);
  ctx.quadraticCurveTo(0.85, -0.42, 0.62, -0.26);
  ctx.bezierCurveTo(0.3, -0.12, -0.2, -0.12, -0.6, 0.02);
  ctx.lineTo(-1.2, -0.06);
  ctx.lineTo(-1.1, 0.1);
  ctx.lineTo(-1.22, 0.24);
  ctx.lineTo(-0.6, 0.18);
  ctx.bezierCurveTo(-0.1, 0.4, 0.6, 0.3, 0.8, -0.08);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  wing(false);
  ctx.fillStyle = "#F9A825";
  ctx.beginPath();
  ctx.moveTo(0.96, -0.24);
  ctx.lineTo(1.14, -0.15);
  ctx.lineTo(0.95, -0.12);
  ctx.fill();
  ctx.fillStyle = "#1A237E";
  oval(ctx, 0.82, -0.24, 0.035, 0.035);
  ctx.restore();
}

/** `open` runs from 0, wings shut, to 1, wings flat. */
export function butterfly(ctx: Ctx, x: number, y: number, r: number, angle: number, open: number, colours: readonly [string, string]) {
  at(ctx, x, y, angle, r, () => {
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.scale(side * (0.25 + open * 0.75), 1);
      ctx.strokeStyle = "#1B0B2E";
      ctx.lineWidth = 0.05;
      const g = ctx.createRadialGradient(0.2, -0.1, 0.05, 0.4, -0.2, 0.9);
      g.addColorStop(0, colours[1]);
      g.addColorStop(1, colours[0]);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(0.04, 0);
      ctx.bezierCurveTo(0.2, -0.9, 1.1, -1, 0.95, -0.35);
      ctx.bezierCurveTo(0.9, -0.05, 0.4, 0.05, 0.04, 0);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0.04, 0.02);
      ctx.bezierCurveTo(0.5, 0, 0.9, 0.3, 0.6, 0.65);
      ctx.bezierCurveTo(0.35, 0.85, 0.08, 0.5, 0.04, 0.02);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "rgba(255,255,255,0.85)";
      oval(ctx, 0.72, -0.5, 0.09, 0.09);
      oval(ctx, 0.45, 0.42, 0.07, 0.07);
      ctx.restore();
    }
    ctx.fillStyle = "#1B0B2E";
    oval(ctx, 0, 0, 0.06, 0.42);
    ctx.strokeStyle = "#1B0B2E";
    ctx.lineWidth = 0.03;
    ctx.beginPath();
    ctx.moveTo(0, -0.38);
    ctx.quadraticCurveTo(-0.1, -0.7, -0.24, -0.76);
    ctx.moveTo(0, -0.38);
    ctx.quadraticCurveTo(0.1, -0.7, 0.24, -0.76);
    ctx.stroke();
  });
}

const gold = (ctx: Ctx, w: number, h: number) => {
  const g = ctx.createLinearGradient(0, 0, w, h);
  ["#8A5A00", "#FFE680", "#B8860B", "#FFF6C2", "#B8860B", "#FFD700", "#8A5A00"].forEach((c, i) => {
    g.addColorStop(i / 6, c);
  });
  return g;
};

export function goldFrame(ctx: Ctx, w: number, h: number, inset: number, width: number) {
  ctx.strokeStyle = gold(ctx, w, h);
  ctx.lineWidth = width;
  roundRect(ctx, inset, inset, w - inset * 2, h - inset * 2, 26);
  ctx.stroke();
  ctx.lineWidth = Math.max(2, width / 5);
  roundRect(ctx, inset + width + 4, inset + width + 4, w - (inset + width + 4) * 2, h - (inset + width + 4) * 2, 18);
  ctx.stroke();
}

/** Curls in all four corners. */
export function goldCorners(ctx: Ctx, w: number, h: number, inset: number, size: number, weight: number) {
  for (const [x, y, sx, sy] of [[inset, inset, 1, 1], [w - inset, inset, -1, 1], [inset, h - inset, 1, -1], [w - inset, h - inset, -1, -1]] as const) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(sx * size, sy * size);
    ctx.strokeStyle = gold(ctx, 1, 1);
    ctx.fillStyle = "#FFD700";
    ctx.lineWidth = weight / size;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(0.05, 1);
    ctx.bezierCurveTo(0.05, 0.5, 0.5, 0.65, 0.42, 0.4);
    ctx.bezierCurveTo(0.36, 0.22, 0.14, 0.34, 0.26, 0.46);
    ctx.moveTo(1, 0.05);
    ctx.bezierCurveTo(0.5, 0.05, 0.65, 0.5, 0.4, 0.42);
    ctx.bezierCurveTo(0.22, 0.36, 0.34, 0.14, 0.46, 0.26);
    ctx.moveTo(0.1, 0.1);
    ctx.quadraticCurveTo(0.25, 0.12, 0.3, 0.3);
    ctx.stroke();
    oval(ctx, 0.1, 0.1, 0.07, 0.07);
    oval(ctx, 0.3, 0.3, 0.05, 0.05);
    oval(ctx, 0.05, 1.03, 0.04, 0.04);
    oval(ctx, 1.03, 0.05, 0.04, 0.04);
    ctx.restore();
  }
}
