/**
 * Admin Design System Tokens - Apple Design System
 * Strictly scoped to the Admin UI
 */

export const ADMIN_TOKENS = {
  colors: {
    canvas: "#f5f5f7",
    rail: "#f5f5f7",
    surface: "#ffffff",
    surface2: "#ffffff",
    surfaceHover: "#f5f5f7",
    elevated: "#ffffff",
    border: "#d2d2d7",
    borderStrong: "#86868b",
    borderHover: "#86868b",
    accent: "#0071e3",
    primary: "#0071e3",
    primaryHover: "#0066cc",
    textPrimary: "#1d1d1f",
    textMuted: "#6e6e73",
    success: "#34c759",
    danger: "#ff3b30",
    warning: "#ff9500",
    info: "#0071e3",
  },
  radii: {
    card: "18px",
    input: "8px",
    select: "8px",
    innerPanel: "12px",
    item: "8px",
    button: "8px",
    badge: "980px",
    pill: "980px",
  },
  spacing: {
    sidebar: "260px",
    sidebarCollapsed: "72px",
    topbar: "52px",
    contentGutter: "24px",
  },
  typography: {
    scale: [11, 12, 13, 14, 15, 17, 20, 24, 28, 34],
  },
} as const;
