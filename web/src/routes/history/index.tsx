import { useState } from "react";
import { copy } from "../../../../content/copy.js";
import { cardFile, type CardView } from "../../api.js";
import { useLoad } from "../../hooks.js";
import { Gold, Panel, Pill, Trouble, Waiting } from "../../ui/parts.js";

interface Kept { id: string; calledName: string; cards: CardView[] }

function Month({ person }: { person: Kept }) {
  const months = [...new Set(person.cards.map((card) => card.day.slice(0, 7)))].sort((a, b) => a.localeCompare(b));
  const [at, setAt] = useState(months.length - 1);
  const month = months[at];
  if (!month) return <p className="big centre">{copy.history.empty}</p>;
  const [year = 0, number = 1] = month.split("-").map(Number);
  const days = new Date(Date.UTC(year, number, 0)).getUTCDate();
  return (
    <>
      <div className="row">
        {months.length > 1 ? <Pill kind="quiet" disabled={at === 0} onClick={() => { setAt(at - 1); }}>{copy.history.earlier}</Pill> : null}
        <strong className="big">{`${copy.people.months[number - 1] ?? ""} ${year}`}</strong>
        {months.length > 1 ? <Pill kind="quiet" disabled={at === months.length - 1} onClick={() => { setAt(at + 1); }}>{copy.history.later}</Pill> : null}
      </div>
      <ol className="month">
        {Array.from({ length: days }, (_, i) => {
          const card = person.cards.find((one) => one.day === `${month}-${String(i + 1).padStart(2, "0")}`);
          return (
            <li key={i} className={`cell ${card ? "" : "empty"}`}>
              {card ? (
                <a href={`/c/${card.id}`}>
                  <b className="data">{i + 1}</b>
                  {card.painted ? <img src={cardFile(card, card.painted, "card.png", null)} alt="" loading="lazy" /> : null}
                  {card.spec ? <><span>{copy.styles.names[card.spec.style]}</span><span>{card.spec.verse?.reference ?? card.spec.verse?.text}</span></> : null}
                  <b>{copy.history.status[card.status]}</b>
                </a>
              ) : <b className="data">{i + 1}</b>}
            </li>
          );
        })}
      </ol>
    </>
  );
}

export function History() {
  const { result } = useLoad<Kept[]>("/api/owner/history");
  if (!result) return <Waiting />;
  if (!result.ok) return <Trouble>{copy.home.errors.down}</Trouble>;
  return (
    <>
      <Gold level={2}>{copy.titles.history}</Gold>
      {result.data.length === 0 ? <Panel className="centre"><p className="big">{copy.history.empty}</p></Panel> : null}
      {result.data.map((person) => <Panel key={person.id} className="wide" title={person.calledName}><Month person={person} /></Panel>)}
    </>
  );
}
