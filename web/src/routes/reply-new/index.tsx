import { useEffect, useRef, useState } from "react";
import { copy } from "../../../../content/copy.js";
import { call, type CardView, type Recipient } from "../../api.js";
import { useLoad } from "../../hooks.js";
import { go } from "../../router.js";
import { Gold, Panel, Pill, PillLink, Trouble, Waiting } from "../../ui/parts.js";

const MOST_BYTES = 32 * 1024 * 1024;
const text = copy.reply;

/** Records from the microphone, for a note playing on another phone. */
function useRecorder(onDone: (sound: Blob) => void) {
  const recorder = useRef<MediaRecorder | null>(null);
  const [state, setState] = useState<"idle" | "recording" | "refused">("idle");
  useEffect(() => () => { recorder.current?.stream.getTracks().forEach((track) => { track.stop(); }); }, []);
  const toggle = async () => {
    if (state === "recording") { recorder.current?.stop(); return; }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const next = new MediaRecorder(stream);
      const parts: Blob[] = [];
      next.ondataavailable = (event) => { parts.push(event.data); };
      next.onstop = () => { stream.getTracks().forEach((track) => { track.stop(); }); setState("idle"); onDone(new Blob(parts, { type: next.mimeType })); };
      next.start();
      recorder.current = next;
      setState("recording");
    } catch { setState("refused"); }
  };
  return { state, toggle };
}

export function ReplyNew() {
  const { result } = useLoad<{ person: Recipient; last: CardView | null }[]>("/api/owner/people");
  const shared = new URLSearchParams(window.location.search).get("shared");
  const [picked, setPicked] = useState<string | null>(null);
  const [sound, setSound] = useState<Blob | null>(null);
  const [knows, setKnows] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const take = (next: Blob) => { const big = next.size > MOST_BYTES; setProblem(big ? text.tooLong : null); setSound(big ? null : next); };
  const recorder = useRecorder(take);
  const recording = recorder.state === "recording";

  if (!result) return <Waiting />;
  if (!result.ok) return <Trouble>{copy.home.errors.down}</Trouble>;
  const people = result.data;
  if (people.length === 0) return <Panel className="centre"><p className="big">{copy.today.noPeople}</p><PillLink href="/people/new">{copy.people.add}</PillLink></Panel>;
  const person = picked ?? (people.length === 1 ? people[0]?.person.id : undefined) ?? null;

  const send = async () => {
    if (!person) return;
    setBusy(true);
    setProblem(null);
    const query = new URLSearchParams({ person, consent: "yes", ...(shared && !sound ? { shared } : {}) });
    const got = await call<{ id: string }>(`/api/replies?${query}`, { method: "POST", ...(sound ? { body: sound } : {}) });
    setBusy(false);
    if (got.ok) go(`/reply/${got.data.id}`);
    else setProblem(got.status === 413 ? text.notSound : copy.home.errors.down);
  };
  return (
    <>
      <Gold level={2}>{copy.titles.replyNew}</Gold>
      <Panel>
        <div className="fields">
          <fieldset className="chips-box"><legend>{text.pick}</legend>
            <div className="chips">{people.map((p) => <button key={p.person.id} type="button" className="chip" aria-pressed={person === p.person.id} onClick={() => { setPicked(p.person.id); }}>{p.person.calledName}</button>)}</div>
          </fieldset>
          <label>{text.add}<input type="file" accept="audio/*,.opus,.ogg,.m4a,.mp3,.wav,.aac" disabled={recording} onChange={(e) => { const file = e.target.files?.[0]; if (file) take(file); }} /></label>
          <Pill kind={recording ? "main" : "quiet"} aria-pressed={recording} onClick={() => void recorder.toggle()}>{recording ? text.recording : text.record}</Pill>
          {recorder.state === "refused" ? <p className="error" role="alert">{text.noMicrophone}</p> : null}
          {(sound || shared) && !recording ? <p className="good" role="status">{text.ready}</p> : null}
          <label className="check"><input type="checkbox" checked={knows} onChange={(e) => { setKnows(e.target.checked); }} />{text.consent}</label>
          {problem ? <p className="error" role="alert">{problem}</p> : null}
          <Pill disabled={busy || recording || !person || !knows || !(sound || shared)} onClick={() => void send()}>{text.listen}</Pill>
        </div>
      </Panel>
    </>
  );
}
