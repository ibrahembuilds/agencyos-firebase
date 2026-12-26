import { MessageSquare, Pencil, Trash2 } from "lucide-react";
import { ActionMenu } from "@/components/app/ActionMenu";
import { deletion } from "@/components/app/confirmation";
import { ListRow } from "@/components/app/ListRow";
import { StatusBadge } from "@/components/app/StatusBadge";
import { Avatar } from "@/components/team/Avatar";
import { useRemove } from "@/data/crud";
import type { Task } from "@/data/queries";
import { useTeam } from "@/data/team";
import { formatDay, today } from "@/lib/dates";
import { PRIORITY, statusOf } from "@/lib/statuses";
import { cn } from "@/lib/utils";
import { TaskCheckbox } from "./TaskCheckbox";

interface TaskRowProps {
  task: Task;
  onOpen: () => void;
  /** Leaves out what the list as a whole already says. */
  hide?: "project" | "assignee";
}

export function TaskRow({ task, onOpen, hide }: TaskRowProps) {
  const { isShared, find } = useTeam();
  const assignee = isShared && hide !== "assignee" ? find(task.assigned_to) : undefined;
  const remove = useRemove("tasks", "Task deleted");
  const late = !task.completed && !!task.due_date && task.due_date < today();
  const comments = task.comments[0]?.count ?? 0;
  const project = hide !== "project" && task.project?.name;

  return (
    <ListRow
      title={task.title}
      titleClassName={cn(task.completed && "text-muted-foreground line-through")}
      subtitle={
        (project || task.due_date) && (
          <>
            {project}
            {project && task.due_date && " · "}
            {task.due_date && (
              <span className={cn(late && "font-medium text-destructive")}>
                {late ? "Was due" : "Due"} {formatDay(task.due_date)}
              </span>
            )}
          </>
        )
      }
      before={<TaskCheckbox task={task} />}
      onOpen={onOpen}
      menu={
        <ActionMenu
          of={task.title}
          actions={[
            { label: "Edit", icon: Pencil, onSelect: onOpen },
            {
              label: "Delete",
              icon: Trash2,
              confirm: deletion(`the task ${task.title}`),
              onSelect: () => remove.mutate(task.id),
            },
          ]}
        />
      }
    >
      {comments > 0 && (
        <span className="flex items-center gap-1 text-xs tabular-nums text-muted-foreground">
          <MessageSquare aria-hidden className="h-3.5 w-3.5" />
          {comments} <span className="sr-only">{comments === 1 ? "comment" : "comments"}</span>
        </span>
      )}
      {/* Medium is what most tasks are, so it says nothing. */}
      {task.priority !== "medium" && !task.completed && (
        <StatusBadge tone={statusOf(PRIORITY, task.priority).tone}>
          {statusOf(PRIORITY, task.priority).label}
        </StatusBadge>
      )}
      {assignee && <Avatar member={assignee} named className="relative z-10 h-7 w-7" />}
    </ListRow>
  );
}
