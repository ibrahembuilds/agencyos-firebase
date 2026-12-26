import type { Json, TablesInsert } from "./database.types";

export const FIELD_TYPES = [
  "text",
  "email",
  "phone",
  "textarea",
  "select",
  "date",
  "checkbox",
] as const;

export type FieldType = (typeof FIELD_TYPES)[number];

export interface FormField {
  id: string;
  type: FieldType;
  label: string;
  placeholder?: string;
  required: boolean;
  options?: string[];
}

export type Answers = Record<string, string | boolean>;

/** Reads the fields stored with a form, dropping anything that cannot be shown. */
export function readFields(value: Json): FormField[] {
  if (!Array.isArray(value)) return [];
  return (value as unknown as FormField[])
    .filter((field) => field && FIELD_TYPES.includes(field.type) && field.id)
    .map((field) => ({ ...field, label: field.label ?? "", options: cleanOptions(field.options) }));
}

/** Trims options and removes blanks and repeats. */
export const cleanOptions = (options: string[] = []) => [
  ...new Set(options.map((option) => option.trim()).filter(Boolean)),
];

/** The first reason a form could not work for visitors, or null when it is fine. */
export function formProblem(title: string, fields: FormField[]): string | null {
  if (!title.trim()) return "Give the form a title.";
  if (!fields.some((field) => field.type === "email" && field.required))
    return "Add a required email field, so you can reply to people.";
  if (fields.some((field) => !field.label.trim())) return "Every field needs a label.";
  const empty = fields.find((f) => f.type === "select" && cleanOptions(f.options).length === 0);
  if (empty) return `Add at least one option to "${empty.label}".`;
  return null;
}

type LeadDetails = Required<Pick<TablesInsert<"leads">, "name" | "email">> & {
  phone?: string;
  company?: string;
  message?: string;
  customData: Record<string, string>;
};

/**
 * Sorts the answers into the columns of a lead. Anything that doesn't match a column
 * is kept under its own label, so no answer is ever lost.
 */
export function toLead(fields: FormField[], answers: Answers): LeadDetails {
  const lead: Partial<Omit<LeadDetails, "customData">> = {};
  const names: string[] = [];
  const customData: Record<string, string> = {};

  for (const field of fields) {
    const answer = answers[field.id];
    if (answer === undefined || answer === "" || answer === false) continue;

    const value = answer === true ? "Yes" : answer.trim();
    const label = field.label.toLowerCase();
    const isCompany = /company|business|organi[sz]ation/.test(label);

    if (field.type === "email" && !lead.email) lead.email = value;
    else if (field.type === "phone" && !lead.phone) lead.phone = value;
    else if (field.type === "textarea" && !lead.message) lead.message = value;
    else if (field.type === "text" && isCompany && !lead.company) lead.company = value;
    else if (field.type === "text" && /\bname\b/.test(label) && !isCompany) names.push(value);
    else {
      let key = field.label;
      for (let n = 2; key in customData; n++) key = `${field.label} (${n})`;
      customData[key] = value;
    }
  }

  const email = lead.email ?? "";
  return { ...lead, email, name: names.join(" ") || email, customData };
}
