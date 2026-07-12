import { Plus, Trash2 } from "lucide-react";
import { TaskItem } from "@/components/dashboard/TaskItem";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { Button } from "@/components/ui/button";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/contexts/AuthContext";
import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { db } from "@/lib/database";
import { collection, query, where, getDocs, addDoc, updateDoc, deleteDoc, doc, orderBy, getDoc } from "@/lib/database";

interface Task {
  id: string;
  title: string;
  priority: string;
  completed: boolean;
  projects?: { name: string } | null;
}

export default function Tasks() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [newTask, setNewTask] = useState({
    title: '',
    project_id: '',
    priority: 'medium',
    due_date: ''
  });

  const { data: tasks = [], isLoading } = useQuery({
    queryKey: ['tasks', user?.id],
    queryFn: async () => {
      if (!user?.id) return [];
      const q = query(
        collection(db, "tasks"),
        where("user_id", "==", user.id),
        orderBy("created_at", "desc")
      );
      const snapshot = await getDocs(q);

      const tasksWithProjects = await Promise.all(snapshot.docs.map(async (taskDoc) => {
        const data = taskDoc.data();
        let projectName = "No project";
        if (data.project_id) {
          const pSnap = await getDoc(doc(db, "projects", data.project_id));
          if (pSnap.exists()) {
            projectName = pSnap.data().name;
          }
        }
        return {
          id: taskDoc.id,
          ...data,
          projects: { name: projectName }
        };
      }));

      return tasksWithProjects.sort((a: any, b: any) => Number(a.completed) - Number(b.completed)) as Task[];
    },
    enabled: !!user
  });

  const { data: projects = [] } = useQuery({
    queryKey: ['projects-list', user?.id],
    queryFn: async () => {
      if (!user?.id) return [];
      const q = query(collection(db, "projects"), where("user_id", "==", user.id), orderBy("name"));
      const snapshot = await getDocs(q);
      return snapshot.docs.map(d => ({ id: d.id, name: d.data().name }));
    },
    enabled: !!user
  });

  const createTask = useMutation({
    mutationFn: async () => {
      if (!user?.id) return;
      await addDoc(collection(db, "tasks"), {
        user_id: user.id,
        title: newTask.title,
        project_id: newTask.project_id || null,
        priority: newTask.priority,
        due_date: newTask.due_date || null,
        completed: false,
        created_at: new Date().toISOString()
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      setOpen(false);
      setNewTask({ title: '', project_id: '', priority: 'medium', due_date: '' });
      toast.success("Task created successfully");
    },
    onError: (error) => {
      toast.error("Failed to create task");
      console.error(error);
    }
  });

  const toggleTask = useMutation({
    mutationFn: async ({ id, completed }: { id: string; completed: boolean }) => {
      await updateDoc(doc(db, "tasks", id), { completed });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
    }
  });

  const deleteTask = useMutation({
    mutationFn: async (id: string) => {
      await deleteDoc(doc(db, "tasks", id));
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      toast.success("Task deleted");
    }
  });

  if (isLoading) {
    return (
      <div className="p-4 md:p-8">
        <PageHeader title="Tasks" description="Track and manage your to-do list." />
        <div className="text-muted-foreground">Loading...</div>
      </div>
    );
  }

  const pendingTasks = tasks.filter(t => !t.completed);
  const completedTasks = tasks.filter(t => t.completed);

  return (
    <div className="p-4 md:p-8">
      <PageHeader
        title="Tasks"
        description="Track and manage your to-do list."
        action={
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button className="gap-2">
                <Plus className="w-4 h-4" />
                Add Task
              </Button>
            </DialogTrigger>
            <DialogContent className="glass border-border">
              <DialogHeader>
                <DialogTitle>Create New Task</DialogTitle>
              </DialogHeader>
              <form onSubmit={(e) => { e.preventDefault(); createTask.mutate(); }} className="space-y-4">
                <div className="space-y-2">
                  <Label>Task Title</Label>
                  <Input
                    value={newTask.title}
                    onChange={(e) => setNewTask({ ...newTask, title: e.target.value })}
                    required
                    className="bg-muted/50"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Project (optional)</Label>
                  <Select value={newTask.project_id} onValueChange={(v) => setNewTask({ ...newTask, project_id: v })}>
                    <SelectTrigger className="bg-muted/50">
                      <SelectValue placeholder="Select a project" />
                    </SelectTrigger>
                    <SelectContent>
                      {projects.map((project) => (
                        <SelectItem key={project.id} value={project.id}>{project.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Priority</Label>
                    <Select value={newTask.priority} onValueChange={(v) => setNewTask({ ...newTask, priority: v })}>
                      <SelectTrigger className="bg-muted/50">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="high">High</SelectItem>
                        <SelectItem value="medium">Medium</SelectItem>
                        <SelectItem value="low">Low</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Due Date</Label>
                    <Input
                      type="date"
                      value={newTask.due_date}
                      onChange={(e) => setNewTask({ ...newTask, due_date: e.target.value })}
                      className="bg-muted/50"
                    />
                  </div>
                </div>
                <Button type="submit" className="w-full" disabled={createTask.isPending}>
                  {createTask.isPending ? "Creating..." : "Create Task"}
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        }
      />

      {tasks.length === 0 ? (
        <div className="glass rounded-xl p-12 text-center max-w-3xl">
          <h3 className="text-lg font-medium text-foreground mb-2">No tasks yet</h3>
          <p className="text-muted-foreground mb-4">Create your first task to get started.</p>
          <Button onClick={() => setOpen(true)}>
            <Plus className="w-4 h-4 mr-2" />
            Add Task
          </Button>
        </div>
      ) : (
        <div className="max-w-3xl space-y-6">
          {pendingTasks.length > 0 && (
            <div>
              <h3 className="text-sm font-medium text-muted-foreground mb-3">Pending ({pendingTasks.length})</h3>
              <div className="space-y-3">
                {pendingTasks.map((task, index) => (
                  <div key={task.id} className="relative group">
                    <div onClick={() => toggleTask.mutate({ id: task.id, completed: !task.completed })}>
                      <TaskItem
                        title={task.title}
                        project={task.projects?.name || "No project"}
                        priority={task.priority as "high" | "medium" | "low"}
                        completed={task.completed}
                        delay={index * 50}
                      />
                    </div>
                    <button
                      onClick={() => deleteTask.mutate(task.id)}
                      className="absolute top-1/2 -translate-y-1/2 right-16 p-2 rounded-lg bg-destructive/20 text-destructive opacity-0 group-hover:opacity-100 transition-opacity hover:bg-destructive/30"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {completedTasks.length > 0 && (
            <div>
              <h3 className="text-sm font-medium text-muted-foreground mb-3">Completed ({completedTasks.length})</h3>
              <div className="space-y-3 opacity-60">
                {completedTasks.map((task, index) => (
                  <div key={task.id} className="relative group">
                    <div onClick={() => toggleTask.mutate({ id: task.id, completed: !task.completed })}>
                      <TaskItem
                        title={task.title}
                        project={task.projects?.name || "No project"}
                        priority={task.priority as "high" | "medium" | "low"}
                        completed={task.completed}
                        delay={index * 50}
                      />
                    </div>
                    <button
                      onClick={() => deleteTask.mutate(task.id)}
                      className="absolute top-1/2 -translate-y-1/2 right-16 p-2 rounded-lg bg-destructive/20 text-destructive opacity-0 group-hover:opacity-100 transition-opacity hover:bg-destructive/30"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
