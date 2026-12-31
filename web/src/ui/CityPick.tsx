import { copy } from "../../../content/copy.js";
import type { Place } from "../api.js";
import { Pill } from "./parts.js";

export const placeName = (p: Place) => [p.name, p.admin1, p.country].filter((part, i, all) => part && all.indexOf(part) === i).join(", ");

export function CityPick({ places, onPick, busy = false }: { places: Place[]; onPick: (place: Place) => void; busy?: boolean }) {
  return (
    <fieldset className="choices"><legend>{copy.home.pickCity}</legend>
      {places.slice(0, 5).map((p) => <Pill key={`${p.lat},${p.lon}`} kind="quiet" disabled={busy} onClick={() => { onPick(p); }}>{placeName(p)}</Pill>)}
    </fieldset>
  );
}
