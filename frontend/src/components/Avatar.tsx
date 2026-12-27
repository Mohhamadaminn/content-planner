import type { AvatarPreset } from "../api/types";

const images = import.meta.glob<string>("../assets/avatars/*.svg", { eager: true, query: "?url", import: "default" });

export const AVATARS: AvatarPreset[] = ["female", "male"].flatMap((group) =>
  [1, 2, 3, 4, 5, 6].map((n) => `${group}-${n}` as AvatarPreset),
);

export function Avatar({ avatar, size = "md" }: { avatar: AvatarPreset; size?: "sm" | "md" | "lg" }) {
  // An unknown value (e.g. an older server) still shows a picture.
  const source = images[`../assets/avatars/${avatar}.svg`] ?? images["../assets/avatars/female-1.svg"];
  return (
    <span className={`avatar avatar-${size}`}>
      <img src={source} alt="" />
    </span>
  );
}
