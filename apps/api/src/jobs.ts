import type { ContractType, DurationType, Job, JobFilters, Meta, Paged } from "@dxd/contract";
import { CONTRACT_LABELS, DURATION_LABELS } from "@dxd/contract";
import type { JobInput } from "@dxd/contract/admin.ts";
import { CATALOG } from "./catalog.ts";
import { date, list, number, object, oneOf, text } from "./check.ts";
import type { Db } from "./db.ts";
import { norm, now, slugify, today, uid, UserError } from "./util.ts";

interface Row { data: string; status: Job["status"]; valid_until: string | null }
/** An offer past its last day counts as expired without anyone having to press a button. */
const toJob = (r: Row): Job => ({
  ...(JSON.parse(r.data) as Job),
  status: r.status === "approved" && r.valid_until && r.valid_until < today() ? "expired" : r.status,
});

export const allJobs = (db: Db) => (db.prepare("SELECT data, status, valid_until FROM jobs ORDER BY seq DESC").all() as Row[]).map(toJob);
export const publicJobs = (db: Db) => allJobs(db).filter((j) => j.status === "approved");
export function findJob(db: Db, id: string): Job | undefined {
  const r = db.prepare("SELECT data, status, valid_until FROM jobs WHERE id = ?").get(id) as Row | undefined;
  return r && toJob(r);
}

const same = (a: string, b: string) => norm(a) === norm(b);
const topRate = (j: Job) => Math.max(...j.rates.map((r) => (r.unit === "month" ? r.amount / 160 : r.unit === "day" ? r.amount / 8 : r.amount)));

export function parseFilters(q: Record<string, string>): JobFilters {
  const whole = (v: string | undefined, fallback: number, max: number) => Math.min(max, Math.max(1, Math.floor(Number(v)) || fallback));
  return {
    q: q.q || undefined, profession: q.profession || undefined, city: q.city || undefined,
    tags: q.tags ? q.tags.split(",").filter(Boolean) : undefined,
    contractType: (q.contractType || undefined) as JobFilters["contractType"],
    durationType: (q.durationType || undefined) as JobFilters["durationType"],
    minRate: Number(q.minRate) || undefined, accommodation: q.accommodation === "1" || q.accommodation === "true",
    sort: (q.sort || undefined) as JobFilters["sort"], page: whole(q.page, 1, 10_000), pageSize: whole(q.pageSize, 12, 100),
  };
}

export function filterJobs(jobs: Job[], f: JobFilters): Job[] {
  const q = f.q && norm(f.q);
  return jobs.filter((j) =>
    (!q || norm(`${j.title} ${j.professionLabel} ${j.location.city} ${j.location.cityDe} ${j.location.region} ${j.tags.join(" ")}`).includes(q)) &&
    (!f.profession || j.profession === f.profession) &&
    (!f.city || same(j.location.city, f.city) || same(j.location.region, f.city)) &&
    (f.tags ?? []).every((t) => j.tags.some((x) => same(x, t))) &&
    (!f.contractType || j.contractType === f.contractType) &&
    (!f.durationType || j.duration.type === f.durationType) &&
    (!f.minRate || topRate(j) >= f.minRate) &&
    (!f.accommodation || j.accommodation),
  ).sort((a, b) =>
    f.sort === "rate" ? topRate(b) - topRate(a)
      : f.sort === "start" ? (a.duration.start ?? "0").localeCompare(b.duration.start ?? "0")
        : Number(b.featured) - Number(a.featured) || b.publishedAt.localeCompare(a.publishedAt));
}

export function page(jobs: Job[], f: JobFilters): Paged<Job> {
  const all = filterJobs(jobs, f), p = f.page ?? 1, size = f.pageSize ?? 12;
  return { items: all.slice((p - 1) * size, p * size), total: all.length, page: p, pageSize: size };
}

export function meta(jobs: Job[]): Meta {
  const count = (keys: string[]) => [...keys.reduce((m, k) => m.set(k, (m.get(k) ?? 0) + 1), new Map<string, number>())].sort((a, b) => b[1] - a[1]);
  const label = new Map(jobs.map((j) => [j.profession, j.professionLabel]));
  const region = new Map(jobs.map((j) => [j.location.city, j.location.region]));
  const known = CATALOG.professions.map((l) => ({ key: slugify(l), label: l }));
  return {
    professions: count(jobs.map((j) => j.profession)).map(([key, n]) => ({ key, label: label.get(key)!, count: n })),
    allProfessions: [...known, ...[...label].filter(([key]) => !known.some((k) => k.key === key)).map(([key, l]) => ({ key, label: l }))],
    cities: count(jobs.map((j) => j.location.city)).map(([city, n]) => ({ city, region: region.get(city)!, count: n })),
    tags: count(jobs.flatMap((j) => j.tags)).map(([tag, n]) => ({ tag, count: n })),
    contractTypes: Object.entries(CONTRACT_LABELS).map(([key, l]) => ({ key: key as ContractType, label: l })),
  };
}

