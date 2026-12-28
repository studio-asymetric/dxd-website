import { useState, type FormEvent } from "react";
import type { ReferenceInput } from "@dxd/contract/admin";
import { act, live, useLoad } from "./api";
import { Head, Loading } from "./LiveAdmin";
import { PhotoField } from "./PhotoField";

const PROJECT_PHOTOS = ["augsburg", "bremy", "mudau", "warthausen", "omietkar", "pokryvac", "tesar"].map((n) => `photos/zakazky/${n}.jpg`);

export function ReferenceList() {
  const { data: list, error, reload } = useLoad(live.references);
  const [kind, setKind] = useState<"review" | "project">("review");
  const [photo, setPhoto] = useState("");
  if (!list) return <Loading error={error} />;
  const add = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const input = { ...Object.fromEntries(new FormData(form)), kind, photoUrl: photo } as unknown as ReferenceInput;
    if (await act(() => live.addReference(input), "Referencia je na webe")) { form.reset(); setPhoto(""); void reload(); }
  };
  return <>
    <Head t="Referencie" sub="Pridávaj len skutočné hodnotenia a len so súhlasom človeka, ktorý ich napísal." />
    <div className="tw"><table className="tbl"><tbody>
      {list.map((r) => <tr key={r.id}><td><b>{r.kind === "review" ? `„${r.quote}“` : r.title}</b><br /><small>{r.kind === "review" ? `${r.profession}, ${r.workerName}` : `${r.profession}, ${r.city}`}</small></td>
        <td><button className="btn sm danger" onClick={async () => { if (confirm("Vymazať túto referenciu?") && await act(() => live.deleteReference(r.id), "Vymazané")) void reload(); }}>Vymazať</button></td></tr>)}
    </tbody></table></div>
    <form className="panel form" style={{ marginTop: 22, maxWidth: 640 }} onSubmit={add}>
      <h3>Pridať referenciu</h3>
      <div className="fld"><label htmlFor="r-kind">Typ</label><select id="r-kind" value={kind} onChange={(e) => setKind(e.target.value as typeof kind)}><option value="review">Hodnotenie od človeka</option><option value="project">Hotová zákazka</option></select></div>
      {kind === "review" ? <>
        <div className="fld"><label htmlFor="r-quote">Čo povedal</label><textarea id="r-quote" name="quote" rows={3} maxLength={600} required /></div>
        <div className="fld"><label htmlFor="r-name">Meno</label><input id="r-name" name="workerName" required /></div>
      </> : <>
        <div className="fld"><label htmlFor="r-title">Názov</label><input id="r-title" name="title" required /></div>
        <div className="fld"><label htmlFor="r-desc">Popis</label><textarea id="r-desc" name="description" rows={3} required /></div>
        <div className="fld"><label htmlFor="r-city">Mesto</label><input id="r-city" name="city" required /></div>
      </>}
      <div className="fld"><label htmlFor="r-prof">{kind === "review" ? "Profesia" : "Kto tam pracoval, napríklad 2 pokrývači"}</label><input id="r-prof" name="profession" required /></div>
      <PhotoField value={photo} onChange={setPhoto} photos={PROJECT_PHOTOS} />
      <button className="btn">Pridať na web</button>
    </form>
  </>;
}
