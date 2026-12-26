import {
  Briefcase,
  CalendarDays,
  CheckSquare,
  CircleHelp,
  FileSignature,
  FolderKanban,
  Globe,
  Inbox,
  LayoutDashboard,
  LayoutTemplate,
  Receipt,
  Settings,
  TextCursorInput,
  Users,
  type LucideIcon,
} from "lucide-react";

interface NavItem {
  title: string;
  to: string;
  icon: LucideIcon;
}

export const mainNav: NavItem[] = [
  { title: "Dashboard", to: "/", icon: LayoutDashboard },
  { title: "Leads", to: "/leads", icon: Inbox },
  { title: "Lead forms", to: "/lead-forms", icon: TextCursorInput },
  { title: "Clients", to: "/clients", icon: Users },
  { title: "Proposals", to: "/proposals", icon: FileSignature },
  { title: "Projects", to: "/projects", icon: FolderKanban },
  { title: "Tasks", to: "/tasks", icon: CheckSquare },
  { title: "Calendar", to: "/calendar", icon: CalendarDays },
  { title: "Invoices", to: "/invoices", icon: Receipt },
  { title: "Services", to: "/services", icon: Briefcase },
  { title: "Templates", to: "/templates", icon: LayoutTemplate },
];

export const secondaryNav: NavItem[] = [
  { title: "Settings", to: "/settings", icon: Settings },
  { title: "Help", to: "/help", icon: CircleHelp },
];

export const portfolioLink = { title: "View portfolio", to: "/portfolio", icon: Globe };
