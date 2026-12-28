import { useState } from "react";
import { photoUrl } from "../../lib/format";
import { act, live } from "./api";

/** Pick one of the site's photos or upload another one. */
export function PhotoField({ value, onChange, photos }: { value: string; onChange: (url: string) => void; photos: string[] }) {
  const [busy, setBusy] = useState(false);
  const all = value && !photos.includes(value) ? [value, ...photos] : photos;
  return (
    <div className="fld">
      <span className="lb">Fotka</span>
      <div className="photopick">
        {all.map((p, i) => <button type="button" key={p} className={p === value ? "on" : ""} aria-pressed={p === value} aria-label={`Fotka ${i + 1}`} style={{ backgroundImage: `url(${photoUrl(p)})` }} onClick={() => onChange(p)} />)}
      </div>
      <label className="filepick"><input type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={async (e) => {
        const f = e.target.files?.[0]; e.target.value = "";
        if (!f) return;
        setBusy(true); await act(async () => onChange(await live.uploadPhoto(f)), "Fotka je nahraná"); setBusy(false);
      }} /><b>Nahrať vlastnú</b><span>{busy ? "Nahrávam…" : "JPG, PNG alebo WebP, do 10 MB"}</span></label>
    </div>
  );
}
