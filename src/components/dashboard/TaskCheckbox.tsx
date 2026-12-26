import { Checkbox } from "@/components/ui/checkbox";
import { useUpdate } from "@/data/crud";

interface TaskCheckboxProps {
  task: { id: string; title: string; completed: boolean };
}

export function TaskCheckbox({ task }: TaskCheckboxProps) {
  const update = useUpdate("tasks");
  return (
    <Checkbox
      className="h-5 w-5 rounded-full"
      aria-label={`${task.title}: done`}
      checked={task.completed}
      onCheckedChange={(completed) => update.mutate({ id: task.id, completed: completed === true })}
    />
  );
}
