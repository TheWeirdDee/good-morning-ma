import { fileURLToPath } from "node:url";
import { createCanvas, GlobalFonts, type Canvas, type SKRSContext2D } from "@napi-rs/canvas";
import type { Ctx, Surface } from "./surface.js";

export class NodeSurface implements Surface {
  readonly #canvas: Canvas;
  readonly #native: SKRSContext2D;
  readonly ctx: Ctx;

  constructor(readonly width: number, readonly height: number) {
    this.#canvas = createCanvas(width, height);
    this.#native = this.#canvas.getContext("2d");
    this.ctx = this.#native;
  }

  drawOnto(target: Surface): void {
    if (!(target instanceof NodeSurface)) throw new TypeError("surfaces must match");
    target.#native.save();
    target.#native.setTransform(1, 0, 0, 1, 0, 0);
    target.#native.drawImage(this.#canvas, 0, 0, target.width, target.height);
    target.#native.restore();
  }

  /** Raw RGBA, copied so the next frame can't change it. */
  pixels(): Buffer {
    return Buffer.from(this.#canvas.data());
  }

  png(): Buffer {
    return this.#canvas.toBuffer("image/png");
  }
}

export const nodeSurface = (width: number, height: number) => new NodeSurface(width, height);

export const fontFiles = [
  ["GreatVibes.ttf", "Great Vibes"], ["Pacifico.ttf", "Pacifico"], ["DancingScript.ttf", "Dancing Script"],
  ["CinzelDecorative.ttf", "Cinzel Decorative"], ["Lobster.ttf", "Lobster"], ["NotoSerif.ttf", "Noto Serif"],
  ["PlayfairDisplay.ttf", "Playfair Display"], ["PlayfairDisplay-Italic.ttf", "Playfair Display Italic"],
] as const;

let registered = false;

/** `folder` is assets/fonts, as a file URL ending in a slash. */
export function registerFonts(folder: URL): void {
  if (registered) return;
  for (const [file, family] of fontFiles) {
    if (!GlobalFonts.registerFromPath(fileURLToPath(new URL(file, folder)), family)) {
      throw new Error(`could not load font ${file}`);
    }
  }
  registered = true;
}
