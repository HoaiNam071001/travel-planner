import { Map, MapPin, Sparkles, Route as RouteIcon, type LucideIcon } from "lucide-react";
import { ROUTES } from "./routes";

export interface NavItem {
  to: string;
  /** Khoá trong namespace `navigation` của i18n. */
  labelKey: "plans" | "units" | "items" | "locations";
  icon: LucideIcon;
}

/**
 * 4 điểm đến chính, xếp từ tổng tới chi tiết. Dùng chung cho sidebar (desktop) và thanh
 * nav dưới (mobile) — thêm/bớt trang thì sửa đúng ở đây.
 */
export const NAV_ITEMS: NavItem[] = [
  { to: ROUTES.PLANS, labelKey: "plans", icon: Map },
  { to: ROUTES.UNITS, labelKey: "units", icon: RouteIcon },
  { to: ROUTES.ITEMS, labelKey: "items", icon: Sparkles },
  { to: ROUTES.LOCATIONS, labelKey: "locations", icon: MapPin },
];
