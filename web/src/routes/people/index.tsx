import { copy } from "../../../../content/copy.js";
import { cardFile, type CardView, type Recipient } from "../../api.js";
import { useLoad } from "../../hooks.js";
import { placeName } from "../../ui/CityPick.js";
import { Gold, Panel, PillLink, Trouble, Waiting } from "../../ui/parts.js";

export function People() {
  const { result } = useLoad<{ person: Recipient; last: CardView | null }[]>("/api/owner/people");
  if (!result) return <Waiting />;
  if (!result.ok) return <Trouble>{copy.home.errors.down}</Trouble>;
  return (
    <>
      <Gold level={2}>{copy.titles.people}</Gold>
      <Panel>
        <div className="stack-gap">
          {result.data.length === 0 ? <p className="big centre">{copy.today.noPeople}</p> : (
            <ul className="people">
              {result.data.map(({ person, last }) => (
                <li key={person.id}><a className="person" href={`/people/${person.id}`}>
                  {last?.painted ? <img src={cardFile(last, last.painted, "card.png", null)} alt="" loading="lazy" /> : <span className="no-card">{copy.people.noCard}</span>}
                  <span><strong>{person.calledName}</strong>{placeName(person.city)}</span>
                </a></li>
              ))}
            </ul>
          )}
          <div className="row"><PillLink href="/people/new">{copy.people.add}</PillLink></div>
        </div>
      </Panel>
    </>
  );
}
