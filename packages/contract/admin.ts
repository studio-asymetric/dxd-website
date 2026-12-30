/** Types shared by the production API (apps/api) and its admin (apps/web/src/admin/live). */
import type { AdminUser, Application, DocumentKind, InquiryInput, Job, Reference, SiteSettings } from "./index.ts";

export type Role = AdminUser["role"];

/** `setup` appears on the first login: the person scans the QR code before entering the first 6-digit code. */
export interface LoginResult { step: "code" | "setup"; setup?: { secret: string; qrSvg: string } }

/** What the job form sends. The API adds the id, reference, address, tags and dates. */
export type JobInput = Pick<Job,
  "title" | "professionLabel" | "description" | "location" | "rates" | "contractType" | "duration" | "hoursPerWeek" |
  "hoursPlus" | "positions" | "requirements" | "offers" | "languages" | "accommodation" | "featured" | "recruiter" | "validUntil"
> & { photoUrl: string; status: "pending" | "approved" };

/** `check`: the script may already hold this application, so a person decides instead of risking a second row. */
export type DeliveryState = "off" | "waiting" | "failing" | "check" | "delivered";
export interface AdminApplication extends Pick<Application, "id" | "name" | "phone" | "profession" | "jobTitle" | "jobRef" | "createdAt" | "status" | "adminNote"> {
  documents: { id: string; kind: DocumentKind; fileName: string; size: number }[];
  delivery: { state: DeliveryState; attempts: number; lastError?: string; deliveredAt?: string; number?: string };
  ico: string;
}

export interface AdminInquiry extends Omit<InquiryInput, "consent"> {
  id: string;
  createdAt: string;
  handled: boolean;
  delivery: AdminApplication["delivery"];
}

export type EditableSettings = Pick<SiteSettings, "companyName" | "phoneSk" | "phoneDe" | "email" | "address" | "heroTitle" | "heroSubtitle" | "featuredCount">;

export interface Overview {
  jobsPublished: number;
  applicationsNew: number;
  applicationsWeek: number;
  deliveryOn: boolean;
  /** Someone gets an e-mail about a new application, from the Google script or from this server. */
  noticesOn: boolean;
  deliveriesWaiting: number;
  deliveriesFailing: number;
  deliveriesToCheck: number;
  inquiriesNew: number;
  inquiryDeliveryOn: boolean;
  /** Someone gets an e-mail about a new enquiry from a company. */
  inquiryNoticesOn: boolean;
  /** Enquiries that failed to reach the sheet, or that a person has to look up there. */
  inquiriesStuck: number;
  lastBackupAt: string | null;
  freeDiskMb: number;
}

export interface Catalog {
  professions: string[];
  cities: { city: string; cityDe: string; region: string; lat: number; lng: number }[];
  photos: string[];
}

export type ReferenceInput = Reference extends infer R ? (R extends Reference ? Omit<R, "id" | "sample"> : never) : never;
