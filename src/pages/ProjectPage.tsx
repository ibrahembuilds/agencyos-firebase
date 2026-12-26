import { ArrowLeft, ExternalLink, Plus } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { EmptyState } from "@/components/app/EmptyState";
import { List } from "@/components/app/ListRow";
import { QueryState } from "@/components/app/QueryState";
import { StatusBadge } from "@/components/app/StatusBadge";
import { ProjectActions } from "@/components/projects/ProjectActions";
import { ProjectForm } from "@/components/projects/ProjectForm";
import { ProjectImages } from "@/components/projects/ProjectImages";
import { TaskDialog } from "@/components/tasks/TaskDialog";
import { TaskRow } from "@/components/tasks/TaskRow";
import { Comments } from "@/components/team/Comments";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { useUpdate } from "@/data/crud";
import { useMoney } from "@/data/profile";
import { useProjects, useTasks, type Project, type Task } from "@/data/queries";
import { formatDay } from "@/lib/dates";
import { PROJECT_STATUS, statusOf } from "@/lib/statuses";
import { cn } from "@/lib/utils";

const MILESTONES = [
  { value: 0, label: "Start" },
  { value: 25, label: "Planning" },
  { value: 50, label: "In progress" },
  { value: 75, label: "Review" },
  { value: 100, label: "Done" },
];

export default function ProjectPage() {
  const { id } = useParams();
  const projects = useProjects();
  return (
    <QueryState query={projects}>
      {(projects) => {
        const project = projects.find((project) => project.id === id);
        return project ? (
          <Overview project={project} />
        ) : (
          <EmptyState title="Project not found" description="It may have been deleted.">
            <Button asChild>
              <Link to="/projects">All projects</Link>
            </Button>
          </EmptyState>
        );
      }}
    </QueryState>
  );
}

function Overview({ project }: { project: Project }) {
  const navigate = useNavigate();
  const [editing, setEditing] = useState(false);
  const status = statusOf(PROJECT_STATUS, project.status);

  return (
    <>
      <Link
        to="/projects"
        className="mb-3 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft aria-hidden className="h-4 w-4" /> Projects
      </Link>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 flex-wrap items-center gap-3">
          <h1 className="text-2xl text-foreground">{project.name}</h1>
          <StatusBadge tone={status.tone}>{status.label}</StatusBadge>
        </div>
        <div className="flex items-center gap-1">
          <Button variant="outline" onClick={() => setEditing(true)}>
            Edit project
          </Button>
          <ProjectActions
            project={project}
            onEdit={() => setEditing(true)}
            onDeleted={() => navigate("/projects", { replace: true })}
          />
        </div>
      </div>

      <div className="grid animate-slide-up items-start gap-6 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <div className="space-y-8">
          <Tasks project={project} />
          <section>
            <h2 className="mb-2 text-sm text-foreground">Discussion</h2>
            <div className="panel p-4">
              <Comments on={{ project_id: project.id }} />
            </div>
          </section>
        </div>
        <aside aria-label="About this project" className="space-y-6">
          <Details project={project} />
          <PortfolioPanel project={project} />
        </aside>
      </div>

      {editing && <ProjectForm project={project} onClose={() => setEditing(false)} />}
    </>
  );
}

function Tasks({ project }: { project: Project }) {
  const tasks = useTasks();
  // Undefined when closed, null for a new task.
  const [open, setOpen] = useState<Task | null>();

  return (
    <section>
      <div className="mb-2 flex items-center justify-between">
        <h2 className="text-sm text-foreground">Tasks</h2>
        <Button variant="ghost" size="sm" onClick={() => setOpen(null)}>
          <Plus /> Add task
        </Button>
      </div>
      <QueryState query={tasks}>
        {(tasks) => {
          const own = tasks.filter((task) => task.project_id === project.id);
          if (own.length === 0)
            return (
              <p className="panel p-6 text-center text-sm text-muted-foreground">
                No tasks for this project yet.
              </p>
            );
          return (
            <List>
              {[...own]
                .sort((a, b) => Number(a.completed) - Number(b.completed))
                .map((task) => (
                  <TaskRow key={task.id} task={task} hide="project" onOpen={() => setOpen(task)} />
                ))}
            </List>
          );
        }}
      </QueryState>
      {open !== undefined && (
        <TaskDialog task={open} projectId={project.id} onClose={() => setOpen(undefined)} />
      )}
    </section>
  );
}

function Details({ project }: { project: Project }) {
  const { money } = useMoney();
  const update = useUpdate("projects");
  return (
    <section className="panel space-y-4 p-4 text-sm">
      <dl className="space-y-2">
        <Detail label="Client">
          {project.client?.company || project.client?.name || "No client"}
        </Detail>
        {project.due_date && <Detail label="Due">{formatDay(project.due_date)}</Detail>}
        {project.budget !== null && <Detail label="Budget">{money(project.budget)}</Detail>}
        <Detail label="Progress">{project.progress}%</Detail>
      </dl>
      <div className="space-y-2">
        <Progress value={project.progress} aria-label="Progress" className="h-1.5" />
        <div role="group" aria-label="Set the progress" className="-mx-1.5 flex flex-wrap gap-1">
          {MILESTONES.map(({ value, label }) => (
            <button
              key={value}
              type="button"
              onClick={() => update.mutate({ id: project.id, progress: value })}
              className={cn(
                "rounded px-1.5 py-1 text-xs transition-colors hover:bg-muted",
                project.progress >= value ? "font-medium text-foreground" : "text-muted-foreground",
              )}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      {project.description && (
        <p className="whitespace-pre-wrap break-words border-t pt-4 text-muted-foreground">
          {project.description}
        </p>
      )}
    </section>
  );
}

function PortfolioPanel({ project }: { project: Project }) {
  const views = project.views[0]?.count ?? 0;
  return (
    <section className="panel space-y-3 p-4 text-sm">
      <h2 className="text-sm text-foreground">Portfolio</h2>
      <p className="text-muted-foreground">
        {project.is_public
          ? `Shown to everyone. ${views} portfolio ${views === 1 ? "view" : "views"}.`
          : "Private. Edit the project to show it in your portfolio."}
      </p>
      <div className="flex flex-wrap gap-2">
        <ProjectImages project={project} />
        {project.is_public && (
          <Button asChild variant="ghost" size="sm">
            <a href="/portfolio" target="_blank" rel="noreferrer">
              <ExternalLink /> Open
            </a>
          </Button>
        )}
      </div>
    </section>
  );
}

function Detail({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="min-w-0 truncate text-right font-medium text-foreground">{children}</dd>
    </div>
  );
}
