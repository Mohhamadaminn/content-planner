import { Navigate, Outlet, useLocation } from "react-router";
import type { HomeView } from "../api/types";
import { useAuth } from "./useAuth";
import { FullPageMessage } from "../components/FullPageMessage";

/** Routes that need a logged-in user. */
export function RequireAuth() {
  const { status, user, retry } = useAuth();
  const location = useLocation();

  if (status === "loading") return <FullPageMessage mood="working" text="در حال بارگذاری…" />;
  if (status === "error") {
    return (
      <FullPageMessage mood="confused" text="ارتباط با سرور برقرار نشد.">
        <button type="button" className="button" onClick={retry}>
          تلاش دوباره
        </button>
      </FullPageMessage>
    );
  }
  if (status === "anonymous") return <Navigate to="/login" replace />;
  if (user && !user.onboarding_completed && location.pathname !== "/onboarding") {
    return <Navigate to="/onboarding" replace />;
  }
  if (user?.onboarding_completed && location.pathname === "/onboarding") {
    return <Navigate to={homePath(user.home_view)} replace />;
  }
  return <Outlet />;
}

/** Login and register pages: logged-in users go to the home page. */
export function PublicOnly() {
  const { status, user, retry } = useAuth();

  if (status === "loading") return <FullPageMessage mood="working" text="در حال بارگذاری…" />;
  if (status === "error") {
    return (
      <FullPageMessage mood="confused" text="ارتباط با سرور برقرار نشد.">
        <button type="button" className="button" onClick={retry}>
          تلاش دوباره
        </button>
      </FullPageMessage>
    );
  }
  if (status === "authenticated") {
    return (
      <Navigate
        to={user?.onboarding_completed ? homePath(user.home_view) : "/onboarding"}
        replace
      />
    );
  }
  return <Outlet />;
}

function homePath(homeView: HomeView): string {
  const paths: Record<HomeView, string> = {
    dashboard: "/",
    board: "/board",
    ideas: "/ideas",
    calendar: "/calendar",
  };
  return paths[homeView] ?? "/";
}
