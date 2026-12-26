import { Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";
import { ConfirmDelete } from "@/components/app/ConfirmDelete";
import { IconButton } from "@/components/app/IconButton";
import { PageHeader } from "@/components/app/PageHeader";
import { QueryState } from "@/components/app/QueryState";
import { ItemType, MonthGrid } from "@/components/dashboard/MonthGrid";
import { FormDialog } from "@/components/forms/FormDialog";
import { SelectField, TextAreaField, TextField } from "@/components/forms/fields";
import { Button } from "@/components/ui/button";
import { useCalendarItems, type CalendarItem } from "@/data/calendar";
import { useInsert, useRemove } from "@/data/crud";
import { useProjects } from "@/data/queries";
import { formatDay, today } from "@/lib/dates";

export default function Calendar() {
  const { items, events, tasks, projects } = useCalendarItems();
  const [day, setDay] = useState(today());
  const [adding, setAdding] = useState(false);
  const upcoming = items.filter((item) => item.day >= today()).slice(0, 8);

  return (
    <>
      <PageHeader title="Calendar" description="Events, open tasks and project deadlines.">
        <Button onClick={() => setAdding(true)}>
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
                    <section className="panel p-6">
                      <MonthGrid items={items} selected={day} onSelect={setDay} />
                    </section>
                    <div className="space-y-6">
                      <ItemList
                        title={formatDay(day, "EEEE, MMMM d")}
                        empty="Nothing on this day."
                        items={items.filter((item) => item.day === day)}
                      />
                      <ItemList
                        title="Coming up"
                        empty="Nothing planned."
                        items={upcoming}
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
      {adding && <EventForm day={day} onClose={() => setAdding(false)} />}
    </>
  );
}

interface ItemListProps {
  title: string;
  empty: string;
  items: CalendarItem[];
  showDay?: boolean;
}

function ItemList({ title, empty, items, showDay }: ItemListProps) {
  const remove = useRemove("events", "Event deleted");
  return (
    <section className="panel">
      <h2 className="border-b p-4 text-base text-foreground">{title}</h2>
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
                <ConfirmDelete
                  what={`the event ${item.title}`}
                  onConfirm={() => remove.mutate(item.eventId!)}
                >
                  <IconButton
                    label={`Delete ${item.title}`}
                    icon={Trash2}
                    className="-my-2 text-destructive"
                  />
                </ConfirmDelete>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function EventForm({ day, onClose }: { day: string; onClose: () => void }) {
  const { data: projects = [] } = useProjects();
  const [form, setForm] = useState({
    title: "",
    event_date: day,
    event_type: "meeting",
    project_id: "",
    description: "",
  });
  const set = (values: Partial<typeof form>) => setForm({ ...form, ...values });
  const insert = useInsert("events", "Event added");

  return (
    <FormDialog
      title="Add event"
      submitLabel="Add event"
      pending={insert.isPending}
      onSubmit={() =>
        insert.mutate(
          { ...form, project_id: form.project_id || null, description: form.description || null },
          { onSuccess: onClose },
        )
      }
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
