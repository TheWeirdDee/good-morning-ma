import { roundRect, sparkle, wave } from "./art.js";
import { layOut, type Box, type Layout, type TextLine } from "./layout.js";
import { overlayMotion } from "./overlays.js";
import { many, seeded } from "./random.js";
import { CARD_HEIGHT as H, CARD_WIDTH as W, LOOP_SECONDS, type CardSpec } from "./spec.js";
import { styles } from "./styles/index.js";
import type { Style } from "./styles/style.js";
import type { Ctx, MakeSurface, Surface } from "./surface.js";

/** Paints the card at `seconds` over the whole of the target. */
export type PaintCard = (target: Surface, seconds: number) => void;

function plate(ctx: Ctx, box: Box, colour: string, radius: number) {
  ctx.save();
  ctx.shadowColor = colour;
  ctx.shadowBlur = 26;
  ctx.fillStyle = colour;
  roundRect(ctx, box.x, box.y, box.w, box.h, radius);
  ctx.fill();
  ctx.restore();
}

function ribbon(ctx: Ctx, box: Box, look: Style["ribbon"]) {
  const reach = 44;
  const drop = 24;
  for (const side of [-1, 1]) {
    const inner = side < 0 ? box.x + 30 : box.x + box.w - 30;
    const outer = side < 0 ? box.x - reach : box.x + box.w + reach;
    ctx.fillStyle = look.tail;
    ctx.beginPath();
    ctx.moveTo(inner, box.y + drop);
    ctx.lineTo(outer, box.y + drop);
    ctx.lineTo(outer - side * 30, box.y + drop + box.h / 2);
    ctx.lineTo(outer, box.y + drop + box.h);
    ctx.lineTo(inner, box.y + drop + box.h);
    ctx.closePath();
    ctx.fill();
  }
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.45)";
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 8;
  const satin = ctx.createLinearGradient(0, box.y, 0, box.y + box.h);
  look.body.forEach((colour, i) => { satin.addColorStop(i / 2, colour); });
  ctx.fillStyle = satin;
  ctx.fillRect(box.x, box.y, box.w, box.h);
  ctx.restore();
  ctx.strokeStyle = look.edge;
  ctx.lineWidth = 3;
  for (const y of [box.y + 9, box.y + box.h - 9]) {
    ctx.beginPath();
    ctx.moveTo(box.x, y);
    ctx.lineTo(box.x + box.w, y);
    ctx.stroke();
  }
}

function backs(ctx: Ctx, layout: Layout, style: Style) {
  plate(ctx, layout.greeting, style.greeting.plate, 34);
  if (layout.ribbon) ribbon(ctx, layout.ribbon, style.ribbon);
  if (layout.verse) {
    const b = layout.verse;
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,0.35)";
    ctx.shadowBlur = 20;
    ctx.fillStyle = style.panel.fill;
    roundRect(ctx, b.x, b.y, b.w, b.h, 28);
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = style.panel.edge;
    ctx.lineWidth = 4;
    roundRect(ctx, b.x + 8, b.y + 8, b.w - 16, b.h - 16, 22);
    ctx.stroke();
  }
  if (layout.signOff) plate(ctx, layout.signOff, style.signOff.plate, 42);
}

export function colourOf(line: TextLine, style: Style): string {
  switch (line.role) {
    case "greeting": return style.greeting.text;
    case "fact": return style.ribbon.text;
    case "verse": return style.panel.text;
    case "reference": return style.panel.reference;
    case "signOff": return style.signOff.text;
    case "headline":
    case "name": return style.headline.fill[1] ?? "#FFFFFF";
  }
}

function write(ctx: Ctx, line: TextLine, style: Style) {
  ctx.font = line.font;
  ctx.textAlign = line.align;
  ctx.textBaseline = "alphabetic";
  const big = line.role === "headline" || line.role === "name";
  if (!big) {
    ctx.fillStyle = colourOf(line, style);
    ctx.fillText(line.text, line.x, line.y);
    return;
  }
  ctx.save();
  ctx.lineJoin = "round";
  ctx.strokeStyle = style.headline.outline;
  ctx.lineWidth = line.role === "headline" ? 12 : 9;
  ctx.shadowColor = style.headline.shadow;
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 5;
  ctx.strokeText(line.text, line.x, line.y);
  ctx.restore();
  const fill = ctx.createLinearGradient(0, line.y - line.size * 0.75, 0, line.y + line.size * 0.2);
  style.headline.fill.forEach((colour, i, all) => { fill.addColorStop(i / (all.length - 1), colour); });
  ctx.fillStyle = fill;
  ctx.fillText(line.text, line.x, line.y);
}

/**
 * Prepare a card once, then paint any moment of it. The same spec and time
 * give the same picture. `withText: false` leaves only what sits behind it.
 */
export function prepareCard(
  spec: CardSpec, makeSurface: MakeSurface, width = W, options: { withText: boolean } = { withText: true },
): PaintCard {
  const height = Math.round((width * H) / W);
  const scale = width / W;
  const style = styles[spec.style];
  const layer = () => {
    const surface = makeSurface(width, height);
    surface.ctx.scale(scale, scale);
    return surface;
  };

  const still = layer();
  style.still(still.ctx, seeded(spec.seed));

  const words = layer();
  const layout = layOut(words.ctx, spec, style);
  backs(words.ctx, layout, style);
  if (options.withText) for (const line of layout.lines) write(words.ctx, line, style);

  const motion = style.motion(seeded(spec.seed ^ 0x51ab));
  const overlay = overlayMotion(spec.overlay, seeded(spec.seed ^ 0x77d1));
  const random = seeded(spec.seed ^ 0x2f05);
  const stars = many(60, () => ({ x: random() * W, y: random() * H, r: 11 + random() * 25, p: random(), n: 1 + Math.floor(random() * 2) }));
  const golden = layout.lines.filter((line) => line.role === "headline" || line.role === "name");

  return (target, seconds) => {
    const u = (seconds / LOOP_SECONDS) % 1;
    const { ctx } = target;
    still.drawOnto(target);
    ctx.save();
    ctx.setTransform(target.width / W, 0, 0, target.height / H, 0, 0);
    motion(ctx, u);
    overlay?.(ctx, u);
    ctx.fillStyle = style.sparkle;
    for (const s of stars) {
      const shine = Math.max(0, wave(u, s.n, s.p));
      if (shine < 0.03) continue;
      ctx.globalAlpha = shine;
      sparkle(ctx, s.x, s.y, s.r * (0.55 + shine * 0.6));
    }
    ctx.restore();
    words.drawOnto(target);
    if (!options.withText) return;
    // The shimmer enters and leaves outside the card, so the loop has no seam.
    ctx.save();
    ctx.setTransform(target.width / W, 0, 0, target.height / H, 0, 0);
    const x = -260 + u * (W + 520);
    const sweep = ctx.createLinearGradient(x - 130, 0, x + 130, 60);
    sweep.addColorStop(0, "rgba(255,255,255,0)");
    sweep.addColorStop(0.5, "rgba(255,255,255,0.95)");
    sweep.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = sweep;
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    for (const line of golden) {
      ctx.font = line.font;
      ctx.fillText(line.text, line.x, line.y);
    }
    ctx.restore();
  };
}
