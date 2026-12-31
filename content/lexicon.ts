/** The listener's English words. A stem matches the start of a word, so "pain" also hears "painful". */
export interface Concern {
  words: readonly string[];
  /** Fits "She mentioned ___." Null means she said she isn't well. */
  thing: string | null;
}

/** In order: the first one heard gives the reason on the screen. */
export const concerns: readonly Concern[] = [
  { words: ["hospital", "hospitals"], thing: "the hospital" },
  { words: ["accident", "accidents"], thing: "an accident" },
  { words: ["fell", "fallen"], thing: "a fall" },
  { words: ["clinic", "clinics"], thing: "the clinic" },
  { words: ["doctor", "doctors", "doctor's"], thing: "the doctor" },
  { words: ["pressure", "bp"], thing: "her pressure" },
  { words: ["sugar"], thing: "her sugar" },
  { words: ["pain", "pains", "painful", "paining"], thing: "pain" },
  { words: ["drug", "drugs"], thing: "her drugs" },
  { words: ["medicine", "medicines", "medication"], thing: "her medicine" },
  { words: ["not feeling", "not well", "unwell", "don't feel well", "don't feel fine", "isn't well", "sick", "sickness", "ill", "weak", "weakness"], thing: null },
  { words: ["alone", "lonely"], thing: "being alone" },
];

export const callMe: readonly string[] = ["call me", "phone me", "ring me", "give me a call"];

export const askPhrases: readonly string[] = [
  "send me", "send us", "i need", "we need", "help me", "buy", "bring", "come", "when are you coming", "can you", "could you", "please send", "i want you to",
];

export const currencies: readonly { words: readonly string[]; name: string }[] = [
  { words: ["naira", "nairas", "ngn", "₦"], name: "naira" },
  { words: ["dollar", "dollars", "usd", "$"], name: "dollars" },
  { words: ["pound", "pounds", "gbp", "£"], name: "pounds" },
  { words: ["euro", "euros", "eur", "€"], name: "euros" },
];

/** Told to Deepgram ahead of time. Without it, "naira" came back as "error". */
export const expected: readonly string[] = ["naira"];
