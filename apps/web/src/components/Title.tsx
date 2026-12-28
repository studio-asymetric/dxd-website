import type { CSSProperties } from "react";
import { Link } from "react-router-dom";

/**
 * Job title in the wide display font. Words are never split, not even at their own hyphen ("Klampiar-pokrývač"):
 * --len (longest word) lets the .fit rule in styles.css shrink the size until that word fits its container.
 */
export function Title({ as: Tag, text, to }: { as: "h1" | "h3"; text: string; to?: string }) {
  const words = text.split(/\s+/);
  const len = Math.max(...words.map((w) => w.length));
  const body = words.flatMap((w, i) => [i ? " " : "", <span key={i} className="nw">{w}</span>]);
  return <Tag className="fit" style={{ "--len": len } as CSSProperties}>{to ? <Link to={to}>{body}</Link> : body}</Tag>;
}
