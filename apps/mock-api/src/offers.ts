import type { Job } from "@dxd/contract";
import { BASE_PATH, RECRUITERS } from "./data.ts";

/** Real DXD offers, in DXD's own words. These are what the website shows; the generated samples are hidden (see store.ts). */
export const REAL_OFFERS: Job[] = [
  {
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
    photo: { url: `${BASE_PATH}/photos/building.jpg`, source: "local", credit: "DXD" },
    source: { connectorId: "dxd", connectorName: "DXD", url: "" },
    status: "approved", featured: true, publishedAt: "2026-12-28T15:12:00.000Z",
    recruiter: RECRUITERS[0],
  },
];
