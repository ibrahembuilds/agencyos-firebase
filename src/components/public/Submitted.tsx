import { CheckCircle2 } from "lucide-react";
import { useEffect, useRef } from "react";

/** Replaces a form once it has been sent. */
export function Submitted({ message }: { message: string }) {
  const heading = useRef<HTMLHeadingElement>(null);
  // Otherwise keyboard and screen reader users would be left at a button that is gone.
  useEffect(() => heading.current?.focus(), []);
  return (
    <div className="py-12 text-center">
      <CheckCircle2 aria-hidden className="mx-auto mb-4 h-14 w-14 text-emerald-600" />
      <h2 ref={heading} tabIndex={-1} className="mb-2 text-2xl text-foreground outline-none">
        Thank you!
      </h2>
      <p className="whitespace-pre-line text-muted-foreground">{message}</p>
    </div>
  );
}
