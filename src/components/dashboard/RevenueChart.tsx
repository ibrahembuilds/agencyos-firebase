import { format, startOfMonth, subMonths } from "date-fns";
import { useMoney } from "@/data/profile";
import type { Invoice } from "@/data/queries";
import { formatMoney } from "@/lib/money";

/** The day an invoice was paid. Invoices paid before that was recorded use their creation. */
const paidOn = (invoice: Invoice) => invoice.paid_date ?? invoice.created_at;

/** Paid invoices over the last six months. */
export function RevenueChart({ invoices }: { invoices: Invoice[] }) {
  const { currency } = useMoney();
  const months = Array.from({ length: 6 }, (_, index) => {
    const month = startOfMonth(subMonths(startOfMonth(new Date()), 5 - index));
    const key = format(month, "yyyy-MM");
    const total = invoices
      .filter((invoice) => invoice.status === "paid" && paidOn(invoice).startsWith(key))
      .reduce((sum, invoice) => sum + invoice.amount, 0);
    return { key, label: format(month, "MMM"), total };
  });
  const highest = Math.max(...months.map((month) => month.total), 1);
  const compact = new Intl.NumberFormat(undefined, {
    style: "currency",
    currency,
    notation: "compact",
    maximumFractionDigits: 1,
  });

  return (
    <>
      <ul className="flex h-40 gap-2 border-b">
        {months.map(({ key, label, total }) => (
          <li
            key={key}
            title={`${label}: ${formatMoney(total, currency)}`}
            className="flex flex-1 flex-col items-center justify-end rounded-t-md hover:bg-muted/60"
          >
            <span className="mb-1 text-xs tabular-nums text-foreground">
              <span className="sr-only">{label}: </span>
              {total > 0 ? compact.format(total) : <span className="text-muted-foreground">–</span>}
            </span>
            <span
              aria-hidden
              className="w-full max-w-10 rounded-t bg-primary"
              // 85% leaves room for the amount above the tallest bar.
              style={{ height: `${(total / highest) * 85}%` }}
            />
          </li>
        ))}
      </ul>
      <div aria-hidden className="mt-2 flex gap-2 text-center text-xs text-muted-foreground">
        {months.map(({ key, label }) => (
          <span key={key} className="flex-1">
            {label}
          </span>
        ))}
      </div>
    </>
  );
}
