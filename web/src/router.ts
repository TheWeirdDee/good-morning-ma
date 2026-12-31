export type RouteName =
  | "home" | "card" | "sampleReply" | "unlock" | "today" | "send" | "people"
  | "personNew" | "person" | "history" | "replyNew" | "reply" | "styles" | "proof";

export interface Match {
  name: RouteName;
  params: Readonly<Record<string, string>>;
}

/** Fixed paths come before the ones with a parameter that would also match them. */
const table: readonly (readonly [string, RouteName])[] = [
  ["/", "home"],
  ["/c/:id", "card"],
  ["/reply/sample/:sample", "sampleReply"],
  ["/unlock", "unlock"],
  ["/today", "today"],
  ["/send/:id", "send"],
  ["/people", "people"],
  ["/people/new", "personNew"],
  ["/people/:id", "person"],
  ["/history", "history"],
  ["/reply/new", "replyNew"],
  ["/reply/:id", "reply"],
  ["/styles", "styles"],
  ["/proof", "proof"],
];

const split = (path: string) => path.split("/").filter(Boolean);

function decode(part: string): string | null {
  try {
    return decodeURIComponent(part);
  } catch {
    return null;
  }
}

export function matchRoute(path: string): Match | null {
  const parts = split(path);
  for (const [pattern, name] of table) {
    const wanted = split(pattern);
    if (wanted.length !== parts.length) continue;
    const params: Record<string, string> = {};
    const fits = wanted.every((segment, i) => {
      const part = parts[i] ?? "";
      if (!segment.startsWith(":")) return segment === part;
      const value = decode(part);
      if (value === null) return false;
      params[segment.slice(1)] = value;
      return true;
    });
    if (!fits) continue;
    if (name === "sampleReply" && params["sample"] !== "a" && params["sample"] !== "b") continue;
    return { name, params };
  }
  return null;
}

/** Moves to another page without a reload. */
export function go(to: string): void {
  window.history.pushState(null, "", to);
  window.dispatchEvent(new Event("moved"));
}

export interface PageProps { params: Readonly<Record<string, string>> }
