import { useEffect, useState, type RefObject } from "react";
import type { StyleId } from "../../../card/spec.js";
import { copy } from "../../../content/copy.js";
import { cardFile, type CardView } from "../api.js";
import { useStill } from "../hooks.js";
import { Pill } from "./parts.js";

type Plan = { kind: "waiting" } | { kind: "share"; file: File } | { kind: "save"; file: File } | { kind: "picture" };
/** After this long without a file, offer the picture that is already on the page. */
const PATIENCE_MS = 25_000;

const canShare = (file: File) => typeof navigator.share === "function" && typeof navigator.canShare === "function" && navigator.canShare({ files: [file] });

async function fetchFile(card: CardView, style: StyleId, name: "card.mp4" | "card.gif" | "card.png", token: string | null): Promise<File> {
  const response = await fetch(cardFile(card, style, name, token));
  if (!response.ok) throw new Error("no file");
  return new File([await response.blob()], `good-morning.${name.split(".")[1] ?? "png"}`, { type: response.headers.get("content-type") ?? "" });
}

/** The first file this browser can share. A share must start inside the tap, so the file is fetched before it. */
async function planFor(card: CardView, style: StyleId, token: string | null, still: boolean): Promise<Plan> {
  const names = still ? (["card.png"] as const) : (["card.mp4", "card.gif", "card.png"] as const);
  const first = await fetchFile(card, style, names[0], token);
  if (canShare(first)) return { kind: "share", file: first };
  if (typeof navigator.share === "function") {
    for (const name of names.slice(1)) {
      const file = await fetchFile(card, style, name, token);
      if (canShare(file)) return { kind: "share", file };
    }
  }
  return { kind: "save", file: first };
}

function saveFile(file: Blob, name: string) {
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => { URL.revokeObjectURL(url); }, 60_000);
}

export function Share({ card, token, canvas, label, onShared }: { card: CardView; token: string | null; canvas: RefObject<HTMLCanvasElement | null>; label: string; /** True when the phone reports the share went through, false when it can't tell. */ onShared?: (done: boolean) => void }) {
  const [plan, setPlan] = useState<Plan>({ kind: "waiting" });
  const [saved, setSaved] = useState(false);
  const still = useStill();
  const style = card.spec?.style ?? null;
  const painted = style !== null && card.painted === style;
  const failed = card.status === "failed";

  useEffect(() => {
    let live = true;
    setPlan(failed ? { kind: "picture" } : { kind: "waiting" });
    setSaved(false);
    if (failed) return;
    if (!painted || !style) {
      const timer = setTimeout(() => { setPlan({ kind: "picture" }); }, PATIENCE_MS);
      return () => { clearTimeout(timer); };
    }
    planFor(card, style, token, still).then((next) => { if (live) setPlan(next); }, () => { if (live) setPlan({ kind: "picture" }); });
    return () => { live = false; };
    // The card's other fields don't change its file.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [card.id, style, painted, failed, token, still]);

  const press = () => {
    if (plan.kind === "share") {
      const { file } = plan;
      navigator.share({ files: [file] }).then(() => onShared?.(true), (error: unknown) => {
        // Closing the sheet is not a failure. Anything else falls back to saving.
        if (error instanceof DOMException && error.name === "AbortError") onShared?.(false);
        else setPlan({ kind: "save", file });
      });
    } else if (plan.kind === "save") {
      saveFile(plan.file, plan.file.name);
      setSaved(true);
      onShared?.(false);
    } else if (plan.kind === "picture") {
      canvas.current?.toBlob((blob) => { if (blob) { saveFile(blob, "good-morning.png"); setSaved(true); onShared?.(false); } }, "image/png");
    }
  };
  const text = { waiting: copy.card.painting, share: label, save: copy.card.save, picture: copy.card.savePicture }[plan.kind];
  return (
    <>
      <Pill disabled={plan.kind === "waiting"} onClick={press}>{text}</Pill>
      {saved ? <p className="good" role="status">{copy.card.saved}</p> : null}
    </>
  );
}
