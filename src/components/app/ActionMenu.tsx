import { MoreHorizontal, type LucideIcon } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ConfirmDialog } from "./ConfirmDelete";
import type { Confirmation } from "./confirmation";
import { IconButton } from "./IconButton";

export type Action = { label: string; icon: LucideIcon } & (
  | { to: string }
  /** Opens in a new tab. */
  | { href: string }
  /** With a confirmation, the action is destructive and asks first. */
  | { onSelect: () => void; confirm?: Confirmation }
);

interface ActionMenuProps {
  /** What the actions are for, such as "Acme site". */
  of: string;
  /** Conditions can be written inline: anything false is left out. */
  actions: (Action | false)[];
}

/** The "…" button with everything that can be done to one thing. */
export function ActionMenu({ of, actions }: ActionMenuProps) {
  const [asking, setAsking] = useState<{ confirm: Confirmation; onSelect: () => void } | null>(
    null,
  );
  const shown = actions.filter((action) => action !== false);
  if (shown.length === 0) return null;

  return (
    <>
      {/* Not modal, so that a dialog opened from the menu can take over from it. */}
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger asChild>
          <IconButton label={`Actions for ${of}`} icon={MoreHorizontal} />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {shown.map((action) => {
            const content = (
              <>
                <action.icon aria-hidden /> {action.label}
              </>
            );
            if ("to" in action)
              return (
                <DropdownMenuItem key={action.label} asChild>
                  <Link to={action.to}>{content}</Link>
                </DropdownMenuItem>
              );
            if ("href" in action)
              return (
                <DropdownMenuItem key={action.label} asChild>
                  <a href={action.href} target="_blank" rel="noreferrer">
                    {content}
                  </a>
                </DropdownMenuItem>
              );
            const { onSelect, confirm } = action;
            return (
              <DropdownMenuItem
                key={action.label}
                className={confirm && "text-destructive"}
                onSelect={() => (confirm ? setAsking({ confirm, onSelect }) : onSelect())}
              >
                {content}
              </DropdownMenuItem>
            );
          })}
        </DropdownMenuContent>
      </DropdownMenu>
      {asking && (
        <ConfirmDialog
          open
          onOpenChange={(open) => !open && setAsking(null)}
          confirmation={asking.confirm}
          onConfirm={asking.onSelect}
        />
      )}
    </>
  );
}
