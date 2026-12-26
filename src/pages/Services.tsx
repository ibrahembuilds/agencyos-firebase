import { Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { ConfirmDelete } from "@/components/app/ConfirmDelete";
import { EmptyState } from "@/components/app/EmptyState";
import { IconButton } from "@/components/app/IconButton";
import { PageHeader } from "@/components/app/PageHeader";
import { QueryState } from "@/components/app/QueryState";
import { StatusBadge } from "@/components/app/StatusBadge";
import { FormDialog } from "@/components/forms/FormDialog";
import { SwitchField, TextAreaField, TextField } from "@/components/forms/fields";
import { Button } from "@/components/ui/button";
import { useInsert, useRemove, useUpdate } from "@/data/crud";
import { useMoney } from "@/data/profile";
import { useServices, type Service } from "@/data/queries";
import { parseAmount } from "@/lib/money";

export default function Services() {
  const services = useServices();
  const { range } = useMoney();
  const remove = useRemove("services", "Service deleted");
  // Undefined when closed, null for a new service.
  const [editing, setEditing] = useState<Service | null>();

  return (
    <>
      <PageHeader
        title="Services"
        description="What you offer. Shown in your portfolio and on your contact form."
      >
        <Button onClick={() => setEditing(null)} disabled={!services.data}>
          <Plus /> Add service
        </Button>
      </PageHeader>
      <QueryState query={services}>
        {(services) =>
          services.length === 0 ? (
            <EmptyState
              title="No services yet"
              description="Add what you offer, so visitors can say what they're interested in."
            >
              <Button onClick={() => setEditing(null)}>
                <Plus /> Add service
              </Button>
            </EmptyState>
          ) : (
            <ul className="panel animate-slide-up divide-y">
              {services.map((service) => {
                const price = range(service.price_from, service.price_to);
                return (
                  <li key={service.id} className="flex items-start gap-4 p-5">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-base text-foreground">{service.name}</h2>
                        {!service.is_active && <StatusBadge tone="gray">Hidden</StatusBadge>}
                      </div>
                      {service.description && (
                        <p className="mt-1 text-sm text-muted-foreground">{service.description}</p>
                      )}
                      {price && <p className="mt-1 text-sm font-medium text-foreground">{price}</p>}
                    </div>
                    <div className="flex">
                      <IconButton
                        label={`Edit ${service.name}`}
                        icon={Pencil}
                        onClick={() => setEditing(service)}
                      />
                      <ConfirmDelete
                        what={`the service ${service.name}`}
                        consequence="Leads that chose it no longer show it. To only hide it from visitors, edit it instead."
                        onConfirm={() => remove.mutate(service.id)}
                      >
                        <IconButton
                          label={`Delete ${service.name}`}
                          icon={Trash2}
                          className="text-destructive"
                        />
                      </ConfirmDelete>
                    </div>
                  </li>
                );
              })}
            </ul>
          )
        }
      </QueryState>
      {editing !== undefined && (
        <ServiceForm
          service={editing}
          // One past the last, so that a new service is listed at the end.
          nextOrder={Math.max(-1, ...(services.data ?? []).map((s) => s.display_order)) + 1}
          onClose={() => setEditing(undefined)}
        />
      )}
    </>
  );
}

interface ServiceFormProps {
  service: Service | null;
  nextOrder: number;
  onClose: () => void;
}

function ServiceForm({ service, nextOrder, onClose }: ServiceFormProps) {
  const { currency } = useMoney();
  const [form, setForm] = useState({
    name: service?.name ?? "",
    description: service?.description ?? "",
    price_from: service?.price_from?.toString() ?? "",
    price_to: service?.price_to?.toString() ?? "",
    is_active: service?.is_active ?? true,
  });
  const set = (values: Partial<typeof form>) => setForm({ ...form, ...values });
  const insert = useInsert("services", "Service added");
  const update = useUpdate("services", "Service saved");

  const submit = () => {
    const values = {
      ...form,
      description: form.description || null,
      price_from: parseAmount(form.price_from),
      price_to: parseAmount(form.price_to),
    };
    if (service) update.mutate({ id: service.id, ...values }, { onSuccess: onClose });
    else insert.mutate({ ...values, display_order: nextOrder }, { onSuccess: onClose });
  };

  return (
    <FormDialog
      title={service ? "Edit service" : "Add service"}
      submitLabel={service ? "Save service" : "Add service"}
      pending={insert.isPending || update.isPending}
      onSubmit={submit}
      onClose={onClose}
    >
      <TextField label="Name" value={form.name} onChange={(name) => set({ name })} required />
      <TextAreaField
        label="Description"
        value={form.description}
        onChange={(description) => set({ description })}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          label={`Price from (${currency})`}
          type="number"
          min={0}
          step="0.01"
          value={form.price_from}
          onChange={(price_from) => set({ price_from })}
        />
        <TextField
          label={`Price to (${currency})`}
          type="number"
          min={form.price_from || 0}
          step="0.01"
          value={form.price_to}
          onChange={(price_to) => set({ price_to })}
        />
      </div>
      <SwitchField
        label="Visible"
        hint="Show it in your portfolio and on your contact form."
        checked={form.is_active}
        onChange={(is_active) => set({ is_active })}
      />
    </FormDialog>
  );
}
