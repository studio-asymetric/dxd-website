import { useId, useState } from "react";
import { shrinkPhoto } from "../lib/files";

/**
 * One document of the application: a file, or photos taken right here (a document can have more pages).
 * The native file button shows the browser's language, so the inputs are hidden behind our own labels.
 */
export function DocumentField({ label, hint, word, files, onChange, error }: { label: string; hint: string; word?: boolean; files: File[]; onChange: (f: File[]) => void; error?: string }) {
  const id = useId();
  const [busy, setBusy] = useState(false);
  const add = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const input = e.currentTarget;
    const picked = [...(input.files ?? [])];
    if (!picked.length) return;
    setBusy(true);
    const ready = await Promise.all(picked.map(shrinkPhoto));
    input.value = ""; // so the same file can be chosen again after removing it
    setBusy(false);
    onChange([...files, ...ready]);
  };
  const describedBy = `${id}hint${error ? ` ${id}err` : ""}`;
  return (
    <div className={`fld doc ${error ? "bad" : ""}`} role="group" aria-labelledby={`${id}lb`}>
      <span className="lb" id={`${id}lb`}>{label}</span>
      {files.length > 0 && (
        <ul className="docfiles">
          {files.map((f, i) => (
            <li key={`${f.name}${i}`}><span>{f.name}</span><button type="button" onClick={() => onChange(files.filter((_, n) => n !== i))} aria-label={`Odstrániť ${f.name}`}>✕</button></li>
          ))}
        </ul>
      )}
      <div className={`docpick ${files.length ? "more" : ""}`}>
        <label className="snap"><input type="file" accept="image/*" capture="environment" onChange={add} disabled={busy} aria-describedby={describedBy} />{files.length ? "+ Fotka" : "Odfotiť"}</label>
        <label><input type="file" multiple accept={`.pdf,${word ? ".doc,.docx," : ""}image/*`} onChange={add} disabled={busy} aria-describedby={describedBy} />{files.length ? "+ Súbor" : "Vybrať súbor"}</label>
        <small id={`${id}hint`}>{busy ? "Pripravujem…" : hint}</small>
      </div>
      {error && <span className="docerr" id={`${id}err`}>{error}</span>}
    </div>
  );
}
