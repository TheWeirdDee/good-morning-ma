import { useState, type ButtonHTMLAttributes, type ReactNode } from "react";
import { copy } from "../../../content/copy.js";
import { OpeningRose, WiltedRose } from "./Rose.js";

/** Gold script with a dark red outline. The back copy is the outline. */
export function Gold({ children, level = 1, as: Tag = "h1" }: { children: string; level?: 1 | 2; as?: "h1" | "h2" }) {
  return <Tag className={`gold gold-${level}`}><span className="gold-back" aria-hidden="true">{children}</span><span className="gold-front">{children}</span></Tag>;
}

export function Panel({ children, className = "", title }: { children: ReactNode; className?: string; title?: string }) {
  return <section className={`panel ${className}`}>{title ? <h2 className="panel-title">{title}</h2> : null}{children}</section>;
}

export function Pill({ children, onClick, kind = "main", ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { kind?: "main" | "quiet" }) {
  const [pops, setPops] = useState(0);
  return (
    <button type="button" {...rest} className={`pill pill-${kind}`} onClick={(event) => { setPops((n) => n + 1); onClick?.(event); }}>
      <span>{children}</span>{pops > 0 ? <i key={pops} className="pop" aria-hidden="true" /> : null}
    </button>
  );
}
export const PillLink = ({ href, children, kind = "main" }: { href: string; children: ReactNode; kind?: "main" | "quiet" }) => <a className={`pill pill-${kind}`} href={href}><span>{children}</span></a>;

export const Waiting = ({ children = copy.site.loading }: { children?: ReactNode }) => <Panel className="centre"><OpeningRose /><p role="status">{children}</p></Panel>;
export const Trouble = ({ children, action }: { children: ReactNode; action?: ReactNode }) => <Panel className="centre"><WiltedRose /><p role="alert" className="big">{children}</p>{action}</Panel>;
