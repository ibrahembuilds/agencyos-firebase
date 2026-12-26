import { Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";
import { ActionMenu } from "@/components/app/ActionMenu";
import { deletion } from "@/components/app/confirmation";
import { PageHeader } from "@/components/app/PageHeader";
import { QueryState } from "@/components/app/QueryState";
import { ItemType, MonthGrid } from "@/components/dashboard/MonthGrid";
import { FormDialog } from "@/components/forms/FormDialog";
import { SelectField, TextAreaField, TextField } from "@/components/forms/fields";
import { Button } from "@/components/ui/button";
import { useCalendarItems, type CalendarItem } from "@/data/calendar";
import { useInsert, useRemove, useUpdate } from "@/data/crud";
import { useProjects } from "@/data/queries";
import type { Tables } from "@/lib/database.types";
import { formatDay, today } from "@/lib/dates";

export default function Calendar() {
  const { items, events, tasks, projects } = useCalendarItems();
  const [day, setDay] = useState(today());
  // Undefined when closed, null for a new event.
  const [editing, setEditing] = useState<Tables<"events"> | null>();
  const edit = (id: string) => setEditing(events.data?.find((event) => event.id === id));
  const upcoming = items.filter((item) => item.day >= today()).slice(0, 8);

  return (
    <>
      <PageHeader title="Calendar">
        <Button onClick={() => setEditing(null)}>
          <Plus /> Add event
        </Button>
      </PageHeader>
      <QueryState query={events}>
        {() => (
          <QueryState query={tasks}>
            {() => (
              <QueryState query={projects}>
                {() => (
                  <div className="grid animate-slide-up items-start gap-6 lg:grid-cols-[1fr_22rem]">
                    <section className="panel p-4 sm:p-6">
                      <MonthGrid items={items} selected={day} onSelect={setDay} />
                    </section>
                    <div className="space-y-6">
                      <ItemList
                        title={formatDay(day, "EEEE, MMMM d")}
                        empty="Nothing on this day."
                        items={items.filter((item) => item.day === day)}
                        onEdit={edit}
                      />
                      <ItemList
                        title="Coming up"
                        empty="Nothing planned."
                        items={upcoming}
                        onEdit={edit}
                        showDay
                      />
                    </div>
                  </div>
                )}
              </QueryState>
            )}
          </QueryState>
        )}
      </QueryState>
      {editing !== undefined && (
        <EventForm event={editing} day={day} onClose={() => setEditing(undefined)} />
      )}
    </>
  );
}

interface ItemListProps {
  title: string;
  empty: string;
  items: CalendarItem[];
  showDay?: boolean;
  onEdit: (eventId: string) => void;
}

function ItemList({ title, empty, items, showDay, onEdit }: ItemListProps) {
  const remove = useRemove("events", "Event deleted");
  return (
    <section className="panel">
      <h2 className="border-b px-4 py-3 text-sm text-foreground">{title}</h2>
      {items.length === 0 ? (
        <p className="p-4 text-sm text-muted-foreground">{empty}</p>
      ) : (
        <ul className="divide-y">
          {items.map((item) => (
            <li key={item.key} className="flex items-start gap-3 p-4 text-sm">
              <div className="min-w-0 flex-1 space-y-1">
                <p className="font-medium text-foreground">
                  {item.href ? (
                    <Link to={item.href} className="hover:underline">
                      {item.title}
                    </Link>
                  ) : (
                    item.title
                  )}
                </p>
                <p className="flex flex-wrap gap-x-3 text-xs text-muted-foreground">
                  {showDay && <span>{formatDay(item.day)}</span>}
                  {item.project && <span>{item.project}</span>}
                </p>
                {item.description && (
                  <p className="whitespace-pre-wrap text-muted-foreground">{item.description}</p>
                )}
              </div>
              <ItemType type={item.type} />
              {item.eventId && (
                <span className="-my-2 -mr-2">
                  <ActionMenu
                    of={item.title}
                    actions={[
                      { label: "Edit", icon: Pencil, onSelect: () => onEdit(item.eventId!) },
                      {
                        label: "Delete",
                        icon: Trash2,
                        confirm: deletion(`the event ${item.title}`),
                        onSelect: () => remove.mutate(item.eventId!),
                      },
                    ]}
                  />
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

interface EventFormProps {
  event: Tables<"events"> | null;
  /** The day a new event is on, until another one is chosen. */
  day: string;
  onClose: () => void;
}

function EventForm({ event, day, onClose }: EventFormProps) {
  const { data: projects = [] } = useProjects();
  const [form, setForm] = useState({
    title: event?.title ?? "",
    event_date: event?.event_date ?? day,
    event_type: event?.event_type ?? "meeting",
    project_id: event?.project_id ?? "",
    description: event?.description ?? "",
  });
  const set = (values: Partial<typeof form>) => setForm({ ...form, ...values });
  const insert = useInsert("events", "Event added");
  const update = useUpdate("events", "Event saved");

  const submit = () => {
    const values = {
      ...form,
      project_id: form.project_id || null,
      description: form.description || null,
    };
    if (event) update.mutate({ id: event.id, ...values }, { onSuccess: onClose });
    else insert.mutate(values, { onSuccess: onClose });
  };

  return (
    <FormDialog
      title={event ? "Edit event" : "Add event"}
      submitLabel={event ? "Save event" : "Add event"}
      pending={insert.isPending || update.isPending}
      onSubmit={submit}
      onClose={onClose}
    >
      <TextField label="Title" value={form.title} onChange={(title) => set({ title })} required />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          label="Date"
          type="date"
          value={form.event_date}
          onChange={(event_date) => set({ event_date })}
          required
        />
        <SelectField
          label="Type"
          value={form.event_type}
          onChange={(event_type) => set({ event_type })}
          options={[
            { value: "meeting", label: "Meeting" },
            { value: "deadline", label: "Deadline" },
            { value: "task", label: "Task" },
          ]}
        />
      </div>
      <SelectField
        label="Project"
        none="No project"
        value={form.project_id}
        onChange={(project_id) => set({ project_id })}
        options={projects.map(({ id, name }) => ({ value: id, label: name }))}
      />
      <TextAreaField
        label="Details"
        rows={2}
        value={form.description}
        onChange={(description) => set({ description })}
      />
    </FormDialog>
  );
}
