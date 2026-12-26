import { useMemo } from "react";
import { useEvents, useProjects, useTasks } from "./queries";

export interface CalendarItem {
  key: string;
  /** Set for calendar events, which are edited here. Tasks and projects link to theirs. */
  eventId?: string;
  title: string;
  /** A calendar day, such as "2026-03-01". */
  day: string;
  type: "meeting" | "deadline" | "task";
  project?: string;
  description?: string | null;
  href?: string;
}

const eventType = (type: string): CalendarItem["type"] =>
  type === "deadline" || type === "task" ? type : "meeting";

/** Events, open tasks and unfinished projects with a date, in date order. */
export function useCalendarItems() {
  const events = useEvents();
  const tasks = useTasks();
  const projects = useProjects();

  const items = useMemo(() => {
    const all: CalendarItem[] = [
      ...(events.data ?? []).map((event) => ({
        key: `event-${event.id}`,
        eventId: event.id,
        title: event.title,
        day: event.event_date,
        type: eventType(event.event_type),
        project: event.project?.name,
        description: event.description,
      })),
      ...(tasks.data ?? []).flatMap((task) =>
        task.due_date && !task.completed
          ? {
              key: `task-${task.id}`,
              title: task.title,
              day: task.due_date,
              type: "task" as const,
              project: task.project?.name,
              href: `/tasks?task=${task.id}`,
            }
          : [],
      ),
      ...(projects.data ?? []).flatMap((project) =>
        project.due_date && project.status !== "completed"
          ? {
              key: `project-${project.id}`,
              title: `${project.name} due`,
              day: project.due_date,
              type: "deadline" as const,
              href: `/projects/${project.id}`,
            }
          : [],
      ),
    ];
    return all.sort((a, b) => a.day.localeCompare(b.day));
  }, [events.data, tasks.data, projects.data]);

  return { items, events, tasks, projects };
}
