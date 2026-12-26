import { useQuery } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { Navigate } from "react-router";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/lib/supabase";
import { FullPageMessage } from "./FullPageMessage";
import { Loading } from "./QueryState";
import { DatabaseProblem } from "./SetupProblem";

/**
 * Keeps everyone but the owner out of the dashboard. This is only for a clear message:
 * the database enforces the same rule through row-level security.
 */
export function OwnerOnly({ children }: { children: ReactNode }) {
  const { user, loading, signOut } = useAuth();
  const owner = useQuery({
    queryKey: ["is-owner", user?.id],
    enabled: !!user,
    staleTime: Infinity,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("is_installation_owner");
      if (error) throw error;
      return data;
    },
  });

  if (loading) return <Loading className="py-24" />;
  if (!user) return <Navigate to="/auth" replace />;
  if (owner.data) return <>{children}</>;
  if (owner.error)
    return <DatabaseProblem error={owner.error} retry={() => void owner.refetch()} />;
  if (owner.data === undefined) return <Loading className="py-24" />;

  return (
    <FullPageMessage title="This account isn't the owner">
      <p className="text-muted-foreground">
        AgencyOS belongs to one owner, and {user.email} isn't that account.
      </p>
      <Button onClick={() => void signOut()}>Sign out</Button>
    </FullPageMessage>
  );
}
