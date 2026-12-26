import { useMutation } from "@tanstack/react-query";
import { format } from "date-fns";
import { ArrowLeft, Plus, Printer, Save, Send, Trash2 } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router";
import { toast } from "sonner";
import { ConfirmDelete } from "@/components/app/ConfirmDelete";
import { EmptyState } from "@/components/app/EmptyState";
import { IconButton } from "@/components/app/IconButton";
import { PageHeader } from "@/components/app/PageHeader";
import { Loading } from "@/components/app/QueryState";
import { DocumentPage, type Recipient } from "@/components/documents/DocumentPage";
import { ColorField } from "@/components/forms/ColorField";
import { SelectField, TextAreaField, TextField } from "@/components/forms/fields";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useInsert, useRemove } from "@/data/crud";
import { useMoney, useProfile, type Profile } from "@/data/profile";
import {
  useClients,
  useLeads,
  useProposals,
  useTemplates,
  type Client,
  type Lead,
  type Proposal,
  type Template,
} from "@/data/queries";
import { useTeam } from "@/data/team";
import { uuid, webUrl } from "@/lib/browser";
import { DEFAULT_PRIMARY } from "@/lib/color";
import type { TablesInsert } from "@/lib/database.types";
import {
  fromDrafts,
  lineItemTotal,
  proposalEmail,
  readLineItems,
  toDrafts,
  type DraftItem,
} from "@/lib/proposals";
import { PROPOSAL_STATUS, statusOptions } from "@/lib/statuses";
import { supabase } from "@/lib/supabase";
import { fillTemplate } from "@/lib/templates";

export default function ProposalEditor() {
  const { id } = useParams();
  const [search] = useSearchParams();
  const { data: profile } = useProfile();
  const { data: proposals } = useProposals();
  const { data: clients } = useClients();
  const { data: leads } = useLeads();
  const { data: templates } = useTemplates();

  if (!profile || !proposals || !clients || !leads || !templates) return <Loading />;

  const proposal = proposals.find((proposal) => proposal.id === id);
  const clientId = proposal ? proposal.client_id : search.get("client");
  const leadId = proposal ? proposal.lead_id : search.get("lead");
  const person =
    clients.find((client) => client.id === clientId) ?? leads.find((lead) => lead.id === leadId);

  if (id === "new" && !person) return <RecipientPicker clients={clients} leads={leads} />;

  if (!proposal && !person) {
    return (
      <EmptyState title="Proposal not found" description="It may have been deleted.">
        <Button asChild>
          <Link to="/proposals">All proposals</Link>
        </Button>
      </EmptyState>
    );
  }

  return (
    <Editor
      key={id}
      proposal={proposal}
      clientId={clientId}
      leadId={leadId}
      // The client or lead may be gone, but the proposal still knows where it was sent.
      recipient={
        proposal
          ? { name: proposal.recipient_email, ...person, email: proposal.recipient_email }
          : person!
      }
      profile={profile}
      templates={templates.filter((template) => template.type === "proposal")}
    />
  );
}

function RecipientPicker({ clients, leads }: { clients: Client[]; leads: Lead[] }) {
  const [, setSearch] = useSearchParams();
  const label = ({ name, company }: { name: string; company: string | null }) =>
    company ? `${company} (${name})` : name;
  const options = [
    ...clients.map((client) => ({ value: `client:${client.id}`, label: label(client) })),
    ...leads
      .filter((lead) => lead.status !== "converted")
      .map((lead) => ({ value: `lead:${lead.id}`, label: `${label(lead)}, lead` })),
  ];

  if (options.length === 0) {
    return (
      <EmptyState title="Who is it for?" description="Add a client first, then write a proposal.">
        <Button asChild>
          <Link to="/clients">Clients</Link>
        </Button>
      </EmptyState>
    );
  }
  return (
    <>
      <PageHeader title="New proposal" description="Who is it for?" />
      <div className="panel max-w-lg p-6">
        <SelectField
          label="Client or lead"
          value=""
          onChange={(value) => {
            const [kind, id] = value.split(":");
            setSearch({ [kind]: id }, { replace: true });
          }}
          options={options}
        />
      </div>
    </>
  );
}

