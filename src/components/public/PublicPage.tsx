import { useEffect, type ReactNode } from "react";
import { AgencyMark } from "@/components/app/AgencyMark";
import { FullPageMessage } from "@/components/app/FullPageMessage";
import { Loading } from "@/components/app/QueryState";
import { Button } from "@/components/ui/button";
import { usePublicAgency, type PublicAgency } from "@/data/public";
import { webUrl } from "@/lib/browser";
import { applyBrandColor } from "@/lib/color";
import { errorMessage } from "@/lib/errors";

interface PublicPageProps {
  /** For the browser tab. The agency's name is added. */
  title: string;
  children: (agency: PublicAgency) => ReactNode;
}

/** What every page for visitors needs first: the agency's name, color and logo. */
export function PublicPage({ title, children }: PublicPageProps) {
  const { data: agency, error, refetch } = usePublicAgency();
  const name = agency?.name;
  const color = agency?.primary_color;

  useEffect(() => {
    applyBrandColor(color);
    if (name) document.title = `${title} · ${name}`;
  }, [color, name, title]);

  if (agency) return children(agency);
  if (agency === undefined && !error) return <Loading className="py-24" />;
  return (
    <FullPageMessage title="This page isn't available">
      <p className="text-muted-foreground">
        {error ? errorMessage(error) : "This site hasn't been set up yet."}
      </p>
      {error && <Button onClick={() => void refetch()}>Try again</Button>}
    </FullPageMessage>
  );
}

const NETWORKS = [
  ["linkedin", "LinkedIn"],
  ["instagram", "Instagram"],
  ["twitter", "X"],
  ["facebook", "Facebook"],
] as const;

export function PublicHeader({ agency, children }: { agency: PublicAgency; children?: ReactNode }) {
  return (
    <header className="sticky top-0 z-10 border-b bg-background/90 backdrop-blur-sm">
      <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3">
        <AgencyMark logoUrl={agency.logo_url} />
        <p className="min-w-0 flex-1 truncate font-semibold text-foreground">{agency.name}</p>
        {children}
      </div>
    </header>
  );
}

export function AgencyLinks({ agency }: { agency: PublicAgency }) {
  const links = [
    ["Website", webUrl(agency.website)] as const,
    ...NETWORKS.map(([key, label]) => [label, webUrl(agency.social_links[key])] as const),
  ].filter(([, url]) => url);
  if (links.length === 0) return null;
  return (
    <ul className="flex flex-wrap gap-x-5 gap-y-2">
      {links.map(([label, url]) => (
        <li key={label}>
          <a
            href={url!}
            target="_blank"
            rel="noreferrer"
            className="underline hover:text-foreground"
          >
            {label}
          </a>
        </li>
      ))}
    </ul>
  );
}

export function PublicFooter({ agency }: { agency: PublicAgency }) {
  return (
    <footer className="border-t">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-8 text-sm text-muted-foreground">
        <p>
          © {new Date().getFullYear()} {agency.name}
        </p>
        <AgencyLinks agency={agency} />
      </div>
    </footer>
  );
}
