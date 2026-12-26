import { describe, expect, it } from "vitest";
import { invoiceStatus, nextInvoiceNumber } from "./invoices";

describe("nextInvoiceNumber", () => {
  it("starts at one each year", () => {
    expect(nextInvoiceNumber([], 2026)).toBe("INV-2026-0001");
    expect(nextInvoiceNumber(["INV-2025-0042"], 2026)).toBe("INV-2026-0001");
  });

  it("does not reuse a number after an invoice was deleted", () => {
    expect(nextInvoiceNumber(["INV-2026-0001", "INV-2026-0003"], 2026)).toBe("INV-2026-0004");
  });

  it("ignores numbers written by hand", () => {
    expect(nextInvoiceNumber(["ACME-7", "INV-2026-draft", "INV-2026-0002"], 2026)).toBe(
      "INV-2026-0003",
    );
  });
});

describe("invoiceStatus", () => {
  const status = (status: string, due_date: string | null) =>
    invoiceStatus({ status, due_date }, "2026-03-10");

  it("is overdue from the day after the due date", () => {
    expect(status("pending", "2026-03-09")).toBe("overdue");
    expect(status("pending", "2026-03-10")).toBe("pending");
  });

  it("is never overdue once paid, or without a due date", () => {
    expect(status("paid", "2026-01-01")).toBe("paid");
    expect(status("pending", null)).toBe("pending");
  });
});