interface EditorProps {
  proposal: Proposal | undefined;
  clientId: string | null;
  leadId: string | null;
  recipient: Recipient;
  profile: Profile;
  templates: Template[];
}

const DEFAULT_INTRODUCTION =
  "Thank you for the opportunity to submit this proposal. We look forward to working with you.";

function Editor({ proposal, clientId, leadId, recipient, profile, templates }: EditorProps) {
  const navigate = useNavigate();
  const { money, currency } = useMoney();
  const { isAdmin } = useTeam();
  const [form, setForm] = useState({
    title: proposal?.title ?? "Project proposal",
    introduction: proposal?.introduction ?? DEFAULT_INTRODUCTION,
    paymentLink: proposal?.payment_link ?? "",
    primaryColor: proposal?.primary_color ?? profile.primary_color ?? DEFAULT_PRIMARY,
    secondaryColor: proposal?.secondary_color ?? profile.secondary_color ?? "#101426",
    status: proposal?.status ?? "draft",
  });
  const [drafts, setDrafts] = useState<DraftItem[]>(() =>
    proposal ? toDrafts(readLineItems(proposal.line_items)) : [newItem()],
  );
  const set = (values: Partial<typeof form>) => setForm((form) => ({ ...form, ...values }));

  const items = fromDrafts(drafts);
  const total = lineItemTotal(items);
  const paymentLink = webUrl(form.paymentLink);

  const logActivity = useInsert("client_activity");
  const remove = useRemove("proposals", "Proposal deleted");
  const save = useMutation({
    meta: { success: "Proposal saved" },
    mutationFn: async (status: string) => {
      if (form.paymentLink.trim() && !paymentLink)
        throw new Error("The payment link isn't a web address.");
      const values = {
        title: form.title.trim() || "Proposal",
        introduction: form.introduction,
        line_items: items as unknown as TablesInsert<"proposals">["line_items"],
        total,
        payment_link: paymentLink,
        primary_color: form.primaryColor,
        secondary_color: form.secondaryColor,
        status,
      };
      const { data, error } = proposal
        ? await supabase
            .from("proposals")
            .update(values)
            .eq("id", proposal.id)
            .select("id")
            .single()
        : await supabase
            .from("proposals")
            .insert({
              ...values,
              client_id: clientId,
              lead_id: leadId,
              recipient_email: recipient.email ?? "",
            })
            .select("id")
            .single();
      if (error) throw error;
      return data.id;
    },
    onSuccess: (id, status) => {
      set({ status });
      if (!proposal) void navigate(`/proposals/${id}`, { replace: true });
    },
  });

  const send = async () => {
    const id = await save.mutateAsync("sent").catch(() => null);
    if (!id) return;
    if (clientId) {
      logActivity.mutate({
        client_id: clientId,
        activity_type: "proposal_sent",
        description: `Sent proposal: ${form.title} (${money(total)})`,
      });
    }
    toast.info("Your email app should open now. Attach the PDF from “Print or PDF” if you like.");
    window.location.href = proposalEmail({
      recipient: recipient.email ?? "",
      title: form.title,
      introduction: form.introduction,
      total: money(total),
      paymentLink,
    });
  };

  const applyTemplate = (id: string) => {
    const template = templates.find((template) => template.id === id);
    if (!template) return;
    set({
      title: template.title,
      introduction: fillTemplate(template.content, {
        name: recipient.name,
        "client name": recipient.name,
        company: recipient.company,
        "client company": recipient.company,
        "provider name": profile.company_name || profile.full_name,
        "agency name": profile.company_name || profile.full_name,
      }),
    });
  };

  const setItem = (id: string, values: Partial<DraftItem>) =>
    setDrafts(drafts.map((item) => (item.id === id ? { ...item, ...values } : item)));

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-2 print:hidden">
        <Button asChild variant="ghost">
          <Link to="/proposals">
            <ArrowLeft /> Proposals
          </Link>
        </Button>
        <div className="flex flex-wrap gap-2">
          {proposal && isAdmin && (
            <ConfirmDelete
              what="this proposal"
              onConfirm={() =>
                remove.mutate(proposal.id, { onSuccess: () => navigate("/proposals") })
              }
            >
              <Button variant="outline" className="text-destructive">
                <Trash2 /> Delete
              </Button>
            </ConfirmDelete>
          )}
          <Button variant="outline" onClick={() => window.print()}>
            <Printer /> Print or PDF
          </Button>
          <Button variant="outline" disabled={save.isPending} onClick={() => void send()}>
            <Send /> Save and email
          </Button>
          <Button disabled={save.isPending} onClick={() => save.mutate(form.status)}>
            <Save /> {save.isPending ? "Saving…" : "Save"}
          </Button>
        </div>
      </div>

      <div className="grid items-start gap-6 xl:grid-cols-[24rem_1fr] print:block">
        <div className="panel space-y-5 p-5 print:hidden">
          <SelectField
            label="Status"
            value={form.status}
            onChange={(status) => set({ status })}
            options={statusOptions(PROPOSAL_STATUS)}
          />
          {templates.length > 0 && (
            <SelectField
              label="Start from a template"
              value=""
              onChange={applyTemplate}
              options={templates.map((template) => ({ value: template.id, label: template.title }))}
              hint="Replaces the title and introduction below."
            />
          )}
          <TextField label="Title" value={form.title} onChange={(title) => set({ title })} />
          <TextAreaField
            label="Introduction"
            rows={7}
            value={form.introduction}
            onChange={(introduction) => set({ introduction })}
          />

          <fieldset className="space-y-2">
            <legend className="text-sm font-medium">Items ({currency})</legend>
            {drafts.map((item, index) => (
              <div key={item.id} className="flex gap-2">
                <Input
                  aria-label={`Item ${index + 1} description`}
                  placeholder="Description"
                  value={item.description}
                  onChange={(event) => setItem(item.id, { description: event.target.value })}
                />
                <Input
                  aria-label={`Item ${index + 1} price`}
                  type="number"
                  min={0}
                  step="0.01"
                  className="w-28 shrink-0 text-right"
                  value={item.price}
                  placeholder="0"
                  onChange={(event) => setItem(item.id, { price: event.target.value })}
                />
                <IconButton
                  label={`Remove item ${index + 1}`}
                  icon={Trash2}
                  onClick={() => setDrafts(drafts.filter(({ id }) => id !== item.id))}
                />
              </div>
            ))}
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="w-full"
              onClick={() => setDrafts([...drafts, newItem()])}
            >
              <Plus /> Add item
            </Button>
          </fieldset>

          <TextField
            label="Payment link"
            type="url"
            placeholder="https://…"
            hint="Optional. For example, a payment link you made in Stripe or PayPal."
            value={form.paymentLink}
            onChange={(paymentLink) => set({ paymentLink })}
          />
          <div className="grid grid-cols-2 gap-4">
            <ColorField
              label="Main color"
              value={form.primaryColor}
              onChange={(primaryColor) => set({ primaryColor })}
            />
            <ColorField
              label="Heading color"
              value={form.secondaryColor}
              onChange={(secondaryColor) => set({ secondaryColor })}
            />
          </div>
        </div>

        <DocumentPage
          type="Proposal"
          details={[["Date", format(new Date(proposal?.created_at ?? Date.now()), "MMMM d, yyyy")]]}
          recipient={recipient}
          color={form.primaryColor}
          title={
            <section>
              <h2 className="mb-3 text-2xl font-bold" style={{ color: form.secondaryColor }}>
                {form.title}
              </h2>
              <p className="whitespace-pre-wrap leading-7">{form.introduction}</p>
            </section>
          }
          rows={items.map((item) => ({
            key: item.id,
            description: item.description,
            amount: money(item.price),
          }))}
          totalLabel="Total"
          total={money(total)}
        >
          {paymentLink && (
            <p>
              Ready to go ahead? Pay online:{" "}
              <a href={paymentLink} className="break-all font-medium text-slate-900 underline">
                {paymentLink}
              </a>
            </p>
          )}
        </DocumentPage>
      </div>
    </>
  );
}

const newItem = (): DraftItem => ({ id: uuid(), description: "", price: "" });
