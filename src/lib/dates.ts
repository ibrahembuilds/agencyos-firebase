import { format } from "date-fns";

/**
 * Due dates and event dates are calendar days ("2026-03-01"), not moments in time.
 * `new Date("2026-03-01")` means midnight UTC, which is the previous day anywhere
 * west of Greenwich, so always go through these helpers.
 */
export function parseDay(day: string): Date {
  const [year, month, date] = day.slice(0, 10).split("-").map(Number);
  return new Date(year, month - 1, date);
}

export const toDay = (date: Date) => format(date, "yyyy-MM-dd");

export const today = () => toDay(new Date());

export const formatDay = (day: string, pattern = "MMM d, yyyy") => format(parseDay(day), pattern);
