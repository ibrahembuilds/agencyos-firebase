import { useMutation } from "@tanstack/react-query";
import { Eye, Globe, Lock, Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { ConfirmDelete } from "@/components/app/ConfirmDelete";
import { EmptyState } from "@/components/app/EmptyState";
import { IconButton } from "@/components/app/IconButton";
import { PageHeader } from "@/components/app/PageHeader";
import { QueryState } from "@/components/app/QueryState";
import { StatusBadge } from "@/components/app/StatusBadge";
import { ProjectImages } from "@/components/dashboard/ProjectImages";
import { FormDialog } from "@/components/forms/FormDialog";
import { SelectField, SwitchField, TextAreaField, TextField } from "@/components/forms/fields";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Slider } from "@/components/ui/slider";
import { useInsert, useUpdate } from "@/data/crud";
import { useMoney } from "@/data/profile";
import { useClients, useProjects, type Project } from "@/data/queries";
import { formatDay } from "@/lib/dates";
import { parseAmount } from "@/lib/money";
import { PROJECT_STATUS, statusOf, statusOptions } from "@/lib/statuses";
import { removeImage } from "@/lib/storage";
import { supabase } from "@/lib/supabase";
import { cn } from "@/lib/utils";

const MILESTONES = [
  { value: 0, label: "Start" },
  { value: 25, label: "Planning" },
  { value: 50, label: "In progress" },
  { value: 75, label: "Review" },
  { value: 100, label: "Done" },
];

export default function Projects() {
  const projects = useProjects();
  // Undefined when closed, null for a new project.
  const [editing, setEditing] = useState<Project | null>();

  return (
    <>
      <PageHeader title="Projects" description="What you're working on, and for whom.">
        <Button onClick={() => setEditing(null)}>
          <Plus /> New project
        </Button>
      </PageHeader>
      <QueryState query={projects}>
        {(projects) =>
          projects.length === 0 ? (
            <EmptyState
              title="No projects yet"
              description="Create your first project to get started."
            >
              <Button onClick={() => setEditing(null)}>
                <Plus /> New project
              </Button>
            </EmptyState>
          ) : (
            <ul className="animate-slide-up space-y-4">
              {projects.map((project) => (
                <ProjectRow key={project.id} project={project} onEdit={() => setEditing(project)} />
              ))}
            </ul>
          )
        }
      </QueryState>
      {editing !== undefined && (
        <ProjectForm project={editing} onClose={() => setEditing(undefined)} />
      )}
    </>
  );
}

