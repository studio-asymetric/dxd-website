import type { Job, Reference } from "@dxd/contract";
import type { Catalog, EditableSettings } from "@dxd/contract/admin.ts";

/** Starting values offered in the admin. DXD can type any other profession or city there. */
export const CATALOG: Catalog = {
  professions: [
    "Elektrikár", "Montér fotovoltiky", "Zvárač", "Montér", "Montér vzduchotechniky", "Sádrokartonista",
    "Lešenár", "Pokrývač", "Omietkar", "Skladník", "Inštalatér", "Zámočník",
  ],
  cities: [
    { city: "Mníchov", cityDe: "München", region: "Bavorsko", lat: 48.137, lng: 11.575 },
    { city: "Berlín", cityDe: "Berlin", region: "Berlín", lat: 52.52, lng: 13.405 },
    { city: "Hamburg", cityDe: "Hamburg", region: "Hamburg", lat: 53.551, lng: 9.993 },
    { city: "Kolín", cityDe: "Köln", region: "Severné Porýnie-Vestfálsko", lat: 50.938, lng: 6.96 },
    { city: "Frankfurt nad Mohanom", cityDe: "Frankfurt am Main", region: "Hesensko", lat: 50.11, lng: 8.682 },
    { city: "Stuttgart", cityDe: "Stuttgart", region: "Bádensko-Württembersko", lat: 48.776, lng: 9.183 },
    { city: "Düsseldorf", cityDe: "Düsseldorf", region: "Severné Porýnie-Vestfálsko", lat: 51.227, lng: 6.773 },
    { city: "Lipsko", cityDe: "Leipzig", region: "Sasko", lat: 51.34, lng: 12.375 },
    { city: "Drážďany", cityDe: "Dresden", region: "Sasko", lat: 51.05, lng: 13.738 },
    { city: "Norimberg", cityDe: "Nürnberg", region: "Bavorsko", lat: 49.452, lng: 11.077 },
    { city: "Brémy", cityDe: "Bremen", region: "Brémy", lat: 53.079, lng: 8.802 },
    { city: "Hannover", cityDe: "Hannover", region: "Dolné Sasko", lat: 52.375, lng: 9.732 },
    { city: "Rastede", cityDe: "Rastede", region: "Dolné Sasko", lat: 53.245, lng: 8.198 },
    { city: "Ingolstadt", cityDe: "Ingolstadt", region: "Bavorsko", lat: 48.766, lng: 11.426 },
    { city: "Rezno", cityDe: "Regensburg", region: "Bavorsko", lat: 49.013, lng: 12.101 },
    { city: "Wolfsburg", cityDe: "Wolfsburg", region: "Dolné Sasko", lat: 52.427, lng: 10.78 },
    { city: "Mannheim", cityDe: "Mannheim", region: "Bádensko-Württembersko", lat: 49.487, lng: 8.466 },
    { city: "Karlsruhe", cityDe: "Karlsruhe", region: "Bádensko-Württembersko", lat: 49.007, lng: 8.404 },
    { city: "Augsburg", cityDe: "Augsburg", region: "Bavorsko", lat: 48.371, lng: 10.898 },
    { city: "Dortmund", cityDe: "Dortmund", region: "Severné Porýnie-Vestfálsko", lat: 51.514, lng: 7.468 },
    { city: "Essen", cityDe: "Essen", region: "Severné Porýnie-Vestfálsko", lat: 51.455, lng: 7.011 },
    { city: "Erfurt", cityDe: "Erfurt", region: "Durínsko", lat: 50.978, lng: 11.029 },
    { city: "Magdeburg", cityDe: "Magdeburg", region: "Sasko-Anhaltsko", lat: 52.12, lng: 11.627 },
    { city: "Kiel", cityDe: "Kiel", region: "Šlezvicko-Holštajnsko", lat: 54.323, lng: 10.123 },
    { city: "Rostock", cityDe: "Rostock", region: "Meklenbursko-Predpomoransko", lat: 54.092, lng: 12.099 },
  ],
  photos: [
    "photos/building.jpg", "photos/scaffold-sky.jpg", "photos/scaffold-tall.jpg", "photos/scaffold-worker.jpg",
    "photos/warehouse-jacket.jpg", "photos/welder-mask.jpg", "photos/welding-sparks.jpg", "photos/welding-workshop.jpg",
  ],
};

