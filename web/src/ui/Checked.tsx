import type { Fact } from "../../../card/spec.js";
import { copy } from "../../../content/copy.js";
import type { CardView } from "../api.js";
import { useMedia } from "../hooks.js";

const words = copy.card.checked;

function say(fact: Fact, card: CardView): string {
  if (fact.kind === "weather") {
    if (fact.status === "failed") return words.weatherFailed;
    return words.weather(fact.line?.split(": ").slice(1).join(": ") ?? "", card.weatherAt ?? "", fact.latencyMs ?? 0);
  }
  if (fact.kind === "greeting") return fact.status === "checked" ? words.greeting : words.greetingFallback;
  if (fact.kind === "verse") return words.verse(fact.line ?? "");
  if (fact.status === "failed") return words.otherFailed(fact.note ?? "");
  if (fact.status === "none") return words.noneToday;
  if (fact.kind === "date") return `${fact.line ?? ""}, ${card.timezone}`;
  return `${fact.line ?? ""} (${fact.source})`;
}

export const Status = ({ status }: { status: Fact["status"] }) => <span className={`status status-${status}`}>{words.status[status]}</span>;

export function Checked({ card }: { card: CardView }) {
  const wide = useMedia("(min-width: 900px)");
  return (
    <details className="panel checked" open={wide}>
      <summary>{copy.card.checkedTitle}</summary>
      <div>
        <table className="stack"><tbody>
          {card.facts.filter((f) => f.status !== "off").map((f) => <tr key={f.kind}><th scope="row">{words.labels[f.kind]}</th><td>{say(f, card)}</td><td><Status status={f.status} /></td></tr>)}
        </tbody></table>
      </div>
    </details>
  );
}
