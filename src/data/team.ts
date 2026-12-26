import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/contexts/AuthContext";
import type { Tables } from "@/lib/database.types";
import { supabase } from "@/lib/supabase";

export type Member = Tables<"members">;

export const ROLES = [
  {
    value: "member",
    label: "Member",
    hint: "Leads, clients, proposals, projects, tasks and the calendar. No invoices or settings.",
  },
  {
    value: "admin",
    label: "Admin",
    hint: "Everything, including invoices, settings and the team.",
  },
];

export const roleLabel = (role: string) =>
  role === "owner" ? "Owner" : (ROLES.find(({ value }) => value === role)?.label ?? role);

/** Until people have entered a name, their email address stands in for it. */
export const memberName = (member: Pick<Member, "name" | "email">) => member.name || member.email;

/** Empty for someone who isn't on the team. */
export function useMembers() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["members", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase.from("members").select().order("created_at");
      if (error) throw error;
      return data;
    },
  });
}

/** Who is signed in, what they may do, and who they work with. */
export function useTeam() {
  const { user } = useAuth();
  const { data: members = [] } = useMembers();
  const me = members.find((member) => member.user_id === user?.id);
  return {
    me,
    members,
    // Only decides what is shown. The database enforces the same rules on its own.
    isAdmin: me?.role === "owner" || me?.role === "admin",
    /** False for someone who works alone, and has no use for assigning and discussing. */
    isShared: members.length > 1,
    find: (id: string | null) => members.find((member) => member.user_id === id),
  };
}

export function useInvitations(enabled: boolean) {
  return useQuery({
    queryKey: ["invitations"],
    enabled,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("invitations")
        .select("id, email, role, expires_at")
        .order("created_at");
      if (error) throw error;
      return data;
    },
  });
}

// The secret comes after the #, which browsers never send to a server.
export const inviteLink = (token: string) => `${window.location.origin}/join#${token}`;
