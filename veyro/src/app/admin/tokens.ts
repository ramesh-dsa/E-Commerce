/**
 * Admin Design System Tokens
 * Strictly scoped to the Admin UI.
 *
 * Light neutral canvas + single gold accent.
 * Any change here must be mirrored in the `.admin-theme` block of globals.css,
 * which is the source of truth at runtime.
 */

export const ADMIN_TOKENS = {
  colors: {
    canvas: "#F5F5F7",
    rail: "#FFFFFF",
    sidebar: "#F5F5F7",
    surface: "#FFFFFF",
    surface2: "#F5F5F7",
    surfaceHover: "#E8E8ED",
    elevated: "#FFFFFF",
    border: "#D2D2D7",
    borderStrong: "#D2D2D7",
    borderHover: "#86868B",
    accent: "#0071E3",
    accentHover: "#0066CC",
    accentInk: "#0066CC",
    accentSoft: "rgba(0, 113, 227, 0.10)",
    primary: "#0071E3",
    primaryHover: "#0066CC",
    textPrimary: "#1D1D1F",
    textMuted: "#6E6E73",
    textFaint: "#86868B",
    success: "#248A3D",
    danger: "#D70015",
    warning: "#B25000",
    info: "#0071E3",
    successSoft: "rgba(52, 199, 89, 0.12)",
    dangerSoft: "rgba(255, 59, 48, 0.12)",
    warningSoft: "rgba(255, 149, 0, 0.14)",
    infoSoft: "rgba(0, 113, 227, 0.10)",
    onPrimary: "#FFFFFF",
    onAccent: "#FFFFFF",
  },
  radii: {
    card: "18px",
    input: "8px",
    select: "8px",
    innerPanel: "8px",
    item: "8px",
    button: "8px",
    badge: "9999px",
  },
  shadows: {
    card: "0 1px 2px rgba(0, 0, 0, 0.04)",
    popover: "0 12px 32px -8px rgba(0, 0, 0, 0.18)",
    focus: "0 0 0 3px rgba(0, 113, 227, 0.28)",
  },
  layout: {
    rowHeight: 48,
    compactRowHeight: 36,
    controlHeight: 36,
    sidebarExpanded: 260,
    sidebarCollapsed: 72,
    pagePadding: 24,
  },
  chartPalette: ["#0071E3", "#5AC8FA", "#86868B", "#D2D2D7", "#0066CC"],
  statusPalette: {
    success: "#248A3D",
    danger: "#D70015",
    warning: "#B25000",
    info: "#0071E3",
  },
} as const;
