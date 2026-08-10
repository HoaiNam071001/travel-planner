import { Dropdown, type MenuProps } from "antd";
import { Home, LogOut, PanelLeftClose, PanelLeftOpen, User } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useTranslation } from "../i18n/useAppTranslation";
import { ROUTES } from "../shared/constants/routes";
import ThemeSwitcher from "../shared/components/ThemeSwitcher";
import LanguageSwitcher from "../shared/components/LanguageSwitcher";

export default function Header({
  sidebarCollapsed,
  onToggleSidebar,
}: {
  sidebarCollapsed: boolean;
  onToggleSidebar: () => void;
}) {
  const navigate = useNavigate();
  const { t } = useTranslation(["common", "navigation"]);
  const { user, signOut } = useAuth();
  const metadata = user?.user_metadata as { full_name?: string; avatar_url?: string } | undefined;
  const name = metadata?.full_name ?? user?.email ?? t("common:userFallback");
  const avatar = metadata?.avatar_url;

  const menuItems: MenuProps["items"] = [
    {
      key: "user",
      disabled: true,
      label: (
        <div className="min-w-[190px] py-1">
          <p className="truncate text-sm font-medium text-text-primary">{name}</p>
          <p className="truncate text-xs text-text-muted">{user?.email}</p>
        </div>
      ),
    },
    { type: "divider" },
    {
      key: "home",
      icon: <Home className="h-4 w-4" />,
      label: t("common:actions.goHome"),
      onClick: () => navigate(ROUTES.HOME),
    },
    {
      key: "signout",
      danger: true,
      icon: <LogOut className="h-4 w-4" />,
      label: t("common:actions.signOut"),
      onClick: () => void signOut(),
    },
  ];

  return (
    <header className="sticky top-0 z-40 pt-[env(safe-area-inset-top)]">
      <div className="px-3 pt-3 sm:px-6 xl:px-7">
        <div className="glass flex h-16 items-center justify-between gap-2 rounded-2xl px-2.5 shadow-xs sm:gap-4 sm:px-4">
          <div className="flex min-w-0 items-center gap-1 sm:gap-2">
            <button
              type="button"
              onClick={onToggleSidebar}
              className="pressable hidden rounded-xl p-2.5 text-text-muted transition hover:bg-surface-secondary hover:text-text-primary xl:inline-flex"
              aria-label={sidebarCollapsed ? t("common:shell.openMenu") : t("common:shell.closeMenu")}
              title={sidebarCollapsed ? t("common:shell.openMenu") : t("common:shell.closeMenu")}
            >
              {sidebarCollapsed ? (
                <PanelLeftOpen className="h-4 w-4" />
              ) : (
                <PanelLeftClose className="h-4 w-4" />
              )}
            </button>

            {/* Dưới xl không có sidebar -> logo phải nằm ở đây, không thì mất hẳn thương hiệu. */}
            <button
              type="button"
              onClick={() => navigate(ROUTES.PLANS)}
              className="pressable flex min-w-0 items-center gap-2 rounded-xl px-1.5 py-2 transition hover:bg-surface-secondary xl:hidden"
            >
              <img src="/logo.svg" alt="" className="h-8 w-8 shrink-0" />
              <span className="truncate font-display text-[15px] font-bold tracking-tight text-text-primary">
                {t("common:appName")}
              </span>
            </button>

            <button
              type="button"
              onClick={() => navigate(ROUTES.HOME)}
              className="pressable hidden items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium text-text-secondary transition hover:bg-surface-secondary hover:text-text-primary xl:inline-flex"
            >
              <Home className="h-4 w-4 text-primary" />
              <span>{t("common:actions.goHome")}</span>
            </button>
          </div>

          <div className="flex shrink-0 items-center gap-1 sm:gap-2">
            <ThemeSwitcher />
            <LanguageSwitcher />

            <Dropdown trigger={["click"]} placement="bottomRight" menu={{ items: menuItems }}>
              <button
                type="button"
                className="pressable group inline-flex items-center gap-2.5 rounded-xl p-1.5 transition hover:bg-surface-secondary sm:px-2.5 sm:py-2"
                aria-label={t("navigation:account")}
              >
                {avatar ? (
                  <img
                    src={avatar}
                    alt=""
                    className="h-9 w-9 rounded-xl object-cover ring-1 ring-border/60"
                  />
                ) : (
                  <span className="gradient-brand flex h-9 w-9 items-center justify-center rounded-xl text-white shadow-xs">
                    <User className="h-4 w-4" />
                  </span>
                )}
                <span className="hidden min-w-0 text-left lg:block">
                  <span className="block max-w-[150px] truncate text-sm font-medium text-text-primary">
                    {name}
                  </span>
                  <span className="block max-w-[170px] truncate text-xs text-text-muted">
                    {user?.email}
                  </span>
                </span>
              </button>
            </Dropdown>
          </div>
        </div>
      </div>
    </header>
  );
}
