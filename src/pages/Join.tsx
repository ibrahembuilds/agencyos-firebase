import { useMutation, useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { AuthCard } from "@/components/app/AuthCard";
import { Loading } from "@/components/app/QueryState";
import { DatabaseProblem } from "@/components/app/SetupProblem";
import { TextField } from "@/components/forms/fields";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { usePublicAgency } from "@/data/public";
import { applyBrandColor } from "@/lib/color";
import { supabase } from "@/lib/supabase";

/** Where an invitation link leads. */
export default function Join() {
  const token = useLocation().hash.slice(1);
  const { user, loading, signOut } = useAuth();
  const { data: agency } = usePublicAgency();
  const color = agency?.primary_color;
  useEffect(() => applyBrandColor(color), [color]);

  const invitation = useQuery({
    queryKey: ["invitation", token],
    // Never asked again, not even after a change: once someone has joined, the invitation
    // is used up, and they would be told that it doesn't work.
    staleTime: "static",
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_invitation", { p_token: token });
      if (error) throw error;
      return data[0] ?? null;
    },
  });

  if (invitation.error)
    return <DatabaseProblem error={invitation.error} retry={() => void invitation.refetch()} />;
  if (loading || invitation.data === undefined) return <Loading className="py-24" />;

  const name = agency?.name || "AgencyOS";

  if (!invitation.data) {
    return (
      <AuthCard
        title="This invitation doesn't work"
        description="Invitations work once, and for 7 days. Ask for a new one, or sign in if you've already joined."
        logoUrl={agency?.logo_url}
      >
        <Button asChild className="w-full">
          <Link to="/auth">Sign in</Link>
        </Button>
      </AuthCard>
    );
  }

  const { email } = invitation.data;

  if (user && user.email?.toLowerCase() !== email) {
    return (
      <AuthCard
        title={`Join ${name}`}
        description={`This invitation is for ${email}, but you're signed in as ${user.email}.`}
        logoUrl={agency?.logo_url}
      >
        <Button className="w-full" onClick={() => void signOut()}>
          Sign out and continue
        </Button>
      </AuthCard>
    );
  }

  return (
    <AuthCard title={`Join ${name}`} description={`As ${email}`} logoUrl={agency?.logo_url}>
      <JoinForm email={email} token={token} signedIn={!!user} />
    </AuthCard>
  );
}

function JoinForm({ email, token, signedIn }: { email: string; token: string; signedIn: boolean }) {
  const navigate = useNavigate();
  // People who were on the team before already have an account.
  const [hasAccount, setHasAccount] = useState(false);
  const [fullName, setFullName] = useState("");
  const [password, setPassword] = useState("");
  const [sent, setSent] = useState(false);

  const join = useMutation({
    mutationFn: async () => {
      if (signedIn || hasAccount) {
        if (!signedIn) {
          const { error } = await supabase.auth.signInWithPassword({ email, password });
          if (error) throw error;
        }
        const { error } = await supabase.rpc("accept_invitation", { p_token: token });
        if (error) throw error;
        return true;
      }

      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { full_name: fullName.trim(), invite_token: token },
          emailRedirectTo: window.location.origin,
        },
      });
      // Supabase says so in one of two ways, depending on whether it confirms addresses.
      if (error?.code === "user_already_exists" || data.user?.identities?.length === 0) {
        setHasAccount(true);
        setPassword("");
        throw new Error("You already have an account. Enter its password to join.");
      }
      if (error?.message.includes("Database error saving new user"))
        throw new Error("This invitation no longer works. Ask for a new one.");
      if (error) throw error;
      // No session means that Supabase wants the email address confirmed first.
      if (!data.session) setSent(true);
      return !!data.session;
    },
    onSuccess: (joined) => {
      if (joined) void navigate("/", { replace: true });
    },
  });

  if (sent) {
    return (
      <p className="text-center text-muted-foreground">
        We sent a link to <strong>{email}</strong>. Open it to confirm the address, and you're in.
      </p>
    );
  }

  return (
    <>
      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          join.mutate();
        }}
      >
        {!signedIn && !hasAccount && (
          <TextField
            label="Your name"
            autoComplete="name"
            maxLength={100}
            value={fullName}
            onChange={setFullName}
            required
          />
        )}
        {!signedIn && (
          <>
            {/* Tells password managers which address the password belongs to. */}
            <input type="hidden" name="username" autoComplete="username" value={email} readOnly />
            <TextField
              label="Password"
              type="password"
              autoComplete={hasAccount ? "current-password" : "new-password"}
              minLength={hasAccount ? undefined : 8}
              hint={hasAccount ? undefined : "At least 8 characters."}
              value={password}
              onChange={setPassword}
              required
            />
          </>
        )}
        <Button type="submit" className="w-full" disabled={join.isPending}>
          {join.isPending ? "Joining…" : "Join"}
        </Button>
      </form>
      {!signedIn && (
        <Button variant="link" className="w-full" onClick={() => setHasAccount(!hasAccount)}>
          {hasAccount ? "I don't have an account yet" : "I already have an account"}
        </Button>
      )}
    </>
  );
}
