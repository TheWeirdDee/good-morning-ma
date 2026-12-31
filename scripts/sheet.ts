// Paint one still of every style and overlay: npx tsx scripts/sheet.ts <out dir>
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { prepareCard } from "../card/draw.js";
import { nodeSurface, registerFonts } from "../card/node.js";
import { styleIds, type CardSpec } from "../card/spec.js";

const out = process.argv[2] ?? "sheet";
mkdirSync(out, { recursive: true });
registerFonts(new URL("../assets/fonts/", import.meta.url));

const base: Omit<CardSpec, "id" | "style"> = {
  seed: 20261231,
  headline: "Good Morning",
  calledName: "Mummy",
  greeting: "Good morning, Mummy. I hope you stay cozy and dry while the gentle rain falls outside.",
  ribbon: ["Thursday, 31 December 2026", "Lagos today: 31° and light rain, carry your umbrella"],
  verse: { reference: "Psalm 118:24", text: "This is the day which the LORD hath made; we will rejoice and be glad in it." },
  signOff: "From your daughter, Divine",
  overlay: "none",
};
const specs: CardSpec[] = [
  ...styleIds.map((style) => ({ ...base, id: style, style })),
  { ...base, id: "birthday", style: "blue-peace", headline: "Happy Birthday", overlay: "balloons" },
  { ...base, id: "new-year", style: "royal-blessing", headline: "Happy New Year", overlay: "fireworks", ribbon: ["Friday, 1 January 2027", "Lagos today: 33° and harmattan haze", "Arsenal 2 - 1 Chelsea last night", "Today is Uncle Femi's birthday"], verse: { reference: "Isaiah 40:31", text: "But they that wait upon the LORD shall renew their strength; they shall mount up with wings as eagles; they shall run, and not be weary; and they shall walk, and not faint." } },
];
for (const spec of specs) {
  const surface = nodeSurface(1080, 1350);
  const start = performance.now();
  const paint = prepareCard(spec, nodeSurface);
  for (let i = 0; i < 10; i++) paint(surface, 1.8 + i * 0.02);
  console.log(spec.id, Math.round(performance.now() - start), "ms for 10 frames");
  writeFileSync(join(out, `${spec.id}.png`), surface.png());
}
