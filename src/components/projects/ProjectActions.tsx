import { useMutation } from "@tanstack/react-query";
import { Pencil, Trash2 } from "lucide-react";
import { ActionMenu } from "@/components/app/ActionMenu";
import { deletion } from "@/components/app/confirmation";
import type { Project } from "@/data/queries";
import { useTeam } from "@/data/team";
import { removeImage } from "@/lib/storage";
import { supabase } from "@/lib/supabase";

interface ProjectActionsProps {
  project: Project;
  onEdit: () => void;
  onDeleted?: () => void;
}

export function ProjectActions({ project, onEdit, onDeleted }: ProjectActionsProps) {
  const { isAdmin } = useTeam();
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
    onSuccess: onDeleted,
  });

  return (
    <ActionMenu
      of={project.name}
      actions={[
        { label: "Edit", icon: Pencil, onSelect: onEdit },
        isAdmin && {
          label: "Delete",
          icon: Trash2,
          confirm: deletion(
            `the project ${project.name}`,
            "Its images and comments go too. Tasks, events and invoices stay, without a project.",
          ),
          onSelect: () => remove.mutate(project.id),
        },
      ]}
    />
  );
}
