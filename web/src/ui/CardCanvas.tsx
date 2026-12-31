import { useEffect, useMemo, useRef, type RefObject } from "react";
import { prepareCard, type PaintCard } from "../../../card/draw.js";
import { CARD_HEIGHT, CARD_WIDTH, FPS, STILL_AT, type CardSpec } from "../../../card/spec.js";
import { styles } from "../../../card/styles/index.js";
import { copy } from "../../../content/copy.js";
import { cardFonts } from "../fonts.js";
import { useStill } from "../hooks.js";
import { browserSurface, BrowserSurface } from "../surface.js";

// Preparing a card takes a moment, so a wall of them takes turns.
let queue: Promise<unknown> = Promise.resolve();
const inTurn = <T,>(work: () => T): Promise<T> => {
  const next = queue.then(() => new Promise<T>((resolve, reject) => {
    setTimeout(() => { try { resolve(work()); } catch (error) { reject(error instanceof Error ? error : new Error("paint")); } }, 0);
  }));
  queue = next.catch(() => undefined);
  return next;
};

export function CardCanvas({ spec: given, canvasRef }: { spec: CardSpec; canvasRef?: RefObject<HTMLCanvasElement | null> }) {
  // Every poll brings the same card as a new object. Only a change in what it says may restart the loop.
  const said = JSON.stringify(given);
  const spec = useMemo(() => JSON.parse(said) as CardSpec, [said]);
  const own = useRef<HTMLCanvasElement>(null);
  const ref = canvasRef ?? own;
  const still = useStill();

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    let live = true;
    let seen = true;
    let frame = 0;
    let last = -1;
    let paint: PaintCard | null = null;
    const surface = new BrowserSurface(canvas);

    const tick = (now: number) => {
      if (!live) return;
      const at = Math.floor((now / 1000) * FPS);
      if (paint && at !== last && !document.hidden) { last = at; paint(surface, at / FPS); }
      if (seen && !still) frame = requestAnimationFrame(tick);
    };
    const start = () => { cancelAnimationFrame(frame); frame = requestAnimationFrame(tick); };
    const watcher = new IntersectionObserver(([entry]) => {
      seen = entry?.isIntersecting ?? true;
      if (seen && !still && paint) start();
    }, { rootMargin: "100px" });

    void cardFonts(styles[spec.style].script).catch(() => undefined).then(() => inTurn(() => {
      if (!live) return;
      const width = Math.min(CARD_WIDTH, Math.max(240, Math.round(canvas.clientWidth * Math.min(2, window.devicePixelRatio || 1))));
      canvas.width = width;
      canvas.height = Math.round((width * CARD_HEIGHT) / CARD_WIDTH);
      paint = prepareCard(spec, browserSurface, width);
      paint(surface, STILL_AT);
      watcher.observe(canvas);
      if (!still) start();
    })).catch(() => undefined);
    return () => { live = false; cancelAnimationFrame(frame); watcher.disconnect(); };
  }, [spec, still, ref]);

  return (
    <canvas ref={ref} className="card-canvas" width={CARD_WIDTH} height={CARD_HEIGHT} role="img"
      aria-label={copy.card.describe(spec.headline, spec.calledName, spec.greeting, [...spec.ribbon, spec.verse?.text ?? ""].join(". "))} />
  );
}
