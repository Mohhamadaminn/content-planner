import { useAuth } from "../auth/useAuth";

// Temporary page: shows that the session works. The real dashboard comes later.
export default function HomePage() {
  const { user, logout } = useAuth();

  return (
    <main className="center-page">
      <div className="auth-card">
        <h1>سلام، {user?.full_name}</h1>
        <p className="auth-subtitle" dir="ltr">
          {user?.email}
        </p>
        <button type="button" className="button" onClick={() => void logout()}>
          خروج
        </button>
      </div>
    </main>
  );
}
