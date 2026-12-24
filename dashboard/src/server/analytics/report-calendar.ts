import { addDays, previousPeriod, type Period } from "./period";
import type { AnalyticsReportType } from "../../generated/prisma/client";

export const reportTypes = ["DAILY", "WEEKLY", "MONTHLY"] as const;
export const reportLabels = { DAILY: "Daily", WEEKLY: "Weekly", MONTHLY: "Monthly" } as const;
export const reportTimeZone = "Asia/Manila";

export function calendarDay(now: Date, timeZone: string) {
  const parts = Object.fromEntries(new Intl.DateTimeFormat("en-US", {
    timeZone, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", hourCycle: "h23",
  }).formatToParts(now).map(({ type, value }) => [type, value]));
  return { day: `${parts.year}-${parts.month}-${parts.day}`, hour: Number(parts.hour) };
}

export function reportPeriod(type: AnalyticsReportType, start: string): Period {
  if (type === "DAILY") return { start, end: start };
  if (type === "WEEKLY") return { start, end: addDays(start, 6) };
  const end = new Date(start + "T00:00:00Z");
  end.setUTCMonth(end.getUTCMonth() + 1, 0);
  return { start, end: end.toISOString().slice(0, 10) };
}

export function reportComparison(type: AnalyticsReportType, period: Period) {
  if (type === "DAILY") return null;
  if (type === "WEEKLY") return previousPeriod(period);
  return reportPeriod("MONTHLY", addDays(period.start, -1).slice(0, 7) + "-01");
}

export function dueReports(now: Date, timeZone: string, latestDay: string) {
  const local = calendarDay(now, timeZone);
  const weekday = new Date(local.day + "T00:00:00Z").getUTCDay();
  const monday = addDays(local.day, -((weekday + 6) % 7));
  const weekStart = addDays(monday, local.day === monday && local.hour < 8 ? -14 : -7);
  const first = local.day.slice(0, 7) + "-01";
  const lastMonth = reportComparison("MONTHLY", { start: first, end: first })!;
  const monthly = local.day === first && local.hour < 8 ? reportComparison("MONTHLY", lastMonth)! : lastMonth;
  return { DAILY: reportPeriod("DAILY", latestDay), WEEKLY: reportPeriod("WEEKLY", weekStart), MONTHLY: monthly };
}
