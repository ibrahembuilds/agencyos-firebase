import {
  AlignLeft,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  CalendarDays,
  CheckSquare,
  GripVertical,
  List,
  Mail,
  Phone,
  Save,
  Trash2,
  Type,
  type LucideIcon,
} from "lucide-react";
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { toast } from "sonner";
import { EmptyState } from "@/components/app/EmptyState";
import { IconButton } from "@/components/app/IconButton";
import { QueryState } from "@/components/app/QueryState";
import { DynamicFields } from "@/components/forms/DynamicFields";
import { SwitchField, TextAreaField, TextField } from "@/components/forms/fields";
import { Button } from "@/components/ui/button";
import { useInsert, useUpdate } from "@/data/crud";
import { useForms } from "@/data/queries";
import { uuid } from "@/lib/browser";
import type { Tables, TablesInsert } from "@/lib/database.types";
import {
  cleanOptions,
  formProblem,
  readFields,
  type Answers,
  type FieldType,
  type FormField,
} from "@/lib/lead-form";
import { cn } from "@/lib/utils";

export default function LeadFormEditor() {
  const { id } = useParams();
  const forms = useForms();
  return (
    <QueryState query={forms}>
      {(forms) => {
        const form = forms.find((form) => form.id === id);
        return form || id === "new" ? (
          <Editor key={id} form={form} />
        ) : (
          <EmptyState title="Form not found" description="It may have been deleted.">
            <Button asChild>
              <Link to="/lead-forms">All forms</Link>
            </Button>
          </EmptyState>
        );
      }}
    </QueryState>
  );
}

const FIELD_TYPES: Record<FieldType, { label: string; icon: LucideIcon }> = {
  text: { label: "Short text", icon: Type },
  email: { label: "Email", icon: Mail },
  phone: { label: "Phone", icon: Phone },
  textarea: { label: "Long text", icon: AlignLeft },
  select: { label: "Dropdown", icon: List },
  date: { label: "Date", icon: CalendarDays },
  checkbox: { label: "Checkbox", icon: CheckSquare },
};

const starterFields = (): FormField[] => [
  { id: uuid(), type: "text", label: "Name", required: true },
  { id: uuid(), type: "email", label: "Email", required: true },
  { id: uuid(), type: "textarea", label: "Message", required: false },
];

/** Moves an item to another place in the list. */
function move<T>(list: T[], from: number, to: number): T[] {
  const next = [...list];
  next.splice(to, 0, ...next.splice(from, 1));
  return next;
}

