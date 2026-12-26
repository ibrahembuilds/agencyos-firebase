import type { ReactNode } from "react";
import { Navigate, Outlet } from "react-router";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { useMembers, useTeam } from "@/data/team";
import { EmptyState } from "./EmptyState";
import { FullPageMessage } from "./FullPageMessage";
import { Loading } from "./QueryState";
import { DatabaseProblem } from "./SetupProblem";

/**
 * Lets only the team into the dashboard. This is only for a clear message: the database
 * enforces the same rule through row-level security.
 */
export function TeamOnly({ children }: { children: ReactNode }) {
  const { user, loading, signOut } = useAuth();
  const members = useMembers();
  const { me } = useTeam();

  if (loading) return <Loading className="py-24" />;
  if (!user) return <Navigate to="/auth" replace />;
  if (me) return <>{children}</>;
  if (members.error)
    return <DatabaseProblem error={members.error} retry={() => void members.refetch()} />;
  if (!members.data) return <Loading className="py-24" />;

  return (
    <FullPageMessage title="You're not on this team">
      <p className="text-muted-foreground">
        {user.email} has no access to this AgencyOS. Ask an admin of the agency for an invitation.
      </p>
      <Button onClick={() => void signOut()}>Sign out</Button>
    </FullPageMessage>
  );
}

/** For the pages that members have no use for. */
export function AdminOnly() {
  const { isAdmin } = useTeam();
  if (isAdmin) return <Outlet />;
  return (
    <EmptyState
      title="This page is for admins"
      description="Ask an admin of your team if you need something from it."
    />
  );
}
