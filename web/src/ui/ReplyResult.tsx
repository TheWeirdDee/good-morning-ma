import { useEffect, useRef, type ReactNode } from "react";
import { copy } from "../../../content/copy.js";
import { findConcern } from "../../../server/listen/verdict.js";
import { sentences } from "../../../server/listen/text.js";
import type { ReplyResult as Result } from "../api.js";
import { Gold, Panel } from "./parts.js";
import { useMood } from "./Shell.js";

const longDate = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
export const telephone = (phone: string) => `tel:${phone.replace(/[^\d+]/g, "")}`;
const amountText = (a: Result["amounts"][number]) => `${a.value} ${a.currency}`.trim();

function groups(result: Result): { title: string; items: { text: string; sentence: string }[] }[] {
  return [
    { title: copy.reply.asked.asks, items: result.asks },
    { title: copy.reply.asked.dates, items: result.dates.map((d) => ({ text: longDate(d.iso), sentence: d.sentence })) },
    { title: copy.reply.asked.amounts, items: result.amounts.map((a) => ({ text: amountText(a), sentence: a.sentence })) },
  ].filter((group) => group.items.length > 0);
}

interface Props { result: Result; name: string; phone: string | null; audio: string; sample: boolean; actions?: ReactNode }

export function ReplyResultView({ result, name, phone, audio, sample, actions }: Props) {
  if (result.verdict === "call") return <CallScreen result={result} name={name} phone={phone} audio={audio} sample={sample} />;
  return <HouseResult result={result} audio={audio} actions={actions} />;
}

function HouseResult({ result, audio, actions }: Pick<Props, "result" | "audio" | "actions">) {
  const { verdict } = result;
  useMood(verdict === "asked" ? "calm" : verdict === "unsure" ? "frozen" : "full");
  return (
    <>
      {verdict === "unsure" ? null : <Gold>{verdict === "well" ? copy.reply.well.headline : copy.reply.asked.headline}</Gold>}
      <Panel className={verdict === "unsure" ? "" : "wide"}>
        <div className="stack-gap">
          {verdict === "unsure" ? <p className="big centre" role="status">{result.transcript && result.confidence >= 0.6 ? copy.reply.unsureMeaning : copy.reply.unsure}</p> : null}
          {verdict === "asked" ? groups(result).map((group) => (
            <section key={group.title}><h2 className="panel-title">{group.title}</h2>
              <ul className="found">{group.items.map((item, i) => <li key={i}><strong>{item.text}</strong>{copy.reply.asked.from(item.sentence)}</li>)}</ul>
            </section>
          )) : null}
          {result.transcript && verdict !== "asked" ? <blockquote>{result.transcript}</blockquote> : null}
          <audio controls preload="none" src={audio} />
          <p className="small data centre">{copy.sample.tookMs(result.listenMs)}</p>
          {actions}
        </div>
      </Panel>
    </>
  );
}

/** The one screen with no house look. */
function CallScreen({ result, name, phone, audio, sample }: Omit<Props, "actions">) {
  useMood("call");
  const heading = useRef<HTMLHeadingElement>(null);
  const player = useRef<HTMLAudioElement>(null);
  useEffect(() => { window.scrollTo(0, 0); heading.current?.focus({ preventScroll: true }); }, []);
  const said = sentences(result.transcript);
  const worry = said.filter((sentence) => findConcern(sentence) !== null);
  const quote = result.transcript.length <= 240 || worry.length === 0 ? result.transcript : worry.slice(0, 3).join(" ");
  const label = sample ? copy.sample.callMa : copy.call.button(name);
  return (
    <div className="call-screen">
      <h1 ref={heading} tabIndex={-1}>{copy.call.headline}</h1>
      <p>{result.reason}</p>
      <p className="quote">{`"${quote}"`}</p>
      {phone ? <a className="call-button" href={telephone(phone)}>{label}</a> : sample ? <><button type="button" className="call-button">{label}</button><p className="call-note">{copy.sample.callNote}</p></> : null}
      <details onToggle={(event) => { if (event.currentTarget.open) void player.current?.play().catch(() => undefined); else player.current?.pause(); }}>
        <summary>{copy.call.play}</summary><audio ref={player} controls preload="none" src={audio} />
      </details>
      <details>
        <summary>{copy.call.everything}</summary>
        <p>{result.transcript}</p>
        {groups(result).map((group) => <section key={group.title}><h2>{group.title}</h2><ul>{group.items.map((item, i) => <li key={i}>{item.text}</li>)}</ul></section>)}
      </details>
      <a className="small-link" href={sample ? "/" : "/today"}>{copy.call.back}</a>
    </div>
  );
}
