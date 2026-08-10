import { NavLink } from "react-router-dom";
import { useTranslation } from "../i18n/useAppTranslation";
import { NAV_ITEMS } from "../shared/constants/nav";

/**
 * Thanh điều hướng dưới đáy cho mobile/tablet (< xl) — sidebar chỉ hiện từ xl trở lên,
 * không có thanh này thì màn hình nhỏ hoàn toàn không có cách chuyển trang.
 * Đặt dưới đáy cho vừa tầm ngón cái, cộng thêm vùng an toàn của iPhone.
 */
export default function BottomNav() {
  const { t } = useTranslation(["navigation", "common"]);

  return (
    <nav
      aria-label={t("common:shell.navigation")}
      className="glass fixed inset-x-0 bottom-0 z-50 border-x-0 border-b-0 pb-[env(safe-area-inset-bottom)] shadow-pop xl:hidden"
    >
      <ul className="mx-auto flex max-w-lg items-stretch">
        {NAV_ITEMS.map(({ to, labelKey, icon: Icon }) => (
          <li key={to} className="flex-1">
            <NavLink
              to={to}
              className={({ isActive }) =>
                `pressable relative flex h-16 flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors ${
                  isActive ? "text-primary" : "text-text-muted"
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <span
                    className={`flex h-8 w-12 items-center justify-center rounded-full transition-all duration-200 ${
                      isActive ? "gradient-brand-soft text-primary" : "text-text-muted"
                    }`}
                  >
                    <Icon className="h-5 w-5" />
                  </span>
                  <span className="max-w-full truncate px-1">{t(`navigation:${labelKey}`)}</span>
                </>
              )}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
