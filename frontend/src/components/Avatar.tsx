import type { AvatarPreset } from "../api/types";

function AvatarMark({ avatar }: { avatar: AvatarPreset }) {
  if (avatar === "sun") {
    return <><circle cx="12" cy="12" r="4" /><path d="M12 2v3M12 19v3M4.93 4.93l2.12 2.12m9.9 9.9 2.12 2.12M2 12h3m14 0h3M4.93 19.07l2.12-2.12m9.9-9.9 2.12-2.12" /></>;
  }
  if (avatar === "leaf") return <><path d="M20 4c-9 0-15 3-15 10a6 6 0 0 0 6 6c7 0 10-6 9-16Z" /><path d="M5 19c3-4 6-6 11-9" /></>;
  if (avatar === "wave") return <path d="M3 9c3 0 3-3 6-3s3 3 6 3 3-3 6-3M3 15c3 0 3-3 6-3s3 3 6 3 3-3 6-3" />;
  if (avatar === "star") return <path d="m12 2 2.8 6.2L22 9l-5.3 4.5 1.6 7L12 16.8 5.7 20.5l1.6-7L2 9l7.2-.8L12 2Z" />;
  if (avatar === "moon") return <path d="M20.5 15.5A8.5 8.5 0 0 1 8.5 3.5a8.6 8.6 0 1 0 12 12Z" />;
  return <><circle cx="12" cy="12" r="2.3" /><circle cx="12" cy="5.5" r="2.3" /><circle cx="17.6" cy="8.2" r="2.3" /><circle cx="17.6" cy="14.8" r="2.3" /><circle cx="12" cy="18.5" r="2.3" /><circle cx="6.4" cy="14.8" r="2.3" /><circle cx="6.4" cy="8.2" r="2.3" /></>;
}

export function Avatar({
  avatar = "sun",
  size,
}: {
  avatar?: AvatarPreset;
  size: "sm" | "md" | "lg";
}) {
  return (
    <span className={`avatar avatar-${size}`} data-avatar={avatar} aria-hidden="true">
      <svg className="avatar-mark" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <AvatarMark avatar={avatar} />
      </svg>
    </span>
  );
}
