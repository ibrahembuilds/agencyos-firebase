import { Zap } from "lucide-react";
import { cn } from "@/lib/utils";

/** The agency's logo, or the AgencyOS mark until one is uploaded. */
export function AgencyMark({
  logoUrl,
  className,
}: {
  logoUrl?: string | null;
  className?: string;
}) {
  if (logoUrl) {
    return (
      <img
        src={logoUrl}
        alt=""
        className={cn("h-9 w-9 shrink-0 rounded-lg object-contain", className)}
      />
    );
  }
  return (
    <span
      className={cn(
        "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground",
        className,
      )}
    >
      <Zap aria-hidden className="h-3/5 w-3/5" />
    </span>
  );
}
