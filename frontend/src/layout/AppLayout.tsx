import { Outlet, useMatches } from "react-router";
import { Toaster } from "../components/Toaster";
import { IconRail } from "./IconRail";
import { MobileNav } from "./MobileNav";
import { Sidebar } from "./Sidebar";

export type NavVariant = "sidebar" | "rail";

/** A route picks the narrow menu with `handle: { nav: "rail" }`. */
export interface RouteHandle {
  nav?: NavVariant;
}

export default function AppLayout() {
  const matches = useMatches();
  const handle = matches[matches.length - 1]?.handle as RouteHandle | undefined;
  const variant: NavVariant = handle?.nav ?? "sidebar";

  return (
    <div className="app-shell">
      <div className="app-frame">
        {variant === "rail" ? <IconRail /> : <Sidebar />}
        <main className="app-main">
          <MobileNav />
          <Outlet />
        </main>
        <Toaster />
      </div>
    </div>
  );
}
