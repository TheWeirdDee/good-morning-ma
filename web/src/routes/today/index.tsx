import { useState } from "react";
import { copy } from "../../../../content/copy.js";
import { call, type CardView, type Today as TodayData } from "../../api.js";
import { useLoad } from "../../hooks.js";
import { CardStage } from "../../ui/CardStage.js";
import { Gold, Panel, Pill, PillLink, Trouble, Waiting } from "../../ui/parts.js";

export function Today() {
  const { result, reload } = useLoad<TodayData>("/api/owner/today");
  const [making, setMaking] = useState<string | null>(null);
  const [problem, setProblem] = useState(false);
  if (!result) return <Waiting />;
  if (!result.ok) return <Trouble>{copy.home.errors.down}</Trouble>;
  const { people, wakeTime, failure } = result.data;

  const make = async (id: string) => {
    setMaking(id);
    const got = await call<CardView>(`/api/owner/people/${id}/card`, { method: "POST" });
    setProblem(!got.ok);
    setMaking(null);
    reload();
  };
  const missing = people.filter((p) => !p.card || p.card.status === "failed");
  const sorted = [...people].sort((a, b) => (b.card?.madeAt ?? "").localeCompare(a.card?.madeAt ?? ""));
  return (
    <>
      <Gold level={2}>{copy.titles.today}</Gold>
      {failure !== null ? (
        <Panel className="alert centre"><div className="stack-gap"><p className="big" role="alert">{copy.today.runFailed(failure)}</p>
          {missing.length ? <Pill disabled={making !== null} onClick={() => { void Promise.all(missing.map((p) => make(p.person.id))); }}>{copy.today.makeNow}</Pill> : null}</div></Panel>
      ) : null}
      {problem ? <Trouble>{copy.home.errors.down}</Trouble> : null}
      {people.length === 0 ? <Panel className="centre"><p className="big">{copy.today.noPeople}</p><PillLink href="/people/new">{copy.people.add}</PillLink></Panel> : null}
      {sorted.map(({ person, card }) => (
        <section key={person.id} className="morning">
          <Gold level={2} as="h2">{person.calledName}</Gold>
          {making === person.id ? <Waiting>{copy.today.making}</Waiting>
            : card ? <CardStage key={card.id} id={card.id} mode="sender" onRemake={() => void make(person.id)} />
              : <Panel className="centre"><p className="big">{copy.today.empty(wakeTime)}</p><Pill onClick={() => void make(person.id)}>{copy.today.makeNow}</Pill></Panel>}
        </section>
      ))}
    </>
  );
}
