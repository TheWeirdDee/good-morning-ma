import { createHash } from "node:crypto";
import { beforeAll, describe, expect, it } from "vitest";
import { colourOf, prepareCard } from "../card/draw.js";
import { layOut } from "../card/layout.js";
import { nodeSurface, registerFonts } from "../card/node.js";
import { CARD_HEIGHT, CARD_WIDTH, headlines, styleIds, type CardSpec, type Overlay } from "../card/spec.js";
import { styles } from "../card/styles/index.js";

const spec: CardSpec = {
  id: "test", seed: 7, style: "rose-garden", headline: "Good Morning", calledName: "Mummy",
  greeting: "I woke up thinking of you. Have a sweet and gentle day.",
  ribbon: ["Thursday, 31 December 2026", "Lagos today: 31° and sunny"],
  verse: { text: "The LORD is my shepherd; I shall not want.", reference: "Psalm 23:1" },
  signOff: "From your daughter, Divine", overlay: "none",
};
const crowded: CardSpec = {
  ...spec, headline: "Happy New Month", calledName: "Grandmother Oluwaseunfunmi",
  greeting: "May this day bring you rest and peace and plenty of joy, and may every good thing you have waited for so patiently be on its way to your door this morning now.",
  ribbon: ["Wednesday, 30 September 2026", "Llanfairpwllgwyngyll today: 31° and thunderstorm, carry your umbrella", "Manchester United 2 - 1 Wolverhampton Wanderers last night", "Today is Aunty Oluwaseunfunmi's birthday"],
  verse: { reference: "Isaiah 40:31", text: "But they that wait upon the LORD shall renew their strength; they shall mount up with wings as eagles; they shall run, and not be weary; and they shall walk, and not faint." },
};
const WIDTH = 540;
const HEIGHT = 675;

function frame(card: CardSpec, seconds: number, withText = true): Buffer {
  const surface = nodeSurface(WIDTH, HEIGHT);
  prepareCard(card, nodeSurface, WIDTH, { withText })(surface, seconds);
  return surface.pixels();
}
const hash = (pixels: Buffer) => createHash("sha256").update(pixels).digest("hex");

function luminance(r: number, g: number, b: number): number {
  const [x, y, z] = [r, g, b].map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * x + 0.7152 * y + 0.0722 * z;
}
const contrast = (a: number, b: number) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);

beforeAll(() => { registerFonts(new URL("../assets/fonts/", import.meta.url)); });

describe("the card", () => {
  it("gives the same pixels for the same spec", () => {
    expect(hash(frame(spec, 2))).toBe(hash(frame(spec, 2)));
    expect(hash(frame({ ...spec, seed: 8 }, 2))).not.toBe(hash(frame(spec, 2)));
  });

  it.each(styleIds)("%s loops without a seam and moves", (style) => {
    for (const overlay of ["none", "balloons", "fireworks"] satisfies Overlay[]) {
      const card = { ...spec, style, overlay };
      expect(hash(frame(card, 4))).toBe(hash(frame(card, 0)));
      expect(hash(frame(card, 1))).not.toBe(hash(frame(card, 0)));
    }
  });

  it.each(styleIds)("%s keeps every line inside the safe margin", (style) => {
    for (const card of [spec, crowded, ...headlines.map((headline) => ({ ...spec, headline }))]) {
      const { ctx } = nodeSurface(CARD_WIDTH, CARD_HEIGHT);
      const layout = layOut(ctx, { ...card, style }, styles[style]);
      for (const line of layout.lines) {
        ctx.font = line.font;
        const width = ctx.measureText(line.text).width;
        const left = line.align === "right" ? line.x - width : line.x - width / 2;
        expect(left, line.text).toBeGreaterThanOrEqual(63);
        expect(left + width, line.text).toBeLessThanOrEqual(CARD_WIDTH - 63);
        expect(line.y, line.text).toBeLessThan(CARD_HEIGHT - 64);
      }
      const boxes = [layout.greeting, layout.ribbon, layout.verse, layout.signOff].filter((box) => box !== null);
      boxes.slice(1).forEach((box, i) => {
        const above = boxes[i];
        if (above) expect(box.y).toBeGreaterThanOrEqual(above.y + above.h);
      });
    }
  });

  it.each(styleIds)("%s keeps body text at 4.5 to 1 against what is behind it", (style) => {
    const card = { ...spec, style };
    const look = styles[style];
    const { ctx } = nodeSurface(CARD_WIDTH, CARD_HEIGHT);
    const { lines } = layOut(ctx, card, look);
    for (const seconds of [0, 1.3, 2.7]) {
      const pixels = frame(card, seconds, false);
      for (const line of lines) {
        if (line.role === "headline" || line.role === "name") continue;
        ctx.font = line.font;
        const width = ctx.measureText(line.text).width;
        const left = line.align === "right" ? line.x - width : line.x - width / 2;
        const hex = colourOf(line, look);
        const text = luminance(parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16));
        const samples: number[] = [];
        for (let x = left; x < left + width; x += 8) {
          for (let y = line.y - line.size * 0.7; y < line.y; y += 8) {
            const at = (Math.floor(y / 2) * WIDTH + Math.floor(x / 2)) * 4;
            samples.push(contrast(text, luminance(pixels[at] ?? 0, pixels[at + 1] ?? 0, pixels[at + 2] ?? 0)));
          }
        }
        samples.sort((a, b) => a - b);
        // A sparkle crossing under a plate may touch a few samples for a moment.
        expect(samples[Math.floor(samples.length * 0.03)], `${line.role}: ${line.text}`).toBeGreaterThanOrEqual(4.5);
      }
    }
  });
});
