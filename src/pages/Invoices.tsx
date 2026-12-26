import { CheckCircle2, FileText, Pencil, Plus, Trash2, Undo2 } from "lucide-react";
import { useState } from "react";
import { ActionMenu } from "@/components/app/ActionMenu";
import { deletion } from "@/components/app/confirmation";
import { EmptyState } from "@/components/app/EmptyState";
import { Filter } from "@/components/app/Filter";
import { List, ListRow } from "@/components/app/ListRow";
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
import { INVOICE_STATUS, statusOf, statusOptions } from "@/lib/statuses";

export default function Invoices() {
  const invoices = useInvoices();
  // Undefined when closed, null for a new invoice.
  const [editing, setEditing] = useState<Invoice | null>();
  const numbers = invoices.data?.map((invoice) => invoice.invoice_number) ?? [];

  return (
    <>
      <PageHeader title="Invoices">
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
        <div key={status} className="panel min-w-0 p-3 sm:p-4">
          <dt className="text-sm text-muted-foreground">{INVOICE_STATUS[status].label}</dt>
          <dd className="mt-1 truncate text-lg font-semibold tabular-nums text-foreground sm:text-xl">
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
  const [filter, setFilter] = useState("");
  const shown = invoices.filter((invoice) => !filter || invoiceStatus(invoice) === filter);
  return (
    <div>
      <Filter
        label="Filter by status"
        value={filter}
        onChange={setFilter}
        options={[{ value: "", label: "All" }, ...statusOptions(INVOICE_STATUS)]}
      />
      {shown.length === 0 ? (
        <EmptyState title="No invoices with this status" />
      ) : (
        <List>
          {shown.map((invoice) => (
            <InvoiceRow key={invoice.id} invoice={invoice} onEdit={() => onEdit(invoice)} />
          ))}
        </List>
      )}
    </div>
  );
}

function InvoiceRow({ invoice, onEdit }: { invoice: Invoice; onEdit: () => void }) {
  const { money } = useMoney();
  const update = useUpdate("invoices");
  const remove = useRemove("invoices", "Invoice deleted");
  const { id, invoice_number: number, client, project } = invoice;
  const status = statusOf(INVOICE_STATUS, invoiceStatus(invoice));
  const paid = invoice.status === "paid";

  return (
    <ListRow
      title={number}
      subtitle={
        (client?.company || client?.name || "No client") + (project ? ` · ${project.name}` : "")
      }
      to={`/invoices/${id}`}
      menu={
        <ActionMenu
          of={number}
          actions={[
            paid
              ? {
                  label: "Mark as not paid",
                  icon: Undo2,
                  onSelect: () => update.mutate({ id, status: "pending", paid_date: null }),
                }
              : {
                  label: "Mark as paid",
                  icon: CheckCircle2,
                  onSelect: () => update.mutate({ id, status: "paid", paid_date: today() }),
                },
            { label: "View and print", icon: FileText, to: `/invoices/${id}` },
            { label: "Edit", icon: Pencil, onSelect: onEdit },
            {
              label: "Delete",
              icon: Trash2,
              confirm: deletion(`invoice ${number}`),
              onSelect: () => remove.mutate(id),
            },
          ]}
        />
      }
    >
      <span className="text-muted-foreground sm:w-32">
        {paid
          ? invoice.paid_date && `Paid ${formatDay(invoice.paid_date)}`
          : invoice.due_date && `Due ${formatDay(invoice.due_date)}`}
      </span>
      <span className="font-medium tabular-nums sm:w-28 sm:text-right">
        {money(invoice.amount)}
      </span>
      <span className="sm:w-20">
        <StatusBadge tone={status.tone}>{status.label}</StatusBadge>
      </span>
    </ListRow>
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
