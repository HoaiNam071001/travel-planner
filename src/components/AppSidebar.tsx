import { NavLink } from "react-router-dom";
import { useTranslation } from "../i18n/useAppTranslation";
import { NAV_ITEMS } from "../shared/constants/nav";

/**
 * Sidebar chỉ dành cho desktop (>= xl). Màn nhỏ hơn dùng `BottomNav` — đừng bỏ 1 trong 2,
 * không thì có khổ máy không còn cách nào chuyển trang.
 */
export default function AppSidebar({ collapsed = false }: { collapsed?: boolean }) {
  const { t } = useTranslation(["common", "navigation"]);

  return (
    <aside
      className={`relative hidden shrink-0 border-r border-border/50 bg-surface-elevated/70 backdrop-blur-xl transition-[width] duration-300 xl:flex xl:flex-col ${
        collapsed ? "w-[92px]" : "w-[264px]"
      }`}
    >
      <div className="flex h-full flex-col px-3 py-4">
        <div className="gradient-brand shine relative overflow-hidden rounded-2xl p-3.5 text-white shadow-card">
          <div aria-hidden className="hero-grid absolute inset-0 opacity-70" />
          <div className={`relative flex items-center ${collapsed ? "justify-center" : "gap-3"}`}>
            <img
              src="/logo.svg"
              alt=""
              className="h-10 w-10 shrink-0 rounded-xl bg-white/20 p-1.5 shadow-xs"
            />
            {!collapsed && (
              <div className="min-w-0">
                <p className="truncate font-display text-[0.95rem] font-bold">{t("common:appName")}</p>
                <p className="truncate text-xs text-white/80">{t("common:shell.workspaceTagline")}</p>
              </div>
            )}
          </div>
        </div>

        <nav aria-label={t("common:shell.navigation")} className="mt-6 space-y-1">
          {!collapsed && (
            <p className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-[0.22em] text-text-muted">
              {t("common:shell.workspace")}
            </p>
          )}
          {NAV_ITEMS.map(({ to, labelKey, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              title={collapsed ? t(`navigation:${labelKey}`) : undefined}
              className={({ isActive }) =>
                `group pressable relative flex items-center overflow-hidden rounded-xl py-2.5 text-sm font-medium transition-all duration-200 ${
                  isActive
                    ? "gradient-brand-soft text-primary shadow-xs"
                    : "text-text-secondary hover:bg-surface-secondary/80 hover:text-text-primary"
                } ${collapsed ? "justify-center px-2" : "gap-2 px-3"}`
              }
            >
              {({ isActive }) => (
                <>
                  {isActive && (
                    <span
                      aria-hidden
                      className="gradient-brand absolute inset-y-2 left-0 w-1 rounded-r-full"
                    />
                  )}
                  <span
                    className={`relative flex h-9 w-9 shrink-0 items-center justify-center rounded-lg transition ${
                      isActive ? "text-primary" : "text-text-muted group-hover:text-primary"
                    }`}
                  >
                    <Icon className="h-4.5 w-4.5" />
                  </span>
                  {!collapsed && (
                    <span className="min-w-0 flex-1 truncate text-[0.95rem]">
                      {t(`navigation:${labelKey}`)}
                    </span>
                  )}
                </>
              )}
            </NavLink>
          ))}
        </nav>
      </div>
    </aside>
  );
}
