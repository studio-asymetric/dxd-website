import type {
  AdminUser, Application, Connector, ContactMessage, ContractType, DocumentUpload, Email, Job, SiteSettings, Watchdog, DurationType,
} from "@dxd/contract";
import { JOB_DOCUMENTS } from "@dxd/contract";
import { CITIES, CONNECTORS, OFFERS, PROFESSIONS, RECRUITERS, BASE_REQUIREMENTS, BASE_PATH, type Profession } from "./data.ts";
import { REAL_OFFERS } from "./offers.ts";
import { autoTags } from "./tagger.ts";
import { addDays, isoDate, pick, rng, slugify, uid } from "./util.ts";

export interface Store {
  jobs: Job[];
  applications: Application[];
  /** Contents of the uploaded documents by application id, in the order of Application.documents. */
  documents: Map<string, DocumentUpload[]>;
  messages: ContactMessage[];
  watchdogs: Watchdog[];
  emails: Email[];
  connectors: Connector[];
  settings: SiteSettings;
  users: AdminUser[];
  sessions: Map<string, { userId: string; verified: boolean }>;
  seq: number;
}

// DXD works only with self-employed tradespeople (client call, 28 December 2026).
const CONTRACT_WEIGHTS: ContractType[] = ["zivnost"];
const DURATION_WEIGHTS: DurationType[] = ["fixed", "fixed", "fixed", "ongoing", "ongoing", "rolling", "seasonal"];

function describe(p: Profession, city: string, hours: number) {
  return `Pre nášho dlhodobého partnera v lokalite ${city} hľadáme pracovníkov na pozíciu ${p.label.toLowerCase()}. ` +
    `Práca prebieha na stavbe alebo v prevádzke v rozsahu ${hours}+ hodín týždenne, v tíme so slovensky hovoriacimi kolegami. ` +
    `Náradie a ochranné pomôcky podľa dohody. Ubytovanie vieme zabezpečiť v blízkosti pracoviska. ` +
    `Kľúčové slová projektu: ${p.keywords.join(", ")}.`;
}

export function makeJob(r: () => number, n: number, now: Date, over: Partial<Job> & { profKey?: string; cityName?: string } = {}): Job {
  const p = over.profKey ? PROFESSIONS.find((x) => x.key === over.profKey)! : pick(r, PROFESSIONS);
  const c = over.cityName ? CITIES.find((x) => x.city === over.cityName)! : pick(r, CITIES);
  const contractType = over.contractType ?? pick(r, CONTRACT_WEIGHTS);
  const dtype = over.duration?.type ?? pick(r, DURATION_WEIGHTS);
  const startIn = Math.floor(r() * 45) - 5;
  const start = addDays(now, startIn);
  const duration = over.duration ?? {
    type: dtype,
    start: dtype === "rolling" ? null : isoDate(start),
    end: dtype === "fixed" ? isoDate(addDays(start, 14 + Math.floor(r() * 150))) : null,
    seasonMonths: dtype === "seasonal" ? (r() > 0.5 ? [3, 4, 5, 6, 7, 8, 9, 10] : [11, 12, 1, 2]) : undefined,
  };
  const base = Math.round(p.rate[0] + r() * (p.rate[1] - p.rate[0]));
  const unit = contractType === "tpp" ? "month" as const : "hour" as const;
  const rates = over.rates ?? (r() > 0.75 && unit === "hour"
    ? [{ role: p.label, amount: base + 3, unit, currency: "EUR" as const }, { role: "Pomocník", amount: base - 2, unit, currency: "EUR" as const }]
    : [{ role: p.label, amount: unit === "month" ? base * 160 : base, unit, currency: "EUR" as const }]);
  const hours = over.hoursPerWeek ?? pick(r, [40, 45, 50, 50, 55, 60]);
  const title = over.title ?? pick(r, p.titles);
  const ref = `DXD-${1000 + n}`;
  // No certificate, but everyone has to be able to talk to people on site.
  const languages = [{ lang: "DE" as const, level: "komunikatívna" }];
  const accommodation = over.accommodation ?? r() > 0.3;
  const conn = pick(r, CONNECTORS);
  const photoFile = pick(r, p.photos);
  const draft: Omit<Job, "tags"> = {
    id: `job_${n}`, ref, slug: `${slugify(title)}-${slugify(c.cityDe)}-${1000 + n}`, title,
    profession: p.key, professionLabel: p.label,
    summary: `${p.label} · ${c.city} · ${hours}+ h/týždeň`,
    description: describe(p, c.city, hours),
    location: { city: c.city, cityDe: c.cityDe, region: c.region, country: "DE", lat: c.lat + (r() - 0.5) * 0.04, lng: c.lng + (r() - 0.5) * 0.06 },
    rates, contractType, duration, hoursPerWeek: hours, hoursPlus: true,
    positions: over.positions ?? 1 + Math.floor(r() * 6),
    requirements: over.requirements ?? [...BASE_REQUIREMENTS[contractType], ...p.requirements, ...(r() > 0.4 ? ["Vlastné auto"] : [])],
    offers: [...OFFERS.slice(0, 2 + Math.floor(r() * 3)), ...(accommodation ? ["Zabezpečené ubytovanie"] : [])],
    languages, accommodation,
    photo: { url: `${BASE_PATH}/photos/${photoFile}`, source: "local", credit: "DXD" },
    source: { connectorId: conn.id, connectorName: conn.name, url: `${conn.url}/job/${1000 + n}` },
    status: over.status ?? "approved", featured: over.featured ?? false,
    publishedAt: (over.publishedAt ?? addDays(now, -Math.floor(r() * 20)).toISOString()),
    recruiter: pick(r, RECRUITERS),
  };
  return { ...draft, tags: autoTags(draft) };
}

