import { useState } from "react";
import { FormDialog } from "@/components/forms/FormDialog";
import { SelectField, SwitchField, TextAreaField, TextField } from "@/components/forms/fields";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { useInsert, useUpdate } from "@/data/crud";
import { useMoney } from "@/data/profile";
import { useClients, type Project } from "@/data/queries";
import { parseAmount } from "@/lib/money";
import { PROJECT_STATUS, statusOptions } from "@/lib/statuses";

interface ProjectFormProps {
  /** Null for a new project. */
  project: Project | null;
  onClose: () => void;
}

export function ProjectForm({ project, onClose }: ProjectFormProps) {
  const { currency } = useMoney();
  const { data: clients = [] } = useClients();
  const [form, setForm] = useState({
    name: project?.name ?? "",
    client_id: project?.client_id ?? "",
    status: project?.status ?? "active",
    progress: project?.progress ?? 0,
    budget: project?.budget?.toString() ?? "",
    due_date: project?.due_date ?? "",
    description: project?.description ?? "",
    is_public: project?.is_public ?? false,
    portfolio_description: project?.portfolio_description ?? "",
  });
  const set = (values: Partial<typeof form>) => setForm({ ...form, ...values });
  const insert = useInsert("projects", "Project created");
  const update = useUpdate("projects", "Project saved");

  const submit = () => {
    const values = {
      ...form,
      client_id: form.client_id || null,
      budget: parseAmount(form.budget),
      due_date: form.due_date || null,
      description: form.description || null,
      portfolio_description: form.portfolio_description || null,
    };
    if (project) update.mutate({ id: project.id, ...values }, { onSuccess: onClose });
    else insert.mutate(values, { onSuccess: onClose });
  };

  return (
    <FormDialog
      title={project ? "Edit project" : "New project"}
      submitLabel={project ? "Save project" : "Create project"}
      pending={insert.isPending || update.isPending}
      onSubmit={submit}
      onClose={onClose}
    >
      <TextField label="Name" value={form.name} onChange={(name) => set({ name })} required />
      <div className="grid gap-4 sm:grid-cols-2">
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
          label="Status"
          value={form.status}
          onChange={(status) => set({ status })}
          options={statusOptions(PROJECT_STATUS)}
        />
        <TextField
          label={`Budget (${currency})`}
          type="number"
          min={0}
          step="0.01"
          value={form.budget}
          onChange={(budget) => set({ budget })}
        />
        <TextField
          label="Due date"
          type="date"
          value={form.due_date}
          onChange={(due_date) => set({ due_date })}
        />
      </div>
      <div className="space-y-3">
        <Label>Progress: {form.progress}%</Label>
        <Slider
          aria-label="Progress"
          value={[form.progress]}
          onValueChange={([progress]) => set({ progress })}
          max={100}
          step={5}
        />
      </div>
      <TextAreaField
        label="Notes"
        hint="Never shown to the public."
        value={form.description}
        onChange={(description) => set({ description })}
      />
      <SwitchField
        className="border-t pt-4"
        label="Show in portfolio"
        hint="Visitors see the name, status, client company, images and the text below."
        checked={form.is_public}
        onChange={(is_public) => set({ is_public })}
      />
      {form.is_public && (
        <TextAreaField
          label="Portfolio description"
          value={form.portfolio_description}
          onChange={(portfolio_description) => set({ portfolio_description })}
        />
      )}
    </FormDialog>
  );
}
