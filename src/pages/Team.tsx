import { useMutation } from "@tanstack/react-query";
import { formatDistanceToNow, isPast } from "date-fns";
import { Copy, RefreshCw, Shield, Trash2, User, UserMinus, UserPlus } from "lucide-react";
import { useState } from "react";
import { ActionMenu } from "@/components/app/ActionMenu";
import { List, ListRow } from "@/components/app/ListRow";
import { PageHeader } from "@/components/app/PageHeader";
import { QueryState } from "@/components/app/QueryState";
import { StatusBadge } from "@/components/app/StatusBadge";
import { FormDialog } from "@/components/forms/FormDialog";
import { SelectField, TextField } from "@/components/forms/fields";
import { Avatar } from "@/components/team/Avatar";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useRemove } from "@/data/crud";
import {
  inviteLink,
  memberName,
  roleLabel,
  ROLES,
  useInvitations,
  useMembers,
  useTeam,
  type Member,
} from "@/data/team";
import { copyText } from "@/lib/browser";
import { supabase } from "@/lib/supabase";

/** Makes a link that lets one person join. Inviting them again replaces the earlier link. */
function useInvite(onInvited: (invited: { email: string; link: string }) => void) {
  return useMutation({
    mutationFn: async ({ email, role }: { email: string; role: string }) => {
      const { data, error } = await supabase.rpc("create_invitation", {
        p_email: email,
        p_role: role,
      });
      if (error) throw error;
      return { email: email.trim(), link: inviteLink(data) };
    },
    onSuccess: onInvited,
  });
}

export default function Team() {
  const members = useMembers();
  const { isAdmin } = useTeam();
  const [inviting, setInviting] = useState(false);
  const [invited, setInvited] = useState<{ email: string; link: string } | null>(null);

  return (
    <>
      <PageHeader title="Team">
        {isAdmin && (
          <Button onClick={() => setInviting(true)}>
            <UserPlus /> Invite
          </Button>
        )}
      </PageHeader>
      <QueryState query={members}>
        {(members) => (
          <List>
            {members.map((member) => (
              <MemberRow key={member.user_id} member={member} />
            ))}
          </List>
        )}
      </QueryState>

      {isAdmin && <Invitations onInvited={setInvited} />}

      <dl className="mt-8 grid gap-x-8 gap-y-3 text-sm sm:grid-cols-2">
        {ROLES.map(({ value, label, hint }) => (
          <div key={value}>
            <dt className="font-medium text-foreground">{label}</dt>
            <dd className="text-muted-foreground">{hint}</dd>
          </div>
        ))}
      </dl>

      {inviting && (
        <InviteForm
          onClose={() => setInviting(false)}
          onInvited={(invited) => {
            setInviting(false);
            setInvited(invited);
          }}
        />
      )}
      {invited && <LinkDialog {...invited} onClose={() => setInvited(null)} />}
    </>
  );
}

function MemberRow({ member }: { member: Member }) {
  const { me, isAdmin } = useTeam();
  const name = memberName(member);
  const isMe = member.user_id === me?.user_id;

  const setRole = useMutation({
    meta: { success: "Role changed" },
    mutationFn: async (role: string) => {
      const { error } = await supabase
        .from("members")
        .update({ role })
        .eq("user_id", member.user_id);
      if (error) throw error;
    },
  });
  const remove = useMutation({
    meta: { success: `${name} was removed` },
    mutationFn: async () => {
      const { error } = await supabase.from("members").delete().eq("user_id", member.user_id);
      if (error) throw error;
    },
  });

  const canChange = isAdmin && !isMe && member.role !== "owner";
  return (
    <ListRow
      title={isMe ? `${name} (you)` : name}
      subtitle={member.name ? member.email : undefined}
      before={<Avatar member={member} />}
      menu={
        isAdmin && (
          <ActionMenu
            of={name}
            actions={[
              canChange &&
                (member.role === "admin"
                  ? { label: "Make a member", icon: User, onSelect: () => setRole.mutate("member") }
                  : {
                      label: "Make an admin",
                      icon: Shield,
                      onSelect: () => setRole.mutate("admin"),
                    }),
              canChange && {
                label: "Remove from team",
                icon: UserMinus,
                confirm: {
                  title: `Remove ${name} from the team?`,
                  consequence:
                    "They lose access right away. What they added stays, and their tasks go back to nobody.",
                  action: "Remove",
                },
                onSelect: () => remove.mutate(),
              },
            ]}
          />
        )
      }
    >
      <StatusBadge tone={member.role === "member" ? "gray" : "violet"}>
        {roleLabel(member.role)}
      </StatusBadge>
    </ListRow>
  );
}

function Invitations({
  onInvited,
}: {
  onInvited: (invited: { email: string; link: string }) => void;
}) {
  const { data: invitations = [] } = useInvitations(true);
  const renew = useInvite(onInvited);
  const withdraw = useRemove("invitations", "Invitation withdrawn");
  if (invitations.length === 0) return null;

  return (
    <section className="mt-8">
      <h2 className="mb-2 text-sm text-foreground">Invited</h2>
      <List>
        {invitations.map(({ id, email, role, expires_at }) => {
          const expires = new Date(expires_at);
          return (
            <ListRow
              key={id}
              title={email}
              subtitle={
                isPast(expires)
                  ? "The link has expired"
                  : `The link works for another ${formatDistanceToNow(expires)}`
              }
              menu={
                <ActionMenu
                  of={email}
                  actions={[
                    {
                      label: "Make a new link",
                      icon: RefreshCw,
                      onSelect: () => renew.mutate({ email, role }),
                    },
                    {
                      label: "Withdraw",
                      icon: Trash2,
                      confirm: {
                        title: `Withdraw the invitation for ${email}?`,
                        consequence: "Their link stops working.",
                        action: "Withdraw",
                      },
                      onSelect: () => withdraw.mutate(id),
                    },
                  ]}
                />
              }
            >
              <StatusBadge tone="gray">{roleLabel(role)}</StatusBadge>
            </ListRow>
          );
        })}
      </List>
    </section>
  );
}

interface InviteFormProps {
  onInvited: (invited: { email: string; link: string }) => void;
  onClose: () => void;
}

function InviteForm({ onInvited, onClose }: InviteFormProps) {
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("member");
  const invite = useInvite(onInvited);
  return (
    <FormDialog
      title="Invite someone"
      submitLabel="Create invitation link"
      pending={invite.isPending}
      onSubmit={() => invite.mutate({ email, role })}
      onClose={onClose}
    >
      <TextField
        label="Email"
        type="email"
        hint="The address they will sign in with."
        value={email}
        onChange={setEmail}
        required
      />
      <SelectField
        label="Role"
        hint={ROLES.find(({ value }) => value === role)?.hint}
        value={role}
        onChange={setRole}
        options={ROLES}
      />
    </FormDialog>
  );
}

function LinkDialog({
  email,
  link,
  onClose,
}: {
  email: string;
  link: string;
  onClose: () => void;
}) {
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Send this link to {email}</DialogTitle>
          <DialogDescription>
            AgencyOS doesn't send it for you. The link works once, within 7 days, and only for that
            address. You won't see it again, but you can always make a new one.
          </DialogDescription>
        </DialogHeader>
        <div className="flex gap-2">
          <Input
            readOnly
            aria-label="Invitation link"
            value={link}
            onFocus={(event) => event.target.select()}
          />
          <Button onClick={() => void copyText(link, "Link copied")}>
            <Copy /> Copy
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
