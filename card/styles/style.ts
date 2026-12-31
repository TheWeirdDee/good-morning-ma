import type { Random } from "../random.js";
import type { StyleId } from "../spec.js";
import type { Ctx } from "../surface.js";

/** Draws the moving part at `u`, the loop position from 0 up to 1. */
export type Motion = (ctx: Ctx, u: number) => void;

export interface Style {
  id: StyleId;
  /** Family name of the script face, as registered from assets/fonts. */
  script: string;
  /** Widest the headline may run, in card pixels. */
  headlineRoom: number;
  headline: { fill: readonly string[]; outline: string; shadow: string };
  greeting: { text: string; plate: string };
  ribbon: { body: readonly [string, string, string]; tail: string; edge: string; text: string };
  panel: { fill: string; edge: string; text: string; reference: string };
  signOff: { text: string; plate: string };
  /** The royal style gives its verse more room. */
  verseSize: number;
  sparkle: string;
  still(ctx: Ctx, random: Random): void;
  motion(random: Random): Motion;
}
