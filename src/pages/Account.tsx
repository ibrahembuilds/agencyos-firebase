import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { PageHeader } from "@/components/app/PageHeader";
import { Section } from "@/components/app/Section";
import { TextField } from "@/components/forms/fields";
import { Button } from "@/components/ui/button";
import { useTeam } from "@/data/team";
import { supabase } from "@/lib/supabase";

export default function Account() {
  const { me } = useTeam();
  return (
    <div className="max-w-2xl">
      <PageHeader title="Your account" description={`You sign in as ${me?.email}.`} />
      <div className="space-y-6">
        <NameSection saved={me?.name ?? ""} />
        <PasswordSection />
      </div>
    </div>
  );
}

function NameSection({ saved }: { saved: string }) {
  const [name, setName] = useState(saved);
  const save = useMutation({
    meta: { success: "Name saved" },
    mutationFn: async () => {
      const { error } = await supabase.rpc("set_my_name", { p_name: name });
      if (error) throw error;
    },
  });
  return (
    <Section title="Name" description="What your team sees.">
      <form
        className="flex flex-wrap items-end gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          save.mutate();
        }}
      >
        <TextField
          label="Your name"
          autoComplete="name"
          maxLength={100}
          className="w-full max-w-xs"
          value={name}
          onChange={setName}
          required
        />
        <Button
          type="submit"
          variant="outline"
          disabled={!name.trim() || name.trim() === saved || save.isPending}
        >
          {save.isPending ? "Saving…" : "Save name"}
        </Button>
      </form>
    </Section>
  );
}

function PasswordSection() {
  const [password, setPassword] = useState("");
  const change = useMutation({
    meta: { success: "Password changed" },
    mutationFn: async () => {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
    },
    onSuccess: () => setPassword(""),
  });
  return (
    <Section title="Password">
      <form
        className="flex flex-wrap items-end gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          change.mutate();
        }}
      >
        <TextField
          label="New password"
          type="password"
          autoComplete="new-password"
          minLength={8}
          className="w-full max-w-xs"
          value={password}
          onChange={setPassword}
          required
        />
        <Button type="submit" variant="outline" disabled={!password || change.isPending}>
          {change.isPending ? "Saving…" : "Change password"}
        </Button>
      </form>
    </Section>
  );
}
