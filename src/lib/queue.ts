import { CLINIC_TIMEZONE } from "./constants";
import type { EntryStatus, QueueEntryPublic } from "./types";

export const ACTIVE_ENTRY_STATUSES: EntryStatus[] = ["WAITING", "CALLED", "CONSULTING"];

export const ENTRY_STATUS_LABEL: Record<EntryStatus, string> = {
  WAITING: "Waiting",
  CALLED: "Called",
  CONSULTING: "Consulting",
  COMPLETED: "Completed",
  SKIPPED: "Skipped",
  CANCELLED: "Cancelled",
  NO_SHOW: "No show",
};

export const QUEUE_STATUS_LABEL: Record<string, string> = {
  NOT_STARTED: "Not started",
  ACTIVE: "Active",
  PAUSED: "Paused",
  COMPLETED: "Completed",
};

export function localToday(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: CLINIC_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

export function formatToken(token: number): string {
  return `#${token}`;
}

export function patientsAhead(entries: QueueEntryPublic[], myToken: number): number {
  return entries.filter(
    (e) => e.token_number < myToken && ACTIVE_ENTRY_STATUSES.includes(e.status),
  ).length;
}

export function estimateWait(entries: QueueEntryPublic[], myToken: number, avgMin: number): number {
  return patientsAhead(entries, myToken) * avgMin;
}

export function formatMinutes(min: number): string {
  if (min <= 0) return "0 min";
  if (min < 60) return `${Math.round(min)} min`;
  const h = Math.floor(min / 60);
  const m = Math.round(min % 60);
  return m > 0 ? `${h} hr ${m} min` : `${h} hr`;
}

export function formatTime(time: string | null): string {
  if (!time) return "—";
  return time.slice(0, 5);
}

export function sortByToken(a: { token_number: number }, b: { token_number: number }): number {
  return a.token_number - b.token_number;
}
