import { Input } from "@/components/ui/input";
import { DEFAULT_PRIMARY, isHexColor } from "@/lib/color";
import { Field } from "./fields";

interface ColorFieldProps {
  label: string;
  hint?: string;
  value: string;
  onChange: (value: string) => void;
}

/** A color, chosen with the browser's picker or typed as a hex code. */
export function ColorField({ label, hint, value, onChange }: ColorFieldProps) {
  return (
    <Field label={label} hint={hint}>
      {(id) => (
        <div className="flex gap-2">
          <Input
            type="color"
            aria-label={`${label} picker`}
            className="w-12 shrink-0 cursor-pointer p-1"
            value={isHexColor(value) ? value : DEFAULT_PRIMARY}
            onChange={(event) => onChange(event.target.value)}
          />
          <Input
            id={id}
            className="font-mono"
            value={value}
            pattern="#[0-9a-fA-F]{6}"
            title="A hex color, such as #6657E8"
            onChange={(event) => onChange(event.target.value)}
          />
        </div>
      )}
    </Field>
  );
}
