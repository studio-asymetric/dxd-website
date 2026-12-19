import type { Job } from "@dxd/contract";
import { CONTRACT_LABELS, DURATION_LABELS } from "@dxd/contract";
import { PROFESSIONS } from "./data.ts";
import { norm } from "./util.ts";

/**
 * Automatic tagging. In production DXD's backend may send tags; if not,
 * this logic moves to the API side unchanged.
 * Tags are human-readable Slovak strings; matching is accent and case insensitive.
 */
const SYNONYMS: Record<string, string> = {
  elektriker: "elektrikár", schweisser: "zvárač", "schweißer": "zvárač", monteur: "montér",
  trockenbauer: "sádrokartonista", geruestbauer: "lešenár", dachdecker: "pokrývač",
};

export function autoTags(job: Omit<Job, "tags">): string[] {
  const prof = PROFESSIONS.find((p) => p.key === job.profession);
  const out = new Set<string>();
  out.add(job.professionLabel.toLowerCase());
  out.add(job.location.city);
  out.add(job.location.region);
  out.add(CONTRACT_LABELS[job.contractType].split(" (")[0].toLowerCase());
  out.add(DURATION_LABELS[job.duration.type].toLowerCase());
  if (job.accommodation) out.add("ubytovanie");
  if (job.languages.length === 0) out.add("bez jazyka");
  for (const l of job.languages) out.add(`${l.lang === "DE" ? "nemčina" : "angličtina"} ${l.level}`);
  if (job.hoursPerWeek >= 50) out.add("nadčasy");
  const text = norm(`${job.title} ${job.description}`);
  for (const k of prof?.keywords ?? []) if (text.includes(norm(k))) out.add(k.toLowerCase());
  for (const [de, sk] of Object.entries(SYNONYMS)) if (text.includes(de)) out.add(sk);
  return [...out];
}

export const tagEq = (a: string, b: string) => norm(a) === norm(b);