function ProjectRow({ project, onEdit }: { project: Project; onEdit: () => void }) {
  const { money } = useMoney();
  const update = useUpdate("projects");
  const remove = useMutation({
    meta: { success: "Project deleted" },
    mutationFn: async (id: string) => {
      const { data: images, error: imagesError } = await supabase
        .from("project_images")
        .select("image_url")
        .eq("project_id", id);
      if (imagesError) throw imagesError;
      const { error } = await supabase.from("projects").delete().eq("id", id);
      if (error) throw error;
      // The project is gone either way. A leftover file isn't worth an error message.
      await Promise.allSettled(
        images.map((image) => removeImage("project-images", image.image_url)),
      );
    },
  });
  const status = statusOf(PROJECT_STATUS, project.status);
  const views = project.views[0]?.count ?? 0;

  return (
    <li className="panel space-y-4 p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg text-foreground">{project.name}</h2>
            <StatusBadge tone={status.tone}>{status.label}</StatusBadge>
            {project.is_public ? (
              <StatusBadge tone="violet" className="gap-1">
                <Globe aria-hidden className="h-3 w-3" /> In portfolio
              </StatusBadge>
            ) : (
              <StatusBadge tone="gray" className="gap-1">
                <Lock aria-hidden className="h-3 w-3" /> Private
              </StatusBadge>
            )}
          </div>
          <p className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
            <span>{project.client?.company || project.client?.name || "No client"}</span>
            {project.budget !== null && <span>Budget {money(project.budget)}</span>}
            {project.due_date && <span>Due {formatDay(project.due_date)}</span>}
            {project.is_public && (
              <span className="flex items-center gap-1">
                <Eye aria-hidden className="h-4 w-4" />
                {views} portfolio {views === 1 ? "view" : "views"}
              </span>
            )}
          </p>
        </div>
        <div className="flex items-center gap-1">
          <ProjectImages project={project} />
          <IconButton label={`Edit ${project.name}`} icon={Pencil} onClick={onEdit} />
          <ConfirmDelete
            what={`the project ${project.name}`}
            consequence="Its images go too. Tasks, events and invoices stay, without a project."
            onConfirm={() => remove.mutate(project.id)}
          >
            <IconButton
              label={`Delete ${project.name}`}
              icon={Trash2}
              className="text-destructive"
              disabled={remove.isPending}
            />
          </ConfirmDelete>
        </div>
      </div>

      {project.description && (
        <p className="whitespace-pre-wrap text-sm text-muted-foreground">{project.description}</p>
      )}

      <div className="space-y-2">
        <div className="flex justify-between text-sm">
          <span className="text-muted-foreground">Progress</span>
          <span className="font-medium text-foreground">{project.progress}%</span>
        </div>
        <Progress value={project.progress} aria-label="Progress" className="h-2" />
        <div className="flex flex-wrap justify-between gap-1">
          {MILESTONES.map(({ value, label }) => (
            <button
              key={value}
              type="button"
              onClick={() => update.mutate({ id: project.id, progress: value })}
              className={cn(
                "rounded px-2 py-1 text-xs transition-colors hover:bg-muted",
                project.progress >= value
                  ? "bg-primary/10 font-medium text-foreground"
                  : "text-muted-foreground",
              )}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
    </li>
  );
}

function ProjectForm({ project, onClose }: { project: Project | null; onClose: () => void }) {
  const { currency } = useMoney();
  const { data: clients = [] } = useClients();
  const [form, setForm] = useState({
    name: project?.name ?? "",
    client_id: project?.client_id ?? "",
    status: project?.status ?? "active",
    progress: project?.progress ?? 0,
    budget: project?.budget?.toString() ?? "",
    due_date: project?.due_date ?? "",
    description: project?.description ?? "",
    is_public: project?.is_public ?? false,
    portfolio_description: project?.portfolio_description ?? "",
  });
  const set = (values: Partial<typeof form>) => setForm({ ...form, ...values });
  const insert = useInsert("projects", "Project created");
  const update = useUpdate("projects", "Project saved");

  const submit = () => {
    const values = {
      ...form,
      client_id: form.client_id || null,
      budget: parseAmount(form.budget),
      due_date: form.due_date || null,
      description: form.description || null,
      portfolio_description: form.portfolio_description || null,
    };
    if (project) update.mutate({ id: project.id, ...values }, { onSuccess: onClose });
    else insert.mutate(values, { onSuccess: onClose });
  };

  return (
    <FormDialog
      title={project ? "Edit project" : "New project"}
      submitLabel={project ? "Save project" : "Create project"}
      pending={insert.isPending || update.isPending}
      onSubmit={submit}
      onClose={onClose}
    >
      <TextField label="Name" value={form.name} onChange={(name) => set({ name })} required />
      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField
          label="Client"
          none="No client"
          value={form.client_id}
          onChange={(client_id) => set({ client_id })}
          options={clients.map(({ id, name, company }) => ({
            value: id,
            label: company ? `${company} (${name})` : name,
          }))}
        />
        <SelectField
          label="Status"
          value={form.status}
          onChange={(status) => set({ status })}
          options={statusOptions(PROJECT_STATUS)}
        />
        <TextField
          label={`Budget (${currency})`}
          type="number"
          min={0}
          step="0.01"
          value={form.budget}
          onChange={(budget) => set({ budget })}
        />
        <TextField
          label="Due date"
          type="date"
          value={form.due_date}
          onChange={(due_date) => set({ due_date })}
        />
      </div>
      <div className="space-y-3">
        <Label>Progress: {form.progress}%</Label>
        <Slider
          aria-label="Progress"
          value={[form.progress]}
          onValueChange={([progress]) => set({ progress })}
          max={100}
          step={5}
        />
      </div>
      <TextAreaField
        label="Notes"
        hint="Only you can see these."
        value={form.description}
        onChange={(description) => set({ description })}
      />
      <SwitchField
        className="border-t pt-4"
        label="Show in portfolio"
        hint="Visitors see the name, status, client company, images and the text below."
        checked={form.is_public}
        onChange={(is_public) => set({ is_public })}
      />
      {form.is_public && (
        <TextAreaField
          label="Portfolio description"
          value={form.portfolio_description}
          onChange={(portfolio_description) => set({ portfolio_description })}
        />
      )}
    </FormDialog>
  );
}
