import type { ReactNode } from "react";
import { Link } from "react-router";
import { cn } from "@/lib/utils";

export function List({ children }: { children: ReactNode }) {
  return <ul className="panel animate-slide-up divide-y">{children}</ul>;
}

type ListRowProps = {
  title: string;
  subtitle?: ReactNode;
  /** A control in front of the title, such as a checkbox. */
  before?: ReactNode;
  /** An ActionMenu, at the end of the row. */
  menu?: ReactNode;
  className?: string;
  titleClassName?: string;
  /** More columns. On a phone they go below the title. */
  children?: ReactNode;
} & ({ to: string } | { onOpen: () => void } | { onOpen?: undefined });

/** One thing in a list. Clicking anywhere on the row opens it. */
export function ListRow({
  title,
  subtitle,
  before,
  menu,
  className,
  titleClassName,
  children,
  ...target
}: ListRowProps) {
  // The title is the link or button. This makes it cover the whole row, below the
  // other controls.
  const stretched = "after:absolute after:inset-0 after:rounded-lg focus-visible:outline-none";
  const titleClass = cn("block max-w-full truncate text-left font-medium", titleClassName);
  const canOpen = "to" in target || !!target.onOpen;
  return (
    <li
      className={cn(
        "relative flex items-center gap-3 px-4 py-3 text-sm text-foreground first:rounded-t-xl last:rounded-b-xl",
        canOpen &&
          "transition-colors focus-within:bg-muted/60 hover:bg-muted/60 has-[[data-title]:focus-visible]:ring-2 has-[[data-title]:focus-visible]:ring-inset has-[[data-title]:focus-visible]:ring-ring",
        className,
      )}
    >
      {before && <span className="relative z-10 flex">{before}</span>}
      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-4 gap-y-1.5">
        <div className="min-w-0 flex-1 basis-48">
          {"to" in target ? (
            <Link data-title to={target.to} className={cn(titleClass, stretched)}>
              {title}
            </Link>
          ) : target.onOpen ? (
            <button
              data-title
              type="button"
              onClick={target.onOpen}
              className={cn(titleClass, stretched)}
            >
              {title}
            </button>
          ) : (
            <p className={titleClass}>{title}</p>
          )}
          {subtitle && <div className="truncate text-muted-foreground">{subtitle}</div>}
        </div>
        {children && (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 sm:gap-x-4">{children}</div>
        )}
      </div>
      {/* Keeps its width when someone may do nothing, so that columns stay aligned. */}
      {menu && <span className="relative z-10 -mr-2 flex min-w-9">{menu}</span>}
    </li>
  );
}
