import { FileSignature } from "lucide-react";
import { Link } from "react-router";
import { Button } from "@/components/ui/button";

/** Starts a new proposal for a client or a lead. */
export function ProposalButton({ to }: { to: { client: string } | { lead: string } }) {
  return (
    <Button asChild>
      <Link to={`/proposals/new?${new URLSearchParams(to)}`}>
        <FileSignature /> Create proposal
      </Link>
    </Button>
  );
}
