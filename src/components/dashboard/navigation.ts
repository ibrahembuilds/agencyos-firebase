import {
  CalendarDays,
  CheckSquare,
  FileSignature,
  FolderKanban,
  Inbox,
  LayoutDashboard,
  Receipt,
  Settings,
  Users,
  UsersRound,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  title: string;
  to: string;
  icon: LucideIcon;
  adminOnly?: boolean;
  /** Other addresses that belong to the same item. */
  also?: string[];
}

/** The pages under Settings, in the order of its own menu. */
export const settingsNav = [
  { title: "Agency", to: "/settings" },
  { title: "Branding", to: "/settings/branding" },
  { title: "Public pages", to: "/settings/public-pages" },
  { title: "Documents", to: "/settings/documents" },
  { title: "Services", to: "/services" },
  { title: "Lead forms", to: "/lead-forms" },
  { title: "Templates", to: "/templates" },
  { title: "Backup", to: "/settings/backup" },
];

export const navigation: { title?: string; items: NavItem[] }[] = [
  { items: [{ title: "Dashboard", to: "/", icon: LayoutDashboard }] },
  {
    title: "Clients",
    items: [
      { title: "Leads", to: "/leads", icon: Inbox },
      { title: "Clients", to: "/clients", icon: Users },
      { title: "Proposals", to: "/proposals", icon: FileSignature },
      { title: "Invoices", to: "/invoices", icon: Receipt, adminOnly: true },
    ],
  },
  {
    title: "Work",
    items: [
      { title: "Projects", to: "/projects", icon: FolderKanban },
      { title: "Tasks", to: "/tasks", icon: CheckSquare },
      { title: "Calendar", to: "/calendar", icon: CalendarDays },
    ],
  },
  {
    title: "Agency",
    items: [
      { title: "Team", to: "/team", icon: UsersRound },
      {
        title: "Settings",
        to: "/settings",
        icon: Settings,
        adminOnly: true,
        also: ["/services", "/lead-forms", "/templates"],
      },
    ],
  },
];

const PAGE_TITLES = [
  ...navigation.flatMap(({ items }) => items),
  ...settingsNav,
  { title: "Your account", to: "/account" },
  { title: "Help", to: "/help" },
];

/** The title of the page at an address, by the longest match. */
export const pageTitle = (pathname: string) =>
  PAGE_TITLES.filter(({ to }) => to !== "/" && isWithin(pathname, to)).sort(
    (a, b) => b.to.length - a.to.length,
  )[0]?.title ?? "Dashboard";

export const isWithin = (pathname: string, to: string) =>
  pathname === to || pathname.startsWith(`${to}/`);
