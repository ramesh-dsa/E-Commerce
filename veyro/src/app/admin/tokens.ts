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
    canvas: "#FAFAF9",
    rail: "#FFFFFF",
    sidebar: "#FAFAF9",
    surface: "#FFFFFF",
    surface2: "#F5F5F4",
    surfaceHover: "#F0EFED",
    elevated: "#FFFFFF",
    border: "rgba(17, 17, 17, 0.08)",
    borderStrong: "rgba(17, 17, 17, 0.16)",
    borderHover: "rgba(17, 17, 17, 0.24)",
    accent: "#FCD017",
    accentHover: "#E5BC05",
    accentInk: "#111111",
    accentSoft: "rgba(252, 208, 23, 0.16)",
    primary: "#111111",
    primaryHover: "#262626",
    textPrimary: "#111111",
    textMuted: "#78716C",
    textFaint: "#717176",
    success: "#15803D",
    danger: "#DC2626",
    warning: "#B45309",
    info: "#111111",
    successSoft: "rgba(21, 128, 61, 0.10)",
    dangerSoft: "rgba(220, 38, 38, 0.10)",
    warningSoft: "rgba(180, 83, 9, 0.12)",
    infoSoft: "rgba(17, 17, 17, 0.06)",
    onPrimary: "#FFFFFF",
    onAccent: "#111111",
  },
  radii: {
    card: "12px",
    input: "8px",
    select: "8px",
    innerPanel: "8px",
    item: "8px",
    button: "8px",
    badge: "9999px",
  },
  shadows: {
    card: "0 1px 2px rgba(17, 17, 17, 0.04)",
    popover: "0 12px 32px -8px rgba(17, 17, 17, 0.18)",
    focus: "0 0 0 2px #111111, 0 0 0 4px rgba(252, 208, 23, 0.40)",
  },
  layout: {
    rowHeight: 44,
    compactRowHeight: 36,
    controlHeight: 36,
    sidebarExpanded: 240,
    sidebarCollapsed: 68,
    pagePadding: 24,
  },
  chartPalette: ["#111111", "#78716C", "#FCD017", "#D6D3D1", "#0C0C0E"],
  statusPalette: {
    success: "#15803D",
    danger: "#DC2626",
    warning: "#B45309",
    info: "#111111",
  },
} as const;
