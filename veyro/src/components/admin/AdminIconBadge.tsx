import React from "react";
import type { LucideIcon } from "lucide-react";

export type AdminIconBadgeVariant = "kpi" | "section";
export type AdminIconBadgeTone =
  | "neutral"
  | "blue"
  | "green"
  | "orange"
  | "red"
  | "indigo"
  | "purple"
  | "gray";

export interface AdminIconBadgeProps {
  icon?: LucideIcon;
  children?: React.ReactNode;
  variant?: AdminIconBadgeVariant;
  tone?: AdminIconBadgeTone;
  className?: string;
  iconClassName?: string;
  "aria-hidden"?: boolean;
}

const TONES: Record<AdminIconBadgeTone, { background: string; color: string }> = {
  neutral: {
    background: "var(--admin-surface-2)",
    color: "var(--admin-text-muted)",
  },
  blue: {
    background: "var(--admin-system-blue-soft)",
    color: "var(--admin-system-blue)",
  },
  green: {
    background: "var(--admin-system-green-soft)",
    color: "var(--admin-system-green)",
  },
  orange: {
    background: "var(--admin-system-orange-soft)",
    color: "var(--admin-system-orange)",
  },
  red: {
    background: "var(--admin-system-red-soft)",
    color: "var(--admin-system-red)",
  },
  indigo: {
    background: "var(--admin-system-indigo-soft)",
    color: "var(--admin-system-indigo)",
  },
  purple: {
    background: "var(--admin-system-purple-soft)",
    color: "var(--admin-system-purple)",
  },
  gray: {
    background: "var(--admin-system-gray-soft)",
    color: "var(--admin-system-gray)",
  },
};

/**
 * Shared Admin Icon Badge.
 * Pure typographic & architectural alignment.
 * Never renders rainbow pastel squares on KPIs or section headers.
 */
export function AdminIconBadge({
  icon: Icon,
  children,
  variant = "kpi",
  tone = "neutral",
  className = "",
  iconClassName = "",
  "aria-hidden": ariaHidden = true,
}: AdminIconBadgeProps) {
  return (
    <div
      className={`flex h-5 w-5 shrink-0 items-center justify-center text-[var(--admin-text-muted)] ${className}`}
      aria-hidden={ariaHidden}
    >
      {Icon ? <Icon size={16} strokeWidth={1.8} className={iconClassName} /> : children}
    </div>
  );
}
