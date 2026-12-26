import { Plus } from "lucide-react";
import { useState } from "react";
import { useSearchParams } from "react-router";
import { EmptyState } from "@/components/app/EmptyState";
import { Filter } from "@/components/app/Filter";
import { List } from "@/components/app/ListRow";
import { PageHeader } from "@/components/app/PageHeader";
import { QueryState } from "@/components/app/QueryState";
import { TaskDialog } from "@/components/tasks/TaskDialog";
import { TaskRow } from "@/components/tasks/TaskRow";
import { Button } from "@/components/ui/button";
import { useTasks } from "@/data/queries";
import { useTeam } from "@/data/team";

export default function Tasks() {
  const tasks = useTasks();
  const { me, isShared } = useTeam();
  const [whose, setWhose] = useState("all");
  const [adding, setAdding] = useState(false);
  // The open task is part of the address, so that notifications can lead to it.
  const [params, setParams] = useSearchParams();
  const open = tasks.data?.find((task) => task.id === params.get("task"));

  const addTask = (
    <Button onClick={() => setAdding(true)}>
      <Plus /> Add task
    </Button>
  );

  return (
    <>
      <PageHeader title="Tasks">{addTask}</PageHeader>
      <QueryState query={tasks}>
        {(tasks) => {
          if (tasks.length === 0) {
            return (
              <EmptyState title="No tasks yet" description="Add a task to keep track of your work.">
                {addTask}
              </EmptyState>
            );
          }
          const mine = tasks.filter((task) => task.assigned_to === me?.user_id);
          const nobodys = tasks.filter((task) => !task.assigned_to);
          const shown = whose === "mine" ? mine : whose === "nobody" ? nobodys : tasks;
          const left = (list: typeof tasks) => list.filter((task) => !task.completed).length;

          const section = (title: string, empty: string, completed: boolean) => {
            const list = shown.filter((task) => task.completed === completed);
            return (
              <section>
                <h2 className="mb-2 text-sm text-foreground">
                  {title} <span className="font-normal text-muted-foreground">{list.length}</span>
                </h2>
                {list.length === 0 ? (
                  <p className="panel p-6 text-center text-sm text-muted-foreground">{empty}</p>
                ) : (
                  <List>
                    {list.map((task) => (
                      <TaskRow
                        key={task.id}
                        task={task}
                        onOpen={() => setParams({ task: task.id })}
                      />
                    ))}
                  </List>
                )}
              </section>
            );
          };

          return (
            <>
              {isShared && (
                <Filter
                  label="Whose tasks"
                  value={whose}
                  onChange={setWhose}
                  options={[
                    { value: "all", label: "Everyone's", count: left(tasks) },
                    { value: "mine", label: "Mine", count: left(mine) },
                    { value: "nobody", label: "Not assigned", count: left(nobodys) },
                  ]}
                />
              )}
              <div className="space-y-8">
                {section("To do", "All done. Nice work.", false)}
                {section("Done", "Finished tasks end up here.", true)}
              </div>
            </>
          );
        }}
      </QueryState>
      {adding && <TaskDialog task={null} onClose={() => setAdding(false)} />}
      {open && <TaskDialog key={open.id} task={open} onClose={() => setParams({})} />}
    </>
  );
}
