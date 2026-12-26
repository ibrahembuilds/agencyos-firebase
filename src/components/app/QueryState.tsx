import type { UseQueryResult } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { errorMessage } from "@/lib/errors";

export function Loading({ className = "py-12" }: { className?: string }) {
  return (
    <p role="status" className={`text-center text-muted-foreground ${className}`}>
      Loading…
    </p>
  );
}

interface QueryStateProps<T> {
  query: Pick<UseQueryResult<T>, "data" | "error" | "refetch">;
  children: (data: T) => ReactNode;
}

/** Shows the data once it has loaded, and says so when it can't be loaded. */
export function QueryState<T>({ query, children }: QueryStateProps<T>) {
  if (query.data !== undefined) return <>{children(query.data)}</>;
  if (!query.error) return <Loading />;
  return (
    <div role="alert" className="panel p-12 text-center">
      <p className="mb-4 text-foreground">{errorMessage(query.error)}</p>
      <Button variant="outline" onClick={() => void query.refetch()}>
        Try again
      </Button>
    </div>
  );
}
