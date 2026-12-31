import { copy } from "../../../../content/copy.js";
import type { Proof as ProofData, ProofFact } from "../../api.js";
import { useLoad } from "../../hooks.js";
import { Status } from "../../ui/Checked.js";
import { Gold, Panel, Trouble, Waiting } from "../../ui/parts.js";

const text = copy.proof;
const time = (iso: string) => `${new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", second: "2-digit", timeZone: "UTC" })} UTC`;

function Table({ columns, rows }: { columns: readonly string[]; rows: { key: string; cells: React.ReactNode[] }[] }) {
  return (
    <table className="stack">
      <thead><tr>{columns.map((name) => <th key={name} scope="col">{name}</th>)}</tr></thead>
      <tbody>{rows.map((row) => <tr key={row.key}>{row.cells.map((cell, i) => <td key={i} data-label={columns[i]}>{cell}</td>)}</tr>)}</tbody>
    </table>
  );
}

const factRows = (facts: ProofFact[]) => facts.map((f, i) => ({
  key: `${f.run}-${f.kind}-${i}`,
  cells: [time(f.at), `${copy.card.checked.labels[f.kind]}, ${f.person === null ? text.kind[f.runKind] : `${text.person(f.person)}, ${text.kind[f.runKind]}`}`, f.source, <Status key="s" status={f.status} />, f.latencyMs === null ? null : copy.card.ms(f.latencyMs), f.note],
}));

export function Proof() {
  const { result } = useLoad<ProofData>("/api/proof");
  if (!result) return <Waiting />;
  if (!result.ok) return <Trouble>{copy.home.errors.down}</Trouble>;
  const { scheduled, facts, failures, calls, egress, egressLive, commit } = result.data;
  const facts_ = <Panel className="wide" title={text.runs}><Table columns={text.runColumns} rows={factRows(facts)} /></Panel>;
  return (
    <>
      <Gold level={2}>{copy.titles.proof}</Gold>
      <Panel><p className="big">{text.top}</p></Panel>
      {failures.length > 0 ? <Panel className="wide" title={text.failures}><Table columns={text.runColumns} rows={factRows(failures)} /></Panel> : null}
      <Panel className="wide" title={text.lastRun}>
        {scheduled.length === 0 ? <p className="centre">{facts.length === 0 ? text.empty : text.noScheduled}</p> : (
          <Table columns={text.scheduledColumns} rows={scheduled.map((run) => ({ key: run.startedAt, cells: [
            time(run.startedAt), run.woke === null ? text.woke.unknown : run.woke ? text.woke.yes : text.woke.no,
            run.endedAt ? text.seconds(Math.round((Date.parse(run.endedAt) - Date.parse(run.startedAt)) / 100) / 10) : null, run.exitCode, run.cards, run.note] }))} />
        )}
      </Panel>
      {facts.length > 0 ? facts_ : null}
      {calls.length > 0 ? <Panel className="wide" title={text.calls}><Table columns={text.callColumns} rows={calls.map((c, i) => ({ key: `${c.at}-${i}`, cells: [time(c.at), c.connector, c.path, c.status, c.ms] }))} /></Panel> : null}
      <Panel className="wide" title={text.egress}>
        <ul className="data">{egress.map((rule, i) => <li key={i}>{`${rule.action ?? text.allow} ${rule.domain ?? rule.include ?? ""}`}</li>)}</ul>
        {egressLive ? null : <p>{text.egressFile}</p>}<p>{text.egressRest}</p><p>{text.where}</p>{commit ? <p className="data small">{text.commit(commit)}</p> : null}
      </Panel>
    </>
  );
}
