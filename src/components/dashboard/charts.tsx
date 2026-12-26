import { format, startOfMonth, subMonths } from "date-fns";
import type { ReactNode } from "react";
import type { Invoice, Project, Task } from "@/data/queries";
import { useMoney } from "@/data/profile";
import { formatMoney } from "@/lib/money";
import { PRIORITY, PROJECT_STATUS, statusOptions } from "@/lib/statuses";

function ChartPanel({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <section className="panel flex flex-col p-6">
      <h2 className="text-lg text-foreground">{title}</h2>
      <p className="mb-6 text-sm text-muted-foreground">{description}</p>
      {children}
    </section>
  );
}

/** The day an invoice was paid. Invoices paid before that was recorded use their creation. */
const paidOn = (invoice: Invoice) => invoice.paid_date ?? invoice.created_at;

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
    <ChartPanel title="Revenue" description="Paid invoices over the last six months">
      <ul className="mt-auto flex h-56 gap-2 border-b">
        {months.map(({ key, label, total }) => (
          <li
            key={key}
            title={`${label}: ${formatMoney(total, currency)}`}
            className="group relative flex flex-1 flex-col items-center justify-end rounded-t-md pb-0 hover:bg-muted/60"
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
    </ChartPanel>
  );
}

function Bars({ rows }: { rows: { label: string; value: string; share: number }[] }) {
  return (
    <ul className="my-auto space-y-5">
      {rows.map(({ label, value, share }) => (
        <li key={label} title={`${label}: ${value}`}>
          <p className="mb-1.5 flex justify-between gap-2 text-sm">
            <span className="text-foreground">{label}</span>{" "}
            <span className="tabular-nums text-muted-foreground">{value}</span>
          </p>
          <div aria-hidden className="h-2 overflow-hidden rounded-full bg-muted">
            <div className="h-full rounded-full bg-primary" style={{ width: `${share * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

export function ProjectStatusChart({ projects }: { projects: Project[] }) {
  return (
    <ChartPanel title="Projects by status" description={`${projects.length} in total`}>
      <Bars
        rows={statusOptions(PROJECT_STATUS).map(({ value, label }) => {
          const count = projects.filter((project) => project.status === value).length;
          return { label, value: String(count), share: count / (projects.length || 1) };
        })}
      />
    </ChartPanel>
  );
}

export function TaskProgressChart({ tasks }: { tasks: Task[] }) {
  return (
    <ChartPanel title="Tasks done" description="Finished tasks out of all tasks, by priority">
      <Bars
        rows={statusOptions(PRIORITY).map(({ value, label }) => {
          const all = tasks.filter((task) => task.priority === value);
          const done = all.filter((task) => task.completed).length;
          return { label, value: `${done} of ${all.length}`, share: done / (all.length || 1) };
        })}
      />
    </ChartPanel>
  );
}