function autoTags(j: Omit<Job, "tags">): string[] {
  return [...new Set([
    j.professionLabel.toLowerCase(), j.location.city, j.location.region,
    CONTRACT_LABELS[j.contractType].split(" (")[0].toLowerCase(), DURATION_LABELS[j.duration.type].toLowerCase(),
    ...(j.accommodation ? ["ubytovanie"] : []),
    ...(j.languages.length ? j.languages.map((l) => `${l.lang === "DE" ? "nemčina" : "angličtina"} ${l.level}`.trim()) : ["bez jazyka"]),
    ...(j.hoursPerWeek >= 50 ? ["nadčasy"] : []),
  ])];
}

export function readJobInput(v: unknown): JobInput {
  const b = object(v), loc = object(b.location, "Miesto"), dur = object(b.duration, "Trvanie"), rec = object(b.recruiter, "Náborár");
  const type = oneOf(dur.type, "Trvanie", Object.keys(DURATION_LABELS) as DurationType[]);
  const start = type === "rolling" ? null : date(dur.start, "Nástup");
  const end = type === "fixed" ? date(dur.end, "Koniec") : null;
  if (type === "fixed" && (!start || !end)) throw new UserError("Pri práci na dobu určitú vyplň nástup aj koniec.");
  if (start && end && end < start) throw new UserError("Koniec práce je skôr ako nástup.");
  const photoUrl = text(b.photoUrl, "Fotka", 300);
  if (!/^(photos|api\/media)\/[\w./-]+$/.test(photoUrl) || photoUrl.includes("..")) throw new UserError("Fotka: vyber jednu z ponuky alebo nahraj vlastnú.");
  const rates = list(b.rates, "Odmena", 5, (r) => {
    const x = object(r, "Odmena");
    return { role: text(x.role, "Odmena, pozícia", 60), amount: number(x.amount, "Odmena", 1, 20_000), unit: oneOf(x.unit, "Odmena, jednotka", ["hour", "day", "month"] as const), currency: "EUR" as const };
  });
  if (!rates.length) throw new UserError("Vyplň aspoň jednu odmenu.");
  return {
    title: text(b.title, "Názov", 120), professionLabel: text(b.professionLabel, "Profesia", 60), description: text(b.description, "Popis", 5000),
    location: { city: text(loc.city, "Mesto", 60), cityDe: text(loc.cityDe, "Mesto po nemecky", 60), region: text(loc.region, "Spolková krajina", 60), country: "DE", lat: number(loc.lat, "Zemepisná šírka", 47, 56), lng: number(loc.lng, "Zemepisná dĺžka", 5, 16) },
    rates, contractType: oneOf(b.contractType, "Spolupráca", Object.keys(CONTRACT_LABELS) as ContractType[]),
    duration: { type, start, end, ...(type === "seasonal" ? { seasonMonths: list(dur.seasonMonths, "Mesiace", 12, (m) => number(m, "Mesiac", 1, 12)) } : {}) },
    hoursPerWeek: number(b.hoursPerWeek, "Hodiny týždenne", 1, 80), hoursPlus: b.hoursPlus === true, positions: number(b.positions, "Počet miest", 1, 500),
    requirements: list(b.requirements, "Požiadavky", 20, (x) => text(x, "Požiadavka", 200)), offers: list(b.offers, "Ponúkame", 20, (x) => text(x, "Ponúkame", 200)),
    languages: list(b.languages, "Jazyky", 2, (l) => { const x = object(l, "Jazyk"); return { lang: oneOf(x.lang, "Jazyk", ["DE", "EN"] as const), level: text(x.level, "Úroveň jazyka", 40, false) }; }),
    accommodation: b.accommodation === true, featured: b.featured === true,
    recruiter: { name: text(rec.name, "Kontaktná osoba", 80), phone: text(rec.phone, "Telefón náborára", 30), whatsapp: rec.whatsapp === true },
    validUntil: date(b.validUntil, "Platí do") ?? undefined, photoUrl, status: oneOf(b.status, "Stav", ["pending", "approved"] as const),
  };
}

export function saveJob(db: Db, input: JobInput, id?: string): Job {
  return db.transaction(() => {
    const old = id ? findJob(db, id) : undefined;
    if (id && !old) throw new UserError("Ponuka sa nenašla.", 404);
    const { photoUrl, ...rest } = input;
    const jobId = old?.id ?? uid("job_");
    const seq = old ? 0 : Number(db.prepare("INSERT INTO jobs (id, status, data) VALUES (?, 'pending', '{}')").run(jobId).lastInsertRowid);
    const draft: Omit<Job, "tags"> = {
      ...rest, id: jobId, ref: old?.ref ?? `DXD-${1000 + seq}`,
      // The address never changes once it exists, so links in adverts keep working after an edit.
      slug: old?.slug ?? `${slugify(input.title)}-${slugify(input.location.cityDe)}-${1000 + seq}`,
      profession: slugify(input.professionLabel), summary: `${input.professionLabel}, ${input.location.city}`,
      photo: { url: photoUrl, source: "local" }, source: { connectorId: "dxd", connectorName: "DXD", url: "" },
      publishedAt: old && old.status !== "pending" ? old.publishedAt : now(),
    };
    const job: Job = { ...draft, tags: autoTags(draft) };
    db.prepare("UPDATE jobs SET slug = ?, status = ?, valid_until = ?, data = ? WHERE id = ?").run(job.slug, job.status, job.validUntil ?? null, JSON.stringify(job), jobId);
    return findJob(db, jobId)!;
  })();
}
