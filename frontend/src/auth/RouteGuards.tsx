import { Navigate, Outlet } from "react-router";
import { useAuth } from "./useAuth";
import { FullPageMessage } from "../components/FullPageMessage";

/** Routes that need a logged-in user. */
export function RequireAuth() {
  const { status, retry } = useAuth();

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
  return <Outlet />;
}

/** Login and register pages: logged-in users go to the home page. */
export function PublicOnly() {
  const { status, retry } = useAuth();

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
  if (status === "authenticated") return <Navigate to="/" replace />;
  return <Outlet />;
}
