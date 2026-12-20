import { BrandMark } from "../components/BrandMark";
import { PlusIcon } from "../components/icons";
import { NavItem } from "./NavItem";
import { MAIN_NAV } from "./navItems";

/** The narrow menu for pages that need the whole width, like the board. */
export function IconRail() {
  return (
    <aside className="rail">
      <BrandMark />
      <nav className="nav-group" aria-label="منوی اصلی">
        {MAIN_NAV.map((entry) => (
          <NavItem key={entry.key} entry={entry} compact />
        ))}
      </nav>
      <button
        type="button"
        className="button button-primary rail-add"
        disabled
        aria-label="محتوای جدید"
        title="به‌زودی"
      >
        <PlusIcon size={24} />
      </button>
    </aside>
  );
}
