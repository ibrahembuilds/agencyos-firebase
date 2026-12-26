import { CheckCircle2, FileText, Pencil, Plus, Trash2, Undo2 } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";
import { ConfirmDelete } from "@/components/app/ConfirmDelete";
import { EmptyState } from "@/components/app/EmptyState";
import { IconButton } from "@/components/app/IconButton";
import { PageHeader } from "@/components/app/PageHeader";
import { QueryState } from "@/components/app/QueryState";
import { StatusBadge } from "@/components/app/StatusBadge";
import { FormDialog } from "@/components/forms/FormDialog";
import { SelectField, TextField } from "@/components/forms/fields";
import { Button } from "@/components/ui/button";
import { useInsert, useRemove, useUpdate } from "@/data/crud";
import { useMoney } from "@/data/profile";
import { useClients, useInvoices, useProjects, type Invoice } from "@/data/queries";
import { formatDay, today } from "@/lib/dates";
import { invoiceStatus, nextInvoiceNumber, type InvoiceStatus } from "@/lib/invoices";
import { INVOICE_STATUS, statusOf } from "@/lib/statuses";

export default function Invoices() {
  const invoices = useInvoices();
  // Undefined when closed, null for a new invoice.
  const [editing, setEditing] = useState<Invoice | null>();
  const numbers = invoices.data?.map((invoice) => invoice.invoice_number) ?? [];

  return (
    <>
      <PageHeader title="Invoices" description="What you've billed, and what's been paid.">
        <Button onClick={() => setEditing(null)} disabled={!invoices.data}>
          <Plus /> New invoice
        </Button>
      </PageHeader>
      <QueryState query={invoices}>
        {(invoices) =>
          invoices.length === 0 ? (
            <EmptyState title="No invoices yet" description="Create your first invoice.">
              <Button onClick={() => setEditing(null)}>
                <Plus /> New invoice
              </Button>
            </EmptyState>
          ) : (
            <div className="animate-slide-up space-y-6">
              <Totals invoices={invoices} />
              <InvoiceList invoices={invoices} onEdit={setEditing} />
            </div>
          )
        }
      </QueryState>
      {editing !== undefined && (
        <InvoiceForm
          invoice={editing}
          nextNumber={nextInvoiceNumber(numbers)}
          onClose={() => setEditing(undefined)}
        />
      )}
    </>
  );
}

function Totals({ invoices }: { invoices: Invoice[] }) {
  const { money } = useMoney();
  const total = (status: InvoiceStatus) =>
    invoices
      .filter((invoice) => invoiceStatus(invoice) === status)
      .reduce((sum, invoice) => sum + invoice.amount, 0);
  return (
    <dl className="grid grid-cols-3 gap-2 sm:gap-4">
      {(["paid", "pending", "overdue"] as const).map((status) => (
        <div key={status} className="panel min-w-0 p-3 sm:p-5">
          <dt className="text-sm text-muted-foreground">{INVOICE_STATUS[status].label}</dt>
          <dd className="mt-1 truncate text-lg font-semibold text-foreground sm:text-2xl">
            {money(total(status))}
          </dd>
        </div>
      ))}
    </dl>
  );
}

interface InvoiceListProps {
  invoices: Invoice[];
  onEdit: (invoice: Invoice) => void;
}

