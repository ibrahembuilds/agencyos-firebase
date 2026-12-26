import { Link } from "react-router";
import { FullPageMessage } from "@/components/app/FullPageMessage";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <FullPageMessage title="Page not found">
      <p className="text-muted-foreground">This address doesn't lead anywhere.</p>
      <Button asChild>
        <Link to="/">Go to the start page</Link>
      </Button>
    </FullPageMessage>
  );
}
