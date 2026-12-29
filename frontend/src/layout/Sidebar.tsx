import { Link, useLocation } from "react-router";
import { confirmLogout } from "../auth/confirmLogout";
import { useAuth } from "../auth/useAuth";
import { BrandMark } from "../components/BrandMark";
import { LogoutIcon } from "../components/icons";
import { NavItem } from "./NavItem";
import { ACCOUNT_NAV, MAIN_NAV } from "./navItems";

export function Sidebar() {
  const { logout } = useAuth();
  // The ideas page has its own create button.
  const onIdeasPage = useLocation().pathname === "/ideas";

  return (
    <aside className="sidebar">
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
        <button type="button" className="nav-item" onClick={() => void confirmLogout(logout)}>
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
