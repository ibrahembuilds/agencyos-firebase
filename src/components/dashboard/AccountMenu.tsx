import { ChevronsUpDown, CircleHelp, CircleUser, Globe, LogOut } from "lucide-react";
import { Link } from "react-router";
import { Avatar } from "@/components/team/Avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAuth } from "@/contexts/AuthContext";
import { memberName, roleLabel, useTeam } from "@/data/team";

export function AccountMenu({ onNavigate }: { onNavigate: () => void }) {
  const { signOut } = useAuth();
  const { me, isShared } = useTeam();
  if (!me) return null;

  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger className="flex w-full items-center gap-2.5 rounded-lg p-2 text-left text-sm transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
        <Avatar member={me} />
        <span className="min-w-0 flex-1">
          <span className="block truncate font-medium text-foreground">{memberName(me)}</span>
          <span className="block truncate text-xs text-muted-foreground">
            {isShared ? roleLabel(me.role) : me.email}
          </span>
        </span>
        <ChevronsUpDown aria-hidden className="h-4 w-4 shrink-0 text-muted-foreground" />
        <span className="sr-only">Account menu</span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-56">
        <DropdownMenuItem asChild>
          <Link to="/account" onClick={onNavigate}>
            <CircleUser aria-hidden /> Your account
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <a href="/portfolio" target="_blank" rel="noreferrer">
            <Globe aria-hidden /> View portfolio
          </a>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link to="/help" onClick={onNavigate}>
            <CircleHelp aria-hidden /> Help
          </Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => void signOut()}>
          <LogOut aria-hidden /> Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
