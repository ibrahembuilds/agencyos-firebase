import { useMutation } from "@tanstack/react-query";
import { format } from "date-fns";
import {
  Building2,
  CalendarDays,
  Mail,
  Paperclip,
  Phone,
  Trash2,
  UserPlus,
  Wallet,
} from "lucide-react";
import { useState, type ReactNode } from "react";
import { Link } from "react-router";
import { ConfirmDelete } from "@/components/app/ConfirmDelete";
import { EmptyState } from "@/components/app/EmptyState";
import { PageHeader } from "@/components/app/PageHeader";
import { QueryState } from "@/components/app/QueryState";
import { StatusBadge } from "@/components/app/StatusBadge";
import { ProposalButton } from "@/components/documents/ProposalButton";
import { SelectField } from "@/components/forms/fields";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useUpdate } from "@/data/crud";
import { useMoney } from "@/data/profile";
import { useLeads, type Lead } from "@/data/queries";
import { copyText } from "@/lib/browser";
import { formatDay } from "@/lib/dates";
import { LEAD_STATUS, statusOf, statusOptions } from "@/lib/statuses";
import { attachmentUrl, removeAttachment } from "@/lib/storage";
import { supabase } from "@/lib/supabase";

export default function Leads() {
  const leads = useLeads();
  const [filter, setFilter] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);
  const contactLink = `${window.location.origin}/contact`;

  return (
    <>
      <PageHeader title="Leads" description="People who got in touch through your website.">
        <Button
          variant="outline"
          onClick={() => void copyText(contactLink, "Contact form link copied")}
        >
          Copy contact form link
        </Button>
        <Button asChild variant="outline">
          <Link to="/lead-forms">Manage forms</Link>
        </Button>
      </PageHeader>

      <QueryState query={leads}>
        {(leads) => {
          if (leads.length === 0) {
            return (
              <EmptyState
                title="No leads yet"
                description="Share your contact form or your portfolio. Everyone who fills it in shows up here."
              >
                <Button asChild>
                  <a href="/contact" target="_blank" rel="noreferrer">
                    Open the contact form
                  </a>
                </Button>
              </EmptyState>
            );
          }
          const shown = leads.filter((lead) => !filter || lead.status === filter);
          return (
            <>
              <div role="group" aria-label="Filter by status" className="mb-6 flex flex-wrap gap-2">
                {[{ value: "", label: "All" }, ...statusOptions(LEAD_STATUS)].map(
                  ({ value, label }) => {
                    const count = value
                      ? leads.filter((lead) => lead.status === value).length
                      : leads.length;
                    return (
                      <Button
                        key={value}
                        size="sm"
                        variant={filter === value ? "default" : "outline"}
                        aria-pressed={filter === value}
                        onClick={() => setFilter(value)}
                      >
                        {label} <span className="opacity-70">{count}</span>
                      </Button>
                    );
                  },
                )}
              </div>
              {shown.length === 0 ? (
                <EmptyState title="No leads with this status" />
              ) : (
                <ul className="animate-slide-up space-y-4">
                  {shown.map((lead) => (
                    <li key={lead.id}>
                      <LeadRow lead={lead} onOpen={() => setOpenId(lead.id)} />
                    </li>
                  ))}
                </ul>
              )}
            </>
          );
        }}
      </QueryState>

      {openId && (
        <LeadDetail
          lead={leads.data?.find((lead) => lead.id === openId)}
          onClose={() => setOpenId(null)}
        />
      )}
    </>
  );
}

function LeadRow({ lead, onOpen }: { lead: Lead; onOpen: () => void }) {
  const { range } = useMoney();
  const status = statusOf(LEAD_STATUS, lead.status);
  const budget = range(lead.budget_min, lead.budget_max);
  return (
    <button
      type="button"
      onClick={onOpen}
      className="panel flex w-full items-start justify-between gap-4 p-5 text-left transition-shadow hover:shadow-md"
    >
      <span className="min-w-0 space-y-2">
        <span className="flex flex-wrap items-center gap-2">
          <span className="font-semibold text-foreground">{lead.name}</span>
          <StatusBadge tone={status.tone}>{status.label}</StatusBadge>
        </span>
        <span className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
          <Detail icon={<Mail />}>{lead.email}</Detail>
          {lead.company && <Detail icon={<Building2 />}>{lead.company}</Detail>}
          {budget && <Detail icon={<Wallet />}>{budget}</Detail>}
        </span>
      </span>
      <time dateTime={lead.created_at} className="shrink-0 text-xs text-muted-foreground">
        {format(new Date(lead.created_at), "MMM d, yyyy")}
      </time>
    </button>
  );
}

