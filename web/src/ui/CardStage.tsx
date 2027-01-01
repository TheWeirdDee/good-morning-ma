import { useEffect, useRef, useState } from "react";
import { styleIds, type StyleId } from "../../../card/spec.js";
import { copy } from "../../../content/copy.js";
import { call, type CardView } from "../api.js";
import { usePoll } from "../hooks.js";
import { CardCanvas } from "./CardCanvas.js";
import { Checked } from "./Checked.js";
import { Panel, Pill, PillLink, Trouble, Waiting } from "./parts.js";
import { OpeningRose } from "./Rose.js";
import { Share } from "./Share.js";

const settled = (card: CardView) => card.status === "failed" || (card.status !== "making" && card.painted === card.spec?.style);

function Steps({ card }: { card: CardView }) {
  const rows = [
    ...(card.family ? [] : [["city", copy.card.steps.city(card.city)] as const]),
    ["weather", copy.card.steps.weather] as const, ["greeting", copy.card.steps.greeting] as const, ["paint", copy.card.steps.paint] as const,
  ];
  return (
    <ol className="steps">
      {rows.map(([name, text]) => {
        const ms = card.steps[name];
        return <li key={name} className={ms === undefined ? "" : "done"}><span>{text}</span><span className="data">{ms === undefined ? "" : copy.card.ms(ms)}</span></li>;
      })}
    </ol>
  );
}

function StatusLine({ card }: { card: CardView }) {
  if (card.status === "sent") return <p>{copy.today.sent(card.sentAt ?? "")}</p>;
  if (card.status === "skipped") return <p>{copy.today.skipped}</p>;
  return card.madeAt ? <p>{copy.today.made(card.madeAt)}</p> : null;
}

/** One card: being made, then playing, with everything a person can do to it. */
export function CardStage({ id, token = null, mode, onRemake }: { id: string; token?: string | null; mode: "visitor" | "sender"; onRemake?: () => void }) {
  const query = token ? `?k=${encodeURIComponent(token)}` : "";
  const { result, set } = usePoll<CardView>(`/api/cards/${id}${query}`, settled, 500);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [asking, setAsking] = useState(false);
  const [choosing, setChoosing] = useState(mode === "visitor");
  const [wanted, setWanted] = useState<StyleId | null>(null);
  const [problem, setProblem] = useState<string | null>(null);

  const made = result?.ok && result.data.status !== "making" && result.data.painted !== null;
  useEffect(() => { if (made) window.dispatchEvent(new Event("card-made")); }, [made]);

  if (!result) return <Waiting />;
  if (!result.ok) {
    const gone = result.status === 404;
    return <Trouble action={<PillLink href="/">{gone ? copy.card.goHome : copy.site.home}</PillLink>}>{gone ? copy.card.gone : copy.home.errors.down}</Trouble>;
  }
  const card = result.data;
  const { spec } = card;
  if (!spec) {
    if (card.status === "failed") return <Trouble action={onRemake ? <Pill onClick={onRemake}>{copy.today.makeNow}</Pill> : <PillLink href="/">{copy.card.goHome}</PillLink>}>{mode === "sender" ? copy.today.cardFailed : copy.home.errors.down}</Trouble>;
    return <Panel className="centre"><OpeningRose size={170} /><p className="big" role="status">{copy.card.making(card.calledName)}</p><Steps card={card} /></Panel>;
  }

  const restyle = async (style: StyleId) => {
    setWanted(style);
    setProblem(null);
    const next = await call<CardView>(`/api/cards/${id}/style${query}`, { json: { style } });
    setWanted((now) => (now === style ? null : now));
    if (next.ok) set(next.data);
    else setProblem(next.status === 429 ? copy.home.errors.limit : copy.home.errors.down);
  };
  const mark = async (status: "ready" | "sent" | "skipped") => {
    const next = await call<CardView>(`/api/cards/${id}/mark${query}`, { json: { status } });
    if (next.ok) { set(next.data); setAsking(false); } else setProblem(copy.home.errors.down);
  };
  /** A finished share marks the card by itself, and sending it again moves the time. Otherwise only the sender knows, so ask. */
  const shared = (done: boolean) => {
    if (done) void mark("sent");
    else if (card.status !== "sent") setAsking(true);
  };
  const shown = wanted ? { ...spec, style: wanted } : spec;
  const live: CardView = wanted ? { ...card, spec: shown, painted: null } : card;
  const sender = mode === "sender" && card.family;

  return (
    <div className="two">
      <div className="card-frame"><CardCanvas spec={shown} canvasRef={canvas} /></div>
      <div className="stage-side">
        <Panel className="centre">
          {sender ? <StatusLine card={card} /> : null}
          {card.steps.paint === undefined && card.status === "making" ? <Steps card={card} /> : null}
          <div className="stack-gap">
            <Share card={live} token={token} canvas={canvas} label={sender ? copy.today.send(card.calledName) : copy.card.send} {...(sender ? { onShared: shared } : {})} />
            {asking && card.status !== "sent" ? (
              <div role="status"><p className="big">{copy.today.didYouSend}</p><div className="row"><Pill onClick={() => void mark("sent")}>{copy.today.yesSent}</Pill><Pill kind="quiet" onClick={() => { setAsking(false); }}>{copy.today.notYet}</Pill></div></div>
            ) : null}
            {sender ? (
              <div className="row">
                {choosing ? null : <Pill kind="quiet" onClick={() => { setChoosing(true); }}>{copy.today.changeStyle}</Pill>}
                {card.status === "ready" ? <Pill kind="quiet" onClick={() => void mark("skipped")}>{copy.today.skip}</Pill> : null}
                {card.status === "sent" ? <Pill kind="quiet" onClick={() => void mark("ready")}>{copy.today.notSent}</Pill> : null}
              </div>
            ) : null}
            {choosing ? (
              <div className="chips" role="group" aria-label={copy.card.stylesLabel}>
                {styleIds.map((style) => <button key={style} type="button" className="chip" aria-pressed={shown.style === style} onClick={() => void restyle(style)}>{copy.styles.names[style]}</button>)}
              </div>
            ) : null}
            {problem ? <p className="error" role="alert">{problem}</p> : null}
            {mode === "visitor" && !card.family ? <a className="touch big" href="/reply/sample/b">{copy.card.hearReply}</a> : null}
          </div>
        </Panel>
        <Checked card={card} />
      </div>
    </div>
  );
}
