import type { ComponentType } from "react";
import {
  BoardIcon,
  BulbIcon,
  CalendarIcon,
  FolderIcon,
  HomeIcon,
  SlidersIcon,
  UserIcon,
  type IconProps,
} from "../components/icons";

export interface NavEntry {
  key: string;
  label: string;
  icon: ComponentType<IconProps>;
  /** Entries without a route belong to pages that are not built yet and are shown disabled. */
  to?: string;
}

export const MAIN_NAV: NavEntry[] = [
  { key: "dashboard", label: "داشبورد", icon: HomeIcon, to: "/" },
  { key: "board", label: "برد تولید", icon: BoardIcon, to: "/board" },
  { key: "ideas", label: "ایده‌ها", icon: BulbIcon, to: "/ideas" },
  { key: "calendar", label: "تقویم", icon: CalendarIcon, to: "/calendar" },
  { key: "pillars", label: "دسته‌بندی‌ها", icon: FolderIcon, to: "/categories" },
];

export const ACCOUNT_NAV: NavEntry[] = [
  { key: "profile", label: "پروفایل", icon: UserIcon, to: "/profile" },
  { key: "settings", label: "تنظیمات", icon: SlidersIcon, to: "/settings" },
];
