import { Suspense, useEffect, useRef } from "react";
import { NavLink, Outlet, useLocation } from "react-router";
import { Loading } from "@/components/app/QueryState";
import { cn } from "@/lib/utils";
import { settingsNav } from "./navigation";

/** The menu that the pages about the agency itself have in common. */
export function SettingsLayout() {
  const nav = useRef<HTMLElement>(null);
  const { pathname } = useLocation();
  // On a phone the menu is one line, wider than the screen.
  useEffect(() => {
    nav.current
      ?.querySelector("[aria-current=page]")
      ?.scrollIntoView({ block: "nearest", inline: "center" });
  }, [pathname]);

  return (
    <div className="gap-10 lg:flex">
      <nav
        ref={nav}
        aria-label="Settings"
        className="-mx-4 mb-6 overflow-x-auto px-4 sm:-mx-6 sm:px-6 lg:mx-0 lg:mb-0 lg:w-40 lg:shrink-0 lg:overflow-visible lg:px-0"
      >
        <p className="mb-3 hidden px-2.5 text-lg font-semibold text-foreground lg:block">
          Settings
        </p>
        <ul className="flex gap-1 lg:flex-col">
          {settingsNav.map(({ title, to }) => (
            <li key={to}>
              <NavLink
                to={to}
                end={to === "/settings"}
                className={({ isActive }) =>
                  cn(
                    "block whitespace-nowrap rounded-lg px-2.5 py-1.5 text-sm transition-colors",
                    isActive
                      ? "bg-secondary font-medium text-foreground"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground",
                  )
                }
              >
                {title}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
      <div className="min-w-0 flex-1">
        <Suspense fallback={<Loading />}>
          <Outlet />
        </Suspense>
      </div>
    </div>
  );
}
