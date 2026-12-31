import { useMemo } from "react";
import { styleIds, type CardSpec, type Headline } from "../../../../card/spec.js";
import { copy } from "../../../../content/copy.js";
import { sampleCard } from "../../sample.js";
import { CardCanvas } from "../../ui/CardCanvas.js";
import { Gold, Panel, PillLink } from "../../ui/parts.js";
import { Garland } from "../../ui/Rose.js";

const occasions: readonly Headline[] = ["Happy Sunday", "Happy New Week", "Happy New Month", "Happy New Year", "Happy Birthday"];
const occasionStyle = ["royal-blessing", "golden-sunrise", "butterfly-meadow", "blue-peace", "rose-garden"] as const;

const Wall = ({ cards }: { cards: { name: string; spec: CardSpec }[] }) => (
  <ul className="wall">
    {cards.map(({ name, spec }) => (
      <li key={spec.id}><div className="card-frame"><CardCanvas spec={spec} /><h2 className="tile-name">{name}</h2></div>
        <div className="row under"><PillLink href={`/?style=${spec.style}`}>{copy.styles.makeThis}</PillLink></div></li>
    ))}
  </ul>
);

export function Styles() {
  const six = useMemo(() => styleIds.map((id, i) => ({ name: copy.styles.names[id], spec: sampleCard(id, i + 6) })), []);
  const five = useMemo(() => occasions.map((headline, i) => ({ name: headline, spec: sampleCard(occasionStyle[i] ?? "rose-garden", i + 12, headline) })), []);
  return (
    <>
      <Gold level={2}>{copy.titles.styles}</Gold>
      <Wall cards={six} />
      <Garland />
      <Panel className="slim"><p className="panel-title flat">{copy.styles.occasions}</p></Panel>
      <Wall cards={five} />
    </>
  );
}
