import { useId } from "react";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import type { Answers, FormField } from "@/lib/lead-form";
import { Field, TextAreaField, TextField } from "./fields";

interface DynamicFieldsProps {
  fields: FormField[];
  answers: Answers;
  onChange: (id: string, value: string | boolean) => void;
}

// The same limits as submit_lead in the database.
const INPUTS = {
  text: { type: "text", maxLength: 200 },
  email: { type: "email", maxLength: 320 },
  phone: { type: "tel", maxLength: 50 },
  date: { type: "date" },
};

/** The questions of a form made with the form builder. */
export function DynamicFields({ fields, answers, onChange }: DynamicFieldsProps) {
  return fields.map((field) => {
    const common = { label: field.label, required: field.required };
    const text = {
      ...common,
      value: String(answers[field.id] ?? ""),
      placeholder: field.placeholder,
      onChange: (value: string) => onChange(field.id, value),
    };
    switch (field.type) {
      case "textarea":
        return <TextAreaField key={field.id} rows={4} maxLength={10_000} {...text} />;
      case "checkbox":
        return (
          <CheckboxField
            key={field.id}
            {...common}
            checked={answers[field.id] === true}
            onChange={(checked) => onChange(field.id, checked)}
          />
        );
      case "select":
        return (
          <Field key={field.id} {...common}>
            {(id) => (
              // The browser's own select: phones show their familiar picker.
              <select
                id={id}
                required={field.required}
                value={text.value}
                onChange={(event) => text.onChange(event.target.value)}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 md:text-sm"
              >
                <option value="">{field.placeholder || "Choose…"}</option>
                {field.options?.map((option) => (
                  <option key={option}>{option}</option>
                ))}
              </select>
            )}
          </Field>
        );
      default:
        return <TextField key={field.id} {...INPUTS[field.type]} {...text} />;
    }
  });
}

interface CheckboxFieldProps {
  label: string;
  required?: boolean;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

function CheckboxField({ label, required, checked, onChange }: CheckboxFieldProps) {
  const id = useId();
  return (
    <div className="flex items-start gap-3">
      <Checkbox
        id={id}
        checked={checked}
        required={required}
        onCheckedChange={(value) => onChange(value === true)}
      />
      <Label htmlFor={id} className="leading-5">
        {label}
        {required && (
          <span aria-hidden className="text-destructive">
            {" *"}
          </span>
        )}
      </Label>
    </div>
  );
}
