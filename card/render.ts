import { spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import { once } from "node:events";
import { mkdir, rename, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { prepareCard } from "./draw.js";
import { nodeSurface } from "./node.js";
import { CARD_HEIGHT, CARD_WIDTH, FPS, FRAMES, STILL_AT, type CardSpec } from "./spec.js";
import { tool } from "./tool.js";

export interface RenderTimes { pngMs: number; mp4Ms: number; gifMs: number }

function ffmpeg(args: readonly string[], piped: boolean) {
  const child = spawn(tool("ffmpeg"), ["-y", "-loglevel", "error", ...args], { stdio: [piped ? "pipe" : "ignore", "ignore", "pipe"] });
  let complaint = "";
  child.stderr?.on("data", (chunk: Buffer) => { complaint = (complaint + chunk.toString()).slice(-2000); });
  const done = new Promise<void>((resolve, reject) => {
    child.on("error", reject);
    child.on("close", (code) => {
      if (code === 0) resolve();
      else reject(new Error(`ffmpeg exited ${code}: ${complaint}`));
    });
  });
  return { stdin: child.stdin, done };
}

/** Paint a card to card.png, card.mp4 and card.gif in `folder`. Each file appears only once it is whole. */
export async function renderCard(
  spec: CardSpec, folder: string, onFile: (name: "card.png" | "card.mp4" | "card.gif") => void = () => undefined,
): Promise<RenderTimes> {
  await mkdir(folder, { recursive: true });
  // Its own unfinished files, so two paints of one card can never write into each other.
  const mark = randomBytes(6).toString("hex");
  const file = (name: string) => join(folder, name.replace("tmp.", `tmp-${mark}.`));
  const paint = prepareCard(spec, nodeSurface);
  const surface = nodeSurface(CARD_WIDTH, CARD_HEIGHT);

  const start = performance.now();
  paint(surface, STILL_AT);
  await writeFile(file("tmp.png"), surface.png());
  await rename(file("tmp.png"), file("card.png"));
  onFile("card.png");
  const afterPng = performance.now();

  const video = ffmpeg([
    "-f", "rawvideo", "-pix_fmt", "rgba", "-s", `${CARD_WIDTH}x${CARD_HEIGHT}`, "-r", String(FPS), "-i", "-",
    "-an", "-c:v", "libx264", "-preset", "veryfast", "-crf", "20", "-pix_fmt", "yuv420p", "-movflags", "+faststart", file("tmp.mp4"),
  ], true);
  const pipe = video.stdin;
  if (!pipe) throw new Error("ffmpeg has no input");
  // A broken pipe surfaces through `done`, with ffmpeg's own message.
  pipe.on("error", () => undefined);
  let failed = false;
  video.done.catch(() => { failed = true; });
  for (let frame = 0; frame < FRAMES && !failed; frame++) {
    paint(surface, frame / FPS);
    if (!pipe.write(surface.pixels())) await Promise.race([once(pipe, "drain"), video.done]);
    // Let the server answer between frames.
    await new Promise((resolve) => setImmediate(resolve));
  }
  pipe.end();
  await video.done;
  await rename(file("tmp.mp4"), file("card.mp4"));
  onFile("card.mp4");
  const afterMp4 = performance.now();

  await ffmpeg([
    "-i", file("card.mp4"), "-filter_complex",
    "fps=12,scale=540:675:flags=lanczos,split[a][b];[a]palettegen=max_colors=160[p];[b][p]paletteuse=dither=bayer:bayer_scale=4",
    file("tmp.gif"),
  ], false).done;
  await rename(file("tmp.gif"), file("card.gif"));
  onFile("card.gif");
  return {
    pngMs: Math.round(afterPng - start),
    mp4Ms: Math.round(afterMp4 - afterPng),
    gifMs: Math.round(performance.now() - afterMp4),
  };
}
