export type FactKind = "date" | "weather" | "result" | "birthday" | "verse" | "greeting";
export type FactStatus = "checked" | "failed" | "none" | "off";

export interface Fact {
  kind: FactKind;
  status: FactStatus;
  /** The exact text drawn on the card. */
  line: string | null;
  source: string;
  fetchedAt: string | null;
  latencyMs: number | null;
  /** Why it failed or was left off. */
  note: string | null;
}

export const styleIds = [
  "rose-garden", "golden-sunrise", "morning-tea",
  "royal-blessing", "butterfly-meadow", "blue-peace",
] as const;
export type StyleId = (typeof styleIds)[number];

export const headlines = [
  "Good Morning", "Happy Sunday", "Happy New Week",
  "Happy New Month", "Happy New Year", "Happy Birthday",
] as const;
export type Headline = (typeof headlines)[number];

export type Overlay = "none" | "balloons" | "fireworks";

export interface Verse {
  text: string;
  /** Null for a plain blessing. */
  reference: string | null;
}

export interface CardSpec {
  id: string;
  seed: number;
  style: StyleId;
  headline: Headline;
  calledName: string;
  greeting: string;
  /** Checked fact lines only. */
  ribbon: string[];
  verse: Verse | null;
  signOff: string | null;
  overlay: Overlay;
}

export const CARD_WIDTH = 1080;
export const CARD_HEIGHT = 1350;
export const LOOP_SECONDS = 4;
export const FPS = 24;
export const FRAMES = LOOP_SECONDS * FPS;
/** The still picture is the frame at 2.0 seconds. */
export const STILL_AT = 2;

export function isStyleId(value: string): value is StyleId {
  return styleIds.some((id) => id === value);
}
