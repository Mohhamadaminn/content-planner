import { useState, type FormEvent } from "react";
import type { User } from "../api/client";
import { useAuth } from "../auth/useAuth";
import { HomeViewOptions } from "../components/AccountOptions";
import { useProfileSave } from "./useProfileSave";
import "./account.css";

export default function SettingsPage() {
  const { user } = useAuth();
  return user ? <SettingsForm user={user} /> : null;
}

function SettingsForm({ user }: { user: User }) {
  const [homeView, setHomeView] = useState(user.home_view);
  const { save, error, busy } = useProfileSave();

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void save({ home_view: homeView });
  }

  return (
    <div className="account-page">
      <h1>تنظیمات</h1>
      <form className="onboarding-card account-card" onSubmit={submit}>
        <HomeViewOptions value={homeView} onChange={setHomeView} />
        {error && <p className="form-error" role="alert">{error}</p>}
        <button type="submit" className="button button-primary onboarding-submit" disabled={busy || homeView === user.home_view}>
          {busy ? "در حال ذخیره…" : "ذخیره‌ی تغییرات"}
        </button>
      </form>
    </div>
  );
}
