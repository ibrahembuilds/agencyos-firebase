import { cn } from "@/lib/utils";

interface FilterProps {
  /** What is filtered on, for screen readers. */
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string; count?: number }[];
}

/** A row of choices above a list, of which one is active. */
export function Filter({ label, value, onChange, options }: FilterProps) {
  return (
    <div role="group" aria-label={label} className="mb-4 flex flex-wrap gap-1">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={value === option.value}
          onClick={() => onChange(option.value)}
          className={cn(
            "rounded-full px-3 py-1.5 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
            value === option.value
              ? "bg-primary/10 font-medium text-foreground"
              : "text-muted-foreground hover:bg-muted hover:text-foreground",
          )}
        >
          {option.label}
          {option.count !== undefined && (
            <span className="ml-1.5 tabular-nums">{option.count}</span>
          )}
        </button>
      ))}
    </div>
  );
}
