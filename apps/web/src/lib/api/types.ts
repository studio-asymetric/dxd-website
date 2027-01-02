import type {
  Application, ApplicationInput, Connector, ContactInput, ContactMessage, Dashboard, Email, InquiryInput, Job, JobFilters, Meta,
  Paged, Reference, SiteSettings, Watchdog, WatchdogInput, AdminUser, JobStatus,
} from "@dxd/contract";

export type PublicSite = Omit<SiteSettings, "brevoApiKeyMasked" | "adminRecipients">;
export type WatchdogRow = Watchdog & { matching: number };

/** Everything the website needs from a backend. Mock and real API both implement this. */
export interface DxdApi {
  site(): Promise<PublicSite>;
  meta(): Promise<Meta>;
  listJobs(f: JobFilters): Promise<Paged<Job>>;
  featuredJobs(): Promise<Job[]>;
  references(): Promise<Reference[]>;
  getJob(slug: string): Promise<{ job: Job; similar: Job[] }>;
  submitApplication(a: ApplicationInput): Promise<{ ok: boolean; id: string }>;
  submitInquiry(i: InquiryInput): Promise<{ ok: boolean }>;
  sendContact(c: ContactInput): Promise<{ ok: boolean }>;
  createWatchdog(w: WatchdogInput): Promise<{ ok: boolean; token: string; matching: number }>;
  previewWatchdog(w: WatchdogInput): Promise<{ matching: number }>;
  getWatchdog(token: string): Promise<{ watchdog: Watchdog; matching: Job[] }>;
  confirmWatchdog(token: string): Promise<Watchdog>;
  updateWatchdog(token: string, patch: Partial<WatchdogInput>): Promise<Watchdog>;
  cancelWatchdog(token: string): Promise<{ ok: boolean }>;
}

/** Admin screens. In production DXD's own admin replaces these; they are mock-only. */
export interface AdminApi {
  login(email: string, password: string): Promise<{ token: string; twoFactorRequired: boolean }>;
  verify2fa(token: string, code: string): Promise<{ ok: boolean; user: AdminUser }>;
  dashboard(): Promise<Dashboard>;
  connectors(): Promise<Connector[]>;
  toggleConnector(id: string): Promise<Connector>;
  runConnector(id: string): Promise<Connector>;
  jobs(status?: JobStatus): Promise<Job[]>;
  updateJob(id: string, patch: Partial<Job>): Promise<{ job: Job; alertsSent: number }>;
  applications(): Promise<Application[]>;
  updateApplication(id: string, patch: Partial<Application>): Promise<Application>;
  messages(): Promise<ContactMessage[]>;
  updateMessage(id: string, patch: Partial<ContactMessage>): Promise<ContactMessage>;
  watchdogs(): Promise<WatchdogRow[]>;
  updateWatchdog(id: string, patch: Partial<Watchdog>): Promise<Watchdog>;
  testWatchdog(id: string): Promise<{ ok: boolean }>;
  runDigest(): Promise<{ sent: number }>;
  emails(): Promise<Omit<Email, "html">[]>;
  email(id: string): Promise<Email>;
  settings(): Promise<SiteSettings>;
  saveSettings(s: Partial<SiteSettings>): Promise<SiteSettings>;
  users(): Promise<AdminUser[]>;
  updateUser(id: string, patch: Partial<AdminUser>): Promise<AdminUser>;
  resetDemo(): Promise<{ ok: boolean }>;
}
