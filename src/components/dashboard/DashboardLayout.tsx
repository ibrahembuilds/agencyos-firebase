import { Menu } from "lucide-react";
import { Suspense, useEffect, useState } from "react";
import { Outlet, useLocation } from "react-router";
import { Loading } from "@/components/app/QueryState";
import { Button } from "@/components/ui/button";
import { useLiveUpdates } from "@/data/live";
import { useProfile } from "@/data/profile";
import { applyBrandColor } from "@/lib/color";
import { pageTitle } from "./navigation";
import { NotificationBell } from "./NotificationBell";
import { Sidebar } from "./Sidebar";

export function DashboardLayout() {
  const { data: profile } = useProfile();
  const { pathname } = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  useLiveUpdates();

  const name = profile?.company_name || "AgencyOS";
  const color = profile?.primary_color;

  useEffect(() => applyBrandColor(color), [color]);

  useEffect(() => {
    document.title = `${pageTitle(pathname)} · ${name}`;
  }, [pathname, name]);

  return (
    <div className="flex min-h-screen w-full print:block print:bg-white">
      <Sidebar mobileOpen={menuOpen} onMobileClose={() => setMenuOpen(false)} />
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Wider screens have all of this in the sidebar. */}
        <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center gap-2 border-b bg-card px-2 lg:hidden print:hidden">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setMenuOpen(true)}
            aria-label="Open navigation"
          >
            <Menu />
          </Button>
          <p className="min-w-0 flex-1 truncate text-sm font-semibold text-foreground">{name}</p>
          <NotificationBell />
        </header>
        <main className="mx-auto w-full max-w-6xl flex-1 p-4 sm:p-6 lg:p-8 print:max-w-none print:p-0">
          <Suspense fallback={<Loading />}>
            <Outlet />
          </Suspense>
        </main>
      </div>
    </div>
  );
}
