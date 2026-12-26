import { today } from "./dates";

export type InvoiceStatus = "pending" | "paid" | "overdue";

/** Overdue is worked out from the due date, so it is never stale. */
export function invoiceStatus(
  invoice: { status: string; due_date: string | null },
  now = today(),
): InvoiceStatus {
  if (invoice.status === "paid") return "paid";
  return invoice.due_date && invoice.due_date < now ? "overdue" : "pending";
}

/**
 * Continues from the highest number used this year. Counting invoices instead would
 * reuse a number, and fail, as soon as one had been deleted.
 */
export function nextInvoiceNumber(existing: string[], year = new Date().getFullYear()): string {
  const prefix = `INV-${year}-`;
  const highest = existing
    .filter((number) => number.startsWith(prefix))
    .map((number) => Number(number.slice(prefix.length)))
    .reduce((max, number) => (number > max ? number : max), 0);
  return `${prefix}${String(highest + 1).padStart(4, "0")}`;
}
