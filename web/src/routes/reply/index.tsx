import { useState } from "react";
import { copy } from "../../../../content/copy.js";
import { call, type CardView, type ReplyView } from "../../api.js";
import { usePoll } from "../../hooks.js";
import { go, type PageProps } from "../../router.js";
import { Panel, Pill, PillLink, Trouble, Waiting } from "../../ui/parts.js";
import { ReplyResultView, telephone } from "../../ui/ReplyResult.js";

const text = copy.reply;

export function Reply({ params }: PageProps) {
  const id = params["id"] ?? "";
  const { result, reload } = usePoll<ReplyView>(`/api/replies/${id}`, (reply) => reply.status !== "listening", 700);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState(false);
  if (!result) return <Waiting />;
  if (!result.ok) return <Trouble action={<PillLink href="/today">{copy.site.nav.today}</PillLink>}>{result.status === 404 ? copy.titles.missing : copy.home.errors.down}</Trouble>;
  const reply = result.data;
  const audio = `/api/replies/${id}/audio`;
  const name = reply.person?.calledName ?? "";

  if (reply.status === "listening") return <Waiting>{text.listening(name)}</Waiting>;
  if (reply.status === "failed" || !reply.result) {
    return <><Trouble action={<Pill onClick={() => { void call(`/api/replies/${id}/again`, { method: "POST" }).then(reload); }}>{text.again}</Pill>}>{copy.sample.failed}</Trouble><Panel><audio controls src={audio} /></Panel></>;
  }
  const early = async () => {
    if (!reply.person) return;
    setBusy(true);
    const got = await call<CardView>(`/api/owner/people/${reply.person.id}/card?early=1`, { method: "POST" });
    setBusy(false);
    if (got.ok) go(`/send/${got.data.id}`);
    else setProblem(true);
  };
  const phone = reply.person?.phone ?? null;
  const { verdict } = reply.result;
  const actions = (
    <div className="row">
      {verdict === "well" && reply.person ? <Pill disabled={busy} onClick={() => void early()}>{text.well.button}</Pill> : null}
      {verdict !== "well" && phone ? <a className="pill pill-main" href={telephone(phone)}><span>{text.asked.call(name)}</span></a> : null}
      {verdict === "asked" ? (reply.done ? <p className="good">{text.asked.isDone}</p> : <Pill kind="quiet" onClick={() => { void call(`/api/replies/${id}/done`, { method: "POST" }).then(reload); }}>{text.asked.done}</Pill>) : null}
      {problem ? <p className="error" role="alert">{copy.home.errors.down}</p> : null}
    </div>
  );
  return <ReplyResultView result={reply.result} name={name} phone={phone} audio={audio} sample={false} actions={actions} />;
}
