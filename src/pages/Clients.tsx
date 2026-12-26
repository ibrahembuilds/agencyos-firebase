import { format } from "date-fns";
import { Columns3, LayoutGrid, Mail, Pencil, Phone, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { ConfirmDelete } from "@/components/app/ConfirmDelete";
import { EmptyState } from "@/components/app/EmptyState";
import { PageHeader } from "@/components/app/PageHeader";
import { Loading, QueryState } from "@/components/app/QueryState";
import { StatusBadge } from "@/components/app/StatusBadge";
import { ProposalButton } from "@/components/documents/ProposalButton";
import { FormDialog } from "@/components/forms/FormDialog";
import { SelectField, TextAreaField, TextField } from "@/components/forms/fields";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useInsert, useRemove, useUpdate } from "@/data/crud";
import { useClientActivity, useClients, type Client } from "@/data/queries";
import { CLIENT_STATUS, statusOf, statusOptions } from "@/lib/statuses";

type Dialogs = { type: "form"; client?: Client } | { type: "detail"; id: string } | null;

export default function Clients() {
  const clients = useClients();
  const [view, setView] = useState<"grid" | "board">("grid");
  const [dialog, setDialog] = useState<Dialogs>(null);
  const close = () => setDialog(null);
  const showDetail = (client: Client) => setDialog({ type: "detail", id: client.id });

  return (
    <>
      <PageHeader title="Clients" description="The people and companies you work with.">
        <Button variant="outline" onClick={() => setView(view === "grid" ? "board" : "grid")}>
          {view === "grid" ? <Columns3 /> : <LayoutGrid />}
          {view === "grid" ? "Board" : "Grid"}
        </Button>
        <Button onClick={() => setDialog({ type: "form" })}>
          <Plus /> Add client
        </Button>
      </PageHeader>

      <QueryState query={clients}>
        {(clients) => {
          if (clients.length === 0) {
            return (
              <EmptyState
                title="No clients yet"
                description="Add your first client, or convert a lead into one."
              >
                <Button onClick={() => setDialog({ type: "form" })}>
                  <Plus /> Add client
                </Button>
              </EmptyState>
            );
          }
          return view === "grid" ? (
            <ul className="grid animate-slide-up gap-6 md:grid-cols-2 xl:grid-cols-3">
              {clients.map((client) => (
                <li key={client.id}>
                  <ClientCard client={client} onOpen={() => showDetail(client)} />
                </li>
              ))}
            </ul>
          ) : (
            <Board clients={clients} onOpen={showDetail} />
          );
        }}
      </QueryState>

      {dialog?.type === "form" && <ClientForm client={dialog.client} onClose={close} />}
      {dialog?.type === "detail" && (
        <ClientDetail
          client={clients.data?.find((client) => client.id === dialog.id)}
          onEdit={(client) => setDialog({ type: "form", client })}
          onClose={close}
        />
      )}
    </>
  );
}

/** Contacts without a company are listed under their own name. */
const headline = (client: Client) => client.company || client.name;

function ClientCard({ client, onOpen }: { client: Client; onOpen: () => void }) {
  const status = statusOf(CLIENT_STATUS, client.status);
  const projects = client.projects.length;
  return (
    <button
      type="button"
      onClick={onOpen}
      className="panel flex h-full w-full flex-col gap-4 p-5 text-left transition-shadow hover:shadow-md"
    >
      <span className="flex w-full items-start justify-between gap-3">
        <span className="min-w-0">
          <span className="block truncate font-semibold text-foreground">{headline(client)}</span>
          {client.company && (
            <span className="block truncate text-sm text-muted-foreground">{client.name}</span>
          )}
        </span>
        <StatusBadge tone={status.tone}>{status.label}</StatusBadge>
      </span>
      <span className="w-full space-y-1 text-sm text-muted-foreground">
        <span className="flex items-center gap-2">
          <Mail aria-hidden className="h-4 w-4 shrink-0" />
          <span className="truncate">{client.email}</span>
        </span>
        {client.phone && (
          <span className="flex items-center gap-2">
            <Phone aria-hidden className="h-4 w-4 shrink-0" />
            {client.phone}
          </span>
        )}
      </span>
      <span className="mt-auto w-full border-t pt-3 text-sm text-muted-foreground">
        {projects} {projects === 1 ? "project" : "projects"}
      </span>
    </button>
  );
}

