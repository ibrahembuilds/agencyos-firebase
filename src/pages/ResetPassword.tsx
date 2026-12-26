import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { AuthCard } from "@/components/app/AuthCard";
import { Loading } from "@/components/app/QueryState";
import { TextField } from "@/components/forms/fields";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/lib/supabase";

/** Where the link in the password email leads. Opening that link signs the person in. */
export default function ResetPassword() {
  const navigate = useNavigate();
  const { user, loading } = useAuth();
  const [password, setPassword] = useState("");
  const save = useMutation({
    meta: { success: "Password changed" },
    mutationFn: async () => {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
    },
    onSuccess: () => navigate("/", { replace: true }),
  });

  if (loading) return <Loading className="py-24" />;

  if (!user) {
    return (
      <AuthCard
        title="This link has expired"
        description="Reset links work once and for a limited time. Ask for a new one."
      >
        <Button asChild className="w-full">
          <Link to="/auth">Back to sign in</Link>
        </Button>
      </AuthCard>
    );
  }

  return (
    <AuthCard title="Choose a new password" description={`For ${user.email}`}>
      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          save.mutate();
        }}
      >
        <TextField
          label="New password"
          type="password"
          autoComplete="new-password"
          minLength={8}
          hint="At least 8 characters."
          value={password}
          onChange={setPassword}
          required
        />
        <Button type="submit" className="w-full" disabled={save.isPending}>
          {save.isPending ? "Saving…" : "Save password"}
        </Button>
      </form>
    </AuthCard>
  );
}
