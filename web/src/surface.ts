import type { Ctx, Surface } from "../../card/surface.js";

/** The browser's side of the renderer. The Sprite's side is card/node.ts. */
export class BrowserSurface implements Surface {
  readonly ctx: Ctx;
  readonly #native: CanvasRenderingContext2D;

  constructor(readonly canvas: HTMLCanvasElement) {
    const native = canvas.getContext("2d");
    if (!native) throw new Error("no canvas");
    this.#native = native;
    this.ctx = native;
  }
  get width() { return this.canvas.width; }
  get height() { return this.canvas.height; }

  drawOnto(target: Surface): void {
    if (!(target instanceof BrowserSurface)) throw new TypeError("surfaces must match");
    target.#native.save();
    target.#native.setTransform(1, 0, 0, 1, 0, 0);
    target.#native.drawImage(this.canvas, 0, 0, target.width, target.height);
    target.#native.restore();
  }
}

export function browserSurface(width: number, height: number): BrowserSurface {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  return new BrowserSurface(canvas);
}
