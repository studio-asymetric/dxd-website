/**
 * DXD API contract (v1 proposal).
 * The website only depends on these types. The mock API implements them;
 * the real DXD API is mapped onto them in apps/web/src/lib/api/adapters/dxd.ts.
 */

/**
 * Parts of the site that are built but switched off for now. Set to true to bring them back everywhere
 * (menu, footer, job pages, /strazca, admin, e-mails).
 */
export const FEATURES: { watchdog: boolean; homeMap: boolean; heroSearch: boolean } = {
  watchdog: false,
  /** Map of cities on the homepage. Even when on, it shows only with more than five offers. */
  homeMap: false,
  /** Search bar in the homepage hero. The job list keeps its own search. */
  heroSearch: false,
};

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
  /** Last day the offer is shown (ISO date). Missing means until someone takes it down. */
  validUntil?: string;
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
  /** Only professions with a published job, for the search filters. */
  professions: { key: string; label: string; count: number }[];
  /** Every profession DXD recruits for, also without a job right now, for the application form. */
  allProfessions: { key: string; label: string }[];
  cities: { city: string; region: string; count: number }[];
  tags: { tag: string; count: number }[];
  contractTypes: { key: ContractType; label: string }[];
}

/** Papers an applicant sends. A document can be several files, e.g. photos of its pages. */
export type DocumentKind = "cv" | "a1" | "tradeLicence";
export const DOCUMENT_LABELS: Record<DocumentKind, string> = { cv: "Životopis", a1: "Formulár A1", tradeLicence: "Živnostenský list" };
/** An application for one job is accepted only with all of these. The general form requires none. */
export const JOB_DOCUMENTS: DocumentKind[] = ["cv", "a1", "tradeLicence"];
export interface DocumentUpload { kind: DocumentKind; fileName: string; base64: string }

export interface ApplicationInput {
  /** Missing for the general form, where the person looks for work in a profession, not for one job. */
  jobId?: string;
  name: string;
  phone: string;
  profession: string;
  /** The applicant's company number (IČO), 6 to 8 digits. Required when applying for a job. */
  ico?: string;
  /** Not asked in the short web form; the recruiter fills these in on the call. Missing means unknown, not "no". */
  whatsapp?: boolean;
  email?: string;
  hasTradeLicence?: boolean;
  hasA1?: boolean;
  languages?: string;
  ownCar?: boolean;
  ownTools?: boolean;
  earliestStart?: string;
  documents?: DocumentUpload[];
  note?: string;
  gdpr: boolean;
}

export interface Application extends Omit<ApplicationInput, "documents"> {
  /** Without the contents; those are downloaded one by one. */
  documents: Omit<DocumentUpload, "base64">[];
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

interface ReferenceBase {
  id: string;
  profession: string;
  photoUrl?: string;
  /** Illustrative content, not a real person or project. The card then carries a visible "Ukážka" label. */
  sample?: boolean;
}
/** What a person said about working with DXD. The quote leads, the name is a detail. */
export interface ReviewReference extends ReferenceBase {
  kind: "review";
  quote: string;
  workerName: string;
  /** Where the review was first published, e.g. Google. Shown as a link, so visitors can check it is real. */
  source?: { name: string; url: string };
  /** Optional vertical 9:16 video, mp4 (H.264), ideally under 15 s and 8 MB. photoUrl is its poster. */
  videoUrl?: string;
}
/** A finished job: what was done and where. */
export interface ProjectReference extends ReferenceBase {
  kind: "project";
  title: string;
  description: string;
  city: string;
  /** Longer facts about the job (size, length, number of people, materials). The card then gets a "Viac o zákazke" part. */
  details?: string[];
}
export type Reference = ReviewReference | ProjectReference;

/**
 * What a German company sends when it needs people (page /unternehmen). The fields, limits and values are those of
 * DXD's Google script behind the sheet "DXD dopyty", so the server can pass an enquiry on unchanged.
 */
export interface InquiryPosition { role: string; count: number; /** € net per hour and person as typed, e.g. "32,50" */ rate: string }
export const INQUIRY_PAYMENT_DAYS = ["0", "7", "14", "30", "45", "60"] as const;
export const INQUIRY_DURATION_UNITS = ["months", "weeks", "open"] as const;
export const MAX_INQUIRY_POSITIONS = 10;
export interface InquiryInput {
  positions: InquiryPosition[];
  location: string;
  startAsap: boolean;
  /** ISO date, empty when startAsap */
  start: string;
  durationUnit: (typeof INQUIRY_DURATION_UNITS)[number];
  /** "1" to "104", empty when the unit is "open" */
  durationValue: string;
  payment: (typeof INQUIRY_PAYMENT_DAYS)[number];
  company: string;
  contact: string;
  email: string;
  phone: string;
  notes: string;
  consent: boolean;
}
