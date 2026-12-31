import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { copy } from "../../../content/copy.js";
import type { Site } from "../api.js";
import { useLoad, useStill } from "../hooks.js";
import { Glitter, type GlitterMode } from "./Glitter.js";

type Mood = "full" | "calm" | "frozen" | "call";
const MoodContext = createContext<(mood: Mood) => void>(() => undefined);

/** A screen sets the page's mood while it is showing. */
export function useMood(mood: Mood) {
  const set = useContext(MoodContext);
  useEffect(() => { set(mood); return () => { set("full"); }; }, [mood, set]);
}

const ownerPath = (path: string) => /^\/(today|people|history)/.test(path) || (/^\/reply/.test(path) && !path.startsWith("/reply/sample"));

function Counter({ count }: { count: number }) {
  const digits = String(count).padStart(6, "0");
  return <p className="counter">{copy.site.counterLabel} <span className="digits" role="img" aria-label={String(count)}>{[...digits].map((d, i) => <b key={i} aria-hidden="true">{d}</b>)}</span></p>;
}

export function Shell({ children, path }: { children: ReactNode; path: string }) {
  const [mood, setMood] = useState<Mood>("full");
  const [white, setWhite] = useState(false);
  const still = useStill();
  const { result: site, reload } = useLoad<Site>("/api/site");
  useEffect(() => { window.addEventListener("card-made", reload); return () => { window.removeEventListener("card-made", reload); }; }, [reload]);

  useEffect(() => {
    if (mood !== "call") { setWhite(false); return; }
    // The glitter takes 600 ms to fall off the page. With reduced motion it is a straight cut.
    const timer = setTimeout(() => { setWhite(true); }, still ? 0 : 600);
    return () => { clearTimeout(timer); };
  }, [mood, still]);
  useEffect(() => { document.body.className = mood === "call" ? (white ? "call" : "house leaving") : "house"; }, [mood, white]);

  const glitter: GlitterMode = mood === "call" ? "falling" : mood;
  const ticker = useMemo(() => {
    if (!site?.ok) return [copy.site.name];
    const { day, cardsMade, lastRun } = site.data;
    return [day, copy.site.ticker.cardsMade(cardsMade), ...(lastRun ? [copy.site.ticker.lastRun(new Date(lastRun).toLocaleString("en-GB", { weekday: "long", hour: "2-digit", minute: "2-digit" }))] : [])];
  }, [site]);

  return (
    <MoodContext value={setMood}>
      {white ? null : <Glitter mode={glitter} />}
      {mood === "call" ? null : (
        <div className="ticker">
          <p className="visually-hidden">{ticker.join(". ")}</p>
          <div className="ticker-belt" aria-hidden="true">{[0, 1].map((half) => <span key={half}>{[0, 1, 2, 3].flatMap((n) => ticker.map((text, i) => <b key={`${n}-${i}`}>{text}</b>))}</span>)}</div>
        </div>
      )}
      <main id="main" tabIndex={-1}>{children}</main>
      {mood === "call" ? null : (
        <footer className="panel footer">
          {ownerPath(path) ? (
            <nav aria-label={copy.site.name}><a href="/today">{copy.site.nav.today}</a><a href="/people">{copy.site.nav.people}</a><a href="/history">{copy.site.nav.history}</a><a href="/reply/new">{copy.site.nav.reply}</a></nav>
          ) : (
            <nav aria-label={copy.site.name}><a href="/">{copy.site.home}</a><a href="/styles">{copy.home.linkStyles}</a><a href="/proof">{copy.home.linkProof}</a></nav>
          )}
          <Counter count={site?.ok ? site.data.cardsMade : 0} />
          <p className="small">{copy.site.credits}</p>
        </footer>
      )}
    </MoodContext>
  );
}
