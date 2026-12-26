import type { ReactNode } from "react";
import { AgencyMark } from "./AgencyMark";

interface AuthCardProps {
  title: string;
  description?: string;
  logoUrl?: string | null;
  children: ReactNode;
}

export function AuthCard({ title, description, logoUrl, children }: AuthCardProps) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-background p-4">
      <div className="panel w-full max-w-md animate-slide-up space-y-6 p-8">
        <div className="space-y-2 text-center">
          <AgencyMark logoUrl={logoUrl} className="mx-auto mb-4 h-12 w-12" />
          <h1 className="text-2xl text-foreground">{title}</h1>
          {description && <p className="text-muted-foreground">{description}</p>}
        </div>
        {children}
      </div>
    </main>
  );
}
