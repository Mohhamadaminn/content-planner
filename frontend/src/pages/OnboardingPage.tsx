import { useState, type FormEvent } from "react";
import { ApiError, describeError } from "../api/errors";
import type { AvatarPreset, HomeView } from "../api/types";
import { useAuth } from "../auth/useAuth";
import { AvatarOptions, HomeViewOptions } from "../components/AccountOptions";
import "./onboarding.css";

export default function OnboardingPage() {
  const { user, completeOnboarding } = useAuth();
  const [homeView, setHomeView] = useState<HomeView>(user?.home_view ?? "dashboard");
  const [avatar, setAvatar] = useState<AvatarPreset>(user?.avatar ?? "female-1");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      await completeOnboarding(homeView, avatar);
    } catch (caught) {
      setError(
        caught instanceof ApiError && caught.status === 400
          ? "یکی از گزینه‌ها معتبر نیست. دوباره انتخاب کن."
          : describeError(caught),
      );
      setBusy(false);
    }
  }

  return (
    <main className="onboarding-page">
      <form className="onboarding-card" onSubmit={(event) => void submit(event)}>
        <p className="onboarding-step">یک قدم مانده</p>
        <h1>فضای کارت را آماده کن</h1>
        <p className="onboarding-intro">صفحه‌ی شروع و آواتارت را انتخاب کن تا وارد برنامه شوی.</p>

        <HomeViewOptions value={homeView} onChange={setHomeView} />
        <AvatarOptions value={avatar} onChange={setAvatar} />

        {error && <p className="form-error" role="alert">{error}</p>}
        <button type="submit" className="button button-primary onboarding-submit" disabled={busy}>
          {busy ? "در حال ذخیره…" : "شروع"}
        </button>
      </form>
    </main>
  );
}
