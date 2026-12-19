// Static reference data for the mock: cities, professions, connectors, photos.

export const BASE_PATH = process.env.PUBLIC_BASE_PATH ?? "/dxd";

export interface City { city: string; cityDe: string; region: string; lat: number; lng: number }
export const CITIES: City[] = [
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
];

export interface Profession {
  key: string;
  label: string;          // singular, for cards
  plural: string;
  titles: string[];
  photos: string[];       // local photo file names
  photoQuery: string;     // English query for Pexels/Unsplash
  rate: [number, number]; // €/h range
  requirements: string[];
  keywords: string[];
}

export const PROFESSIONS: Profession[] = [
  { key: "elektrikar", label: "Elektrikár", plural: "Elektrikári", titles: ["Elektrikár na priemyselné inštalácie", "Elektrikár pre bytovú výstavbu", "Elektrikár na rozvádzače"], photos: ["building.jpg", "scaffold-worker.jpg"], photoQuery: "electrician construction", rate: [24, 32], requirements: ["Elektrikárska vyhláška", "Prax 2+ roky"], keywords: ["rozvádzače", "priemysel"] },
  { key: "fotovoltika", label: "Montér fotovoltiky", plural: "Montéri fotovoltiky", titles: ["Elektrikár na fotovoltiku", "Montér solárnych panelov", "Montér FVE na strechy"], photos: ["scaffold-sky.jpg", "scaffold-worker.jpg"], photoQuery: "solar panel installation", rate: [22, 29], requirements: ["Práca vo výškach", "Prax s FVE výhodou"], keywords: ["fotovoltika", "výšky"] },
  { key: "zvarac", label: "Zvárač", plural: "Zvárači", titles: ["Zvárač MIG/MAG", "Zvárač TIG nerez", "Zvárač oceľových konštrukcií"], photos: ["welding-sparks.jpg", "welder-mask.jpg", "welding-workshop.jpg"], photoQuery: "welder sparks", rate: [23, 30], requirements: ["Zváračský preukaz", "Čítanie výkresov"], keywords: ["MIG/MAG", "TIG"] },
  { key: "monter", label: "Montér", plural: "Montéri", titles: ["Montér oceľových konštrukcií", "Montér strojných zariadení", "Montér hál"], photos: ["scaffold-tall.jpg", "building.jpg"], photoQuery: "steel construction worker", rate: [21, 27], requirements: ["Práca vo výškach", "Čítanie výkresov"], keywords: ["oceľ", "výšky"] },
  { key: "vzt", label: "Montér vzduchotechniky", plural: "Montéri vzduchotechniky", titles: ["Montér VZT", "Montér klimatizácií", "Montér vzduchotechniky pre priemysel"], photos: ["building.jpg", "scaffold-tall.jpg"], photoQuery: "hvac installation", rate: [22, 28], requirements: ["Prax s VZT", "Chladiarsky preukaz výhodou"], keywords: ["VZT", "klimatizácia"] },
  { key: "sadrokarton", label: "Sádrokartonista", plural: "Sádrokartonisti", titles: ["Sádrokartonista na interiéry", "Sádrokartonista pre hotelový projekt", "Montér suchej výstavby"], photos: ["building.jpg"], photoQuery: "drywall installer", rate: [20, 26], requirements: ["Prax v suchej výstavbe"], keywords: ["interiér", "suchá výstavba"] },
  { key: "lesenar", label: "Lešenár", plural: "Lešenári", titles: ["Lešenár", "Montér lešení pre priemysel", "Lešenár na bytové domy"], photos: ["scaffold-sky.jpg", "scaffold-tall.jpg", "scaffold-worker.jpg"], photoQuery: "scaffolding worker", rate: [20, 25], requirements: ["Práca vo výškach", "Fyzická zdatnosť"], keywords: ["lešenie", "výšky"] },
  { key: "pokryvac", label: "Pokrývač", plural: "Pokrývači", titles: ["Pokrývač", "Klampiar-pokrývač", "Pokrývač plochých striech"], photos: ["scaffold-worker.jpg", "scaffold-sky.jpg"], photoQuery: "roofer roof", rate: [21, 27], requirements: ["Práca vo výškach", "Prax 2+ roky"], keywords: ["strechy", "výšky"] },
  { key: "omietkar", label: "Omietkar", plural: "Omietkari", titles: ["Omietkar", "Omietkar na zatepľovanie", "Fasádnik"], photos: ["building.jpg", "scaffold-tall.jpg"], photoQuery: "plasterer wall", rate: [19, 25], requirements: ["Prax s omietkami"], keywords: ["fasády", "zatepľovanie"] },
  { key: "skladnik", label: "Skladník", plural: "Skladníci", titles: ["Inventúra v sklade", "Skladník s VZV", "Pracovník logistiky"], photos: ["warehouse-jacket.jpg"], photoQuery: "warehouse worker", rate: [16, 23], requirements: ["Preukaz VZV výhodou"], keywords: ["sklad", "VZV"] },
  { key: "instalater", label: "Inštalatér", plural: "Inštalatéri", titles: ["Inštalatér", "Inštalatér vykurovania", "Montér sanity"], photos: ["building.jpg"], photoQuery: "plumber pipes", rate: [21, 28], requirements: ["Prax 2+ roky", "Vlastné ručné náradie"], keywords: ["kúrenie", "voda"] },
  { key: "zamocnik", label: "Zámočník", plural: "Zámočníci", titles: ["Zámočník", "Strojný zámočník", "Zámočník pre údržbu"], photos: ["welding-workshop.jpg", "welding-sparks.jpg"], photoQuery: "metalworker workshop", rate: [21, 27], requirements: ["Čítanie výkresov", "Prax v kovovýrobe"], keywords: ["kov", "údržba"] },
];

export const CONNECTORS = [
  { id: "stepstone", name: "StepStone", url: "https://www.stepstone.de" },
  { id: "indeed", name: "Indeed Deutschland", url: "https://de.indeed.com" },
  { id: "arbeitsagentur", name: "Jobbörse der Bundesagentur für Arbeit", url: "https://www.arbeitsagentur.de/jobsuche" },
  { id: "xing", name: "XING Jobs", url: "https://www.xing.com/jobs" },
  { id: "monster", name: "Monster.de", url: "https://www.monster.de" },
  { id: "kimeta", name: "Kimeta", url: "https://www.kimeta.de" },
  { id: "jobware", name: "Jobware", url: "https://www.jobware.de" },
  { id: "baujobs", name: "Baujobs.de", url: "https://www.baujobs.de" },
];

export const RECRUITERS = [
  { name: "Martin, DXD nábor", phone: "+421 948 884 804", whatsapp: true },
  { name: "Tomáš, DXD Nemecko", phone: "+49 179 156 1816", whatsapp: true },
];

export const OFFERS = [
  "Dlhodobé a stabilné projekty v Nemecku",
  "Pravidelná fakturácia a včasné úhrady",
  "Podpora a komunikácia v slovenskom jazyku",
  "Férové a transparentné podmienky",
];

export const BASE_REQUIREMENTS: Record<string, string[]> = {
  zivnost: ["Aktívna živnosť (SZČO)", "Formulár A1"],
  tpp: ["Občan EÚ", "Platný doklad totožnosti"],
  dohoda: ["Občan EÚ"],
  brigada: ["Vek 18+"],
  agentura: ["Občan EÚ", "Ochota cestovať"],
};
