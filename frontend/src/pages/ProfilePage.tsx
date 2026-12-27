import { useState, type FormEvent } from "react";
import type { User } from "../api/client";
import { useAuth } from "../auth/useAuth";
import { AvatarOptions } from "../components/AccountOptions";
import { useProfileSave } from "./useProfileSave";
import "./account.css";

export default function ProfilePage() {
  const { user } = useAuth();
  return user ? <ProfileForm user={user} /> : null;
}

function ProfileForm({ user }: { user: User }) {
  const [name, setName] = useState(user.full_name);
  const [instagram, setInstagram] = useState(user.instagram_username);
  const [avatar, setAvatar] = useState(user.avatar);
  const { save, error, busy } = useProfileSave();

  // Only changed fields are sent, so another tab's edits are not overwritten.
  const changes = {
    ...(name.trim() !== user.full_name && { full_name: name.trim() }),
    ...(instagram.trim() !== user.instagram_username && { instagram_username: instagram.trim() }),
    ...(avatar !== user.avatar && { avatar }),
  };

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void save(changes);
  }

  return (
    <div className="account-page">
      <h1>پروفایل</h1>
      <form className="onboarding-card account-card" onSubmit={submit}>
        <AvatarOptions value={avatar} onChange={setAvatar} />
        <label className="account-field">
          نام
          <input value={name} onChange={(event) => setName(event.target.value)} maxLength={150} required dir="auto" />
        </label>
        <label className="account-field">
          آیدی اینستاگرام
          <input value={instagram} onChange={(event) => setInstagram(event.target.value)} maxLength={30} dir="ltr" />
        </label>
        <label className="account-field">
          ایمیل (قابل تغییر نیست)
          <input value={user.email} readOnly dir="ltr" />
        </label>
        {error && <p className="form-error" role="alert">{error}</p>}
        <button
          type="submit"
          className="button button-primary onboarding-submit"
          disabled={busy || !name.trim() || Object.keys(changes).length === 0}
        >
          {busy ? "در حال ذخیره…" : "ذخیره‌ی تغییرات"}
        </button>
      </form>
    </div>
  );
}
