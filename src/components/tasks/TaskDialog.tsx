import { useState } from "react";
import { FormDialog } from "@/components/forms/FormDialog";
import { SelectField, TextAreaField, TextField } from "@/components/forms/fields";
import { Comments } from "@/components/team/Comments";
import { useInsert, useUpdate } from "@/data/crud";
import { useProjects, type Task } from "@/data/queries";
import { memberName, useTeam } from "@/data/team";
import { PRIORITY, statusOptions } from "@/lib/statuses";

interface TaskDialogProps {
  /** Null for a new task. */
  task: Task | null;
  /** The project a new task is for. */
  projectId?: string;
  onClose: () => void;
}

export function TaskDialog({ task, projectId, onClose }: TaskDialogProps) {
  const { data: projects = [] } = useProjects();
  const { me, members, isShared } = useTeam();
  const [form, setForm] = useState({
    title: task?.title ?? "",
    description: task?.description ?? "",
    project_id: task ? (task.project_id ?? "") : (projectId ?? ""),
    // Most people add tasks for themselves.
    assigned_to: task ? (task.assigned_to ?? "") : (me?.user_id ?? ""),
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
      assigned_to: form.assigned_to || null,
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
      after={
        task &&
        (isShared || task.comments[0]?.count > 0) && (
          <section className="space-y-4 border-t pt-4">
            <h3 className="text-base text-foreground">Comments</h3>
            <Comments on={{ task_id: task.id }} />
          </section>
        )
      }
    >
      <TextField label="Task" value={form.title} onChange={(title) => set({ title })} required />
      <TextAreaField
        label="Details"
        rows={2}
        value={form.description}
        onChange={(description) => set({ description })}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField
          label="Project"
          none="No project"
          value={form.project_id}
          onChange={(project_id) => set({ project_id })}
          options={projects.map(({ id, name }) => ({ value: id, label: name }))}
        />
        {isShared && (
          <SelectField
            label="Assigned to"
            none="Nobody"
            value={form.assigned_to}
            onChange={(assigned_to) => set({ assigned_to })}
            options={members.map((member) => ({
              value: member.user_id,
              label: memberName(member) + (member === me ? " (you)" : ""),
            }))}
          />
        )}
        <TextField
          label="Due date"
          type="date"
          value={form.due_date}
          onChange={(due_date) => set({ due_date })}
        />
        <SelectField
          label="Priority"
          value={form.priority}
          onChange={(priority) => set({ priority })}
          options={statusOptions(PRIORITY)}
        />
      </div>
    </FormDialog>
  );
}
