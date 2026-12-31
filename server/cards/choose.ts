import type { Random } from "../../card/random.js";
import { styleIds, type StyleId, type Verse } from "../../card/spec.js";
import { proverbs } from "../../content/proverbs.js";
import { blessings, kjv } from "../../content/verses.js";
import type { Recipient } from "../db/schema.js";

const byFlower: Record<Recipient["flower"], StyleId | null> = {
  rose: "rose-garden", sunflower: "butterfly-meadow", daisy: "butterfly-meadow", lily: "blue-peace", pansy: "morning-tea", other: null,
};

/** Never yesterday's style. Sunday is Royal Blessing, so Saturday leaves it free. */
export function chooseStyle(weekday: string, flower: Recipient["flower"], yesterday: StyleId | null, random: Random): StyleId {
  if (weekday === "Sunday" && yesterday !== "royal-blessing") return "royal-blessing";
  const free = styleIds.filter((id) => id !== yesterday && !(weekday === "Saturday" && id === "royal-blessing"));
  const hers = byFlower[flower];
  const weighted = free.flatMap((id) => (id === hers ? [id, id, id] : [id]));
  return weighted[Math.floor(random() * weighted.length)] ?? "rose-garden";
}

export const verseLists: Record<Recipient["verseList"], readonly Verse[]> = { kjv, proverbs, blessing: blessings };

/** Picks from the verses she has had the fewest times, so none returns until all are used. */
export function chooseVerse(list: readonly Verse[], had: readonly string[], random: Random): Verse {
  const times = (verse: Verse) => had.filter((text) => text === verse.text).length;
  const fewest = Math.min(...list.map(times));
  const pool = list.filter((verse) => times(verse) === fewest);
  const verse = pool[Math.floor(random() * pool.length)];
  if (!verse) throw new Error("the verse list is empty");
  return verse;
}
