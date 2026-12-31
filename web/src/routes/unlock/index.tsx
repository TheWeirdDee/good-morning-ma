import { useState, type FormEvent } from "react";
import { copy } from "../../../../content/copy.js";
import { call } from "../../api.js";
import { go } from "../../router.js";
import { Gold, Panel, Pill } from "../../ui/parts.js";

export function Unlock() {
  const [key, setKey] = useState("");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    const got = await call("/api/owner/unlock", { json: { key } });
    setBusy(false);
    if (got.ok) go("/today");
    else setProblem(got.status === 429 ? copy.unlock.locked : got.status === 401 ? copy.unlock.wrong : copy.home.errors.down);
  };
  return (
    <>
      <Gold level={2}>{copy.titles.unlock}</Gold>
      <Panel>
        <form className="fields" onSubmit={(event) => void submit(event)}>
          <label>{copy.unlock.label}<input type="password" autoComplete="current-password" value={key} onChange={(e) => { setKey(e.target.value); }} aria-invalid={problem !== null} aria-describedby="problem" /></label>
          <p className={problem ? "error" : "visually-hidden"} id="problem" role="alert">{problem}</p>
          <Pill type="submit" disabled={busy}>{copy.unlock.submit}</Pill>
        </form>
      </Panel>
    </>
  );
}
