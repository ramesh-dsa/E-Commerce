/**
 * Admin Dedicated SaaS Design System Tokens
 * Strictly scoped to the Admin Operations Suite.
 *
 * Luminous cool canvas + pure white elevated cards + Royal Indigo accent system.
 * Any change here is mirrored in the `.admin-theme` block of globals.css,
 * which is the runtime source of truth.
 */

export const ADMIN_TOKENS = {
  colors: {
    canvas: "#F8F9FC",
    rail: "#FFFFFF",
    sidebar: "#FFFFFF",
    surface: "#FFFFFF",
    surface2: "#F1F3F9",
    surfaceHover: "#EEF2F6",
    elevated: "#FFFFFF",
    border: "rgba(15, 23, 42, 0.06)",
    borderStrong: "rgba(15, 23, 42, 0.10)",
    borderHover: "#94A3B8",
    accent: "#3B5BFD",
    accentHover: "#2845E0",
    accentInk: "#3B5BFD",
    accentSoft: "rgba(59, 91, 253, 0.08)",
    primary: "#3B5BFD",
    primaryHover: "#2845E0",
    textPrimary: "#0F172A",
    textMuted: "#64748B",
    textFaint: "#94A3B8",
    success: "#10B981",
    danger: "#EF4444",
    warning: "#F59E0B",
    info: "#3B5BFD",
    successSoft: "rgba(16, 185, 129, 0.10)",
    dangerSoft: "rgba(239, 68, 68, 0.10)",
    warningSoft: "rgba(245, 158, 11, 0.12)",
    infoSoft: "rgba(59, 91, 253, 0.08)",
    onPrimary: "#FFFFFF",
    onAccent: "#FFFFFF",
  },
  radii: {
    card: "18px",
    input: "10px",
    select: "10px",
    innerPanel: "12px",
    item: "10px",
    button: "10px",
    badge: "9999px",
  },
  shadows: {
    card: "0 1px 3px 0 rgba(0, 0, 0, 0.03), 0 1px 2px -1px rgba(0, 0, 0, 0.02)",
    popover: "0 20px 40px -12px rgba(15, 23, 42, 0.14), 0 0 1px rgba(15, 23, 42, 0.08)",
    focus: "0 0 0 3px rgba(59, 91, 253, 0.18)",
  },
  layout: {
    rowHeight: 48,
    compactRowHeight: 36,
    controlHeight: 38,
    sidebarExpanded: 260,
    sidebarCollapsed: 72,
    pagePadding: 24,
  },
  chartPalette: ["#3B5BFD", "#10B981", "#F59E0B", "#6366F1", "#94A3B8"],
  statusPalette: {
    success: "#10B981",
    danger: "#EF4444",
    warning: "#F59E0B",
    info: "#3B5BFD",
  },
} as const;
