import { useEffect, useMemo, useState, type FormEvent } from "react";
import type { StyleId } from "../../../card/spec.js";
import { copy } from "../../../content/copy.js";
import { proverbs } from "../../../content/proverbs.js";
import { blessings, kjv } from "../../../content/verses.js";
import { recipientInput, type Recipient } from "../../../server/db/schema.js";
import { call, type Place } from "../api.js";
import { go } from "../router.js";
import { sampleCard } from "../sample.js";
import { CardCanvas } from "./CardCanvas.js";
import { CityPick, placeName } from "./CityPick.js";
import { Panel, Pill } from "./parts.js";

const text = copy.people;
const flowerStyle: Record<Recipient["flower"], StyleId> = {
  rose: "rose-garden", sunflower: "butterfly-meadow", daisy: "butterfly-meadow", lily: "blue-peace", pansy: "morning-tea", other: "golden-sunrise",
};
const verses = { kjv, proverbs, blessing: blessings };
type Choice<T extends string> = Readonly<Record<T, string>>;
interface When { day: number; month: number }

function Pick<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: Choice<T>; onChange: (value: T) => void }) {
  const keys = Object.keys(options).filter((key): key is T => key in options);
  return (
    <label>{label}
      <select value={value} onChange={(e) => { const next = keys.find((key) => key === e.target.value); if (next !== undefined) onChange(next); }}>
        {keys.map((key) => <option key={key} value={key}>{options[key]}</option>)}
      </select>
    </label>
  );
}

