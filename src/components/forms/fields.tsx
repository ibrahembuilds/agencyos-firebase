import { useId, type ComponentProps, type ReactNode } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

interface FieldProps {
  label: string;
  hint?: ReactNode;
  required?: boolean;
  className?: string;
}

/** A label tied to its control, so clicking the label works and screen readers read it. */
export function Field({
  label,
  hint,
  required,
  className,
  children,
}: FieldProps & { children: (id: string) => ReactNode }) {
  const id = useId();
  return (
    <div className={cn("space-y-2", className)}>
      <Label htmlFor={id}>
        {label}
        {required && (
          <span aria-hidden className="text-destructive">
            {" *"}
          </span>
        )}
      </Label>
      {children(id)}
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

type TextFieldProps = FieldProps & {
  value: string;
  onChange: (value: string) => void;
} & Omit<ComponentProps<"input">, "value" | "onChange" | "className" | "id" | "ref">;

export function TextField({ label, hint, className, onChange, ...input }: TextFieldProps) {
  return (
    <Field label={label} hint={hint} required={input.required} className={className}>
      {(id) => <Input id={id} {...input} onChange={(event) => onChange(event.target.value)} />}
    </Field>
  );
}

type TextAreaFieldProps = FieldProps & {
  value: string;
  onChange: (value: string) => void;
} & Omit<ComponentProps<"textarea">, "value" | "onChange" | "className" | "id" | "ref">;

export function TextAreaField({ label, hint, className, onChange, ...input }: TextAreaFieldProps) {
  return (
    <Field label={label} hint={hint} required={input.required} className={className}>
      {(id) => <Textarea id={id} {...input} onChange={(event) => onChange(event.target.value)} />}
    </Field>
  );
}

// Radix reserves the empty string, so "nothing chosen" needs a value of its own.
const NONE = "__none__";

interface SelectFieldProps extends FieldProps {
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
  /** When set, the choice is optional and this is the text for choosing nothing. */
  none?: string;
}

export function SelectField({
  label,
  hint,
  className,
  value,
  onChange,
  options,
  none,
}: SelectFieldProps) {
  return (
    <Field label={label} hint={hint} className={className}>
      {(id) => (
        <Select
          value={value || (none ? NONE : "")}
          onValueChange={(next) => onChange(next === NONE ? "" : next)}
        >
          <SelectTrigger id={id}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {none && <SelectItem value={NONE}>{none}</SelectItem>}
            {options.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
    </Field>
  );
}

interface SwitchFieldProps extends FieldProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
}

export function SwitchField({ label, hint, className, checked, onChange }: SwitchFieldProps) {
  const id = useId();
  return (
    <div className={cn("flex items-center justify-between gap-4", className)}>
      <div>
        <Label htmlFor={id}>{label}</Label>
        {hint && <p className="mt-1 text-sm text-muted-foreground">{hint}</p>}
      </div>
      <Switch id={id} checked={checked} onCheckedChange={onChange} />
    </div>
  );
}
