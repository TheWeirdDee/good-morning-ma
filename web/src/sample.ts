import { seedFrom } from "../../card/random.js";
import type { CardSpec, Headline, StyleId } from "../../card/spec.js";
import { copy } from "../../content/copy.js";
import { greetings } from "../../content/greetings.js";
import { kjv } from "../../content/verses.js";

/** A card for show. Its only fact is today's date. */
export function sampleCard(style: StyleId, at: number, headline: Headline = "Good Morning"): CardSpec {
  const birthday = headline === "Happy Birthday";
  return {
    id: `sample-${style}-${at}`, seed: seedFrom(`sample-${style}-${at}`), style, headline, calledName: copy.styles.sampleName,
    greeting: greetings[at % greetings.length] ?? "", verse: kjv[at % kjv.length] ?? null, signOff: copy.styles.sampleSignOff,
    ribbon: [new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" }).replace(/^(\w+) /, "$1, ")],
    overlay: birthday ? "balloons" : headline === "Happy New Year" ? "fireworks" : "none",
  };
}