function Editor({ form }: { form: Tables<"forms"> | undefined }) {
  const navigate = useNavigate();
  const settings = (form?.settings ?? {}) as { submitButtonText?: string; successMessage?: string };
  const [draft, setDraft] = useState({
    title: form?.title ?? "",
    description: form?.description ?? "",
    submitButtonText: settings.submitButtonText ?? "Submit",
    successMessage:
      settings.successMessage ?? "We've received your request and will get back to you soon.",
  });
  const [fields, setFields] = useState(() => (form ? readFields(form.fields) : starterFields()));
  const [preview, setPreview] = useState<Answers>({});
  const [dragged, setDragged] = useState<number | null>(null);
  const set = (values: Partial<typeof draft>) => setDraft({ ...draft, ...values });

  const insert = useInsert("forms", "Form created");
  const update = useUpdate("forms", "Form saved");
  const pending = insert.isPending || update.isPending;

  const setField = (id: string, values: Partial<FormField>) =>
    setFields(fields.map((field) => (field.id === id ? { ...field, ...values } : field)));

  const save = () => {
    const problem = formProblem(draft.title, fields);
    if (problem) {
      toast.error(problem);
      return;
    }
    const values = {
      title: draft.title.trim(),
      description: draft.description.trim() || null,
      fields: fields.map((field) => ({
        ...field,
        label: field.label.trim(),
        options: field.type === "select" ? cleanOptions(field.options) : undefined,
      })) as unknown as TablesInsert<"forms">["fields"],
      settings: {
        ...settings,
        submitButtonText: draft.submitButtonText.trim(),
        successMessage: draft.successMessage.trim(),
      },
    };
    const onSuccess = () => navigate("/lead-forms");
    if (form) update.mutate({ id: form.id, ...values }, { onSuccess });
    else insert.mutate(values, { onSuccess });
  };

  return (
    <>
      <h1 className="sr-only">{form ? `Edit ${form.title}` : "New form"}</h1>
      <div className="mb-6 flex items-center justify-between gap-2">
        <Button asChild variant="ghost">
          <Link to="/lead-forms">
            <ArrowLeft /> Lead forms
          </Link>
        </Button>
        <Button onClick={save} disabled={pending}>
          <Save /> {pending ? "Saving…" : "Save form"}
        </Button>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-2">
        <div className="space-y-6">
          <section className="panel space-y-4 p-5">
            <TextField
              label="Title"
              value={draft.title}
              onChange={(title) => set({ title })}
              required
            />
            <TextAreaField
              label="Introduction"
              rows={2}
              value={draft.description}
              onChange={(description) => set({ description })}
            />
          </section>

          <section className="panel p-5">
            <h2 className="mb-4 text-base text-foreground">Questions</h2>
            <ol className="space-y-3">
              {fields.map((field, index) => (
                <li
                  key={field.id}
                  onDragOver={(event) => {
                    if (dragged === null) return;
                    event.preventDefault();
                    if (dragged !== index) {
                      setFields(move(fields, dragged, index));
                      setDragged(index);
                    }
                  }}
                  onDrop={(event) => event.preventDefault()}
                  className={cn("rounded-lg border bg-card p-4", dragged === index && "opacity-50")}
                >
                  <FieldEditor
                    field={field}
                    onChange={(values) => setField(field.id, values)}
                    header={
                      <>
                        <span
                          draggable
                          onDragStart={() => setDragged(index)}
                          onDragEnd={() => setDragged(null)}
                          title="Drag to reorder"
                          className="-m-2 cursor-grab p-2 text-muted-foreground"
                        >
                          <GripVertical aria-hidden className="h-4 w-4" />
                        </span>
                        <span className="flex-1 text-sm text-muted-foreground">
                          {FIELD_TYPES[field.type].label}
                        </span>
                        <IconButton
                          label={`Move ${field.label || "question"} up`}
                          icon={ArrowUp}
                          disabled={index === 0}
                          onClick={() => setFields(move(fields, index, index - 1))}
                        />
                        <IconButton
                          label={`Move ${field.label || "question"} down`}
                          icon={ArrowDown}
                          disabled={index === fields.length - 1}
                          onClick={() => setFields(move(fields, index, index + 1))}
                        />
                        <IconButton
                          label={`Remove ${field.label || "question"}`}
                          icon={Trash2}
                          className="text-destructive"
                          onClick={() => setFields(fields.filter(({ id }) => id !== field.id))}
                        />
                      </>
                    }
                  />
                </li>
              ))}
            </ol>
            <h3 className="mb-2 mt-5 text-sm text-foreground">Add a question</h3>
            <div className="flex flex-wrap gap-2">
              {(Object.keys(FIELD_TYPES) as FieldType[]).map((type) => {
                const { label, icon: Icon } = FIELD_TYPES[type];
                return (
                  <Button
                    key={type}
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      setFields([
                        ...fields,
                        {
                          id: uuid(),
                          type,
                          label: ["email", "phone"].includes(type) ? label : "",
                          required: type === "email",
                          options: type === "select" ? ["Option 1", "Option 2"] : undefined,
                        },
                      ])
                    }
                  >
                    <Icon /> {label}
                  </Button>
                );
              })}
            </div>
          </section>

          <section className="panel space-y-4 p-5">
            <TextField
              label="Button text"
              value={draft.submitButtonText}
              onChange={(submitButtonText) => set({ submitButtonText })}
            />
            <TextAreaField
              label="Message after sending"
              rows={2}
              value={draft.successMessage}
              onChange={(successMessage) => set({ successMessage })}
            />
          </section>
        </div>

        <section aria-label="Preview" className="panel space-y-5 p-6 lg:sticky lg:top-24">
          <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
            Preview
          </p>
          <div className="space-y-2">
            <h2 className="text-2xl text-foreground">{draft.title || "Untitled form"}</h2>
            {draft.description && (
              <p className="whitespace-pre-line text-muted-foreground">{draft.description}</p>
            )}
          </div>
          <DynamicFields
            fields={fields.map((field) => ({ ...field, options: cleanOptions(field.options) }))}
            answers={preview}
            onChange={(id, value) => setPreview({ ...preview, [id]: value })}
          />
          <Button type="button" size="lg" className="pointer-events-none w-full" tabIndex={-1}>
            {draft.submitButtonText || "Submit"}
          </Button>
        </section>
      </div>
    </>
  );
}

interface FieldEditorProps {
  field: FormField;
  header: React.ReactNode;
  onChange: (values: Partial<FormField>) => void;
}

function FieldEditor({ field, header, onChange }: FieldEditorProps) {
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-1">{header}</div>
      <TextField label="Question" value={field.label} onChange={(label) => onChange({ label })} />
      {field.type === "select" && (
        <TextAreaField
          label="Options"
          hint="One per line."
          rows={3}
          value={(field.options ?? []).join("\n")}
          onChange={(text) => onChange({ options: text.split("\n") })}
        />
      )}
      {!["checkbox", "date"].includes(field.type) && (
        <TextField
          label="Example answer"
          value={field.placeholder ?? ""}
          onChange={(placeholder) => onChange({ placeholder })}
        />
      )}
      <SwitchField
        label="Required"
        checked={field.required}
        onChange={(required) => onChange({ required })}
      />
    </div>
  );
}
