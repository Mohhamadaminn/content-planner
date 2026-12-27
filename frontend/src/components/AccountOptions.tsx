import type { AvatarPreset, HomeView } from "../api/types";
import { Avatar, AVATARS } from "./Avatar";
import "../pages/onboarding.css";

const HOME_OPTIONS: { value: HomeView; title: string; hint: string }[] = [
  { value: "dashboard", title: "داشبورد", hint: "نمای کلی و برنامه‌ی هفته" },
  { value: "board", title: "برد تولید", hint: "کارت‌های در حال ساخت" },
  { value: "ideas", title: "ایده‌ها", hint: "ثبت و بررسی ایده‌ها" },
  { value: "calendar", title: "تقویم", hint: "زمان‌بندی انتشار" },
];

export function HomeViewOptions({ value, onChange }: { value: HomeView; onChange: (value: HomeView) => void }) {
  return (
    <fieldset className="onboarding-options">
      <legend>بعد از ورود، اول کجا باز شود؟</legend>
      <div className="home-view-options">
        {HOME_OPTIONS.map((option) => (
          <label key={option.value} className="home-view-option">
            <input type="radio" name="home_view" checked={value === option.value} onChange={() => onChange(option.value)} />
            <span>
              <strong>{option.title}</strong>
              <small>{option.hint}</small>
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function AvatarOptions({ value, onChange }: { value: AvatarPreset; onChange: (value: AvatarPreset) => void }) {
  return (
    <fieldset className="onboarding-options">
      <legend>آواتار</legend>
      <div className="avatar-options">
        {AVATARS.map((avatar, index) => (
          <label key={avatar} className="avatar-option">
            <input
              type="radio"
              name="avatar"
              aria-label={`آواتار ${(index + 1).toLocaleString("fa-IR")}`}
              checked={value === avatar}
              onChange={() => onChange(avatar)}
            />
            <Avatar avatar={avatar} />
          </label>
        ))}
      </div>
    </fieldset>
  );
}
