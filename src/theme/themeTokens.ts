export const THEME_STORAGE_KEY = "travel-planner-theme";

export const THEME_MODES = ["light", "dark", "system"] as const;

export type ThemeMode = (typeof THEME_MODES)[number];
export type ResolvedTheme = Exclude<ThemeMode, "system">;

export interface SemanticThemeColors {
  background: string;
  surface: string;
  surfaceSecondary: string;
  surfaceElevated: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  border: string;
  borderHover: string;
  primary: string;
  primaryHover: string;
  success: string;
  warning: string;
  danger: string;
  info: string;
}

/**
 * Bản sao JS của các biến màu trong `src/index.css` — antd không đọc được biến CSS nên
 * theme token phải khai báo lại bằng hex. **Sửa 1 bên thì phải sửa bên kia.**
 */
export const semanticThemeColors: Record<ResolvedTheme, SemanticThemeColors> = {
  light: {
    background: "#F7F8FF",
    surface: "#FFFFFF",
    surfaceSecondary: "#EEF1FD",
    surfaceElevated: "#FFFFFF",
    textPrimary: "#131A36",
    textSecondary: "#4A5578",
    textMuted: "#77809E",
    border: "#DDE2F2",
    borderHover: "#BDC5E4",
    primary: "#6366F1",
    primaryHover: "#4F46E5",
    success: "#10B981",
    warning: "#F59E0B",
    danger: "#F43F5E",
    info: "#0EA5E9",
  },
  dark: {
    background: "#07091A",
    surface: "#111533",
    surfaceSecondary: "#181D44",
    surfaceElevated: "#1C2250",
    textPrimary: "#E8EBFA",
    textSecondary: "#C3CBE6",
    textMuted: "#8F9AC0",
    border: "#333C7A",
    borderHover: "#4E59A5",
    primary: "#818CF8",
    primaryHover: "#A5B4FC",
    success: "#34D399",
    warning: "#FBBF24",
    danger: "#FB7185",
    info: "#38BDF8",
  },
};

export const themeMetaColor: Record<ResolvedTheme, string> = {
  light: semanticThemeColors.light.background,
  dark: semanticThemeColors.dark.background,
};

export function isThemeMode(value: string | null | undefined): value is ThemeMode {
  return Boolean(value && THEME_MODES.includes(value as ThemeMode));
}

export function getSystemTheme(): ResolvedTheme {
  if (typeof window === "undefined") return "light";
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

export function resolveTheme(mode: ThemeMode): ResolvedTheme {
  return mode === "system" ? getSystemTheme() : mode;
}
