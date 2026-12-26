import { useMutation } from "@tanstack/react-query";
import { Images, Trash2, Upload } from "lucide-react";
import { useRef, useState } from "react";
import { ConfirmDelete } from "@/components/app/ConfirmDelete";
import { IconButton } from "@/components/app/IconButton";
import { QueryState } from "@/components/app/QueryState";
import { TextField } from "@/components/forms/fields";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { useProjectImages, type Project } from "@/data/queries";
import { ACCEPT_IMAGES, removeImage, uploadImage } from "@/lib/storage";
import { supabase } from "@/lib/supabase";

const MAX_IMAGES = 10;

/** The pictures shown with a project in the public portfolio. */
export function ProjectImages({ project }: { project: Project }) {
  const [open, setOpen] = useState(false);
  const [caption, setCaption] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const images = useProjectImages(project.id, open);

  const add = useMutation({
    meta: { success: "Image added" },
    mutationFn: async (file: File) => {
      const url = await uploadImage("project-images", file);
      const last = images.data?.at(-1)?.display_order ?? -1;
      const { error } = await supabase.from("project_images").insert({
        project_id: project.id,
        image_url: url,
        caption: caption.trim() || null,
        display_order: last + 1,
      });
      if (error) {
        await removeImage("project-images", url).catch(() => {});
        throw error;
      }
    },
    onSuccess: () => setCaption(""),
  });

  const remove = useMutation({
    meta: { success: "Image deleted" },
    mutationFn: async (image: { id: string; image_url: string }) => {
      await removeImage("project-images", image.image_url);
      const { error } = await supabase.from("project_images").delete().eq("id", image.id);
      if (error) throw error;
    },
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <Images /> Images ({project.images[0]?.count ?? 0})
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Images for {project.name}</DialogTitle>
          <DialogDescription>
            The first image is the cover in your portfolio. PNG, JPG or WebP, up to 5 MB each.
          </DialogDescription>
        </DialogHeader>

        <QueryState query={images}>
          {(images) => (
            <>
              {images.length < MAX_IMAGES ? (
                <div className="flex items-end gap-2">
                  <TextField
                    label="Caption for the next image"
                    className="flex-1"
                    value={caption}
                    onChange={setCaption}
                  />
                  <input
                    ref={input}
                    type="file"
                    accept={ACCEPT_IMAGES}
                    className="hidden"
                    aria-label="Choose an image"
                    onChange={(event) => {
                      const file = event.target.files?.[0];
                      if (file) add.mutate(file);
                      // Lets the same file be chosen again.
                      event.target.value = "";
                    }}
                  />
                  <Button disabled={add.isPending} onClick={() => input.current?.click()}>
                    <Upload /> {add.isPending ? "Uploading…" : "Add image"}
                  </Button>
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">
                  That's the most a project can have: {MAX_IMAGES} images.
                </p>
              )}

              {images.length === 0 ? (
                <p className="rounded-lg border-2 border-dashed py-12 text-center text-muted-foreground">
                  No images yet.
                </p>
              ) : (
                <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {images.map((image, index) => (
                    <li key={image.id} className="overflow-hidden rounded-lg border">
                      <img
                        src={image.image_url}
                        alt={image.caption || `Image ${index + 1}`}
                        className="aspect-video w-full bg-muted object-cover"
                      />
                      <div className="flex items-center justify-between gap-1 pl-2">
                        <span className="truncate text-xs text-muted-foreground">
                          {image.caption || (index === 0 ? "Cover" : "No caption")}
                        </span>
                        <ConfirmDelete what="this image" onConfirm={() => remove.mutate(image)}>
                          <IconButton label="Delete image" icon={Trash2} />
                        </ConfirmDelete>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}
        </QueryState>
      </DialogContent>
    </Dialog>
  );
}
