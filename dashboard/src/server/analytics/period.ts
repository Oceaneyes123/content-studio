import { z } from "zod";
import { AnalyticsError } from "./google";

export const presets = ["7", "28", "90", "365"] as const;
export const formatLabels = { ALL: "Channel-wide", SHORTS: "Shorts", VIDEO_ON_DEMAND: "Long-form" } as const;
export const formats = ["ALL", "SHORTS", "VIDEO_ON_DEMAND"] as const;
export type ContentFilter = typeof formats[number];
export type Period = { start: string; end: string };
export const views = ["overview", "episodes", "discovery", "reports"] as const;
export const episodeSorts = ["views", "published", "title", "averagePercentage", "estimatedMinutes", "subscribersGained"] as const;

const inputSchema = z.object({
  days: z.enum([...presets, "custom"]).default("28"),
  format: z.enum(formats).default("ALL"),
  start: z.union([z.literal(""), z.iso.date()]).default(""),
  end: z.union([z.literal(""), z.iso.date()]).default(""),
});
export type PeriodInput = z.output<typeof inputSchema>;
const dayFormat = new Intl.DateTimeFormat("en-US", {
  timeZone: "America/Los_Angeles", year: "numeric", month: "2-digit", day: "2-digit",
});

export function addDays(day: string, days: number) {
  const result = new Date(day + "T00:00:00Z");
  result.setUTCDate(result.getUTCDate() + days);
  return result.toISOString().slice(0, 10);
}

export function lengthOf({ start, end }: Period) {
  return (Date.parse(end) - Date.parse(start)) / 86_400_000 + 1;
}

export function periodDays(period: Period) {
  return Array.from({ length: lengthOf(period) }, (_, index) => addDays(period.start, index));
}

export function reportingYesterday(now = new Date()) {
  const parts = Object.fromEntries(dayFormat.formatToParts(now).map(({ type, value }) => [type, value]));
  return addDays(`${parts.year}-${parts.month}-${parts.day}`, -1);
}

export function nextPacificMidnight(now = new Date()) {
  const tomorrow = addDays(reportingYesterday(now), 2);
  const candidate = new Date(tomorrow + "T08:00:00Z");
  const hour = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Los_Angeles", hour: "2-digit", hourCycle: "h23",
  }).format(candidate);
  return hour === "01" ? new Date(tomorrow + "T07:00:00Z") : candidate;
}

export function periodInput(input: unknown, yesterday: string): PeriodInput {
  const result = inputSchema.safeParse(input);
  if (!result.success) throw new AnalyticsError("dates");
  const selection = result.data;
  if (selection.days === "custom" && (!selection.start || !selection.end || selection.start < "2005-04-23" ||
      selection.start > selection.end || selection.end > yesterday || lengthOf(selection) > 365)) {
    throw new AnalyticsError("dates");
  }
  return selection;
}

export function periodFor(input: PeriodInput, latest: string): Period | null {
  if (input.days !== "custom") return { start: addDays(latest, 1 - Number(input.days)), end: latest };
  if (input.start > latest) return null;
  return { start: input.start, end: input.end < latest ? input.end : latest };
}

export function previousPeriod(period: Period): Period {
  return { start: addDays(period.start, -lengthOf(period)), end: addDays(period.start, -1) };
}

export function importIsStale(lastSync: Date, now = new Date()) {
  return now.getTime() - lastSync.getTime() > 2 * 86_400_000;
}
