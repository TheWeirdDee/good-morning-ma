import { useState } from "react";
import { copy } from "../../../../content/copy.js";
import { call, type ReplyResult } from "../../api.js";
import type { PageProps } from "../../router.js";
import { Gold, Panel, Pill, Trouble, Waiting } from "../../ui/parts.js";
import { ReplyResultView } from "../../ui/ReplyResult.js";

export function ReplySample({ params }: PageProps) {
  const sample = params["sample"] === "a" ? "a" : "b";
  const audio = `/api/samples/${sample}/audio`;
  const [result, setResult] = useState<ReplyResult | null>(null);
  const [state, setState] = useState<"idle" | "listening" | "failed" | "limit">("idle");

  const listen = async () => {
    setState("listening");
    const heard = await call<ReplyResult>(`/api/samples/${sample}/listen`, { method: "POST" });
    if (heard.ok) setResult(heard.data);
    else setState(heard.error === "limit" ? "limit" : "failed");
  };
  const links = (
    <ul className="links">
      <li><a href={sample === "a" ? "/reply/sample/b" : "/reply/sample/a"}>{sample === "a" ? copy.sample.otherB : copy.sample.otherA}</a></li>
      <li><a href="/">{copy.site.home}</a></li>
    </ul>
  );
  if (result) return <ReplyResultView result={result} name={copy.styles.sampleName} phone={null} audio={audio} sample actions={links} />;
  return (
    <>
      <Gold level={2}>{copy.titles.sampleReply}</Gold>
      {state === "listening" ? <Waiting>{copy.sample.listening}</Waiting> : (
        <Panel>
          <div className="stack-gap centre">
            <p>{copy.sample.label}</p>
            <audio controls preload="metadata" src={audio} />
            <Pill onClick={() => void listen()}>{copy.sample.listen}</Pill>
          </div>
        </Panel>
      )}
      {state === "failed" || state === "limit" ? <Trouble>{state === "limit" ? copy.sample.limit : copy.sample.failed}</Trouble> : null}
      <Panel>{links}</Panel>
    </>
  );
}
