import { useMutation } from "@tanstack/react-query";
import { Check, Download, Save, Upload } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { PageHeader } from "@/components/app/PageHeader";
import { QueryState } from "@/components/app/QueryState";
import { ColorField } from "@/components/forms/ColorField";
import { SelectField, TextAreaField, TextField } from "@/components/forms/fields";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/contexts/AuthContext";
import { downloadBackup } from "@/data/backup";
import { useProfile, type Profile } from "@/data/profile";
import { applyBrandColor, DEFAULT_PRIMARY, isHexColor } from "@/lib/color";
import { CURRENCIES } from "@/lib/money";
import { ACCEPT_IMAGES, removeImage, uploadImage } from "@/lib/storage";
import { supabase } from "@/lib/supabase";
import { cn } from "@/lib/utils";

export default function Settings() {
  const profile = useProfile();
  return <QueryState query={profile}>{(profile) => <SettingsForm profile={profile} />}</QueryState>;
}

const PRESETS = [
  { name: "AgencyOS", primary: "#6657E8", secondary: "#101426" },
  { name: "Royal blue", primary: "#2563EB", secondary: "#1E3A8A" },
  { name: "Emerald", primary: "#047857", secondary: "#064E3B" },
  { name: "Sunset", primary: "#C2410C", secondary: "#7C2D12" },
  { name: "Rose", primary: "#E11D48", secondary: "#881337" },
  { name: "Midnight", primary: "#0F172A", secondary: "#334155" },
];

const LAYOUTS = [
  { value: "default", label: "Centered", hint: "The form in the middle, with your logo on top." },
  { value: "split", label: "Split", hint: "Your agency on one side, the form on the other." },
  { value: "minimal", label: "Minimal", hint: "Only the form. Best for embedding in a website." },
];

const SOCIAL = [
  { key: "linkedin", label: "LinkedIn" },
  { key: "instagram", label: "Instagram" },
  { key: "twitter", label: "X" },
  { key: "facebook", label: "Facebook" },
];

// Text columns can be null, which inputs don't accept.
const text = (value: string | null) => value ?? "";

const toForm = (profile: Profile) => ({
  company_name: text(profile.company_name),
  full_name: text(profile.full_name),
  company_description: text(profile.company_description),
  company_website: text(profile.company_website),
  company_email: text(profile.company_email),
  company_phone: text(profile.company_phone),
  company_address: text(profile.company_address),
  currency: profile.currency,
  primary_color: profile.primary_color || DEFAULT_PRIMARY,
  secondary_color: profile.secondary_color || "#101426",
  portfolio_headline: text(profile.portfolio_headline),
  portfolio_subheadline: text(profile.portfolio_subheadline),
  portfolio_cta_text: text(profile.portfolio_cta_text),
  terms_and_conditions: text(profile.terms_and_conditions),
  social_links: (profile.social_links ?? {}) as Record<string, string>,
  layout: (profile.lead_form_config as { layout?: string } | null)?.layout ?? "default",
});

