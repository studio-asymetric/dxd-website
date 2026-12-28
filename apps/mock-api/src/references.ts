import type { Reference } from "@dxd/contract";

// Projects are real DXD jobs with their own photos. Client names stay out, and only photos without people are used
// (both need consent first).
//
// To add facts to a finished job, give it details: ["120 m² strechy", "3 týždne"].
// A real review from Google: copy the text, drop `sample`, add source: { name: "Google", url: "https://…" }.
//
// Reviews are SAMPLE CONTENT: names and quotes are invented. Replace them with real ones and drop `sample`.
export const REFERENCES: Reference[] = [
  { id: "ref_1", kind: "review", sample: true, workerName: "Peter", profession: "Pokrývač", photoUrl: "photos/zakazky/pokryvac.jpg", quote: "Dohodnuté bolo všetko, čo mi sľúbili. Faktúra chodí na čas a ubytovanie je blízko stavby." },
  { id: "ref_2", kind: "review", sample: true, workerName: "Jozef", profession: "Omietkar", photoUrl: "photos/zakazky/omietkar.jpg", quote: "Prvýkrát v Nemecku a bál som sa jazyka. Na mieste mi všetko vysvetlili po slovensky." },
  { id: "ref_3", kind: "review", sample: true, workerName: "Marek", profession: "Tesár", photoUrl: "photos/zakazky/tesar.jpg", quote: "Po návrate som cez DXD hneď našiel ďalšiu zákazku. Nemusel som nič riešiť sám." },
  { id: "ref_4", kind: "project", title: "Šikmá strecha so zateplením", description: "PIR dosky nad krokvami, kontralaty a laty, utesnenie komínov.", profession: "2 pokrývači", city: "Brémy", photoUrl: "photos/zakazky/bremy.jpg" },
  { id: "ref_5", kind: "project", title: "Ploché strechy", description: "Hydroizolácia a izolácia plochých striech.", profession: "3 pokrývači", city: "Augsburg", photoUrl: "photos/zakazky/augsburg.jpg" },
  { id: "ref_6", kind: "project", title: "Ručné omietky", description: "Omietky v interiéri.", profession: "3 omietkari", city: "Mudau", photoUrl: "photos/zakazky/mudau.jpg" },
  { id: "ref_7", kind: "project", title: "Strešné práce", description: "Strešné a pomocné práce.", profession: "2 pracovníci", city: "Warthausen", photoUrl: "photos/zakazky/warthausen.jpg" },
];
