import { initials } from "../lib/format";

/** A placeholder until users can pick an avatar. */
export function Avatar({ name, size }: { name: string; size: "sm" | "md" | "lg" }) {
  return (
    <span className={`avatar avatar-${size}`} aria-hidden="true">
      {initials(name)}
    </span>
  );
}
