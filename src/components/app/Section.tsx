import type { ReactNode } from "react";

interface SectionProps {
  title: string;
  description?: string;
  children: ReactNode;
}

/** One topic on a settings page. */
export function Section({ title, description, children }: SectionProps) {
  return (
    <section className="panel p-5 sm:p-6">
      <h2 className="text-base text-foreground">{title}</h2>
      {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
      <div className="mt-5">{children}</div>
    </section>
  );
}