function SettingsForm({ profile }: { profile: Profile }) {
  // Filled in once. Later refreshes of the profile must not undo what is being typed.
  const [form, setForm] = useState(() => toForm(profile));
  const set = (values: Partial<typeof form>) => setForm((form) => ({ ...form, ...values }));

  // Try a color out on the whole app, and go back to the saved one when leaving.
  useEffect(() => applyBrandColor(form.primary_color), [form.primary_color]);
  const savedColor = profile.primary_color;
  useEffect(() => () => applyBrandColor(savedColor), [savedColor]);

  const save = useMutation({
    meta: { success: "Settings saved" },
    mutationFn: async () => {
      if (!isHexColor(form.primary_color) || !isHexColor(form.secondary_color))
        throw new Error("Colors need six hex digits, such as #6657E8.");
      const { layout, ...values } = form;
      const { error } = await supabase
        .from("profiles")
        .update({
          ...values,
          lead_form_config: { ...(profile.lead_form_config as object | null), layout },
        })
        .eq("id", profile.id);
      if (error) throw error;
    },
  });

  const backup = useMutation({
    meta: { success: "Backup downloaded" },
    mutationFn: downloadBackup,
  });

  const currencies = CURRENCIES.includes(form.currency)
    ? CURRENCIES
    : [form.currency, ...CURRENCIES];

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        save.mutate();
      }}
    >
      <PageHeader title="Settings" description="Your agency, your brand and your public pages.">
        <Button type="submit" disabled={save.isPending}>
          <Save /> {save.isPending ? "Saving…" : "Save settings"}
        </Button>
      </PageHeader>

      <Tabs defaultValue="agency">
        <TabsList className="mb-6 h-auto flex-wrap justify-start">
          <TabsTrigger value="agency">Agency</TabsTrigger>
          <TabsTrigger value="branding">Branding</TabsTrigger>
          <TabsTrigger value="public">Public pages</TabsTrigger>
          <TabsTrigger value="documents">Documents</TabsTrigger>
          <TabsTrigger value="account">Account and data</TabsTrigger>
        </TabsList>

        <TabsContent value="agency">
          <Section
            title="Agency details"
            description="Shown on proposals, invoices and public pages."
          >
            <div className="grid gap-4 md:grid-cols-2">
              <TextField
                label="Agency name"
                value={form.company_name}
                onChange={(company_name) => set({ company_name })}
              />
              <TextField
                label="Your name"
                value={form.full_name}
                onChange={(full_name) => set({ full_name })}
              />
              <TextField
                label="Email"
                type="email"
                hint="For proposals and invoices. Your sign-in email stays the same."
                value={form.company_email}
                onChange={(company_email) => set({ company_email })}
              />
              <TextField
                label="Phone"
                type="tel"
                value={form.company_phone}
                onChange={(company_phone) => set({ company_phone })}
              />
              <TextField
                label="Website"
                value={form.company_website}
                onChange={(company_website) => set({ company_website })}
              />
              <SelectField
                label="Currency"
                hint="For every amount in AgencyOS. Changing it doesn't convert anything."
                value={form.currency}
                onChange={(currency) => set({ currency })}
                options={currencies.map((currency) => ({ value: currency, label: currency }))}
              />
              <TextAreaField
                label="Address"
                rows={3}
                value={form.company_address}
                onChange={(company_address) => set({ company_address })}
              />
              <TextAreaField
                label="About the agency"
                rows={3}
                value={form.company_description}
                onChange={(company_description) => set({ company_description })}
              />
            </div>
          </Section>
        </TabsContent>

        <TabsContent value="branding" className="space-y-6">
          <Section title="Logo" description="PNG, JPG or WebP, up to 5 MB. A square works best.">
            <LogoField profile={profile} />
          </Section>
          <Section
            title="Colors"
            description="The main color is for buttons and highlights, here and on your public pages. The second is for headings in proposals."
          >
            <div className="mb-6 flex flex-wrap gap-2">
              {PRESETS.map(({ name, primary, secondary }) => {
                const chosen = form.primary_color.toLowerCase() === primary.toLowerCase();
                return (
                  <Button
                    key={name}
                    type="button"
                    variant="outline"
                    size="sm"
                    aria-pressed={chosen}
                    onClick={() => set({ primary_color: primary, secondary_color: secondary })}
                  >
                    <span
                      aria-hidden
                      className="h-4 w-4 rounded-full"
                      style={{ backgroundColor: primary }}
                    />
                    {name}
                    {chosen && <Check aria-hidden />}
                  </Button>
                );
              })}
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <ColorField
                label="Main color"
                value={form.primary_color}
                onChange={(primary_color) => set({ primary_color })}
              />
              <ColorField
                label="Second color"
                value={form.secondary_color}
                onChange={(secondary_color) => set({ secondary_color })}
              />
            </div>
          </Section>
        </TabsContent>

        <TabsContent value="public" className="space-y-6">
          <Section title="Portfolio" description="The first thing visitors read.">
            <div className="space-y-4">
              <TextField
                label="Headline"
                value={form.portfolio_headline}
                onChange={(portfolio_headline) => set({ portfolio_headline })}
              />
              <TextAreaField
                label="Text below the headline"
                rows={2}
                value={form.portfolio_subheadline}
                onChange={(portfolio_subheadline) => set({ portfolio_subheadline })}
              />
              <TextField
                label="Button text"
                value={form.portfolio_cta_text}
                onChange={(portfolio_cta_text) => set({ portfolio_cta_text })}
              />
            </div>
          </Section>
          <Section title="Form layout" description="For your contact form and your own forms.">
            <div role="radiogroup" aria-label="Form layout" className="grid gap-3 md:grid-cols-3">
              {LAYOUTS.map(({ value, label, hint }) => (
                <label
                  key={value}
                  className={cn(
                    "flex cursor-pointer gap-3 rounded-lg border p-4 text-sm hover:border-muted-foreground",
                    form.layout === value && "border-primary bg-primary/5",
                  )}
                >
                  <input
                    type="radio"
                    name="layout"
                    className="mt-0.5 h-4 w-4 accent-[hsl(var(--primary))]"
                    checked={form.layout === value}
                    onChange={() => set({ layout: value })}
                  />
                  <span>
                    <span className="block font-medium text-foreground">{label}</span>
                    <span className="text-muted-foreground">{hint}</span>
                  </span>
                </label>
              ))}
            </div>
          </Section>
          <Section title="Social links" description="Shown at the bottom of your public pages.">
            <div className="grid gap-4 md:grid-cols-2">
              {SOCIAL.map(({ key, label }) => (
                <TextField
                  key={key}
                  label={label}
                  placeholder="https://…"
                  value={form.social_links[key] ?? ""}
                  onChange={(url) => set({ social_links: { ...form.social_links, [key]: url } })}
                />
              ))}
            </div>
          </Section>
        </TabsContent>

        <TabsContent value="documents">
          <Section title="Terms and conditions" description="Printed below proposals and invoices.">
            <TextAreaField
              label="Text"
              rows={14}
              value={form.terms_and_conditions}
              onChange={(terms_and_conditions) => set({ terms_and_conditions })}
            />
          </Section>
        </TabsContent>

        <TabsContent value="account" className="space-y-6">
          <PasswordSection />
          <Section
            title="Backup"
            description="Every record as one JSON file. Uploaded files are listed in it but not included."
          >
            <Button
              type="button"
              variant="outline"
              disabled={backup.isPending}
              onClick={() => backup.mutate()}
            >
              <Download /> {backup.isPending ? "Preparing…" : "Download backup"}
            </Button>
          </Section>
        </TabsContent>
      </Tabs>
    </form>
  );
}

