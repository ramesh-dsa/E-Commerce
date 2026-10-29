import React from "react";
import { Badge, type BadgeVariant } from "./ui";

export type StatusBadgeVariant =
  | "neutral"
  | "warning"
  | "success"
  | "danger"
  | "info"
  | "primary";

export interface StatusBadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: StatusBadgeVariant;
  dot?: boolean;
  icon?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

const VARIANT_MAP: Record<StatusBadgeVariant, BadgeVariant> = {
  neutral: "neutral",
  warning: "warning",
  success: "success",
  danger: "danger",
  info: "info",
  primary: "accent",
};

export function StatusBadge({
  variant = "neutral",
  dot = false,
  icon,
  children,
  className = "",
  ...rest
}: StatusBadgeProps) {
  return (
    <Badge variant={VARIANT_MAP[variant]} dot={dot} icon={icon} className={className} {...rest}>
      {children}
    </Badge>
  );
}
