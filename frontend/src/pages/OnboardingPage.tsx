import { useState, type FormEvent } from "react";
import { ApiError, describeError } from "../api/errors";
import type { AvatarPreset, HomeView } from "../api/types";
import { useAuth } from "../auth/useAuth";
import { Avatar } from "../components/Avatar";
import "./onboarding.css";

const HOME_OPTIONS: { value: HomeView; title: string; detail: string }[] = [
  { value: "dashboard", title: "داشبورد", detail: "نمای کلی برنامه‌ریزی و آمار" },
  { value: "board", title: "برد تولید", detail: "پیگیری مراحل تولید محتوا" },
  { value: "ideas", title: "ایده‌ها", detail: "ثبت و سازمان‌دهی ایده‌ها" },
  { value: "calendar", title: "تقویم", detail: "مرور زمان‌بندی محتوا" },
];

const AVATAR_OPTIONS: { value: AvatarPreset; title: string }[] = [
  { value: "sun", title: "خورشید" },
  { value: "leaf", title: "برگ" },
  { value: "wave", title: "موج" },
  { value: "star", title: "ستاره" },
  { value: "moon", title: "ماه" },
  { value: "flower", title: "گل" },
];

export default function OnboardingPage() {
  const { user, completeOnboarding } = useAuth();
  const [homeView, setHomeView] = useState<HomeView>(user?.home_view ?? "dashboard");
  const [avatar, setAvatar] = useState<AvatarPreset>(user?.avatar ?? "sun");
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

        <fieldset className="onboarding-options">
          <legend>بعد از ورود کدام صفحه باز شود؟</legend>
          <div className="home-view-options">
            {HOME_OPTIONS.map((option) => (
              <label className="home-view-option" key={option.value}>
                <input
                  type="radio"
                  name="home_view"
                  value={option.value}
                  checked={homeView === option.value}
                  onChange={() => setHomeView(option.value)}
                />
                <span>
                  <strong>{option.title}</strong>
                  <small>{option.detail}</small>
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset className="onboarding-options">
          <legend>آواتر خودت را انتخاب کن</legend>
          <div className="avatar-options">
            {AVATAR_OPTIONS.map((option) => (
              <label className="avatar-option" key={option.value}>
                <input
                  type="radio"
                  name="avatar"
                  value={option.value}
                  checked={avatar === option.value}
                  onChange={() => setAvatar(option.value)}
                />
                <Avatar avatar={option.value} size="md" />
                <span>{option.title}</span>
              </label>
            ))}
          </div>
        </fieldset>

        {error && <p className="form-error" role="alert">{error}</p>}
        <button type="submit" className="button button-primary onboarding-submit" disabled={busy}>
          {busy ? "در حال ذخیره…" : "شروع"}
        </button>
      </form>
    </main>
  );
}
