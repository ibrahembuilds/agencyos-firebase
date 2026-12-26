import { Plus } from "lucide-react";
import { useState } from "react";
import { EmptyState } from "@/components/app/EmptyState";
import { Filter } from "@/components/app/Filter";
import { List, ListRow } from "@/components/app/ListRow";
import { PageHeader } from "@/components/app/PageHeader";
import { QueryState } from "@/components/app/QueryState";
import { StatusBadge } from "@/components/app/StatusBadge";
import { ProjectActions } from "@/components/projects/ProjectActions";
import { ProjectForm } from "@/components/projects/ProjectForm";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { useProjects, type Project } from "@/data/queries";
import { formatDay } from "@/lib/dates";
import { PROJECT_STATUS, statusOf, statusOptions } from "@/lib/statuses";

export default function Projects() {
  const projects = useProjects();
  const [filter, setFilter] = useState("");
  // Undefined when closed, null for a new project.
  const [editing, setEditing] = useState<Project | null>();

  const newProject = (
    <Button onClick={() => setEditing(null)}>
      <Plus /> New project
    </Button>
  );

  return (
    <>
      <PageHeader title="Projects">{newProject}</PageHeader>
      <QueryState query={projects}>
        {(projects) => {
          if (projects.length === 0) {
            return (
              <EmptyState
                title="No projects yet"
                description="Create your first project to get started."
              >
                {newProject}
              </EmptyState>
            );
          }
          const shown = projects.filter((project) => !filter || project.status === filter);
          return (
            <>
              <Filter
                label="Filter by status"
                value={filter}
                onChange={setFilter}
                options={[{ value: "", label: "All" }, ...statusOptions(PROJECT_STATUS)].map(
                  (option) => ({
                    ...option,
                    count: projects.filter(
                      (project) => !option.value || project.status === option.value,
                    ).length,
                  }),
                )}
              />
              {shown.length === 0 ? (
                <EmptyState title="No projects with this status" />
              ) : (
                <List>
                  {shown.map((project) => (
                    <ProjectRow
                      key={project.id}
                      project={project}
                      onEdit={() => setEditing(project)}
                    />
                  ))}
                </List>
              )}
            </>
          );
        }}
      </QueryState>
      {editing !== undefined && (
        <ProjectForm project={editing} onClose={() => setEditing(undefined)} />
      )}
    </>
  );
}

function ProjectRow({ project, onEdit }: { project: Project; onEdit: () => void }) {
  const status = statusOf(PROJECT_STATUS, project.status);
  return (
    <ListRow
      title={project.name}
      subtitle={project.client?.company || project.client?.name || "No client"}
      to={`/projects/${project.id}`}
      menu={<ProjectActions project={project} onEdit={onEdit} />}
    >
      {project.due_date && (
        <span className="text-muted-foreground sm:w-32">Due {formatDay(project.due_date)}</span>
      )}
      <span className="flex items-center gap-2 sm:w-36">
        <Progress
          value={project.progress}
          aria-label={`${project.name}: ${project.progress}% done`}
          className="h-1.5 w-16 sm:w-24"
        />
        <span aria-hidden className="hidden text-xs tabular-nums text-muted-foreground sm:inline">
          {project.progress}%
        </span>
      </span>
      <span className="sm:w-24">
        <StatusBadge tone={status.tone}>{status.label}</StatusBadge>
      </span>
    </ListRow>
  );
}
