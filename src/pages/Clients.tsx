import { format } from "date-fns";
import { Mail, Pencil, Phone, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { ConfirmDelete } from "@/components/app/ConfirmDelete";
import { EmptyState } from "@/components/app/EmptyState";
import { Filter } from "@/components/app/Filter";
import { List, ListRow } from "@/components/app/ListRow";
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
import { memberName, useTeam } from "@/data/team";
import { CLIENT_STATUS, statusOf, statusOptions } from "@/lib/statuses";

type Dialogs = { type: "form"; client?: Client } | { type: "detail"; id: string } | null;

export default function Clients() {
  const clients = useClients();
  const [filter, setFilter] = useState("");
  const [dialog, setDialog] = useState<Dialogs>(null);
  const close = () => setDialog(null);

  const addClient = (
    <Button onClick={() => setDialog({ type: "form" })}>
      <Plus /> Add client
    </Button>
  );

  return (
    <>
      <PageHeader title="Clients">{addClient}</PageHeader>

      <QueryState query={clients}>
        {(clients) => {
          if (clients.length === 0) {
            return (
              <EmptyState
                title="No clients yet"
                description="Add your first client, or convert a lead into one."
              >
                {addClient}
              </EmptyState>
            );
          }
          const shown = clients.filter((client) => !filter || client.status === filter);
          return (
            <>
              <Filter
                label="Filter by status"
                value={filter}
                onChange={setFilter}
                options={[{ value: "", label: "All" }, ...statusOptions(CLIENT_STATUS)].map(
                  (option) => ({
                    ...option,
                    count: clients.filter(
                      (client) => !option.value || client.status === option.value,
                    ).length,
                  }),
                )}
              />
              {shown.length === 0 ? (
                <EmptyState title="No clients with this status" />
              ) : (
                <List>
                  {shown.map((client) => (
                    <ClientRow
                      key={client.id}
                      client={client}
                      onOpen={() => setDialog({ type: "detail", id: client.id })}
                    />
                  ))}
                </List>
              )}
            </>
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

function ClientRow({ client, onOpen }: { client: Client; onOpen: () => void }) {
  const status = statusOf(CLIENT_STATUS, client.status);
  const projects = client.projects.length;
  return (
    <ListRow
      // Contacts without a company are listed under their own name.
      title={client.company || client.name}
      subtitle={client.company ? `${client.name} · ${client.email}` : client.email}
      onOpen={onOpen}
    >
      <span className="text-muted-foreground sm:w-24">
        {projects} {projects === 1 ? "project" : "projects"}
      </span>
      <span className="sm:w-40">
        <StatusBadge tone={status.tone}>{status.label}</StatusBadge>
      </span>
    </ListRow>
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
        hint="Never shown to the public."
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
  const { isAdmin } = useTeam();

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
          {isAdmin && (
            <ConfirmDelete
              what={`the client ${client.name}`}
              consequence="Their activity log goes too. Projects, invoices and proposals stay, without a client."
              onConfirm={() => remove.mutate(client.id, { onSuccess: onClose })}
            >
              <Button variant="outline" className="text-destructive">
                <Trash2 /> Delete
              </Button>
            </ConfirmDelete>
          )}
        </div>

        <ActivityLog clientId={client.id} />
      </DialogContent>
    </Dialog>
  );
}

function ActivityLog({ clientId }: { clientId: string }) {
  const { data: activities } = useClientActivity(clientId);
  const { isShared, find } = useTeam();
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
          {activities.map((activity) => {
            const by = isShared ? find(activity.created_by) : undefined;
            return (
              <li key={activity.id} className="border-l-2 pl-4 text-sm">
                <p className="flex justify-between gap-4">
                  <span className="font-medium text-foreground">
                    {activityLabel(activity.activity_type)}
                    {by && (
                      <span className="font-normal text-muted-foreground"> · {memberName(by)}</span>
                    )}
                  </span>
                  <time dateTime={activity.created_at} className="text-xs text-muted-foreground">
                    {format(new Date(activity.created_at), "MMM d, yyyy, p")}
                  </time>
                </p>
                <p className="mt-1 whitespace-pre-wrap text-muted-foreground">
                  {activity.description}
                </p>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
