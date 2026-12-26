import { Link, useLocation } from "react-router";
import { AgencyMark } from "@/components/app/AgencyMark";
import { useProfile } from "@/data/profile";
import { useTeam } from "@/data/team";
import { cn } from "@/lib/utils";
import { AccountMenu } from "./AccountMenu";
import { isWithin, navigation, type NavItem } from "./navigation";
import { NotificationBell } from "./NotificationBell";

interface SidebarProps {
  mobileOpen: boolean;
  onMobileClose: () => void;
}

export function Sidebar({ mobileOpen, onMobileClose }: SidebarProps) {
  const { data: profile } = useProfile();
  const { isAdmin } = useTeam();
  const { pathname } = useLocation();

  const isActive = ({ to, also = [] }: NavItem) =>
    to === "/" ? pathname === "/" : [to, ...also].some((path) => isWithin(pathname, path));

  return (
    <>
      {mobileOpen && (
        <button
          type="button"
          aria-label="Close navigation"
          className="fixed inset-0 z-40 bg-slate-950/40 lg:hidden"
          onClick={onMobileClose}
        />
      )}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex h-dvh w-64 flex-col border-r bg-card transition-transform duration-200 lg:sticky lg:top-0 lg:z-auto lg:w-60 print:hidden",
          mobileOpen ? "visible" : "invisible -translate-x-full lg:visible lg:translate-x-0",
        )}
      >
        <div className="flex h-16 shrink-0 items-center gap-2.5 pl-4 pr-2">
          <AgencyMark logoUrl={profile?.logo_url} className="h-8 w-8" />
          <span className="min-w-0 flex-1 truncate font-semibold text-foreground">
            {profile?.company_name || "AgencyOS"}
          </span>
          {/* On smaller screens the bell is in the bar at the top. */}
          <span className="hidden lg:block">
            <NotificationBell />
          </span>
        </div>

        <nav aria-label="Main" className="min-h-0 flex-1 space-y-5 overflow-y-auto px-3 py-2">
          {navigation.map(({ title, items }, index) => (
            <div key={index}>
              {title && (
                <p className="mb-1 px-2.5 text-xs font-medium text-muted-foreground">{title}</p>
              )}
              <ul className="space-y-0.5">
                {items
                  .filter((item) => isAdmin || !item.adminOnly)
                  .map((item) => {
                    const active = isActive(item);
                    return (
                      <li key={item.to}>
                        <Link
                          to={item.to}
                          aria-current={active ? "page" : undefined}
                          onClick={onMobileClose}
                          className={cn(
                            "flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm transition-colors",
                            active
                              ? "bg-primary/10 font-medium text-foreground"
                              : "text-muted-foreground hover:bg-muted hover:text-foreground",
                          )}
                        >
                          <item.icon
                            aria-hidden
                            className={cn("h-4 w-4 shrink-0", active && "text-primary")}
                          />
                          {item.title}
                        </Link>
                      </li>
                    );
                  })}
              </ul>
            </div>
          ))}
        </nav>

        <div className="shrink-0 border-t p-2">
          <AccountMenu onNavigate={onMobileClose} />
        </div>
      </aside>
    </>
  );
}
