import { useMutation, useQuery } from "@tanstack/react-query";
import { useEffect, useState, type FormEvent } from "react";
import { Navigate } from "react-router";
import { AuthCard } from "@/components/app/AuthCard";
import { Loading } from "@/components/app/QueryState";
import { DatabaseProblem } from "@/components/app/SetupProblem";
import { TextField } from "@/components/forms/fields";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { usePublicAgency } from "@/data/public";
import { applyBrandColor } from "@/lib/color";
import { supabase } from "@/lib/supabase";

const MIN_PASSWORD = 8;

type View = "sign-in" | "forgot";

export default function Auth() {
  const { user, loading } = useAuth();
  const { data: agency } = usePublicAgency();
  const color = agency?.primary_color;
  useEffect(() => applyBrandColor(color), [color]);
  const claimed = useQuery({
    queryKey: ["is-claimed"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("is_installation_claimed");
      if (error) throw error;
      return data;
    },
  });
  const [view, setView] = useState<View>("sign-in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  // Set when the next step is in the person's inbox.
  const [sentTo, setSentTo] = useState<string | null>(null);

  const signIn = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
    },
  });

  const signUp = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { full_name: fullName.trim() }, emailRedirectTo: window.location.origin },
      });
      if (error) {
        // Supabase reports the database's refusal of a second account as this generic error.
        if (error.message.includes("Database error saving new user"))
          throw new Error("This installation already has an owner. Sign in instead.");
        throw error;
      }
      // No session means that Supabase wants the email address confirmed first.
      if (!data.session) setSentTo(email);
    },
  });

  const sendReset = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      if (error) throw error;
      setSentTo(email);
    },
  });

  if (user) return <Navigate to="/" replace />;
  if (claimed.error)
    return <DatabaseProblem error={claimed.error} retry={() => void claimed.refetch()} />;
  if (loading || claimed.data === undefined) return <Loading className="py-24" />;

  const submit = (mutation: { mutate: () => void }) => (event: FormEvent) => {
    event.preventDefault();
    mutation.mutate();
  };

  const emailField = (
    <TextField
      label="Email"
      type="email"
      autoComplete="email"
      value={email}
      onChange={setEmail}
      required
    />
  );

  if (sentTo) {
    return (
      <AuthCard title="Check your email" logoUrl={agency?.logo_url}>
        <p className="text-center text-muted-foreground">
          {view === "forgot" ? (
            <>
              If <strong>{sentTo}</strong> is the owner's address, a link to choose a new password
              is on its way.
            </>
          ) : (
            <>
              We sent a link to <strong>{sentTo}</strong>. Open it to confirm the address and finish
              setting up.
            </>
          )}
        </p>
        <Button
          variant="outline"
          className="w-full"
          onClick={() => {
            setSentTo(null);
            setView("sign-in");
            void claimed.refetch();
          }}
        >
          Back to sign in
        </Button>
      </AuthCard>
    );
  }

  if (!claimed.data) {
    return (
      <AuthCard
        title="Set up AgencyOS"
        description="Create the owner account. There is only one, and the first person to sign up gets it."
      >
        <form onSubmit={submit(signUp)} className="space-y-4">
          <TextField
            label="Your name"
            autoComplete="name"
            value={fullName}
            onChange={setFullName}
            required
          />
          {emailField}
          <TextField
            label="Password"
            type="password"
            autoComplete="new-password"
            minLength={MIN_PASSWORD}
            hint={`At least ${MIN_PASSWORD} characters.`}
            value={password}
            onChange={setPassword}
            required
          />
          <Button type="submit" className="w-full" disabled={signUp.isPending}>
            {signUp.isPending ? "Creating account…" : "Create owner account"}
          </Button>
        </form>
      </AuthCard>
    );
  }

  if (view === "forgot") {
    return (
      <AuthCard
        title="Reset your password"
        description="We'll email you a link to choose a new one."
        logoUrl={agency?.logo_url}
      >
        <form onSubmit={submit(sendReset)} className="space-y-4">
          {emailField}
          <Button type="submit" className="w-full" disabled={sendReset.isPending}>
            {sendReset.isPending ? "Sending…" : "Send reset link"}
          </Button>
        </form>
        <Button variant="link" className="w-full" onClick={() => setView("sign-in")}>
          Back to sign in
        </Button>
      </AuthCard>
    );
  }

  return (
    <AuthCard
      title="Welcome back"
      description={`Sign in to ${agency?.name || "AgencyOS"}`}
      logoUrl={agency?.logo_url}
    >
      <form onSubmit={submit(signIn)} className="space-y-4">
        {emailField}
        <TextField
          label="Password"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={setPassword}
          required
        />
        <Button type="submit" className="w-full" disabled={signIn.isPending}>
          {signIn.isPending ? "Signing in…" : "Sign in"}
        </Button>
      </form>
      <Button variant="link" className="w-full" onClick={() => setView("forgot")}>
        Forgot your password?
      </Button>
    </AuthCard>
  );
}
