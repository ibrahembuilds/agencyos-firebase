import { Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { ConfirmDelete } from "@/components/app/ConfirmDelete";
import { EmptyState } from "@/components/app/EmptyState";
import { IconButton } from "@/components/app/IconButton";
import { PageHeader } from "@/components/app/PageHeader";
import { QueryState } from "@/components/app/QueryState";
import { StatusBadge } from "@/components/app/StatusBadge";
import { TaskCheckbox } from "@/components/dashboard/TaskCheckbox";
import { FormDialog } from "@/components/forms/FormDialog";
import { SelectField, TextAreaField, TextField } from "@/components/forms/fields";
import { Button } from "@/components/ui/button";
import { useInsert, useRemove, useUpdate } from "@/data/crud";
import { useProjects, useTasks, type Task } from "@/data/queries";
import { formatDay, today } from "@/lib/dates";
import { PRIORITY, statusOf, statusOptions } from "@/lib/statuses";
import { cn } from "@/lib/utils";

export default function Tasks() {
  const tasks = useTasks();
  // Undefined when closed, null for a new task.
  const [editing, setEditing] = useState<Task | null>();

  return (
    <>
      <PageHeader title="Tasks" description="What needs doing, soonest first.">
        <Button onClick={() => setEditing(null)}>
          <Plus /> Add task
        </Button>
      </PageHeader>
      <QueryState query={tasks}>
        {(tasks) => {
          if (tasks.length === 0) {
            return (
              <EmptyState title="No tasks yet" description="Add a task to keep track of your work.">
                <Button onClick={() => setEditing(null)}>
                  <Plus /> Add task
                </Button>
              </EmptyState>
            );
          }
          return (
            <div className="animate-slide-up space-y-8">
              <TaskList
                title="To do"
                empty="All done. Nice work."
                tasks={tasks.filter((task) => !task.completed)}
                onEdit={setEditing}
              />
              <TaskList
                title="Done"
                empty="Finished tasks end up here."
                tasks={tasks.filter((task) => task.completed)}
                onEdit={setEditing}
              />
            </div>
          );
        }}
      </QueryState>
      {editing !== undefined && <TaskForm task={editing} onClose={() => setEditing(undefined)} />}
    </>
  );
}

interface TaskListProps {
  title: string;
  empty: string;
  tasks: Task[];
  onEdit: (task: Task) => void;
}

function TaskList({ title, empty, tasks, onEdit }: TaskListProps) {
  const remove = useRemove("tasks", "Task deleted");
  return (
    <section>
      <h2 className="mb-3 text-lg text-foreground">
        {title} <span className="font-normal text-muted-foreground">({tasks.length})</span>
      </h2>
      {tasks.length === 0 ? (
        <p className="panel p-6 text-center text-muted-foreground">{empty}</p>
      ) : (
        <ul className="panel divide-y">
          {tasks.map((task) => {
            const priority = statusOf(PRIORITY, task.priority);
            const late = !task.completed && !!task.due_date && task.due_date < today();
            return (
              <li key={task.id} className="flex items-start gap-3 p-4">
                <span className="pt-0.5">
                  <TaskCheckbox task={task} />
                </span>
                <div className="min-w-0 flex-1">
                  <p
                    className={cn(
                      "font-medium text-foreground",
                      task.completed && "text-muted-foreground line-through",
                    )}
                  >
                    {task.title}
                  </p>
                  {task.description && (
                    <p className="whitespace-pre-wrap text-sm text-muted-foreground">
                      {task.description}
                    </p>
                  )}
                  <p className="mt-1 flex flex-wrap gap-x-4 text-sm text-muted-foreground">
                    <span>{task.project?.name ?? "No project"}</span>
                    {task.due_date && (
                      <span className={cn(late && "font-medium text-destructive")}>
                        {late ? "Was due" : "Due"} {formatDay(task.due_date)}
                      </span>
                    )}
                  </p>
                </div>
                <StatusBadge tone={priority.tone}>{priority.label}</StatusBadge>
                <div className="-my-1.5 flex">
                  <IconButton
                    label={`Edit ${task.title}`}
                    icon={Pencil}
                    onClick={() => onEdit(task)}
                  />
                  <ConfirmDelete
                    what={`the task ${task.title}`}
                    onConfirm={() => remove.mutate(task.id)}
                  >
                    <IconButton
                      label={`Delete ${task.title}`}
                      icon={Trash2}
                      className="text-destructive"
                    />
                  </ConfirmDelete>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

function TaskForm({ task, onClose }: { task: Task | null; onClose: () => void }) {
  const { data: projects = [] } = useProjects();
  const [form, setForm] = useState({
    title: task?.title ?? "",
    description: task?.description ?? "",
    project_id: task?.project_id ?? "",
    priority: task?.priority ?? "medium",
    due_date: task?.due_date ?? "",
  });
  const set = (values: Partial<typeof form>) => setForm({ ...form, ...values });
  const insert = useInsert("tasks", "Task added");
  const update = useUpdate("tasks", "Task saved");

  const submit = () => {
    const values = {
      ...form,
      description: form.description || null,
      project_id: form.project_id || null,
      due_date: form.due_date || null,
    };
    if (task) update.mutate({ id: task.id, ...values }, { onSuccess: onClose });
    else insert.mutate(values, { onSuccess: onClose });
  };

  return (
    <FormDialog
      title={task ? "Edit task" : "Add task"}
      submitLabel={task ? "Save task" : "Add task"}
      pending={insert.isPending || update.isPending}
      onSubmit={submit}
      onClose={onClose}
    >
      <TextField label="Task" value={form.title} onChange={(title) => set({ title })} required />
      <TextAreaField
        label="Details"
        rows={2}
        value={form.description}
        onChange={(description) => set({ description })}
      />
      <SelectField
        label="Project"
        none="No project"
        value={form.project_id}
        onChange={(project_id) => set({ project_id })}
        options={projects.map(({ id, name }) => ({ value: id, label: name }))}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField
          label="Priority"
          value={form.priority}
          onChange={(priority) => set({ priority })}
          options={statusOptions(PRIORITY)}
        />
        <TextField
          label="Due date"
          type="date"
          value={form.due_date}
          onChange={(due_date) => set({ due_date })}
        />
      </div>
    </FormDialog>
  );
}
