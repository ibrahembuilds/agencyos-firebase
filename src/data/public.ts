import { useMutation, useQuery } from "@tanstack/react-query";
import type { Json } from "@/lib/database.types";
import { readFields, type FormField } from "@/lib/lead-form";
import { uploadAttachment } from "@/lib/storage";
import { supabase } from "@/lib/supabase";

// Visitors have no access to any table. These database functions are the whole public
// API, and each returns only what is meant to be public. The types say which columns can
// be null, which the generated ones don't know.

export interface PublicAgency {
  name: string | null;
  description: string | null;
  website: string | null;
  logo_url: string | null;
  primary_color: string | null;
  currency: string;
  portfolio_headline: string | null;
  portfolio_subheadline: string | null;
  portfolio_cta_text: string | null;
  social_links: Record<string, string | undefined>;
  form_layout: string;
}

export interface PublicService {
  id: string;
  name: string;
  description: string | null;
  price_from: number | null;
  price_to: number | null;
}

export interface PublicProject {
  id: string;
  name: string;
  status: string;
  description: string | null;
  client_company: string | null;
  images: { id: string; url: string; caption: string | null }[];
}

export interface PublicForm {
  id: string;
  title: string;
  description: string | null;
  fields: FormField[];
  submitText: string;
  successMessage: string;
}

/** Null until somebody has created the owner account. */
export function usePublicAgency() {
  return useQuery({
    queryKey: ["public", "agency"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_public_agency");
      if (error) throw error;
      return (data[0] as unknown as PublicAgency | undefined) ?? null;
    },
  });
}

export function usePublicServices() {
  return useQuery({
    queryKey: ["public", "services"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_public_services");
      if (error) throw error;
      return data as PublicService[];
    },
  });
}

export function usePublicPortfolio() {
  return useQuery({
    queryKey: ["public", "portfolio"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_public_portfolio");
      if (error) throw error;
      return data as unknown as PublicProject[];
    },
  });
}

/** Null when the form doesn't exist or has been switched off. */
export function usePublicForm(id: string) {
  return useQuery({
    queryKey: ["public", "form", id],
    queryFn: async (): Promise<PublicForm | null> => {
      const { data, error } = await supabase.rpc("get_public_form", { p_form_id: id });
      // 22P02: the address contains something that isn't a form id.
      if (error?.code === "22P02") return null;
      if (error) throw error;
      const form = data[0];
      if (!form) return null;
      return {
        id: form.id,
        title: form.title,
        description: form.description,
        fields: readFields(form.fields),
        submitText: form.submit_text || "Submit",
        successMessage:
          form.success_message || "We've received your request and will get back to you soon.",
      };
    },
  });
}

export interface LeadSubmission {
  name: string;
  email: string;
  phone?: string;
  company?: string;
  message?: string;
  budgetMin?: number | null;
  budgetMax?: number | null;
  deadline?: string;
  serviceIds?: string[];
  attachment?: File | null;
  customData?: Record<string, string>;
}

export function useSubmitLead() {
  return useMutation({
    mutationFn: async (lead: LeadSubmission) => {
      const attachmentPath = lead.attachment ? await uploadAttachment(lead.attachment) : undefined;
      const { error } = await supabase.rpc("submit_lead", {
        p_name: lead.name,
        p_email: lead.email,
        p_phone: lead.phone,
        p_company: lead.company,
        p_message: lead.message,
        p_budget_min: lead.budgetMin ?? undefined,
        p_budget_max: lead.budgetMax ?? undefined,
        p_deadline: lead.deadline || undefined,
        p_service_ids: lead.serviceIds ?? [],
        p_attachment_path: attachmentPath,
        p_custom_data: (lead.customData ?? {}) as Json,
      });
      if (error) throw error;
    },
  });
}

/** Counts a look at a project, unless it is the owner checking their own portfolio. */
export async function trackPortfolioView(projectId: string) {
  const { data } = await supabase.auth.getSession();
  if (!data.session) await supabase.rpc("track_portfolio_view", { p_project_id: projectId });
}
