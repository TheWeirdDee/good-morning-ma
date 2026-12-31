import type { Verse } from "../card/spec.js";

/** Traditional English sayings. The label names the language they come from. */
const label = "English proverb";

export const proverbs: readonly Verse[] = [
  "Many hands make light work.",
  "A stitch in time saves nine.",
  "Where there is love, there is life.",
  "Every cloud has a silver lining.",
  "Slow and steady wins the race.",
  "A good name is better than riches.",
  "Honesty is the best policy.",
  "Little drops of water make the mighty ocean.",
  "Good things come to those who wait.",
  "One good turn deserves another.",
  "Practice makes perfect.",
  "Home is where the heart is.",
  "Laughter is the best medicine.",
  "Birds of a feather flock together.",
  "Health is wealth.",
  "Where there is a will, there is a way.",
  "Rome was not built in a day.",
  "Actions speak louder than words.",
  "The early bird catches the worm.",
  "A friend in need is a friend indeed.",
  "Great oaks from little acorns grow.",
  "Kindness begets kindness.",
  "As you sow, so shall you reap.",
  "Patience is a virtue.",
  "Better late than never.",
  "A journey of a thousand miles begins with a single step.",
  "Look before you leap.",
  "Still waters run deep.",
  "There is no place like home.",
  "Unity is strength.",
  "After a storm comes a calm.",
].map((text) => ({ text, reference: label }));
