import type { ReactNode } from "react";

interface PageHeaderProps {
  title: string;
  /** Only for what the title and the page itself don't already say. */
  description?: string;
  children?: ReactNode;
}

/** The page title, with the page's main actions as children. */
export function PageHeader({ title, description, children }: PageHeaderProps) {
  return (
    <div className="mb-6 flex flex-wrap items-start justify-between gap-x-4 gap-y-3">
      <div>
        <h1 className="text-2xl text-foreground">{title}</h1>
        {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </div>
  );
}
