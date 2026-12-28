import { UserError } from "./util.ts";

/** Counts per key in a sliding window. In memory, because one API process serves the site. */
export class Limiter {
  private hits = new Map<string, number[]>();
  private max: number;
  private windowMs: number;
  constructor(max: number, windowMs: number) { this.max = max; this.windowMs = windowMs; }
  take(key: string, message: string) {
    const from = Date.now() - this.windowMs;
    if (this.hits.size > 5000) for (const [k, v] of this.hits) if (v[v.length - 1] < from) this.hits.delete(k);
    const recent = (this.hits.get(key) ?? []).filter((t) => t > from);
    if (recent.length >= this.max) throw new UserError(message, 429);
    recent.push(Date.now());
    this.hits.set(key, recent);
  }
  clear(key: string) { this.hits.delete(key); }
}
