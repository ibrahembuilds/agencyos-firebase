import type { LucideIcon } from "lucide-react";
import { forwardRef } from "react";
import { Button, type ButtonProps } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface IconButtonProps extends ButtonProps {
  /** Read out by screen readers and shown on hover. */
  label: string;
  icon: LucideIcon;
}

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(
  ({ label, icon: Icon, className, ...props }, ref) => (
    <Button
      ref={ref}
      type="button"
      variant="ghost"
      size="icon"
      aria-label={label}
      title={label}
      className={cn("h-9 w-9 shrink-0 text-muted-foreground", className)}
      {...props}
    >
      <Icon />
    </Button>
  ),
);
IconButton.displayName = "IconButton";
