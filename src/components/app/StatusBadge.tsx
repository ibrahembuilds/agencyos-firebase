import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

const tones = {
  green: "bg-emerald-100 text-emerald-800",
  blue: "bg-sky-100 text-sky-800",
  amber: "bg-amber-100 text-amber-900",
  red: "bg-red-100 text-red-800",
  violet: "bg-violet-100 text-violet-800",
  gray: "bg-slate-100 text-slate-700",
};

export type Tone = keyof typeof tones;

export type StatusMap = Record<string, { label: string; tone: Tone }>;

interface StatusBadgeProps {
  tone: Tone;
  className?: string;
  children: ReactNode;
}

export function StatusBadge({ tone, className, children }: StatusBadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium",
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}
