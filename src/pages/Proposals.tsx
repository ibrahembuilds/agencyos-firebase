import { format } from "date-fns";
import { Plus } from "lucide-react";
import { Link } from "react-router";
import { EmptyState } from "@/components/app/EmptyState";
import { List, ListRow } from "@/components/app/ListRow";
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
      <PageHeader title="Proposals">{newProposal}</PageHeader>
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
            <List>
              {proposals.map((proposal) => {
                const recipient = proposal.client ?? proposal.lead;
                const status = statusOf(PROPOSAL_STATUS, proposal.status);
                return (
                  <ListRow
                    key={proposal.id}
                    title={proposal.title}
                    subtitle={recipient?.company || recipient?.name || proposal.recipient_email}
                    to={`/proposals/${proposal.id}`}
                  >
                    <time dateTime={proposal.created_at} className="text-muted-foreground sm:w-24">
                      {format(new Date(proposal.created_at), "MMM d, yyyy")}
                    </time>
                    <span className="font-medium tabular-nums sm:w-28 sm:text-right">
                      {money(proposal.total)}
                    </span>
                    <span className="sm:w-20">
                      <StatusBadge tone={status.tone}>{status.label}</StatusBadge>
                    </span>
                  </ListRow>
                );
              })}
            </List>
          )
        }
      </QueryState>
    </>
  );
}
