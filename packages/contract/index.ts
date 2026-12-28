/**
 * DXD API contract (v1 proposal).
 * The website only depends on these types. The mock API implements them;
 * the real DXD API is mapped onto them in apps/web/src/lib/api/adapters/dxd.ts.
 */

export type ContractType = "zivnost" | "tpp" | "dohoda" | "brigada" | "agentura";
export type DurationType = "fixed" | "ongoing" | "rolling" | "seasonal";
export type JobStatus = "pending" | "approved" | "rejected" | "expired";

export interface Rate {
  role: string;          // "Elektrikár", "Pomocník"
  amount: number;        // 28
  unit: "hour" | "month" | "day";
  currency: "EUR";
}

export interface Duration {
  type: DurationType;
  start: string | null;  // ISO date, null when rolling
  end: string | null;    // ISO date for fixed
  /** months of the year (1-12) for seasonal jobs */
  seasonMonths?: number[];
}

export interface Location {
  city: string;          // Slovak exonym where common: "Mníchov"
  cityDe: string;        // "München"
  region: string;        // "Bavorsko"
  country: "DE";
  lat: number;
  lng: number;
}

export interface Photo {
  url: string;
  credit?: string;
  creditUrl?: string;
  source: "local" | "unsplash" | "pexels";
}

export interface Job {
  id: string;
  ref: string;           // human reference to quote on the phone, e.g. "DXD-1042"
  slug: string;
  title: string;
  profession: string;    // profession key
  professionLabel: string;
  summary: string;
  description: string;
  location: Location;
  rates: Rate[];
  contractType: ContractType;
  duration: Duration;
  hoursPerWeek: number;
  hoursPlus: boolean;    // "50+"
  positions: number;
  requirements: string[];
  offers: string[];
  languages: { lang: "DE" | "EN"; level: string }[];
  accommodation: boolean;
  tags: string[];
  photo: Photo;
  source: { connectorId: string; connectorName: string; url: string };
  status: JobStatus;
  featured: boolean;
  publishedAt: string;
  recruiter: { name: string; phone: string; whatsapp: boolean };
}

export interface JobFilters {
  q?: string;
  profession?: string;
  city?: string;
  tags?: string[];
  contractType?: ContractType;
  durationType?: DurationType;
  minRate?: number;
  accommodation?: boolean;
  sort?: "newest" | "rate" | "start";
  page?: number;
  pageSize?: number;
}

export interface Paged<T> { items: T[]; total: number; page: number; pageSize: number }

export interface Meta {
  professions: { key: string; label: string; count: number }[];
  cities: { city: string; region: string; count: number }[];
  tags: { tag: string; count: number }[];
  contractTypes: { key: ContractType; label: string }[];
}

export interface ApplicationInput {
  jobId: string;
  name: string;
  phone: string;
  profession: string;
  /** Not asked in the short web form; the recruiter fills these in on the call. Missing means unknown, not "no". */
  whatsapp?: boolean;
  email?: string;
  hasTradeLicence?: boolean;
  hasA1?: boolean;
  languages?: string;
  ownCar?: boolean;
  ownTools?: boolean;
  earliestStart?: string;
  cvFileName?: string;
  cvBase64?: string;
  note?: string;
  gdpr: boolean;
}

export interface Application extends Omit<ApplicationInput, "cvBase64"> {
  id: string;
  jobTitle: string;
  jobRef: string;
  createdAt: string;
  status: "new" | "contacted" | "placed" | "rejected";
  adminNote?: string;
}

export interface ContactInput { name: string; contact: string; message: string }
export interface ContactMessage extends ContactInput { id: string; createdAt: string; handled: boolean }

export type WatchdogFrequency = "instant" | "daily" | "both";
export interface WatchdogInput {
  email: string;
  tags: string[];          // all must match
  cities: string[];        // any may match, empty = anywhere
  minRate?: number;
  frequency: WatchdogFrequency;
}
export interface Watchdog extends WatchdogInput {
  id: string;
  token: string;
  confirmed: boolean;
  active: boolean;
  createdAt: string;
  lastSentAt: string | null;
  sentCount: number;
}

export interface Email {
  id: string;
  to: string;
  subject: string;
  kind: "application-admin" | "application-confirm" | "contact-admin" | "watchdog-confirm" | "watchdog-instant" | "watchdog-digest" | "test";
  html: string;
  createdAt: string;
  provider: "log" | "brevo";
}

export interface Connector {
  id: string;
  name: string;
  url: string;
  status: "ok" | "running" | "paused" | "error";
  schedule: string;
  lastRunAt: string;
  jobsFound: number;
  jobsLastRun: number;
  errorMessage?: string;
  log: { at: string; level: "info" | "warn" | "error"; message: string }[];
}

export interface SiteSettings {
  companyName: string;
  phoneSk: string;
  phoneDe: string;
  email: string;
  address: string;
  heroTitle: string;
  heroSubtitle: string;
  featuredCount: number;
  photoSource: "local" | "unsplash" | "pexels";
  emailProvider: "log" | "brevo";
  brevoApiKeyMasked: string;
  adminRecipients: string[];
  watchdogDigestHour: number;
}

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: "owner" | "admin" | "recruiter";
  twoFactor: boolean;
  lastLoginAt: string | null;
}

export interface Dashboard {
  jobsTotal: number;
  jobsPending: number;
  jobsApprovedToday: number;
  applicationsWeek: number;
  watchdogsActive: number;
  emailsSent: number;
  connectorsOk: number;
  connectorsTotal: number;
  applicationsByDay: { date: string; count: number }[];
}

export const CONTRACT_LABELS: Record<ContractType, string> = {
  zivnost: "Živnosť (na faktúru)",
  tpp: "Trvalý pracovný pomer",
  dohoda: "Dohoda",
  brigada: "Brigáda",
  agentura: "Agentúrne zamestnanie",
};

export const DURATION_LABELS: Record<DurationType, string> = {
  fixed: "Na dobu určitú",
  ongoing: "Dlhodobo",
  rolling: "Nástup priebežne",
  seasonal: "Sezónne",
};

/** A short vertical video (reel) with a worker, filmed during or after their stay. videoUrl is optional: without it the poster is shown. */
export interface Reference {
  id: string;
  kind: "during" | "after";
  /** Vertical 9:16 video, mp4 (H.264), ideally under 15 s and 8 MB. */
  videoUrl?: string;
  /** Poster / fallback image, ideally 9:16. */
  posterUrl: string;
  workerName: string;
  profession: string;
  city: string;
  /** Free text, for example "8 mesiacov" or "od marca 2025". */
  stay: string;
  quote: string;
  /** Optional link to the job or project the person worked on. */
  jobSlug?: string;
}
