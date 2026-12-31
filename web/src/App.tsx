import type { ComponentType } from "react";
import { copy } from "../../content/copy.js";
import { Placeholder } from "./Placeholder.js";
import { matchRoute, type RouteName } from "./router.js";
import { Card } from "./routes/card/index.js";
import { History } from "./routes/history/index.js";
import { Home } from "./routes/home/index.js";
import { People } from "./routes/people/index.js";
import { PersonNew } from "./routes/person-new/index.js";
import { Person } from "./routes/person/index.js";
import { Proof } from "./routes/proof/index.js";
import { ReplyNew } from "./routes/reply-new/index.js";
import { ReplySample } from "./routes/reply-sample/index.js";
import { Reply } from "./routes/reply/index.js";
import { Send } from "./routes/send/index.js";
import { Styles } from "./routes/styles/index.js";
import { Today } from "./routes/today/index.js";
import { Unlock } from "./routes/unlock/index.js";

const pages: Record<RouteName, ComponentType> = {
  home: Home,
  card: Card,
  sampleReply: ReplySample,
  unlock: Unlock,
  today: Today,
  send: Send,
  people: People,
  personNew: PersonNew,
  person: Person,
  history: History,
  replyNew: ReplyNew,
  reply: Reply,
  styles: Styles,
  proof: Proof,
};

export function App() {
  const match = matchRoute(window.location.pathname);
  if (!match) return <Placeholder title={copy.titles.missing} />;
  const Page = pages[match.name];
  return <Page />;
}