export function seed(): Store {
  const r = rng(20261217);
  const now = new Date();
  const jobs: Job[] = [];
  // The two jobs from DXD's own posters, kept verbatim.
  jobs.push(makeJob(r, 1, now, {
    profKey: "skladnik", cityName: "Mníchov", title: "Inventúra v sklade", contractType: "zivnost", featured: true,
    rates: [{ role: "Skladník", amount: 23, unit: "hour", currency: "EUR" }], hoursPerWeek: 50,
    duration: { type: "fixed", start: isoDate(addDays(now, -10)), end: isoDate(addDays(now, 6)) },
    requirements: [...BASE_REQUIREMENTS.zivnost, "Vlastné auto"], positions: 6, publishedAt: addDays(now, -1).toISOString(),
  }));
  jobs.push(makeJob(r, 2, now, {
    profKey: "fotovoltika", cityName: "Rastede", title: "Elektrikár na fotovoltiku", contractType: "zivnost", featured: true,
    rates: [{ role: "Elektrikár", amount: 28, unit: "hour", currency: "EUR" }, { role: "Pomocník", amount: 24, unit: "hour", currency: "EUR" }],
    hoursPerWeek: 60, duration: { type: "fixed", start: isoDate(addDays(now, 12)), end: isoDate(addDays(now, 73)) },
    requirements: [...BASE_REQUIREMENTS.zivnost, "Elektrikárska vyhláška", "Vlastné auto"], positions: 6, publishedAt: now.toISOString(),
  }));
  for (let n = 3; n <= 62; n++) {
    const status = n > 54 ? "pending" : n > 51 ? "rejected" : n > 49 ? "expired" : "approved";
    jobs.push(makeJob(r, n, now, { status, featured: n <= 6, publishedAt: status === "pending" ? addDays(now, 0).toISOString() : undefined }));
  }
  // A pending job that matches the demo watchdog "elektrikár in Mníchov", so approving it shows an alert.
  jobs.push(makeJob(r, 63, now, { profKey: "elektrikar", cityName: "Mníchov", status: "pending", title: "Elektrikár na priemyselné inštalácie", publishedAt: now.toISOString() }));
  jobs.sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));

  const connectors: Connector[] = CONNECTORS.map((c, i) => {
    const found = jobs.filter((j) => j.source.connectorId === c.id).length;
    const status: Connector["status"] = i === 5 ? "error" : i === 7 ? "paused" : "ok";
    const at = addDays(now, 0); at.setHours(now.getHours() - (i % 3) - 1, 7 * i % 60);
    return {
      id: c.id, name: c.name, url: c.url, status, schedule: i % 2 ? "Každé 2 hodiny" : "Každú hodinu",
      lastRunAt: at.toISOString(), jobsFound: found * 7, jobsLastRun: status === "error" ? 0 : (i * 3) % 7 + 1,
      errorMessage: status === "error" ? "HTTP 429: príliš veľa požiadaviek, ďalší pokus o 30 min" : undefined,
      log: [
        { at: at.toISOString(), level: status === "error" ? "error" : "info", message: status === "error" ? "Zdroj vrátil HTTP 429" : `Načítaných ${found * 7} ponúk, ${(i * 3) % 7 + 1} nových na schválenie` },
        { at: addDays(at, -1).toISOString(), level: "info", message: "Beh dokončený bez chýb" },
        { at: addDays(at, -2).toISOString(), level: "warn", message: "3 ponuky bez miesta výkonu práce, preskočené" },
      ],
    };
  });

  const approved = jobs.filter((j) => j.status === "approved");
  const names = ["Peter Kováč", "Ján Horváth", "Michal Varga", "Lukáš Tóth", "Marek Nagy", "Jozef Baláž", "Martin Molnár", "Tomáš Szabó", "Roman Lukáč", "Patrik Kollár", "Juraj Novák", "Dávid Polák"];
  const statuses: Application["status"][] = ["new", "new", "new", "contacted", "contacted", "placed", "rejected"];
  const applications: Application[] = names.map((name, i) => {
    const j = approved[(i * 5) % approved.length];
    const at = addDays(now, -Math.floor(i / 2)); at.setHours(8 + i, (i * 13) % 60);
    return {
      id: `app_${i + 1}`, jobId: j.id, jobTitle: j.title, jobRef: j.ref, name,
      phone: `+421 9${10 + i} ${100 + i * 7} ${200 + i * 3}`, whatsapp: i % 3 !== 0,
      email: `${slugify(name).replace("-", ".")}@example.sk`, profession: j.professionLabel,
      hasTradeLicence: i % 4 !== 0, hasA1: i % 3 === 0, languages: i % 2 ? "nemčina A2" : "angličtina B1",
      ownCar: i % 2 === 0, ownTools: true, earliestStart: isoDate(addDays(now, i + 3)),
      documents: JOB_DOCUMENTS.map((kind) => ({ kind, fileName: `${kind}_${slugify(name)}.pdf` })), gdpr: true,
      createdAt: at.toISOString(), status: statuses[i % statuses.length],
    };
  });

  const messages: ContactMessage[] = [
    { id: "msg_1", name: "Ondrej K.", contact: "+421 905 111 222", message: "Dobrý deň, mám živnosť ako zvárač a hľadám prácu od januára. Viete mi niečo ponúknuť?", createdAt: addDays(now, -1).toISOString(), handled: false },
    { id: "msg_2", name: "Stanislav", contact: "stano@example.sk", message: "Je možné ísť na projekt s kamarátom ako dvojica?", createdAt: addDays(now, -3).toISOString(), handled: true },
  ];

  const watchdogs: Watchdog[] = [
    { id: "wd_1", token: "demo-elektrikar", email: "peter.k@example.sk", tags: ["elektrikár"], cities: ["Mníchov", "Norimberg"], frequency: "instant", confirmed: true, active: true, createdAt: addDays(now, -12).toISOString(), lastSentAt: addDays(now, -2).toISOString(), sentCount: 4 },
    { id: "wd_2", token: "demo-zvarac", email: "jan.h@example.sk", tags: ["zvárač", "ubytovanie"], cities: [], frequency: "daily", confirmed: true, active: true, createdAt: addDays(now, -30).toISOString(), lastSentAt: addDays(now, -1).toISOString(), sentCount: 18 },
    { id: "wd_3", token: "demo-bavorsko", email: "michal@example.sk", tags: ["Bavorsko"], cities: [], minRate: 24, frequency: "both", confirmed: true, active: true, createdAt: addDays(now, -5).toISOString(), lastSentAt: null, sentCount: 0 },
    { id: "wd_4", token: "demo-lesenar", email: "lukas@example.sk", tags: ["lešenár"], cities: ["Hamburg"], frequency: "instant", confirmed: false, active: true, createdAt: addDays(now, 0).toISOString(), lastSentAt: null, sentCount: 0 },
  ];

  // Visitors see only real offers. The generated ones stay in the demo admin; SAMPLE_OFFERS=1 publishes them to try the site with many.
  if (process.env.SAMPLE_OFFERS !== "1") for (const j of approved) j.status = "expired";
  jobs.unshift(...REAL_OFFERS.map((j) => ({ ...j })));

  return {
    jobs, applications, documents: new Map(), messages, watchdogs, emails: [], connectors,
    settings: {
      companyName: "DXD s.r.o.", phoneSk: "+421 948 884 804", phoneDe: "+49 179 156 1816", email: "info@dxdgroup.eu",
      address: "Mostová 27, 034 01 Ružomberok, Slovensko",
      heroTitle: "Práca v Nemecku pre slovenských remeselníkov",
      heroSubtitle: "Overené zákazky a podpora v slovenčine.",
      featuredCount: 6, photoSource: (process.env.PHOTO_SOURCE as SiteSettings["photoSource"]) ?? "local",
      emailProvider: process.env.EMAIL_PROVIDER === "brevo" ? "brevo" : "log",
      brevoApiKeyMasked: process.env.BREVO_API_KEY ? `xkeysib-••••${process.env.BREVO_API_KEY.slice(-4)}` : "",
      adminRecipients: ["info@dxdgroup.eu", "nabor@dxdgroup.eu"], watchdogDigestHour: 7,
    },
    users: [
      { id: "u_1", name: "Demo Admin", email: "admin@dxd.demo", role: "owner", twoFactor: true, lastLoginAt: addDays(now, -1).toISOString() },
      { id: "u_2", name: "Martin (nábor)", email: "martin@dxdgroup.eu", role: "recruiter", twoFactor: true, lastLoginAt: addDays(now, -2).toISOString() },
      { id: "u_3", name: "Tomáš (Nemecko)", email: "tomas@dxdgroup.eu", role: "admin", twoFactor: false, lastLoginAt: null },
    ],
    sessions: new Map(), seq: 64,
  };
}

export let store: Store = seed();
export function resetStore() { store = seed(); return store; }
export const newId = uid;