interface SectionProps {
  title: string;
  description: string;
  children: ReactNode;
}

function Section({ title, description, children }: SectionProps) {
  return (
    <section className="panel p-6">
      <h2 className="text-lg text-foreground">{title}</h2>
      <p className="mb-5 mt-1 text-sm text-muted-foreground">{description}</p>
      {children}
    </section>
  );
}

function LogoField({ profile }: { profile: Profile }) {
  const input = useRef<HTMLInputElement>(null);
  const current = profile.logo_url;

  const save = useMutation({
    meta: { success: "Logo saved" },
    mutationFn: async (file: File | null) => {
      const logo_url = file ? await uploadImage("brand-assets", file) : null;
      const { error } = await supabase.from("profiles").update({ logo_url }).eq("id", profile.id);
      if (error) throw error;
      // The new logo is in place. Failing to tidy up the old file isn't worth an error.
      if (current) await removeImage("brand-assets", current).catch(() => {});
    },
  });

  return (
    <div className="flex flex-wrap items-center gap-4">
      {current && (
        <img
          src={current}
          alt="Your logo"
          className="h-20 w-20 rounded-lg border object-contain p-1"
        />
      )}
      <input
        ref={input}
        type="file"
        accept={ACCEPT_IMAGES}
        className="hidden"
        aria-label="Choose a logo"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) save.mutate(file);
          event.target.value = "";
        }}
      />
      <Button
        type="button"
        variant="outline"
        disabled={save.isPending}
        onClick={() => input.current?.click()}
      >
        <Upload /> {save.isPending ? "Saving…" : current ? "Replace logo" : "Upload logo"}
      </Button>
      {current && (
        <Button
          type="button"
          variant="ghost"
          disabled={save.isPending}
          onClick={() => save.mutate(null)}
        >
          Remove
        </Button>
      )}
    </div>
  );
}

function PasswordSection() {
  const { user } = useAuth();
  const [password, setPassword] = useState("");
  const change = useMutation({
    meta: { success: "Password changed" },
    mutationFn: async () => {
      if (password.length < 8) throw new Error("Use at least 8 characters.");
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
    },
    onSuccess: () => setPassword(""),
  });
  return (
    <Section title="Password" description={`You sign in as ${user?.email}.`}>
      <div className="flex flex-wrap items-end gap-2">
        <TextField
          label="New password"
          type="password"
          autoComplete="new-password"
          className="w-full max-w-xs"
          value={password}
          onChange={setPassword}
        />
        <Button
          type="button"
          variant="outline"
          disabled={!password || change.isPending}
          onClick={() => change.mutate()}
        >
          {change.isPending ? "Saving…" : "Change password"}
        </Button>
      </div>
    </Section>
  );
}
