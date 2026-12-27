import { useState } from "react";
import { Link, useLocation } from "react-router";
import { useAuth } from "../auth/useAuth";
import { BrandMark } from "../components/BrandMark";
import { LogoutIcon } from "../components/icons";
import { NavItem } from "./NavItem";
import { ACCOUNT_NAV, MAIN_NAV } from "./navItems";

export function Sidebar() {
  const { logout } = useAuth();
  // The ideas page has its own create button.
  const { pathname } = useLocation();
  const onIdeasPage = pathname === "/ideas";
  // Phones only: remembering the page where the menu was opened closes it after navigation.
  const [openedOn, setOpenedOn] = useState<string | null>(null);
  const open = openedOn === pathname;

  return (
    <aside className={open ? "sidebar is-open" : "sidebar"}>
      <button
        type="button"
        className="sidebar-toggle"
        aria-expanded={open}
        onClick={() => setOpenedOn(open ? null : pathname)}
      >
        {open ? "بستن منو" : "☰ منو"}
      </button>
      <div className="sidebar-brand">
        <BrandMark />
        <span>نام برنامه</span>
      </div>

      <nav className="nav-group" aria-label="منوی اصلی">
        <p className="nav-heading" aria-hidden="true">
          منوی اصلی
        </p>
        {MAIN_NAV.map((entry) => (
          <NavItem key={entry.key} entry={entry} />
        ))}
      </nav>

      <nav className="nav-group" aria-label="حساب">
        <p className="nav-heading" aria-hidden="true">
          حساب
        </p>
        {ACCOUNT_NAV.map((entry) => (
          <NavItem key={entry.key} entry={entry} />
        ))}
        <button type="button" className="nav-item" onClick={() => void logout()}>
          <LogoutIcon />
          <span className="nav-label">خروج</span>
        </button>
      </nav>

      {!onIdeasPage && (
        <div className="idea-promo">
          <p>ایده‌ای به ذهنت رسید؟</p>
          <Link to="/ideas?new=1" className="button button-primary">
            ثبت ایده
          </Link>
        </div>
      )}
    </aside>
  );
}