export const DEFAULT_SETTINGS: EditableSettings = {
  companyName: "DXD s.r.o.", phoneSk: "+421 948 884 804", phoneDe: "+49 179 156 1816", email: "info@dxdgroup.eu",
  address: "Mostová 27, 034 01 Ružomberok, Slovensko",
  heroTitle: "Práca v Nemecku pre slovenských remeselníkov", heroSubtitle: "Overené zákazky a podpora v slovenčine.",
  featuredCount: 6,
};

/** Finished DXD jobs. The invented sample reviews of the demo are deliberately not here. */
export const FIRST_REFERENCES: Reference[] = [
  { id: "ref_bremy", kind: "project", title: "Šikmá strecha so zateplením", description: "PIR dosky nad krokvami, kontralaty a laty, utesnenie komínov.", profession: "2 pokrývači", city: "Brémy", photoUrl: "photos/zakazky/bremy.jpg" },
  { id: "ref_augsburg", kind: "project", title: "Ploché strechy", description: "Hydroizolácia a izolácia plochých striech.", profession: "3 pokrývači", city: "Augsburg", photoUrl: "photos/zakazky/augsburg.jpg" },
  { id: "ref_mudau", kind: "project", title: "Ručné omietky", description: "Omietky v interiéri.", profession: "3 omietkari", city: "Mudau", photoUrl: "photos/zakazky/mudau.jpg" },
  { id: "ref_warthausen", kind: "project", title: "Strešné práce", description: "Strešné a pomocné práce.", profession: "2 pracovníci", city: "Warthausen", photoUrl: "photos/zakazky/warthausen.jpg" },
];

/** DXD's first real offer, so that a new server does not start empty. From then on DXD edits it in the admin. */
export const FIRST_OFFER: Job = {
  id: "job_barleben", ref: "DXD-2001", slug: "montaz-zemnicov-barleben", title: "Montáž zemničov",
  profession: "monter", professionLabel: "Montér",
  summary: "Montér · Barleben · približne 50 h/týždeň",
  description: "Zákazka v Nemecku pre živnostníkov v Barlebene pri Magdeburgu. Hľadáme 2 montérov alebo montérky. " +
    "Pracuje sa približne 50 hodín týždenne, s možnosťou práce aj v sobotu. " +
    "V partii stačí 1 človek s pracovnou nemčinou. Elektrotechnickú kvalifikáciu podľa § 21 potrebuje taktiež aspoň 1 člen partie. " +
    "Na stavbu cestujete vlastným autom.",
  location: { city: "Barleben", cityDe: "Barleben", region: "Sasko-Anhaltsko", country: "DE", lat: 52.2, lng: 11.62 },
  rates: [
    { role: "Montér", amount: 25, unit: "hour", currency: "EUR" },
    { role: "S nemčinou B1", amount: 27, unit: "hour", currency: "EUR" },
  ],
  contractType: "zivnost",
  duration: { type: "fixed", start: "2027-01-18", end: "2027-07-02" },
  hoursPerWeek: 50, hoursPlus: false, positions: 2,
  requirements: [
    "Živnosť, A1 a Freistellung",
    "Prax s uzemnením alebo zemnými prácami",
    "Vodičský preukaz skupiny B",
    "Vlastné náradie, ochranné pomôcky a obuv S3",
  ],
  offers: [
    "Ubytovanie vám nájdeme a zabezpečíme. Cenu odpočítame z faktúry.",
    "Pomôžeme s A1 aj Freistellung.",
    "Faktúry platíme do 14 dní.",
    "Po dobre odvedenej zákazke vám nájdeme ďalšiu.",
  ],
  languages: [], // only one person in the crew needs German; the description says so
  accommodation: true,
  tags: ["montér", "Barleben", "Sasko-Anhaltsko", "živnosť", "na dobu určitú", "ubytovanie", "zemné práce", "uzemnenie"],
  photo: { url: "photos/building.jpg", source: "local" },
  source: { connectorId: "dxd", connectorName: "DXD", url: "" },
  validUntil: "2027-01-18", status: "approved", featured: true, publishedAt: "2026-12-28T15:12:00.000Z",
  recruiter: { name: "DXD nábor", phone: "+421 948 884 804", whatsapp: true },
};
