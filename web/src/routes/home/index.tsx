import { useMemo, useState, type FormEvent } from "react";
import { isStyleId, styleIds, type StyleId } from "../../../../card/spec.js";
import { copy } from "../../../../content/copy.js";
import { call, type Place } from "../../api.js";
import { go } from "../../router.js";
import { sampleCard } from "../../sample.js";
import { CardCanvas } from "../../ui/CardCanvas.js";
import { CityPick } from "../../ui/CityPick.js";
import { Gold, Panel, Pill, PillLink, Trouble } from "../../ui/parts.js";
import { Garland } from "../../ui/Rose.js";

const text = copy.home;
type Problem = keyof typeof text.errors;
const problemOf: Record<string, Problem> = { name: "name", city: "cityNotFound", limit: "limit" };

export function Home() {
  const [name, setName] = useState("");
  const [city, setCity] = useState("");
  const [style, setStyle] = useState<StyleId | null>(() => {
    const asked = new URLSearchParams(window.location.search).get("style") ?? "";
    return isStyleId(asked) ? asked : null;
  });
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<Problem | null>(null);
  const [places, setPlaces] = useState<Place[] | null>(null);
  const wall = useMemo(() => styleIds.map((id, i) => ({ id, spec: sampleCard(id, i) })), []);

  const make = async (place: Place | null) => {
    setBusy(true);
    setProblem(null);
    // An untouched form makes the card its placeholders describe.
    const got = await call<{ id?: string; pick?: Place[] }>("/api/cards", { json: { name: name.trim() || text.namePlaceholder, city: city.trim() || text.cityPlaceholder, place, style } });
    setBusy(false);
    if (!got.ok) { setPlaces(null); setProblem(city.trim().length === 1 ? "cityNotFound" : (problemOf[got.error] ?? "down")); return; }
    if (got.data.id) go(`/c/${got.data.id}`);
    else setPlaces(got.data.pick ?? null);
  };
  const submit = (event: FormEvent) => { event.preventDefault(); void make(null); };

  return (
    <>
      <Gold>{copy.site.name}</Gold>
      <Panel>
        <p className="lede">{copy.site.oneLine}</p>
        <form className="fields" onSubmit={submit} noValidate>
          <label>{text.nameLabel}
            <input value={name} onChange={(e) => { setName(e.target.value); }} placeholder={text.namePlaceholder} autoComplete="off" aria-invalid={problem === "name"} aria-describedby={problem === "name" ? "problem" : undefined} />
          </label>
          <label>{text.cityLabel}
            <input value={city} onChange={(e) => { setCity(e.target.value); setPlaces(null); }} placeholder={text.cityPlaceholder} autoComplete="address-level2" maxLength={60} aria-invalid={problem === "cityNotFound"} aria-describedby={problem === "cityNotFound" ? "problem" : undefined} />
          </label>
          {style ? <p className="row"><b>{text.chosenStyle(copy.styles.names[style])}</b><Pill kind="quiet" onClick={() => { setStyle(null); }}>{text.anyStyle}</Pill></p> : null}
          {problem && problem !== "down" ? <p className="error" id="problem" role="alert">{text.errors[problem]}</p> : null}
          {places ? <CityPick places={places} busy={busy} onPick={(place) => void make(place)} /> : <Pill type="submit" disabled={busy}>{text.submit}</Pill>}
        </form>
      </Panel>
      {problem === "down" ? <Trouble>{text.errors.down}</Trouble> : null}
      <Garland />
      <Panel className="slim"><h2 className="panel-title flat">{text.wall}</h2></Panel>
      <ul className="wall">
        {wall.map(({ id, spec }) => (
          <li key={id}><button type="button" className="tile" aria-pressed={style === id} onClick={() => { setStyle(style === id ? null : id); }}>
            <CardCanvas spec={spec} /><span className="tile-name">{copy.styles.names[id]}</span>
          </button></li>
        ))}
      </ul>
      <Garland />
      <Panel>
        <div className="stack-gap centre">
          <PillLink href="/reply/sample/b">{text.linkReply}</PillLink>
          <ul className="links"><li><a href="/proof">{text.linkProof}</a></li><li><a href="/styles">{text.linkStyles}</a></li></ul>
        </div>
      </Panel>
    </>
  );
}