function Board({ clients, onOpen }: { clients: Client[]; onOpen: (client: Client) => void }) {
  return (
    <div className="flex animate-slide-up items-start gap-4 overflow-x-auto pb-4">
      {statusOptions(CLIENT_STATUS).map(({ value, label }) => {
        const column = clients.filter((client) => client.status === value);
        return (
          <section key={value} className="w-72 shrink-0 rounded-xl border bg-muted/50 p-3">
            <h2 className="mb-3 flex items-center justify-between text-sm">
              <StatusBadge tone={statusOf(CLIENT_STATUS, value).tone}>{label}</StatusBadge>
              <span className="text-muted-foreground">{column.length}</span>
            </h2>
            <ul className="space-y-3">
              {column.map((client) => (
                <li key={client.id}>
                  <button
                    type="button"
                    onClick={() => onOpen(client)}
                    className="panel w-full p-3 text-left transition-shadow hover:shadow-md"
                  >
                    <span className="block truncate text-sm font-medium text-foreground">
                      {headline(client)}
                    </span>
                    <span className="block truncate text-xs text-muted-foreground">
                      {client.email}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

function ClientForm({ client, onClose }: { client?: Client; onClose: () => void }) {
  const [form, setForm] = useState({
    name: client?.name ?? "",
    company: client?.company ?? "",
    email: client?.email ?? "",
    phone: client?.phone ?? "",
    status: client?.status ?? "in_progress",
    notes: client?.notes ?? "",
  });
  const set = (values: Partial<typeof form>) => setForm({ ...form, ...values });
  const insert = useInsert("clients", "Client added");
  const update = useUpdate("clients", "Client saved");

  const submit = () => {
    const values = { ...form, phone: form.phone || null, notes: form.notes || null };
    if (client) update.mutate({ id: client.id, ...values }, { onSuccess: onClose });
    else insert.mutate(values, { onSuccess: onClose });
  };

  return (
    <FormDialog
      title={client ? "Edit client" : "Add client"}
      submitLabel={client ? "Save client" : "Add client"}
      pending={insert.isPending || update.isPending}
      onSubmit={submit}
      onClose={onClose}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          label="Contact name"
          value={form.name}
          onChange={(name) => set({ name })}
          required
        />
        <TextField label="Company" value={form.company} onChange={(company) => set({ company })} />
        <TextField
          label="Email"
          type="email"
          value={form.email}
          onChange={(email) => set({ email })}
          required
        />
        <TextField
          label="Phone"
          type="tel"
          value={form.phone}
          onChange={(phone) => set({ phone })}
        />
      </div>
      <SelectField
        label="Status"
        value={form.status}
        onChange={(status) => set({ status })}
        options={statusOptions(CLIENT_STATUS)}
      />
      <TextAreaField
        label="Notes"
        hint="Only you can see these."
        rows={3}
        value={form.notes}
        onChange={(notes) => set({ notes })}
      />
    </FormDialog>
  );
}

const ACTIVITY_TYPES = [
  { value: "call", label: "Call" },
  { value: "email", label: "Email" },
  { value: "meeting", label: "Meeting" },
  { value: "note", label: "Note" },
];

const activityLabel = (type: string) =>
  type === "proposal_sent"
    ? "Proposal"
    : (ACTIVITY_TYPES.find(({ value }) => value === type)?.label ?? type);

interface ClientDetailProps {
  client: Client | undefined;
  onEdit: (client: Client) => void;
  onClose: () => void;
}

function ClientDetail({ client, onEdit, onClose }: ClientDetailProps) {
  const update = useUpdate("clients");
  const remove = useRemove("clients", "Client deleted");

  if (!client) return null;

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="text-xl">{client.name}</DialogTitle>
          <DialogDescription>{client.company || "No company"}</DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 rounded-lg border bg-muted/50 p-4 text-sm sm:grid-cols-2">
          <a
            href={`mailto:${client.email}`}
            className="flex min-w-0 items-center gap-2 text-primary hover:underline"
          >
            <Mail aria-hidden className="h-4 w-4 shrink-0" />
            <span className="truncate">{client.email}</span>
          </a>
          {client.phone && (
            <a
              href={`tel:${client.phone}`}
              className="flex items-center gap-2 text-primary hover:underline"
            >
              <Phone aria-hidden className="h-4 w-4 shrink-0" />
              {client.phone}
            </a>
          )}
          {client.notes && (
            <p className="whitespace-pre-wrap text-foreground sm:col-span-2">{client.notes}</p>
          )}
        </div>

        <SelectField
          label="Status"
          value={client.status}
          onChange={(status) => update.mutate({ id: client.id, status })}
          options={statusOptions(CLIENT_STATUS)}
        />

        <div className="flex flex-wrap gap-2 border-t pt-4">
          <ProposalButton to={{ client: client.id }} />
          <Button variant="outline" onClick={() => onEdit(client)}>
            <Pencil /> Edit
          </Button>
          <ConfirmDelete
            what={`the client ${client.name}`}
            consequence="Their activity log goes too. Projects, invoices and proposals stay, without a client."
            onConfirm={() => remove.mutate(client.id, { onSuccess: onClose })}
          >
            <Button variant="outline" className="text-destructive">
              <Trash2 /> Delete
            </Button>
          </ConfirmDelete>
        </div>

        <ActivityLog clientId={client.id} />
      </DialogContent>
    </Dialog>
  );
}

function ActivityLog({ clientId }: { clientId: string }) {
  const { data: activities } = useClientActivity(clientId);
  const insert = useInsert("client_activity");
  const [type, setType] = useState("call");
  const [description, setDescription] = useState("");

  return (
    <section className="space-y-4 border-t pt-4">
      <h3 className="text-base text-foreground">Activity</h3>
      <form
        className="grid items-end gap-2 sm:grid-cols-[8rem_1fr_auto]"
        onSubmit={(event) => {
          event.preventDefault();
          insert.mutate(
            { client_id: clientId, activity_type: type, description: description.trim() },
            { onSuccess: () => setDescription("") },
          );
        }}
      >
        <SelectField label="Type" value={type} onChange={setType} options={ACTIVITY_TYPES} />
        <TextField label="What happened?" value={description} onChange={setDescription} />
        <Button type="submit" disabled={!description.trim() || insert.isPending}>
          Log
        </Button>
      </form>

      {!activities ? (
        <Loading className="py-4 text-sm" />
      ) : activities.length === 0 ? (
        <p className="py-4 text-center text-sm text-muted-foreground">Nothing logged yet.</p>
      ) : (
        <ul className="space-y-4">
          {activities.map((activity) => (
            <li key={activity.id} className="border-l-2 border-primary pl-4 text-sm">
              <p className="flex justify-between gap-4">
                <span className="font-medium text-foreground">
                  {activityLabel(activity.activity_type)}
                </span>
                <time dateTime={activity.created_at} className="text-xs text-muted-foreground">
                  {format(new Date(activity.created_at), "MMM d, yyyy, p")}
                </time>
              </p>
              <p className="mt-1 whitespace-pre-wrap text-muted-foreground">
                {activity.description}
              </p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
