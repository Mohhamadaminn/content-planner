import { Link } from "react-router";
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
      <Link to="/board?new=1" className="button button-primary rail-add" aria-label="محتوای جدید" title="محتوای جدید">
        <PlusIcon size={24} />
      </Link>
    </aside>
  );
}
