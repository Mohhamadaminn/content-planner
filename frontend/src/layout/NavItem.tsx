import { NavLink } from "react-router";
import type { NavEntry } from "./navItems";

/** `compact` is for the icon rail: the label stays available to screen readers. */
export function NavItem({ entry, compact = false }: { entry: NavEntry; compact?: boolean }) {
  const Icon = entry.icon;
  const content = (
    <>
      <Icon />
      <span className="nav-label">{entry.label}</span>
    </>
  );

  if (entry.to) {
    return (
      <NavLink
        to={entry.to}
        end
        className={({ isActive }) => (isActive ? "nav-item is-active" : "nav-item")}
        aria-label={compact ? entry.label : undefined}
        title={compact ? entry.label : undefined}
      >
        {content}
      </NavLink>
    );
  }

  return (
    <button
      type="button"
      className="nav-item"
      disabled
      aria-label={compact ? entry.label : undefined}
      title="به‌زودی"
    >
      {content}
    </button>
  );
}
