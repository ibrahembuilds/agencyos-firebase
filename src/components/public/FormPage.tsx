import { AgencyMark } from "@/components/app/AgencyMark";
import type { PublicAgency } from "@/data/public";
import { AgencyLinks, PublicFooter, PublicHeader } from "./PublicPage";
import type { ReactNode } from "react";

interface FormPageProps {
  agency: PublicAgency;
  title: string;
  description?: string | null;
  children: ReactNode;
}

/** The page around a public form, in the layout chosen under Settings. */
export function FormPage({ agency, title, description, children }: FormPageProps) {
  const heading = (
    <div className="mb-8 space-y-2">
      <h1 className="text-2xl text-foreground">{title}</h1>
      {description && <p className="whitespace-pre-line text-muted-foreground">{description}</p>}
    </div>
  );

  if (agency.form_layout === "minimal") {
    return (
      <main className="mx-auto min-h-screen max-w-xl bg-background p-6">
        {heading}
        {children}
      </main>
    );
  }

  if (agency.form_layout === "split") {
    return (
      <div className="grid min-h-screen bg-background lg:grid-cols-[2fr_3fr]">
        <aside className="space-y-6 bg-primary p-8 text-primary-foreground lg:sticky lg:top-0 lg:h-screen lg:p-12 [&_a:hover]:text-inherit">
          <AgencyMark
            logoUrl={agency.logo_url}
            className="h-14 w-14 bg-primary-foreground text-primary"
          />
          <p className="text-3xl font-semibold tracking-tight">{agency.name}</p>
          {agency.description && <p className="whitespace-pre-line">{agency.description}</p>}
          <AgencyLinks agency={agency} />
        </aside>
        <main className="mx-auto w-full max-w-2xl p-8 lg:p-12">
          {heading}
          {children}
        </main>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <PublicHeader agency={agency} />
      <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-12">
        <div className="panel p-6 sm:p-8">
          {heading}
          {children}
        </div>
      </main>
      <PublicFooter agency={agency} />
    </div>
  );
}
