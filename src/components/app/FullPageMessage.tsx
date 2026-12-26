import type { ReactNode } from "react";
import { AgencyMark } from "./AgencyMark";

interface FullPageMessageProps {
  title: string;
  children?: ReactNode;
}

/** A whole-page notice, for problems that stop the app from being used. */
export function FullPageMessage({ title, children }: FullPageMessageProps) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-background p-4">
      <div className="panel w-full max-w-lg space-y-4 p-8">
        <AgencyMark />
        <h1 className="text-2xl font-semibold text-foreground">{title}</h1>
        {children}
      </div>
    </main>
  );
}
