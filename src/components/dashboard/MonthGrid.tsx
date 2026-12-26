import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameMonth,
  startOfMonth,
  startOfWeek,
} from "date-fns";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useState } from "react";
import { IconButton } from "@/components/app/IconButton";
import type { CalendarItem } from "@/data/calendar";
import { toDay, today } from "@/lib/dates";
import { cn } from "@/lib/utils";

const ITEM_TYPES: Record<CalendarItem["type"], { label: string; dot: string }> = {
  deadline: { label: "Deadline", dot: "bg-red-500" },
  task: { label: "Task", dot: "bg-violet-500" },
  meeting: { label: "Meeting", dot: "bg-sky-500" },
};

export function ItemType({ type }: { type: CalendarItem["type"] }) {
  const { label, dot } = ITEM_TYPES[type];
  return (
    <span className="inline-flex shrink-0 items-center gap-2 text-xs text-muted-foreground">
      <span aria-hidden className={cn("h-2 w-2 rounded-full", dot)} />
      {label}
    </span>
  );
}

interface MonthGridProps {
  items: CalendarItem[];
  selected: string | null;
  onSelect: (day: string) => void;
}

/** A month with a dot for each thing that happens on a day. */
export function MonthGrid({ items, selected, onSelect }: MonthGridProps) {
  const [month, setMonth] = useState(() => startOfMonth(new Date()));
  const days = eachDayOfInterval({
    start: startOfWeek(month),
    end: endOfWeek(endOfMonth(month)),
  });

  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <h2 aria-live="polite" className="text-lg text-foreground">
          {format(month, "MMMM yyyy")}
        </h2>
        <div className="flex">
          <IconButton
            label="Previous month"
            icon={ChevronLeft}
            onClick={() => setMonth(addMonths(month, -1))}
          />
          <IconButton
            label="Next month"
            icon={ChevronRight}
            onClick={() => setMonth(addMonths(month, 1))}
          />
        </div>
      </div>

      <div aria-hidden className="mb-1 grid grid-cols-7 text-center text-xs text-muted-foreground">
        {days.slice(0, 7).map((day) => (
          <span key={day.getDay()} className="py-2">
            {format(day, "EEE")}
          </span>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1">
        {days.map((date) => {
          const day = toDay(date);
          const onDay = items.filter((item) => item.day === day);
          const isToday = day === today();
          return (
            <button
              key={day}
              type="button"
              onClick={() => onSelect(day)}
              aria-pressed={selected === day}
              aria-label={`${format(date, "MMMM d, yyyy")}, ${onDay.length} ${onDay.length === 1 ? "item" : "items"}`}
              className={cn(
                "flex aspect-square max-h-20 w-full flex-col items-center gap-1 rounded-lg p-1.5 text-sm transition-colors hover:bg-muted",
                !isSameMonth(date, month) && "font-light text-muted-foreground",
                isToday && "bg-primary/10 font-bold",
                selected === day && "ring-2 ring-inset ring-primary",
              )}
            >
              {format(date, "d")}
              <span className="flex gap-0.5">
                {onDay.slice(0, 3).map((item) => (
                  <span
                    key={item.key}
                    className={cn("h-1.5 w-1.5 rounded-full", ITEM_TYPES[item.type].dot)}
                  />
                ))}
              </span>
            </button>
          );
        })}
      </div>

      <div className="mt-4 flex flex-wrap gap-4 border-t pt-4">
        <ItemType type="deadline" />
        <ItemType type="task" />
        <ItemType type="meeting" />
      </div>
    </div>
  );
}
