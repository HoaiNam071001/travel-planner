import { theme, type ThemeConfig } from "antd";
import { semanticThemeColors, type ResolvedTheme } from "../../theme/themeTokens";

export function createAntdTheme(resolvedTheme: ResolvedTheme): ThemeConfig {
  const colors = semanticThemeColors[resolvedTheme];
  const isDark = resolvedTheme === "dark";

  return {
    algorithm: isDark ? theme.darkAlgorithm : theme.defaultAlgorithm,
    token: {
      colorPrimary: colors.primary,
      colorPrimaryHover: colors.primaryHover,
      colorLink: colors.primary,
      colorInfo: colors.info,
      colorSuccess: colors.success,
      colorWarning: colors.warning,
      colorError: colors.danger,
      colorText: colors.textPrimary,
      colorTextSecondary: colors.textSecondary,
      colorTextTertiary: colors.textMuted,
      colorTextQuaternary: colors.textMuted,
      colorTextPlaceholder: colors.textMuted,
      colorBorder: colors.border,
      colorBorderSecondary: colors.border,
      colorBgLayout: colors.background,
      colorBgBase: colors.surface,
      colorBgContainer: colors.surface,
      colorBgElevated: colors.surfaceElevated,
      colorFillQuaternary: colors.surfaceSecondary,
      borderRadius: 12,
      borderRadiusLG: 16,
      borderRadiusSM: 8,
      controlHeight: 38,
      fontSize: 14,
      fontFamily:
        'Inter, ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
      boxShadow: isDark
        ? "0 1px 2px 0 rgb(4 6 26 / 0.4), 0 12px 24px -12px rgb(0 0 0 / 0.55)"
        : "0 1px 2px 0 rgb(19 26 54 / 0.04), 0 8px 20px -12px rgb(49 46 129 / 0.18)",
      boxShadowSecondary: isDark
        ? "0 20px 46px -20px rgb(0 0 0 / 0.75)"
        : "0 8px 18px -6px rgb(19 26 54 / 0.1), 0 32px 64px -24px rgb(49 46 129 / 0.34)",
    },
    components: {
      Button: {
        controlHeight: 38,
        controlHeightSM: 30,
        controlHeightLG: 44,
        fontWeight: 500,
        primaryShadow: `0 2px 8px 0 ${isDark ? "rgb(129 140 248 / 0.35)" : "rgb(99 102 241 / 0.38)"}`,
        defaultShadow: isDark
          ? "0 1px 2px 0 rgb(4 6 26 / 0.4)"
          : "0 1px 2px 0 rgb(19 26 54 / 0.05)",
        defaultBorderColor: colors.border,
        defaultColor: colors.textSecondary,
      },
      Modal: {
        borderRadiusLG: 20,
        titleFontSize: 17,
      },
      Input: {
        paddingBlock: 7,
        activeShadow: `0 0 0 3px ${isDark ? "rgb(129 140 248 / 0.24)" : "rgb(99 102 241 / 0.14)"}`,
      },
      InputNumber: {
        activeShadow: `0 0 0 3px ${isDark ? "rgb(129 140 248 / 0.24)" : "rgb(99 102 241 / 0.14)"}`,
      },
      DatePicker: {
        activeShadow: `0 0 0 3px ${isDark ? "rgb(129 140 248 / 0.24)" : "rgb(99 102 241 / 0.14)"}`,
        cellActiveWithRangeBg: isDark ? "rgb(129 140 248 / 0.22)" : "#EEF2FF",
      },
      Select: {
        optionSelectedBg: isDark ? "rgb(129 140 248 / 0.18)" : "#EEF2FF",
      },
      Segmented: {
        itemSelectedBg: isDark ? "rgb(129 140 248 / 0.2)" : "rgb(255 255 255 / 0.96)",
        trackBg: isDark ? "rgb(7 9 26 / 0.6)" : "rgb(226 231 250 / 0.8)",
        itemColor: colors.textMuted,
        itemSelectedColor: colors.textPrimary,
        borderRadius: 10,
        controlHeight: 36,
      },
      Tabs: {
        inkBarColor: colors.primary,
        itemSelectedColor: colors.textPrimary,
        itemHoverColor: colors.textPrimary,
        itemColor: colors.textMuted,
        horizontalItemGutter: 24,
      },
      Pagination: {
        itemActiveBg: isDark ? "rgb(129 140 248 / 0.18)" : "#EEF2FF",
      },
      Tooltip: {
        colorBgSpotlight: isDark ? "#05061A" : "#171444",
        borderRadius: 8,
      },
      Progress: {
        defaultColor: colors.primary,
        remainingColor: colors.border,
      },
      Dropdown: {
        borderRadiusLG: 14,
      },
      Empty: {
        colorTextDescription: colors.textMuted,
      },
    },
  };
}
