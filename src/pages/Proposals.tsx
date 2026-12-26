import { format } from "date-fns";
import { Plus } from "lucide-react";
import { Link } from "react-router";
import { EmptyState } from "@/components/app/EmptyState";
import { PageHeader } from "@/components/app/PageHeader";
import { QueryState } from "@/components/app/QueryState";
import { StatusBadge } from "@/components/app/StatusBadge";
import { Button } from "@/components/ui/button";
import { useMoney } from "@/data/profile";
import { useProposals } from "@/data/queries";
import { PROPOSAL_STATUS, statusOf } from "@/lib/statuses";

export default function Proposals() {
  const proposals = useProposals();
  const { money } = useMoney();

  const newProposal = (
    <Button asChild>
      <Link to="/proposals/new">
        <Plus /> New proposal
      </Link>
    </Button>
  );

  return (
    <>
      <PageHeader title="Proposals" description="Offers you've written for leads and clients.">
        {newProposal}
      </PageHeader>
      <QueryState query={proposals}>
        {(proposals) =>
          proposals.length === 0 ? (
            <EmptyState
              title="No proposals yet"
              description="Write an offer for a client or a lead, then print it or send it by email."
            >
              {newProposal}
            </EmptyState>
          ) : (
            <ul className="panel animate-slide-up divide-y">
              {proposals.map((proposal) => {
                const recipient = proposal.client ?? proposal.lead;
                const status = statusOf(PROPOSAL_STATUS, proposal.status);
                return (
                  <li key={proposal.id}>
                    <Link
                      to={`/proposals/${proposal.id}`}
                      className="flex flex-wrap items-center gap-x-4 gap-y-2 p-4 transition-colors hover:bg-muted/50"
                    >
                      <span className="min-w-0 flex-1 basis-56">
                        <span className="block truncate font-medium text-foreground">
                          {proposal.title}
                        </span>
                        <span className="block truncate text-sm text-muted-foreground">
                          {recipient?.company || recipient?.name || proposal.recipient_email}
                          {" · "}
                          {format(new Date(proposal.created_at), "MMM d, yyyy")}
                        </span>
                      </span>
                      <span className="font-medium tabular-nums text-foreground">
                        {money(proposal.total)}
                      </span>
                      <StatusBadge tone={status.tone}>{status.label}</StatusBadge>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )
        }
      </QueryState>
    </>
  );
}
