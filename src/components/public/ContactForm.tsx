import { useState } from "react";
import { Field, TextAreaField, TextField } from "@/components/forms/fields";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { usePublicServices, useSubmitLead } from "@/data/public";
import { formatMoneyRange, parseAmount } from "@/lib/money";
import { ACCEPT_ATTACHMENTS } from "@/lib/storage";
import { Submitted } from "./Submitted";

const EMPTY = {
  name: "",
  email: "",
  phone: "",
  company: "",
  budgetMin: "",
  budgetMax: "",
  deadline: "",
  message: "",
};

/** The standard contact form, on its own page and in the portfolio. */
export function ContactForm({ currency }: { currency: string }) {
  const { data: services = [] } = usePublicServices();
  const submit = useSubmitLead();
  const [form, setForm] = useState(EMPTY);
  const [serviceIds, setServiceIds] = useState<string[]>([]);
  const [attachment, setAttachment] = useState<File | null>(null);
  const field = (key: keyof typeof EMPTY) => ({
    value: form[key],
    onChange: (value: string) => setForm((form) => ({ ...form, [key]: value })),
  });

  if (submit.isSuccess)
    return <Submitted message="We've received your request and will get back to you soon." />;

  return (
    <form
      className="space-y-6"
      onSubmit={(event) => {
        event.preventDefault();
        submit.mutate({
          ...form,
          budgetMin: parseAmount(form.budgetMin),
          budgetMax: parseAmount(form.budgetMax),
          serviceIds,
          attachment,
        });
      }}
    >
      {services.length > 0 && (
        <fieldset>
          <legend className="mb-3 font-medium">What are you interested in?</legend>
          <div className="grid gap-3 sm:grid-cols-2">
            {services.map((service) => {
              const price = formatMoneyRange(service.price_from, service.price_to, currency);
              return (
                <label
                  key={service.id}
                  className="flex cursor-pointer items-start gap-3 rounded-lg border p-4 transition-colors hover:border-muted-foreground has-[[data-state=checked]]:border-primary has-[[data-state=checked]]:bg-primary/5"
                >
                  <Checkbox
                    className="mt-0.5"
                    checked={serviceIds.includes(service.id)}
                    onCheckedChange={(checked) =>
                      setServiceIds(
                        checked === true
                          ? [...serviceIds, service.id]
                          : serviceIds.filter((id) => id !== service.id),
                      )
                    }
                  />
                  <span className="space-y-1 text-sm">
                    <span className="block font-medium text-foreground">{service.name}</span>
                    {service.description && (
                      <span className="block text-muted-foreground">{service.description}</span>
                    )}
                    {price && <span className="block text-foreground">{price}</span>}
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <TextField label="Name" autoComplete="name" maxLength={200} {...field("name")} required />
        <TextField label="Email" type="email" autoComplete="email" {...field("email")} required />
        <TextField label="Phone" type="tel" autoComplete="tel" maxLength={50} {...field("phone")} />
        <TextField
          label="Company"
          autoComplete="organization"
          maxLength={200}
          {...field("company")}
        />
        <TextField
          label={`Budget from (${currency})`}
          type="number"
          min={0}
          {...field("budgetMin")}
        />
        <TextField
          label={`Budget to (${currency})`}
          type="number"
          min={form.budgetMin || 0}
          {...field("budgetMax")}
        />
      </div>
      <TextField label="When do you need it?" type="date" {...field("deadline")} />
      <TextAreaField
        label="Tell us about your project"
        rows={5}
        maxLength={10_000}
        {...field("message")}
      />
      <Field label="Attachment" hint="PDF, Word, ZIP, PNG, JPG or WebP, up to 10 MB.">
        {(id) => (
          <Input
            id={id}
            type="file"
            accept={ACCEPT_ATTACHMENTS}
            className="cursor-pointer"
            onChange={(event) => setAttachment(event.target.files?.[0] ?? null)}
          />
        )}
      </Field>

      <Button type="submit" size="lg" className="w-full" disabled={submit.isPending}>
        {submit.isPending ? "Sending…" : "Send request"}
      </Button>
    </form>
  );
}
