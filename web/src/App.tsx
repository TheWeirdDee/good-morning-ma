import { useEffect, useRef, useSyncExternalStore, type ComponentType } from "react";
import { copy } from "../../content/copy.js";
import { go, matchRoute, type PageProps, type RouteName } from "./router.js";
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
import { Gold, PillLink, Trouble } from "./ui/parts.js";
import { Shell } from "./ui/Shell.js";

const pages: Record<RouteName, ComponentType<PageProps>> = {
  home: Home, card: Card, sampleReply: ReplySample, unlock: Unlock, today: Today, send: Send, people: People,
  personNew: PersonNew, person: Person, history: History, replyNew: ReplyNew, reply: Reply, styles: Styles, proof: Proof,
};

function watchPlace(changed: () => void) {
  window.addEventListener("popstate", changed);
  window.addEventListener("moved", changed);
  return () => { window.removeEventListener("popstate", changed); window.removeEventListener("moved", changed); };
}
const here = () => window.location.pathname + window.location.search;

/** Links inside the site change the page without a reload. */
function followLink(event: MouseEvent) {
  const link = event.target instanceof Element ? event.target.closest("a") : null;
  if (!link || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  if (link.target || link.hasAttribute("download") || link.origin !== window.location.origin || link.pathname.startsWith("/api/")) return;
  event.preventDefault();
  go(link.pathname + link.search);
}

export function App() {
  const place = useSyncExternalStore(watchPlace, here);
  const path = place.split("?")[0] ?? "/";
  const match = matchRoute(path);
  const title = match ? copy.titles[match.name] : copy.titles.missing;
  const first = useRef(true);

  useEffect(() => { document.addEventListener("click", followLink); return () => { document.removeEventListener("click", followLink); }; }, []);
  useEffect(() => {
    document.title = title === copy.site.name ? title : `${title} | ${copy.site.name}`;
    if (first.current) { first.current = false; return; }
    window.scrollTo(0, 0);
    document.getElementById("main")?.focus({ preventScroll: true });
  }, [title, place]);

  const Page = match ? pages[match.name] : null;
  return (
    <Shell path={path}>
      {Page && match ? <Page key={place} params={match.params} /> : <><Gold level={2}>{copy.site.name}</Gold><Trouble action={<PillLink href="/">{copy.site.home}</PillLink>}>{copy.titles.missing}</Trouble></>}
    </Shell>
  );
}