function InvoiceList({ invoices, onEdit }: InvoiceListProps) {
  const { money } = useMoney();
  const update = useUpdate("invoices");
  const remove = useRemove("invoices", "Invoice deleted");

  return (
    <ul className="panel divide-y">
      {invoices.map((invoice) => {
        const { id, invoice_number: number, client, project } = invoice;
        const status = statusOf(INVOICE_STATUS, invoiceStatus(invoice));
        const paid = invoice.status === "paid";
        return (
          // One line on a wide screen, two on a phone.
          <li key={id} className="flex flex-wrap items-center gap-x-6 gap-y-1 p-4 text-sm">
            <div className="min-w-0 flex-1 basis-44">
              <Link to={`/invoices/${id}`} className="font-medium text-foreground hover:underline">
                {number}
              </Link>
              <p className="truncate text-muted-foreground">
                {client?.company || client?.name || "No client"}
                {project && ` · ${project.name}`}
              </p>
            </div>
            <p className="text-base font-semibold tabular-nums text-foreground sm:w-28 sm:text-right">
              {money(invoice.amount)}
            </p>
            <div className="flex flex-1 basis-40 flex-wrap items-center gap-x-2 sm:flex-none sm:basis-56">
              <StatusBadge tone={status.tone}>{status.label}</StatusBadge>
              <span className="whitespace-nowrap text-muted-foreground">
                {paid
                  ? invoice.paid_date && formatDay(invoice.paid_date)
                  : invoice.due_date && `Due ${formatDay(invoice.due_date)}`}
              </span>
            </div>
            <div className="-mr-2 flex">
              {paid ? (
                <IconButton
                  label={`Mark ${number} as not paid`}
                  icon={Undo2}
                  onClick={() => update.mutate({ id, status: "pending", paid_date: null })}
                />
              ) : (
                <IconButton
                  label={`Mark ${number} as paid`}
                  icon={CheckCircle2}
                  className="text-emerald-700"
                  onClick={() => update.mutate({ id, status: "paid", paid_date: today() })}
                />
              )}
              <Button asChild variant="ghost" size="icon" className="h-9 w-9">
                <Link
                  to={`/invoices/${id}`}
                  aria-label={`View and print ${number}`}
                  title="View and print"
                  className="text-muted-foreground"
                >
                  <FileText />
                </Link>
              </Button>
              <IconButton label={`Edit ${number}`} icon={Pencil} onClick={() => onEdit(invoice)} />
              <ConfirmDelete what={`invoice ${number}`} onConfirm={() => remove.mutate(id)}>
                <IconButton label={`Delete ${number}`} icon={Trash2} className="text-destructive" />
              </ConfirmDelete>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

interface InvoiceFormProps {
  invoice: Invoice | null;
  nextNumber: string;
  onClose: () => void;
}

function InvoiceForm({ invoice, nextNumber, onClose }: InvoiceFormProps) {
  const { currency } = useMoney();
  const { data: clients = [] } = useClients();
  const { data: projects = [] } = useProjects();
  const [form, setForm] = useState({
    invoice_number: invoice?.invoice_number ?? nextNumber,
    client_id: invoice?.client_id ?? "",
    project_id: invoice?.project_id ?? "",
    amount: invoice?.amount.toString() ?? "",
    due_date: invoice?.due_date ?? "",
  });
  const set = (values: Partial<typeof form>) => setForm({ ...form, ...values });
  const insert = useInsert("invoices", "Invoice created");
  const update = useUpdate("invoices", "Invoice saved");

  const submit = () => {
    const values = {
      invoice_number: form.invoice_number.trim(),
      client_id: form.client_id || null,
      project_id: form.project_id || null,
      amount: Number(form.amount),
      due_date: form.due_date || null,
    };
    if (invoice) update.mutate({ id: invoice.id, ...values }, { onSuccess: onClose });
    else insert.mutate(values, { onSuccess: onClose });
  };

  return (
    <FormDialog
      title={invoice ? "Edit invoice" : "New invoice"}
      submitLabel={invoice ? "Save invoice" : "Create invoice"}
      pending={insert.isPending || update.isPending}
      onSubmit={submit}
      onClose={onClose}
    >
      <SelectField
        label="Client"
        none="No client"
        value={form.client_id}
        onChange={(client_id) => set({ client_id })}
        options={clients.map(({ id, name, company }) => ({
          value: id,
          label: company ? `${company} (${name})` : name,
        }))}
      />
      <SelectField
        label="Project"
        none="No project"
        value={form.project_id}
        // Choosing a project fills in its client, unless one was already chosen.
        onChange={(project_id) =>
          set({
            project_id,
            client_id:
              form.client_id || projects.find(({ id }) => id === project_id)?.client_id || "",
          })
        }
        options={projects.map(({ id, name }) => ({ value: id, label: name }))}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          label="Invoice number"
          value={form.invoice_number}
          onChange={(invoice_number) => set({ invoice_number })}
          required
        />
        <TextField
          label={`Amount (${currency})`}
          type="number"
          min={0}
          step="0.01"
          value={form.amount}
          onChange={(amount) => set({ amount })}
          required
        />
        <TextField
          label="Due date"
          type="date"
          value={form.due_date}
          onChange={(due_date) => set({ due_date })}
        />
      </div>
    </FormDialog>
  );
}
