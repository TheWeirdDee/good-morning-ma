import { CARD_HEIGHT, CARD_WIDTH, type CardSpec } from "./spec.js";
import type { Style } from "./styles/style.js";
import type { Ctx } from "./surface.js";

export const MARGIN = 64;
const INNER = CARD_WIDTH - MARGIN * 2;
/** Noto Serif carries letters the display faces don't have. */
const FALLBACK = '"Noto Serif", serif';

export type Role = "headline" | "name" | "greeting" | "fact" | "verse" | "reference" | "signOff";

export interface TextLine {
  role: Role;
  text: string;
  x: number;
  y: number;
  size: number;
  font: string;
  align: "center" | "right";
}

export interface Box { x: number; y: number; w: number; h: number }

export interface Layout {
  lines: TextLine[];
  greeting: Box;
  ribbon: Box | null;
  verse: Box | null;
  signOff: Box | null;
}

const script = (style: Style, size: number) => `${size}px "${style.script}", ${FALLBACK}`;
const serif = (size: number) => `${size}px ${FALLBACK}`;
const italic = (size: number) => `${size}px "Playfair Display Italic", ${FALLBACK}`;
const body = (size: number) => `${size}px "Playfair Display", ${FALLBACK}`;

function widthOf(ctx: Ctx, font: string, text: string): number {
  ctx.font = font;
  return ctx.measureText(text).width;
}

function fit(ctx: Ctx, text: string, font: (size: number) => string, size: number, room: number): number {
  let now = size;
  while (now > 18 && widthOf(ctx, font(now), text) > room) now -= 2;
  return now;
}

/** Greedy wrap, breaking inside a word only when the word alone is too wide. */
export function wrap(ctx: Ctx, text: string, font: string, room: number): string[] {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const longer = line ? `${line} ${word}` : word;
    if (widthOf(ctx, font, longer) <= room) { line = longer; continue; }
    if (line) lines.push(line);
    line = "";
    for (const letter of word) {
      if (line && widthOf(ctx, font, line + letter) > room) { lines.push(line); line = ""; }
      line += letter;
    }
  }
  if (line) lines.push(line);
  return lines;
}

/** Wrap, then narrow the room until the last line isn't a lonely word. */
function balanced(ctx: Ctx, text: string, font: string, room: number): string[] {
  const best = wrap(ctx, text, font, room);
  let narrower = room;
  let result = best;
  while (narrower > room * 0.6) {
    narrower -= 24;
    const next = wrap(ctx, text, font, narrower);
    if (next.length > best.length) break;
    result = next;
  }
  return result;
}

export function layOut(ctx: Ctx, spec: CardSpec, style: Style): Layout {
  const lines: TextLine[] = [];
  const middle = CARD_WIDTH / 2;
  const put = (role: Role, text: string, y: number, size: number, font: string) => {
    lines.push({ role, text, x: middle, y, size, font, align: "center" });
  };

  const headSize = fit(ctx, spec.headline, (s) => script(style, s), 150, style.headlineRoom);
  ctx.font = script(style, headSize);
  const head = ctx.measureText(spec.headline);
  const headY = 96 + head.actualBoundingBoxAscent;
  put("headline", spec.headline, headY, headSize, script(style, headSize));

  const nameSize = fit(ctx, spec.calledName, (s) => script(style, s), 84, INNER - 120);
  ctx.font = script(style, nameSize);
  const name = ctx.measureText(spec.calledName);
  const nameY = headY + Math.max(head.actualBoundingBoxDescent, 26) + 14 + name.actualBoundingBoxAscent;
  put("name", spec.calledName, nameY, nameSize, script(style, nameSize));

  const top = nameY + name.actualBoundingBoxDescent + 30;
  const bottom = spec.signOff ? 1190 : 1262;

  // Shrink the three blocks together until they fit between the name and the sign-off.
  for (let scale = 1; ; scale -= 0.05) {
    const g = { size: 46 * scale, pad: 26 * scale };
    const f = { size: 38 * scale, line: 54 * scale, pad: 24 * scale };
    const v = { size: style.verseSize * scale, pad: 28 * scale };
    const greeting = balanced(ctx, spec.greeting, italic(g.size), INNER - 90);
    const facts = spec.ribbon.map((text) => ({ text, size: fit(ctx, text, serif, f.size, INNER - 110) }));
    const verse = spec.verse ? balanced(ctx, spec.verse.text, body(v.size), INNER - 110) : [];
    const refSize = v.size * 0.74;
    const greetingH = greeting.length * g.size * 1.3 + g.pad * 2;
    const factsH = facts.length ? facts.length * f.line + f.pad * 2 : 0;
    const verseH = verse.length ? verse.length * v.size * 1.34 + (spec.verse?.reference ? refSize * 1.7 : 0) + v.pad * 2 : 0;
    const blocks = 1 + (factsH ? 1 : 0) + (verseH ? 1 : 0);
    const spare = bottom - top - greetingH - factsH - verseH;
    const smallest = 18 * (blocks - 1);
    if (spare < smallest && scale > 0.5) continue;

    // Blocks sit high, so the art at the foot of the card stays in view.
    const gap = Math.min(38, Math.max(spare, smallest) / (blocks + 0.4));
    let y = top;
    const hug = (texts: readonly string[], font: string, room: number, h: number): Box => {
      const w = Math.min(room, Math.max(...texts.map((text) => widthOf(ctx, font, text))) + 110);
      return { x: middle - w / 2, y, w, h };
    };

    const greetingBox = hug(greeting, italic(g.size), INNER, greetingH);
    greeting.forEach((text, i) => { put("greeting", text, y + g.pad + g.size * (0.98 + i * 1.3), g.size, italic(g.size)); });
    y += greetingH + gap;

    let ribbonBox: Box | null = null;
    if (factsH) {
      ribbonBox = { x: MARGIN, y, w: INNER, h: factsH };
      facts.forEach((fact, i) => { put("fact", fact.text, y + f.pad + f.line * i + f.size * 1.06, fact.size, serif(fact.size)); });
      y += factsH + gap;
    }

    let verseBox: Box | null = null;
    if (verseH) {
      verseBox = hug(verse, body(v.size), INNER - 24, verseH);
      verse.forEach((text, i) => { put("verse", text, y + v.pad + v.size * (0.98 + i * 1.34), v.size, body(v.size)); });
      if (spec.verse?.reference) {
        put("reference", spec.verse.reference.toUpperCase(), y + verseH - v.pad * 0.95, refSize, serif(refSize));
      }
    }

    let signOffBox: Box | null = null;
    if (spec.signOff) {
      const size = fit(ctx, spec.signOff, (s) => script(style, s), 54, INNER - 160);
      const font = script(style, size);
      const w = widthOf(ctx, font, spec.signOff) + 56;
      const right = CARD_WIDTH - MARGIN - 6;
      signOffBox = { x: right - w, y: CARD_HEIGHT - 144, w, h: 84 };
      lines.push({ role: "signOff", text: spec.signOff, x: right - 28, y: CARD_HEIGHT - 102 + size * 0.32, size, font, align: "right" });
    }
    return { lines, greeting: greetingBox, ribbon: ribbonBox, verse: verseBox, signOff: signOffBox };
  }
}
