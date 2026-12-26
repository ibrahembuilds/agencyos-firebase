import { LogOut, Menu } from "lucide-react";
import { Suspense, useEffect, useState } from "react";
import { Outlet, useLocation } from "react-router";
import { Loading } from "@/components/app/QueryState";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { useProfile } from "@/data/profile";
import { applyBrandColor } from "@/lib/color";
import { mainNav, secondaryNav } from "./navigation";
import { NotificationBell } from "./NotificationBell";
import { Sidebar } from "./Sidebar";

export function DashboardLayout() {
  const { signOut } = useAuth();
  const { data: profile } = useProfile();
  const { pathname } = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  const name = profile?.company_name || "AgencyOS";
  const color = profile?.primary_color;

  useEffect(() => applyBrandColor(color), [color]);

  useEffect(() => {
    const section = [...mainNav, ...secondaryNav].find(
      ({ to }) => to !== "/" && pathname.startsWith(to),
    );
    document.title = `${section?.title ?? "Dashboard"} · ${name}`;
  }, [pathname, name]);

  return (
    <div className="flex min-h-screen w-full bg-background print:block print:bg-white">
      <Sidebar mobileOpen={menuOpen} onMobileClose={() => setMenuOpen(false)} />
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center gap-2 border-b border-border bg-background/90 px-4 backdrop-blur-xl md:px-6 print:hidden">
          <Button
            variant="ghost"
            size="icon"
            className="md:hidden"
            onClick={() => setMenuOpen(true)}
            aria-label="Open navigation"
          >
            <Menu />
          </Button>
          {/* On wider screens the sidebar already shows the name. */}
          <p className="min-w-0 flex-1 truncate text-sm font-semibold text-foreground md:invisible">
            {name}
          </p>
          <NotificationBell />
          <Button variant="ghost" size="sm" onClick={() => void signOut()}>
            <LogOut /> <span className="sr-only sm:not-sr-only">Sign out</span>
          </Button>
        </header>
        <main className="flex-1 bg-muted/25 p-4 md:p-8 print:bg-white print:p-0">
          <Suspense fallback={<Loading />}>
            <Outlet />
          </Suspense>
        </main>
      </div>
    </div>
  );
}
