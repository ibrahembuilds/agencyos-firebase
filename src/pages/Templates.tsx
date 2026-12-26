import { Copy, Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { ConfirmDelete } from "@/components/app/ConfirmDelete";
import { EmptyState } from "@/components/app/EmptyState";
import { IconButton } from "@/components/app/IconButton";
import { PageHeader } from "@/components/app/PageHeader";
import { QueryState } from "@/components/app/QueryState";
import { StatusBadge } from "@/components/app/StatusBadge";
import { FormDialog } from "@/components/forms/FormDialog";
import { SelectField, TextAreaField, TextField } from "@/components/forms/fields";
import { Button } from "@/components/ui/button";
import { useInsert, useRemove, useUpdate } from "@/data/crud";
import { useTemplates, type Template } from "@/data/queries";
import { copyText } from "@/lib/browser";

const TYPES = [
  { value: "proposal", label: "Proposal" },
  { value: "agreement", label: "Agreement" },
  { value: "contract", label: "Contract" },
  { value: "onboarding", label: "Onboarding message" },
  { value: "welcome", label: "Welcome message" },
];

const EXAMPLES = [
  {
    title: "Standard agreement",
    type: "agreement",
    content:
      "This agreement is made between [Provider Name] and [Client Name].\n\n1. Scope of work\n…\n\n2. Payment terms\n…",
  },
  {
    title: "Web design proposal",
    type: "proposal",
    content:
      "Dear [Client Name],\n\nThank you for telling us about your plans. Here is our proposal for your new website.\n\nTimeline: …\n\nKind regards,\n[Provider Name]",
  },
  {
    title: "Welcome email",
    type: "welcome",
    content: "Hi [Client Name],\n\nWelcome aboard! Here is what happens next.\n\n…",
  },
];

export default function Templates() {
  const templates = useTemplates();
  const addExamples = useInsert("templates", "Examples added");
  const remove = useRemove("templates", "Template deleted");
  // Undefined when closed, null for a new template.
  const [editing, setEditing] = useState<Template | null>();

  return (
    <>
      <PageHeader title="Templates" description="Text you use again and again.">
        <Button onClick={() => setEditing(null)}>
          <Plus /> New template
        </Button>
      </PageHeader>
      <QueryState query={templates}>
        {(templates) =>
          templates.length === 0 ? (
            <EmptyState
              title="No templates yet"
              description="Proposal templates can be picked while writing a proposal. Copy the others into an email or document."
            >
              <Button onClick={() => setEditing(null)}>
                <Plus /> New template
              </Button>
              <Button
                variant="outline"
                disabled={addExamples.isPending}
                onClick={() => addExamples.mutate(EXAMPLES)}
              >
                Add examples
              </Button>
            </EmptyState>
          ) : (
            <ul className="grid animate-slide-up gap-6 md:grid-cols-2 xl:grid-cols-3">
              {templates.map((template) => (
                <li key={template.id} className="panel flex flex-col gap-3 p-5">
                  <div className="flex items-start justify-between gap-3">
                    <h2 className="text-base text-foreground">{template.title}</h2>
                    <StatusBadge tone="gray">
                      {TYPES.find((type) => type.value === template.type)?.label ?? template.type}
                    </StatusBadge>
                  </div>
                  <p className="line-clamp-4 flex-1 whitespace-pre-line text-sm text-muted-foreground">
                    {template.content || "Empty"}
                  </p>
                  <div className="-mb-2 -mr-2 flex justify-end">
                    <IconButton
                      label={`Copy ${template.title}`}
                      icon={Copy}
                      onClick={() => void copyText(template.content)}
                    />
                    <IconButton
                      label={`Edit ${template.title}`}
                      icon={Pencil}
                      onClick={() => setEditing(template)}
                    />
                    <ConfirmDelete
                      what={`the template ${template.title}`}
                      onConfirm={() => remove.mutate(template.id)}
                    >
                      <IconButton
                        label={`Delete ${template.title}`}
                        icon={Trash2}
                        className="text-destructive"
                      />
                    </ConfirmDelete>
                  </div>
                </li>
              ))}
            </ul>
          )
        }
      </QueryState>
      {editing !== undefined && (
        <TemplateForm template={editing} onClose={() => setEditing(undefined)} />
      )}
    </>
  );
}

function TemplateForm({ template, onClose }: { template: Template | null; onClose: () => void }) {
  const [form, setForm] = useState({
    title: template?.title ?? "",
    type: template?.type ?? "proposal",
    content: template?.content ?? "",
  });
  const set = (values: Partial<typeof form>) => setForm({ ...form, ...values });
  const insert = useInsert("templates", "Template created");
  const update = useUpdate("templates", "Template saved");

  return (
    <FormDialog
      title={template ? "Edit template" : "New template"}
      submitLabel={template ? "Save template" : "Create template"}
      pending={insert.isPending || update.isPending}
      onSubmit={() =>
        template
          ? update.mutate({ id: template.id, ...form }, { onSuccess: onClose })
          : insert.mutate(form, { onSuccess: onClose })
      }
      onClose={onClose}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField label="Title" value={form.title} onChange={(title) => set({ title })} required />
        <SelectField
          label="Type"
          value={form.type}
          onChange={(type) => set({ type })}
          options={TYPES}
        />
      </div>
      <TextAreaField
        label="Text"
        rows={12}
        hint={
          form.type === "proposal"
            ? "In a proposal, [Client Name], [Client Company] and [Provider Name] are filled in for you."
            : undefined
        }
        value={form.content}
        onChange={(content) => set({ content })}
      />
    </FormDialog>
  );
}
