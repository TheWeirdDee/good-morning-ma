/** The part of the 2D canvas both the browser and @napi-rs/canvas share. */
export type Ctx = Pick<
  CanvasRenderingContext2D,
  | "save" | "restore" | "scale" | "rotate" | "translate" | "setTransform"
  | "beginPath" | "closePath" | "moveTo" | "lineTo" | "arc" | "ellipse" | "rect"
  | "quadraticCurveTo" | "bezierCurveTo" | "clearRect" | "fillRect" | "strokeRect"
  | "fillText" | "strokeText" | "createLinearGradient" | "createRadialGradient"
  | "globalAlpha" | "lineWidth" | "lineCap" | "lineJoin" | "shadowBlur" | "shadowColor"
  | "shadowOffsetX" | "shadowOffsetY" | "font" | "textAlign" | "textBaseline"
> & {
  fillStyle: string | CanvasGradient | CanvasPattern;
  strokeStyle: string | CanvasGradient | CanvasPattern;
  fill(): void;
  stroke(): void;
  clip(): void;
  measureText(text: string): {
    width: number;
    actualBoundingBoxAscent: number;
    actualBoundingBoxDescent: number;
  };
};

export interface Surface {
  readonly ctx: Ctx;
  readonly width: number;
  readonly height: number;
  /** Draw this whole surface over the whole of `target`. */
  drawOnto(target: Surface): void;
}

export type MakeSurface = (width: number, height: number) => Surface;
