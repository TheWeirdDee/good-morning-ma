import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { tool } from "../card/tool.js";

const run = promisify(execFile);

/** Seconds of sound in the file, or null when it isn't audio. */
export async function audioSeconds(path: string): Promise<number | null> {
  try {
    const { stdout } = await run(tool("ffprobe"), ["-v", "error", "-select_streams", "a:0", "-show_entries", "stream=codec_type:format=duration", "-of", "json", path], { timeout: 20_000 });
    if (!stdout.includes('"audio"')) return null;
    const written = /"duration":\s*"([\d.]+)"/.exec(stdout)?.[1];
    if (written) return Number(written);
    // Recordings made in a browser often carry no length, so decode to find it.
    const { stderr } = await run(tool("ffmpeg"), ["-i", path, "-vn", "-f", "null", "-"], { timeout: 60_000 });
    const [, h = "0", m = "0", s = "0"] = [...stderr.matchAll(/time=(\d+):(\d+):([\d.]+)/g)].at(-1) ?? [];
    return Number(h) * 3600 + Number(m) * 60 + Number(s);
  } catch {
    return null;
  }
}
