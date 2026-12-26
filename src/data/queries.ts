import { useQuery } from "@tanstack/react-query";
import type { Tables } from "@/lib/database.types";
import { supabase } from "@/lib/supabase";
import { fetchAll } from "./crud";

export function useClients() {
  return useQuery({
    queryKey: ["clients"],
    queryFn: () =>
      fetchAll((from, to) =>
        supabase
          .from("clients")
          .select("*, projects(id)")
          .order("created_at", { ascending: false })
          .order("id")
          .range(from, to),
      ),
  });
}
export type Client = NonNullable<ReturnType<typeof useClients>["data"]>[number];

export function useClientActivity(clientId: string) {
  return useQuery({
    queryKey: ["client-activity", clientId],
    queryFn: () =>
      fetchAll((from, to) =>
        supabase
          .from("client_activity")
          .select()
          .eq("client_id", clientId)
          .order("created_at", { ascending: false })
          .order("id")
          .range(from, to),
      ),
  });
}

export function useProjects() {
  return useQuery({
    queryKey: ["projects"],
    queryFn: () =>
      fetchAll((from, to) =>
        supabase
          .from("projects")
          .select(
            "*, client:clients(name, company), images:project_images(count), views:portfolio_views(count)",
          )
          .order("created_at", { ascending: false })
          .order("id")
          .range(from, to),
      ),
  });
}
export type Project = NonNullable<ReturnType<typeof useProjects>["data"]>[number];

export function useProjectImages(projectId: string, enabled: boolean) {
  return useQuery({
    queryKey: ["project-images", projectId],
    enabled,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("project_images")
        .select()
        .eq("project_id", projectId)
        .order("display_order")
        .order("created_at");
      if (error) throw error;
      return data;
    },
  });
}

export function useTasks() {
  return useQuery({
    queryKey: ["tasks"],
    queryFn: () =>
      fetchAll((from, to) =>
        supabase
          .from("tasks")
          .select("*, project:projects(name), comments(count)")
          .order("due_date", { nullsFirst: false })
          .order("created_at", { ascending: false })
          .order("id")
          .range(from, to),
      ),
  });
}
export type Task = NonNullable<ReturnType<typeof useTasks>["data"]>[number];

export type CommentSubject = { task_id: string } | { project_id: string };

export function useComments(on: CommentSubject) {
  return useQuery({
    queryKey: ["comments", on],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("comments")
        .select()
        .match(on)
        .order("created_at")
        .limit(1000);
      if (error) throw error;
      return data;
    },
  });
}

export function useEvents() {
  return useQuery({
    queryKey: ["events"],
    queryFn: () =>
      fetchAll((from, to) =>
        supabase
          .from("events")
          .select("*, project:projects(name)")
          .order("event_date")
          .order("id")
          .range(from, to),
      ),
  });
}

/** Members of the team have no access to these. For them, leave this disabled. */
export function useInvoices(enabled = true) {
  return useQuery({
    queryKey: ["invoices"],
    enabled,
    queryFn: () =>
      fetchAll((from, to) =>
        supabase
          .from("invoices")
          .select("*, client:clients(name, company, email), project:projects(name)")
          .order("created_at", { ascending: false })
          .order("id")
          .range(from, to),
      ),
  });
}
export type Invoice = NonNullable<ReturnType<typeof useInvoices>["data"]>[number];

export function useLeads() {
  return useQuery({
    queryKey: ["leads"],
    queryFn: async () => {
      const leads = await fetchAll((from, to) =>
        supabase
          .from("leads")
          // Straight to services(…) type-checks but fails: the table between has an id of its own.
          .select("*, lead_services(service:services(id, name))")
          .order("created_at", { ascending: false })
          .order("id")
          .range(from, to),
      );
      return leads.map(({ lead_services, ...lead }) => ({
        ...lead,
        services: lead_services.map(({ service }) => service),
      }));
    },
  });
}
export type Lead = NonNullable<ReturnType<typeof useLeads>["data"]>[number];

export function useServices() {
  return useQuery({
    queryKey: ["services"],
    queryFn: () =>
      fetchAll((from, to) =>
        supabase
          .from("services")
          .select()
          .order("display_order")
          .order("created_at")
          .range(from, to),
      ),
  });
}
export type Service = Tables<"services">;

export function useForms() {
  return useQuery({
    queryKey: ["forms"],
    queryFn: () =>
      fetchAll((from, to) =>
        supabase.from("forms").select().order("created_at", { ascending: false }).range(from, to),
      ),
  });
}

export function useTemplates() {
  return useQuery({
    queryKey: ["templates"],
    queryFn: () =>
      fetchAll((from, to) =>
        supabase
          .from("templates")
          .select()
          .order("created_at", { ascending: false })
          .range(from, to),
      ),
  });
}
export type Template = Tables<"templates">;

export function useProposals() {
  return useQuery({
    queryKey: ["proposals"],
    queryFn: () =>
      fetchAll((from, to) =>
        supabase
          .from("proposals")
          .select("*, client:clients(name, company), lead:leads(name, company)")
          .order("created_at", { ascending: false })
          .order("id")
          .range(from, to),
      ),
  });
}
export type Proposal = NonNullable<ReturnType<typeof useProposals>["data"]>[number];

export function useNotifications() {
  return useQuery({
    queryKey: ["notifications"],
    refetchInterval: 30_000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("notifications")
        .select()
        .order("created_at", { ascending: false })
        .limit(20);
      if (error) throw error;
      return data;
    },
  });
}
