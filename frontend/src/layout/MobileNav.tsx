import { useState } from "react";
import { Link, NavLink, useLocation } from "react-router";
import { confirmLogout } from "../auth/confirmLogout";
import { useAuth } from "../auth/useAuth";
import { Avatar } from "../components/Avatar";
import { Reveal } from "../components/Reveal";
import "./mobileNav.css";
import "./mobilePages.css";

const TABS = [
  { to: "/", label: "امروز" },
  { to: "/ideas", label: "ایده‌ها" },
  { to: "/board", label: "برد" },
  { to: "/calendar", label: "تقویم" },
];

const MENU = [
  { to: "/categories", label: "دسته‌بندی‌ها" },
  { to: "/profile", label: "پروفایل" },
  { to: "/settings", label: "تنظیمات" },
];

export function MobileNav() {
  const { user, logout } = useAuth();
  const { pathname } = useLocation();
  // Remembering where the menu was opened closes it after navigation.
  const [openedOn, setOpenedOn] = useState<string | null>(null);
  const open = openedOn === pathname;

  return (
    <>
      <div className="mobile-top">
        <button
          type="button"
          className="mobile-account"
          aria-label="حساب من"
          aria-expanded={open}
          onClick={() => setOpenedOn(open ? null : pathname)}
        >
          <Avatar avatar={user?.avatar ?? "female-1"} size="sm" />
        </button>
        <Reveal open={open} variant="pop">
          <nav className="mobile-menu" aria-label="حساب">
            {MENU.map((item) => (
              <Link key={item.to} to={item.to} onClick={() => setOpenedOn(null)}>
                {item.label}
              </Link>
            ))}
            <button type="button" onClick={() => void confirmLogout(logout)}>
              خروج
            </button>
          </nav>
        </Reveal>
      </div>
      <nav className="mobile-tabs" aria-label="منوی اصلی">
        {TABS.map((tab) => (
          <NavLink key={tab.to} to={tab.to} end={tab.to === "/"}>
            {tab.label}
          </NavLink>
        ))}
        <Link to="/ideas?new=1" className="mobile-add" aria-label="ثبت ایده">
          +
        </Link>
      </nav>
    </>
  );
}
