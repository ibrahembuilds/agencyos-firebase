import { ChevronLeft, ChevronRight, ExternalLink } from "lucide-react";
import { useState } from "react";
import { NavLink } from "react-router";
import { AgencyMark } from "@/components/app/AgencyMark";
import { useProfile } from "@/data/profile";
import { cn } from "@/lib/utils";
import { mainNav, portfolioLink, secondaryNav } from "./navigation";

interface SidebarProps {
  mobileOpen: boolean;
  onMobileClose: () => void;
}

export function Sidebar({ mobileOpen, onMobileClose }: SidebarProps) {
  const { data: profile } = useProfile();
  const [collapsed, setCollapsed] = useState(false);

  // The collapsed sidebar only exists on wider screens; the mobile menu is always full.
  const text = cn("truncate text-sm font-medium", collapsed && "md:sr-only");
  const row = (active = false) =>
    cn(
      "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sidebar-foreground transition-colors hover:bg-sidebar-accent",
      collapsed && "md:justify-center",
      active &&
        "bg-sidebar-accent text-sidebar-accent-foreground shadow-[inset_3px_0_0_hsl(var(--primary))]",
    );

  const links = (items: typeof mainNav) =>
    items.map(({ title, to, icon: Icon }) => (
      <li key={to}>
        <NavLink
          to={to}
          end={to === "/"}
          title={collapsed ? title : undefined}
          className={({ isActive }) => row(isActive)}
          onClick={onMobileClose}
        >
          <Icon aria-hidden className="h-5 w-5 shrink-0" />
          <span className={text}>{title}</span>
        </NavLink>
      </li>
    ));

  return (
    <>
      {mobileOpen && (
        <button
          type="button"
          aria-label="Close navigation"
          className="fixed inset-0 z-40 bg-slate-950/45 backdrop-blur-sm md:hidden"
          onClick={onMobileClose}
        />
      )}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex h-dvh w-72 flex-col border-r border-sidebar-border bg-sidebar transition-all duration-300 md:sticky md:top-0 md:z-auto print:hidden",
          mobileOpen ? "visible" : "invisible -translate-x-full md:visible md:translate-x-0",
          collapsed ? "md:w-16" : "md:w-64",
        )}
      >
        <div
          className={cn(
            "flex h-16 shrink-0 items-center gap-3 border-b border-sidebar-border px-4",
            collapsed && "md:justify-center md:px-0",
          )}
        >
          <AgencyMark logoUrl={profile?.logo_url} />
          <span
            className={cn(
              "truncate text-lg font-semibold text-sidebar-foreground",
              collapsed && "md:hidden",
            )}
          >
            {profile?.company_name || "AgencyOS"}
          </span>
        </div>

        <nav aria-label="Main" className="min-h-0 flex-1 overflow-y-auto p-3">
          <ul className="space-y-1">{links(mainNav)}</ul>
        </nav>

        <div className="shrink-0 border-t border-sidebar-border p-3">
          <ul className="space-y-1">
            <li>
              <a
                href={portfolioLink.to}
                target="_blank"
                rel="noreferrer"
                title={collapsed ? portfolioLink.title : undefined}
                className={row()}
              >
                <portfolioLink.icon aria-hidden className="h-5 w-5 shrink-0" />
                <span className={text}>{portfolioLink.title}</span>
                <ExternalLink
                  aria-hidden
                  className={cn("ml-auto h-3.5 w-3.5 opacity-60", collapsed && "md:hidden")}
                />
              </a>
            </li>
            {links(secondaryNav)}
          </ul>
          <button
            type="button"
            onClick={() => setCollapsed(!collapsed)}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="mt-1 hidden w-full items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm text-sidebar-foreground/70 transition-colors hover:bg-sidebar-accent hover:text-sidebar-foreground md:flex"
          >
            {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
            {!collapsed && "Collapse"}
          </button>
        </div>
      </aside>
    </>
  );
}
