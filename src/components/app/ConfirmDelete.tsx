import { useState, type ReactNode } from "react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { buttonVariants } from "@/components/ui/button";
import { deletion, type Confirmation } from "./confirmation";

interface ConfirmDialogProps {
  confirmation: Confirmation;
  onConfirm: () => void;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  children?: ReactNode;
}

export function ConfirmDialog({
  confirmation: { title, consequence, action },
  onConfirm,
  open,
  onOpenChange,
  children,
}: ConfirmDialogProps) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      {children}
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{consequence}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction
            className={buttonVariants({ variant: "destructive" })}
            onClick={onConfirm}
          >
            {action}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

interface ConfirmDeleteProps {
  /** What will be deleted, such as "the project Acme site". */
  what: string;
  consequence?: string;
  onConfirm: () => void;
  /** The button that asks for the deletion. */
  children: ReactNode;
}

export function ConfirmDelete({ what, consequence, onConfirm, children }: ConfirmDeleteProps) {
  const [open, setOpen] = useState(false);
  return (
    <ConfirmDialog
      confirmation={deletion(what, consequence)}
      onConfirm={onConfirm}
      open={open}
      onOpenChange={setOpen}
    >
      <AlertDialogTrigger asChild>{children}</AlertDialogTrigger>
    </ConfirmDialog>
  );
}
