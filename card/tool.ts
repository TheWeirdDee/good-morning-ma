import { existsSync } from "node:fs";

/** The system's own copy, as on the Sprite, so nothing earlier on the PATH can stand in for it. Other machines look it up. */
export function tool(name: "ffmpeg" | "ffprobe"): string {
  const system = `/usr/bin/${name}`;
  return existsSync(system) ? system : name;
}
