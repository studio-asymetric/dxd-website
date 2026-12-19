import type React from "react";
import type { Duration } from "@dxd/contract";
import { DURATION_LABELS } from "@dxd/contract";
import { daysBetween, fmtDate, fmtShort } from "../lib/format";

/**
 * Modular duration visual with four types:
 * fixed (week blocks start-end + today marker), ongoing (fades out with infinity mark),
 * rolling (dotted start, "start anytime"), seasonal (12-month strip with active months).
 * `hours` drives the fill density. Compact on cards, large on the detail page.
 */
export function DurationVisual({ d, hours, large }: { d: Duration; hours?: number; large?: boolean }) {
  const dense = (hours ?? 40) >= 50 ? "dense" : "thin";
  const today = new Date().toISOString().slice(0, 10);
  let bar: React.ReactElement, left = "", right = "";
  if (d.type === "fixed" && d.start && d.end) {
    const weeks = Math.max(1, Math.min(26, Math.ceil(daysBetween(d.start, d.end) / 7)));
    const pos = Math.min(1, Math.max(0, daysBetween(d.start, today) / Math.max(1, daysBetween(d.start, d.end))));
    const elapsed = Math.round(pos * weeks);
    bar = (
      <div className="bar">
        {Array.from({ length: weeks }, (_, i) => <i key={i} className={`seg ${i < elapsed ? "past" : dense}`} />)}
        {pos > 0 && pos < 1 && <span className="now" style={{ left: `${pos * 100}%` }} title="Dnes" />}
      </div>
    );
    left = fmtShort(d.start); right = `${fmtDate(d.end)} · ${weeks} ${weeks === 1 ? "týždeň" : weeks < 5 ? "týždne" : "týždňov"}`;
  } else if (d.type === "ongoing") {
    bar = <div className="bar">{Array.from({ length: 12 }, (_, i) => <i key={i} className={`seg ${dense} fade`} style={{ ["--i" as string]: i }} />)}</div>;
    left = d.start ? `od ${fmtShort(d.start)}` : "priebežne"; right = "dlhodobo ∞";
  } else if (d.type === "rolling") {
    bar = <div className="bar"><i className="seg dot" /><i className="seg dot" /><i className="seg dot" /><i className="seg dot" /></div>;
    left = "nástup priebežne"; right = "kedykoľvek";
  } else {
    const months = new Set(d.seasonMonths ?? []);
    const names = ["J", "F", "M", "A", "M", "J", "J", "A", "S", "O", "N", "D"];
    bar = <div className="bar">{names.map((_, i) => <i key={i} className={`seg ${months.has(i + 1) ? dense : "off"}`} />)}</div>;
    left = "sezónne"; right = names.map((n, i) => (months.has(i + 1) ? n : "")).length ? `${[...months].length} mesiacov v roku` : "";
  }
  return (
    <div className={`dur ${large ? "lg" : ""}`} aria-label={DURATION_LABELS[d.type]}>
      {bar}<div className="lbl"><span>{left}</span><span>{right}</span></div>
    </div>
  );
}