function DayMonth({ value, onChange, invalid }: { value: When; onChange: (value: When) => void; invalid: boolean }) {
  return (
    <>
      <label className="narrow">{text.fields.birthdayDay}
        <select value={value.day} aria-invalid={invalid} onChange={(e) => { onChange({ ...value, day: Number(e.target.value) }); }}>{Array.from({ length: 31 }, (_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}</select>
      </label>
      <label>{text.fields.birthdayMonth}
        <select value={value.month} aria-invalid={invalid} onChange={(e) => { onChange({ ...value, month: Number(e.target.value) }); }}>{text.months.map((name, i) => <option key={name} value={i + 1}>{name}</option>)}</select>
      </label>
    </>
  );
}

export function PersonForm({ person }: { person: Recipient | null }) {
  const [calledName, setCalledName] = useState(person?.calledName ?? "");
  const [city, setCity] = useState<Place | null>(person?.city ?? null);
  const [cityText, setCityText] = useState(person?.city.name ?? "");
  const [places, setPlaces] = useState<Place[] | null>(null);
  const [cityProblem, setCityProblem] = useState<string | null>(null);
  const [signOff, setSignOff] = useState(person?.signOff ?? "");
  const [club, setClub] = useState(person?.club ?? "");
  const [flower, setFlower] = useState<Recipient["flower"]>(person?.flower ?? "rose");
  const [verseList, setVerseList] = useState<Recipient["verseList"]>(person?.verseList ?? "kjv");
  const [speaks, setSpeaks] = useState<Recipient["speaks"]>(person?.speaks ?? "en");
  const [phone, setPhone] = useState(person?.phone ?? "");
  const [born, setBorn] = useState<When | null>(person?.born ?? null);
  const [birthdays, setBirthdays] = useState(person?.birthdays ?? []);
  const [bad, setBad] = useState<ReadonlySet<string>>(new Set());
  const [state, setState] = useState<"idle" | "busy" | "saved" | "down">("idle");
  const [removing, setRemoving] = useState(false);
  const [previewed, setPreviewed] = useState({ calledName, signOff, flower, verseList });

  // The preview waits for a pause in the typing.
  useEffect(() => {
    const timer = setTimeout(() => { setPreviewed({ calledName, signOff, flower, verseList }); }, 350);
    return () => { clearTimeout(timer); };
  }, [calledName, signOff, flower, verseList]);
  const preview = useMemo(() => {
    const base = sampleCard(flowerStyle[previewed.flower], 0);
    return { ...base, calledName: previewed.calledName.trim().slice(0, 24) || text.placeholders.calledName, signOff: previewed.signOff.trim().slice(0, 60) || text.placeholders.signOff, verse: verses[previewed.verseList][0] ?? null };
  }, [previewed]);

  const find = async (): Promise<Place | null> => {
    setCityProblem(null);
    const got = await call<{ places: Place[] }>(`/api/owner/cities?q=${encodeURIComponent(cityText.trim())}`);
    if (!got.ok) { setCityProblem(got.status === 404 ? copy.home.errors.cityNotFound : copy.home.errors.down); return null; }
    const [only] = got.data.places;
    if (got.data.places.length === 1 && only) { setCity(only); setCityText(only.name); setPlaces(null); return only; }
    setPlaces(got.data.places);
    return null;
  };

  const save = async (event: FormEvent) => {
    event.preventDefault();
    const home = city ?? (await find());
    const parsed = recipientInput.safeParse({ calledName, city: home, signOff: signOff.trim() || text.placeholders.signOff, club: club.trim() || null, flower, verseList, speaks, phone: phone.trim() || null, born, birthdays });
    if (!parsed.success) { setBad(new Set(parsed.error.issues.map((issue) => issue.path.slice(0, issue.path[0] === "birthdays" ? 2 : 1).join(".")))); setState("idle"); return; }
    setBad(new Set());
    setState("busy");
    const got = await call<{ id: string }>(person ? `/api/owner/people/${person.id}` : "/api/owner/people", { method: person ? "PUT" : "POST", json: parsed.data });
    if (!got.ok) { setState("down"); return; }
    if (person) setState("saved");
    else go(`/people/${got.data.id}?saved=1`);
  };
  const remove = async () => {
    if (!person) return;
    const got = await call(`/api/owner/people/${person.id}`, { method: "DELETE" });
    if (got.ok) go("/people");
    else setState("down");
  };
  const saved = state === "saved" || (state === "idle" && bad.size === 0 && new URLSearchParams(window.location.search).has("saved"));

  return (
    <div className="two">
      <Panel>
        <form className="fields" onSubmit={(event) => void save(event)} noValidate>
          <label>{text.fields.calledName}<input value={calledName} maxLength={24} placeholder={text.placeholders.calledName} aria-invalid={bad.has("calledName")} onChange={(e) => { setCalledName(e.target.value); }} /></label>
          <div className="inline">
            <label>{text.fields.city}<input value={cityText} maxLength={60} aria-invalid={bad.has("city") || cityProblem !== null} onChange={(e) => { setCityText(e.target.value); setCity(null); setPlaces(null); }} /></label>
            {city ? null : <Pill kind="quiet" disabled={cityText.trim().length < 2} onClick={() => void find()}>{text.findCity}</Pill>}
          </div>
          {city ? <p className="good">{placeName(city)}</p> : null}
          {places ? <CityPick places={places} onPick={(p) => { setCity(p); setCityText(p.name); setPlaces(null); }} /> : null}
          {cityProblem ? <p className="error" role="alert">{cityProblem}</p> : null}
          <label>{text.fields.signOff}<input value={signOff} maxLength={60} placeholder={text.placeholders.signOff} aria-invalid={bad.has("signOff")} onChange={(e) => { setSignOff(e.target.value); }} /></label>
          <label>{text.fields.club}<input value={club} maxLength={60} aria-invalid={bad.has("club")} onChange={(e) => { setClub(e.target.value); }} /></label>
          <Pick label={text.fields.flower} value={flower} options={text.flowers} onChange={setFlower} />
          <Pick label={text.fields.verseList} value={verseList} options={text.verseLists} onChange={setVerseList} />
          <Pick label={text.fields.speaks} value={speaks} options={text.languages} onChange={setSpeaks} />
          <label>{text.fields.phone}<input type="tel" autoComplete="off" value={phone} aria-invalid={bad.has("phone")} aria-describedby="phone-hint" onChange={(e) => { setPhone(e.target.value); }} /><span className="small" id="phone-hint">{text.phoneHint}</span></label>
          <fieldset><legend>{text.hers}</legend>
            <div className="inline">{born ? <><DayMonth value={born} onChange={setBorn} invalid={bad.has("born")} /><Pill kind="quiet" onClick={() => { setBorn(null); }}>{text.remove}</Pill></> : <><span>{text.noBirthday}</span><Pill kind="quiet" onClick={() => { setBorn({ day: 1, month: 1 }); }}>{text.addBirthday}</Pill></>}</div>
          </fieldset>
          <fieldset><legend>{text.fields.birthdays}</legend>
            {birthdays.map((row, i) => {
              const change = (next: Partial<typeof row>) => { setBirthdays(birthdays.map((old, at) => (at === i ? { ...old, ...next } : old))); };
              return (
                <div className="inline birthday" key={i}>
                  <label>{text.fields.birthdayName}<input value={row.name} maxLength={24} aria-invalid={bad.has(`birthdays.${i}`)} onChange={(e) => { change({ name: e.target.value }); }} /></label>
                  <DayMonth value={row} onChange={change} invalid={bad.has(`birthdays.${i}`)} />
                  <Pill kind="quiet" aria-label={text.dropBirthday(row.name)} onClick={() => { setBirthdays(birthdays.filter((_, at) => at !== i)); }}>{text.remove}</Pill>
                </div>
              );
            })}
            <Pill kind="quiet" onClick={() => { setBirthdays([...birthdays, { name: "", day: 1, month: 1 }]); }}>{text.addBirthday}</Pill>
          </fieldset>
          {bad.size > 0 ? <p className="error" role="alert">{text.problem}</p> : null}
          {state === "down" ? <p className="error" role="alert">{copy.home.errors.down}</p> : null}
          <Pill type="submit" disabled={state === "busy"}>{text.save}</Pill>
          {saved ? <p className="good" role="status">{text.saved}</p> : null}
        </form>
        {person ? (
          <div className="remove row">
            {removing ? <><p className="big">{text.removeAsk(person.calledName)}</p><Pill onClick={() => void remove()}>{text.remove}</Pill><Pill kind="quiet" onClick={() => { setRemoving(false); }}>{text.keep}</Pill></> : <Pill kind="quiet" onClick={() => { setRemoving(true); }}>{text.remove}</Pill>}
          </div>
        ) : null}
      </Panel>
      <div className="sticky stage-side"><Panel className="slim"><h2 className="panel-title flat">{text.preview}</h2></Panel><div className="card-frame"><CardCanvas spec={preview} /></div></div>
    </div>
  );
}