function Detail({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <span className="flex min-w-0 items-center gap-2 [&_svg]:h-4 [&_svg]:w-4 [&_svg]:shrink-0">
      {icon}
      <span className="truncate">{children}</span>
    </span>
  );
}

function LeadDetail({ lead, onClose }: { lead: Lead | undefined; onClose: () => void }) {
  const { range } = useMoney();
  const update = useUpdate("leads");
  const convert = useMutation({
    meta: { success: "Added to your clients" },
    mutationFn: async (id: string) => {
      const { error } = await supabase.rpc("convert_lead_to_client", { p_lead_id: id });
      if (error) throw error;
    },
  });
  const remove = useMutation({
    meta: { success: "Lead deleted" },
    mutationFn: async ({ id, attachment_path }: Lead) => {
      // The file goes first: if that fails, the lead is still there to try again.
      if (attachment_path) await removeAttachment(attachment_path);
      const { error } = await supabase.from("leads").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: onClose,
  });
  const download = useMutation({
    mutationFn: attachmentUrl,
    onSuccess: (url) => window.location.assign(url),
  });

  if (!lead) return null;

  const budget = range(lead.budget_min, lead.budget_max);
  const answers = Object.entries((lead.custom_data ?? {}) as Record<string, unknown>);
  const status = statusOf(LEAD_STATUS, lead.status);

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex flex-wrap items-center gap-3 text-xl">
            {lead.name}
            <StatusBadge tone={status.tone}>{status.label}</StatusBadge>
          </DialogTitle>
          <DialogDescription>
            Received {format(new Date(lead.created_at), "MMMM d, yyyy, p")}
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-3 text-sm text-foreground sm:grid-cols-2">
          <a href={`mailto:${lead.email}`} className="min-w-0 text-primary hover:underline">
            <Detail icon={<Mail />}>{lead.email}</Detail>
          </a>
          {lead.phone && (
            <a href={`tel:${lead.phone}`} className="min-w-0 text-primary hover:underline">
              <Detail icon={<Phone />}>{lead.phone}</Detail>
            </a>
          )}
          {lead.company && <Detail icon={<Building2 />}>{lead.company}</Detail>}
          {lead.deadline && (
            <Detail icon={<CalendarDays />}>Deadline {formatDay(lead.deadline)}</Detail>
          )}
          {budget && <Detail icon={<Wallet />}>{budget}</Detail>}
        </div>

        <dl className="space-y-4 text-sm empty:hidden">
          {lead.services.length > 0 && (
            <Answer question="Interested in">
              {lead.services.map((service) => service.name).join(", ")}
            </Answer>
          )}
          {lead.message && <Answer question="Message">{lead.message}</Answer>}
          {answers.map(([question, answer]) => (
            <Answer key={question} question={question}>
              {String(answer)}
            </Answer>
          ))}
        </dl>

        {lead.attachment_path && (
          <Button
            variant="outline"
            className="justify-self-start"
            disabled={download.isPending}
            onClick={() => download.mutate(lead.attachment_path!)}
          >
            <Paperclip /> Download attachment
          </Button>
        )}

        <SelectField
          label="Status"
          value={lead.status}
          onChange={(status) => update.mutate({ id: lead.id, status })}
          options={statusOptions(LEAD_STATUS)}
        />

        <div className="flex flex-wrap gap-2 border-t pt-4">
          {lead.status !== "converted" && (
            <Button disabled={convert.isPending} onClick={() => convert.mutate(lead.id)}>
              <UserPlus /> Convert to client
            </Button>
          )}
          <ProposalButton to={{ lead: lead.id }} />
          <ConfirmDelete
            what={`the lead from ${lead.name}`}
            consequence={lead.attachment_path ? "The attachment is deleted too." : undefined}
            onConfirm={() => remove.mutate(lead)}
          >
            <Button variant="outline" className="text-destructive" disabled={remove.isPending}>
              <Trash2 /> Delete
            </Button>
          </ConfirmDelete>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function Answer({ question, children }: { question: string; children: ReactNode }) {
  return (
    <div>
      <dt className="font-medium text-foreground">{question}</dt>
      <dd className="mt-1 whitespace-pre-wrap break-words text-muted-foreground">{children}</dd>
    </div>
  );
}
